import { randomUUID } from "crypto";
import { Prisma } from "../../../generated/prisma/client";
import { OrderStatus, PaymentMethod, PaymentStatus } from "../../../generated/prisma/enums";
import { envVars } from "../../config/env";
import { prisma } from "../../lib/prisma";
import { createStripeCheckoutSession } from "../payment/payment.utils";


export interface CreateOrderInput {
    customerId: string;
    items: Array<{
        cartItemId?: string;
        medicineId: string;
        quantity: number;
        price?: number;
    }>;
    shippingAddress: {
        fullName?: string;
        phone: string;
        addressLine1: string;
        addressLine2?: string;
        city: string;
        postalCode: string;
    };
    deliveryInstructions?: string;
    promoCode?: string;
    discountAmount?: number;
    discountCode?: string;
    prescriptionUrls?: string[];
    paymentMethod?: PaymentMethod;
}

export interface GetMyOrdersParams {
    customerId: string;
    status?: string;
    statuses?: string[];
    search?: string;
    fromDate?: Date;
    toDate?: Date;
    minAmount?: number;
    maxAmount?: number;
    page: number;
    limit: number;
    skip: number;
    sortBy: string;
    sortOrder: string;
}

const createOrderCheckoutSession = async (params: {
    orderId: string;
    paymentId: string;
    amount: number;
    currency: string;
    customerEmail?: string;
}) => {
    return await createStripeCheckoutSession({
        lineItems: [
            {
                price_data: {
                    currency: params.currency,
                    product_data: {
                        name: `MediGo Order #${params.orderId.slice(0, 8)}`,
                    },
                    unit_amount: Math.round(params.amount * 100),
                },
                quantity: 1,
            },
        ],
        metadata: {
            paymentType: "ORDER",
            orderId: params.orderId,
            paymentId: params.paymentId,
        },
        successUrl: `${envVars.FRONTEND_URL}/dashboard/payment/payment-success?order_id=${params.orderId}&payment_id=${params.paymentId}`,
        cancelUrl: `${envVars.FRONTEND_URL}/dashboard/orders?error=payment_cancelled`,
        ...(params.customerEmail ? { customerEmail: params.customerEmail } : {}),
    });
};

const createOrder = async (data: CreateOrderInput) => {
    try {
        const {
            customerId,
            shippingAddress,
            items,
            discountAmount,
            prescriptionUrls,
            paymentMethod = PaymentMethod.CASH_ON_DELIVERY,
        } = data;
        // Validate required data
        if (!customerId) {
            return {
                success: false,
                message: "Customer ID is required"
            };
        }

        if (!items || items.length === 0) {
            return {
                success: false,
                message: "No items in order"
            };
        }

        if (!shippingAddress || !shippingAddress.addressLine1 || !shippingAddress.city || !shippingAddress.postalCode) {
            return {
                success: false,
                message: "Complete shipping address is required"
            };
        }

        const result = await prisma.$transaction(async (tx) => {
            let totalAmount = 0;
            const orderItems = [];
            const stockErrors = [];

            // Process each item
            for (const item of items) {
                const medicine = await tx.medicine.findUnique({
                    where: { id: item.medicineId },
                    include: { seller: true }
                });

                if (!medicine) {
                    return {
                        success: false,
                        message: `Medicine not found: ${item.medicineId}`
                    };
                }

                if (medicine.stock < item.quantity) {
                    stockErrors.push({
                        name: medicine.name,
                        available: medicine.stock,
                        requested: item.quantity
                    });
                    continue;
                }

                // Update stock
                await tx.medicine.update({
                    where: { id: item.medicineId },
                    data: {
                        stock: {
                            decrement: item.quantity
                        }
                    }
                });

                // Use provided price or current medicine price
                const itemPrice = item.price || medicine.price;
                const itemTotal = itemPrice * item.quantity;
                totalAmount += itemTotal;

                orderItems.push({
                    medicineId: item.medicineId,
                    quantity: item.quantity,
                    price: itemPrice,
                    sellerId: medicine.sellerId,
                    status: OrderStatus.PLACED
                });
            }

            // If there were stock errors, return them
            if (stockErrors.length > 0) {
                return {
                    success: false,
                    message: "Some items are out of stock",
                    data: { stockErrors }
                };
            }

            if (orderItems.length === 0) {
                return {
                    success: false,
                    message: "No valid items to order"
                };
            }

            // Apply discount if provided
            let finalTotalAmount = totalAmount;
            if (discountAmount && discountAmount > 0) {
                finalTotalAmount = totalAmount - discountAmount;
                if (finalTotalAmount < 0) finalTotalAmount = 0;
            }

            // Format shipping address as string
            const shippingAddressString = `${shippingAddress.addressLine1}${shippingAddress.addressLine2 ? ', ' + shippingAddress.addressLine2 : ''}, ${shippingAddress.city}, ${shippingAddress.postalCode}`;

            // Create order + initial OrderPayment record
            const order = await tx.order.create({
                data: {
                    customerId,
                    totalAmount: finalTotalAmount,
                    shippingAddress: shippingAddressString,
                    phone: shippingAddress.phone,
                    paymentStatus: PaymentStatus.UNPAID,
                    orderItems: { create: orderItems },
                    orderPayment: {
                        create: {
                            amount: finalTotalAmount,
                            currency: "usd",
                            paymentMethod,
                            transactionId: randomUUID(),
                            status: PaymentStatus.UNPAID,
                        },
                    },
                },
                include: {
                    orderItems: { include: { medicine: true } },
                    orderPayment: true,
                    customer: { select: { email: true } },
                },
            });
            if (prescriptionUrls && prescriptionUrls.length > 0) {

                await tx.prescription.createMany({
                    data: prescriptionUrls.map((url: string) => ({
                        imageUrl: url,
                        orderId: order.id
                    }))
                });
            }

            // After order is created, delete the cart items that were ordered
            const cartItemIds = items
                .map(item => item.cartItemId)
                .filter((id): id is string => id !== undefined && id !== '');

            if (cartItemIds.length > 0) {
                await tx.cartItem.deleteMany({
                    where: {
                        id: {
                            in: cartItemIds
                        }
                    }
                });
            }

            return {
                success: true,
                data: order
            };
        }, {
            timeout: 15000
        });

        if (
            !result.success ||
            !("data" in result) ||
            !result.data ||
            paymentMethod !== PaymentMethod.STRIPE ||
            !("orderPayment" in result.data) ||
            !result.data.orderPayment ||
            result.data.totalAmount <= 0
        ) {
            return result;
        }

        const createdOrder = result.data;
        const orderPayment = createdOrder.orderPayment!;

        try {
            const session = await createOrderCheckoutSession({
                orderId: createdOrder.id,
                paymentId: orderPayment.id,
                amount: createdOrder.totalAmount,
                currency: orderPayment.currency,
                ...(createdOrder.customer?.email
                    ? { customerEmail: createdOrder.customer.email }
                    : {}),
            });

            const updatedPayment = await prisma.orderPayment.update({
                where: { id: orderPayment.id },
                data: { stripeSessionId: session.id },
            });

            return {
                success: true,
                data: {
                    ...createdOrder,
                    orderPayment: updatedPayment,
                    paymentUrl: session.url,
                },
            };
        } catch (stripeError) {
            console.error("Create Stripe session for order error:", stripeError);
            // Roll back order & restore stock if Stripe checkout creation fails
            await prisma.$transaction(async (tx) => {
                for (const item of createdOrder.orderItems) {
                    await tx.medicine.update({
                        where: { id: item.medicineId },
                        data: { stock: { increment: item.quantity } },
                    });
                }
                await tx.order.delete({ where: { id: createdOrder.id } });
            });

            return {
                success: false,
                message: "Failed to initiate Stripe payment for order. Please try again.",
            };
        }
    } catch (error) {
        console.error("Create order error:", error);
        return {
            success: false,
            message: "Failed to create order. Please try again."
        };
    }
};

const getMyOrders = async (params: GetMyOrdersParams) => {
    const {
        customerId,
        status,
        statuses,  // Add this if you want multi-status filtering
        search,
        fromDate,
        toDate,
        minAmount,
        maxAmount,
        page,
        limit,
        skip,
        sortBy,
        sortOrder
    } = params;


    // Build where conditions
    const whereConditions: Prisma.OrderWhereInput[] = [];

    // Always filter by customer ID
    whereConditions.push({ customerId });

    // Filter by order status (based on order items)
    if (status && status !== "all") {
        // Find orders that have at least one item with the given status
        const ordersWithStatus = await prisma.orderItem.findMany({
            where: {
                status: status as OrderStatus,
                order: {
                    customerId: customerId
                }
            },
            select: { orderId: true },
            distinct: ['orderId']
        });

        const orderIds = ordersWithStatus.map(item => item.orderId);

        if (orderIds.length === 0) {
            // No orders match the status filter
            return {
                success: true,
                data: {
                    orders: [],
                    pagination: {
                        total: 0,
                        page,
                        limit,
                        totalPages: 0
                    },
                    stats: {
                        total: 0,
                        placed: 0,
                        processing: 0,
                        shipped: 0,
                        delivered: 0,
                        cancelled: 0
                    },
                    filters: {
                        search,
                        dateRange: { fromDate, toDate },
                        amountRange: { minAmount, maxAmount }
                    }
                }
            };
        }

        whereConditions.push({ id: { in: orderIds } });
    }

    if (statuses && statuses.length > 0) {
        const ordersWithStatus = await prisma.orderItem.findMany({
            where: {
                status: { in: statuses as OrderStatus[] },
                order: {
                    customerId: customerId
                }
            },
            select: { orderId: true },
            distinct: ['orderId']
        });

        const orderIds = ordersWithStatus.map(item => item.orderId);

        if (orderIds.length === 0) {
            return {
                success: true,
                data: {
                    orders: [],
                    pagination: {
                        total: 0,
                        page,
                        limit,
                        totalPages: 0
                    },
                    stats: {
                        total: 0,
                        placed: 0,
                        processing: 0,
                        shipped: 0,
                        delivered: 0,
                        cancelled: 0
                    },
                    filters: {
                        search,
                        dateRange: { fromDate, toDate },
                        amountRange: { minAmount, maxAmount }
                    }
                }
            };
        }

        whereConditions.push({ id: { in: orderIds } });
    }

    // Search filter (by order ID or medicine name)
    if (search) {
        whereConditions.push({
            OR: [
                {
                    id: {
                        contains: search,
                        mode: "insensitive"
                    }
                },
                {
                    orderItems: {
                        some: {
                            medicine: {
                                name: {
                                    contains: search,
                                    mode: "insensitive"
                                }
                            }
                        }
                    }
                }
            ]
        });
    }

    // Date range filter
    if (fromDate || toDate) {
        const dateCondition: Prisma.DateTimeFilter = {};
        if (fromDate) dateCondition.gte = fromDate;
        if (toDate) dateCondition.lte = toDate;
        whereConditions.push({ createdAt: dateCondition });
    }

    // Amount range filter
    if (minAmount !== undefined || maxAmount !== undefined) {
        const amountCondition: Prisma.FloatFilter = {};
        if (minAmount !== undefined) amountCondition.gte = minAmount;
        if (maxAmount !== undefined) amountCondition.lte = maxAmount;
        whereConditions.push({ totalAmount: amountCondition });
    }

    // Build final where clause
    const where: Prisma.OrderWhereInput = {
        AND: whereConditions
    };

    // Build orderBy object
    const sortFieldMap: Record<string, "createdAt" | "totalAmount"> = {
        "newest": "createdAt",
        "oldest": "createdAt",
        "highest": "totalAmount",
        "lowest": "totalAmount",
        "createdAt": "createdAt",
        "totalAmount": "totalAmount"
    };

    const dbSortBy = sortFieldMap[sortBy] || "createdAt";
    const orderBy: Prisma.OrderOrderByWithRelationInput = {
        [dbSortBy]: sortOrder as Prisma.SortOrder
    };

    // Execute queries with pagination
    const [orders, total] = await Promise.all([
        prisma.order.findMany({
            where,
            include: {
                orderItems: {
                    include: {
                        medicine: {
                            select: {
                                id: true,
                                name: true,
                                imageUrl: true,
                                price: true,
                                manufacturer: true,
                                requiresPrescription: true
                            }
                        }
                    }
                }
            },
            orderBy,
            take: limit,
            skip
        }),
        prisma.order.count({ where })
    ]);

    // Transform data for frontend
    const formattedOrders = orders.map(order => {
        const items = order.orderItems;

        let overallStatus = "PLACED";
        const statuses = items.map(i => i.status);

        if (statuses.every(s => s === "DELIVERED")) overallStatus = "DELIVERED";
        else if (statuses.every(s => s === "CANCELLED")) overallStatus = "CANCELLED";
        else if (statuses.some(s => s === "DELIVERED")) overallStatus = "PARTIALLY_DELIVERED";
        else if (statuses.some(s => s === "SHIPPED")) overallStatus = "PARTIALLY_SHIPPED";
        else if (statuses.some(s => s === "PROCESSING")) overallStatus = "PARTIALLY_PROCESSING";

        return {
            id: order.id,
            createdAt: order.createdAt,
            status: overallStatus,
            totalAmount: order.totalAmount,
            shippingAddress: order.shippingAddress,
            phone: order.phone,
            deliveryInstructions: (order as typeof order & { deliveryInstructions?: string; estimatedDeliveryDate?: Date }).deliveryInstructions,
            estimatedDeliveryDate: (order as typeof order & { deliveryInstructions?: string; estimatedDeliveryDate?: Date }).estimatedDeliveryDate,
            items: items.map(item => ({
                id: item.id,
                medicineId: item.medicineId,
                name: item.medicine.name,
                price: item.price,
                quantity: item.quantity,
                imageUrl: item.medicine.imageUrl,
                manufacturer: item.medicine.manufacturer,
                requiresPrescription: item.medicine.requiresPrescription,
                status: item.status
            }))
        };
    });

    // Calculate stats
    const allCustomerItems = await prisma.orderItem.findMany({
        where: {
            order: {
                customerId: customerId
            }
        },
        select: { status: true }
    });

    const stats = {
        total: await prisma.order.count({ where: { customerId } }),
        placed: allCustomerItems.filter(i => i.status === "PLACED").length,
        processing: allCustomerItems.filter(i => i.status === "PROCESSING").length,
        shipped: allCustomerItems.filter(i => i.status === "SHIPPED").length,
        delivered: allCustomerItems.filter(i => i.status === "DELIVERED").length,
        cancelled: allCustomerItems.filter(i => i.status === "CANCELLED").length
    };

    return {
        success: true,
        data: {
            orders: formattedOrders,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            stats,
            filters: {
                search,
                dateRange: { fromDate, toDate },
                amountRange: { minAmount, maxAmount }
            }
        }
    };
};

const getOrderById = async (orderId: string, customerId?: string, sellerId?: string) => {
    try {
        if (!orderId) {
            return {
                success: false,
                message: "Order ID is required"
            };
        }

        const where: Prisma.OrderWhereInput = { id: orderId };

        if (customerId) {
            where.customerId = customerId;
        }

        const result = await prisma.order.findFirst({
            where,
            include: {
                orderItems: {
                    include: {
                        medicine: {
                            select: {
                                id: true,
                                name: true,
                                imageUrl: true,
                                price: true,
                                manufacturer: true,
                                requiresPrescription: true,
                                sellerId: true
                            }
                        }
                    }
                },
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true
                    }
                },
                prescriptions: {
                    select: {
                        id: true,
                        imageUrl: true,
                        createdAt: true,
                    }
                }
            }
        });

        if (!result) {
            return {
                success: false,
                message: "Order not found"
            };
        }

        // Process order items - filter for seller if needed
        let orderItems = result.orderItems;
        let overallStatus = "PLACED";

        if (sellerId) {
            const hasSellerItems = result.orderItems.some(
                item => item.medicine.sellerId === sellerId
            );

            if (!hasSellerItems) {
                return {
                    success: false,
                    message: "Unauthorized: This order does not contain your products"
                };
            }

            // Filter: Only show items belonging to this seller
            orderItems = result.orderItems.filter(
                item => item.medicine.sellerId === sellerId
            );
        }

        // Calculate overall status from the current orderItems (filtered or all)
        const statuses = orderItems.map(item => item.status);

        if (statuses.every(s => s === "DELIVERED")) {
            overallStatus = "DELIVERED";
        } else if (statuses.every(s => s === "CANCELLED")) {
            overallStatus = "CANCELLED";
        } else if (statuses.some(s => s === "DELIVERED")) {
            overallStatus = "PARTIALLY_DELIVERED";
        } else if (statuses.some(s => s === "SHIPPED")) {
            overallStatus = "PARTIALLY_SHIPPED";
        } else if (statuses.some(s => s === "PROCESSING")) {
            overallStatus = "PARTIALLY_PROCESSING";
        } else {
            overallStatus = "PLACED";
        }

        // Get unique seller IDs from filtered items only
        const sellerIds = [...new Set(orderItems.map(item => item.medicine.sellerId))];

        // Fetch sellers with their user info in one query
        const sellersWithUsers = await prisma.seller.findMany({
            where: { userId: { in: sellerIds } },
            include: {
                user: {
                    select: {
                        name: true
                    }
                }
            }
        });

        // Create map with seller info (store name or user name)
        const sellerInfoMap = new Map();
        sellersWithUsers.forEach(seller => {
            sellerInfoMap.set(seller.userId, {
                storeName: seller.storeName,
                userName: seller.user.name
            });
        });

        // For sellers without a seller record (fallback)
        const usersWithoutSeller = await prisma.user.findMany({
            where: {
                id: { in: sellerIds },
                seller: null
            },
            select: {
                id: true,
                name: true
            }
        });
        usersWithoutSeller.forEach(user => {
            if (!sellerInfoMap.has(user.id)) {
                sellerInfoMap.set(user.id, {
                    storeName: null,
                    userName: user.name
                });
            }
        });

        // Helper function to get seller name
        const getSellerName = (sellerId: string) => {
            const info = sellerInfoMap.get(sellerId);
            if (info?.storeName) return info.storeName;
            if (info?.userName) return info.userName;
            return `Seller ${sellerId.slice(0, 8)}`;
        };

        // Group items by seller (only filtered items)
        const sellerGroups = orderItems.reduce((groups, item) => {
            const sellerId = item.medicine.sellerId;
            if (!groups[sellerId]) {
                groups[sellerId] = {
                    sellerId: sellerId,
                    sellerName: getSellerName(sellerId),
                    status: item.status,
                    items: []
                };
            }

            groups[sellerId].items.push({
                id: item.id,
                medicineId: item.medicineId,
                name: item.medicine.name,
                price: item.price,
                quantity: item.quantity,
                imageUrl: item.medicine.imageUrl,
                manufacturer: item.medicine.manufacturer,
                requiresPrescription: item.medicine.requiresPrescription,
                sellerId: item.medicine.sellerId,
                sellerName: getSellerName(sellerId),
                status: item.status
            });

            // Update group status
            const statusOrder = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
            const currentIndex = statusOrder.indexOf(groups[sellerId].status);
            const itemIndex = statusOrder.indexOf(item.status);
            if (itemIndex > currentIndex) {
                groups[sellerId].status = item.status;
            }

            return groups;
        }, {} as Record<string, {
            sellerId: string;
            sellerName: string;
            status: OrderStatus;
            items: Array<{
                id: string;
                medicineId: string;
                name: string;
                price: number;
                quantity: number;
                imageUrl: string | null;
                manufacturer: string;
                requiresPrescription: boolean;
                sellerId: string;
                sellerName: string;
                status: OrderStatus;
            }>;
        }>);

        // Transform data for frontend - use filtered items
        const transformedData = {
            id: result.id,
            totalAmount: result.totalAmount,
            shippingAddress: result.shippingAddress,
            phone: result.phone,
            createdAt: result.createdAt,
            updatedAt: result.updatedAt,
            customerId: result.customerId,
            customer: result.customer,
            prescriptions: result.prescriptions,
            sellerGroups: Object.values(sellerGroups),
            status: overallStatus, // Use calculated overallStatus
            items: orderItems.map(item => ({
                id: item.id,
                medicineId: item.medicineId,
                name: item.medicine.name,
                price: item.price,
                quantity: item.quantity,
                imageUrl: item.medicine.imageUrl,
                manufacturer: item.medicine.manufacturer,
                requiresPrescription: item.medicine.requiresPrescription,
                sellerId: item.medicine.sellerId,
                sellerName: getSellerName(item.medicine.sellerId),
                status: item.status
            })),
            sellerTotal: orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
        };

        return {
            success: true,
            data: transformedData
        };
    } catch (error) {
        console.error("Get order by ID error:", error);
        return {
            success: false,
            message: "Failed to fetch order details"
        };
    }
};

const getSellerOrders = async (
    sellerId: string,
    params?: {
        page?: number;
        limit?: number;
        sortBy?: string;
        sortOrder?: string;
        status?: string;
        search?: string;
        fromDate?: Date;
        toDate?: Date;
    }
) => {
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const skip = (page - 1) * limit;
    const sortBy = params?.sortBy || "newest";

    // Build where conditions for filtering order items
    const whereConditions: Prisma.OrderItemWhereInput[] = [];

    // Filter by seller
    whereConditions.push({ sellerId });

    // Filter by item status
    if (params?.status && params.status !== "all") {
        whereConditions.push({ status: params.status as OrderStatus });
    }

    // Search by order ID or medicine name
    if (params?.search) {
        whereConditions.push({
            OR: [
                {
                    order: {
                        id: {
                            contains: params.search,
                            mode: "insensitive"
                        }
                    }
                },
                {
                    medicine: {
                        name: {
                            contains: params.search,
                            mode: "insensitive"
                        }
                    }
                }
            ]
        });
    }

    // Filter by date range
    if (params?.fromDate || params?.toDate) {
        const dateCondition: Prisma.DateTimeFilter = {};
        if (params?.fromDate) dateCondition.gte = params.fromDate;
        if (params?.toDate) dateCondition.lte = params.toDate;
        whereConditions.push({
            order: {
                createdAt: dateCondition
            }
        });
    }

    // Get total count for pagination
    const total = await prisma.orderItem.count({
        where: { AND: whereConditions }
    });

    // Determine ordering for database query
    const dbOrderBy: Prisma.OrderItemOrderByWithRelationInput =
        sortBy === "oldest"
            ? { order: { createdAt: "asc" } }
            : { order: { createdAt: "desc" } };

    // Get order items with their orders
    const orderItems = await prisma.orderItem.findMany({
        where: { AND: whereConditions },
        include: {
            order: {
                include: {
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true,
                            address: true,
                        }
                    }
                }
            },
            medicine: {
                select: {
                    id: true,
                    name: true,
                    imageUrl: true,
                    price: true,
                    manufacturer: true
                }
            }
        },
        orderBy: dbOrderBy,
        skip,
        take: limit,
    });

    // Group by order
    const ordersMap = new Map();

    orderItems.forEach(item => {
        const orderId = item.order.id;
        if (!ordersMap.has(orderId)) {
            ordersMap.set(orderId, {
                id: item.order.id,
                totalAmount: item.order.totalAmount,
                createdAt: item.order.createdAt,
                shippingAddress: item.order.shippingAddress,
                phone: item.order.phone,
                customer: item.order.customer,
                items: []
            });
        }

        ordersMap.get(orderId).items.push({
            id: item.id,
            medicineId: item.medicineId,
            name: item.medicine.name,
            price: item.price,
            quantity: item.quantity,
            imageUrl: item.medicine.imageUrl,
            manufacturer: item.medicine.manufacturer,
            status: item.status
        });
    });

    // Convert map to array
    const orders = Array.from(ordersMap.values());

    // Apply in-memory sorting for price-based sorts
    if (sortBy === "highest") {
        orders.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (sortBy === "lowest") {
        orders.sort((a, b) => a.totalAmount - b.totalAmount);
    }
    // For newest/oldest, sorting is already done by database

    // Calculate stats based on seller's items
    const allSellerItems = await prisma.orderItem.findMany({
        where: { sellerId },
        select: { status: true }
    });

    const stats = {
        total: allSellerItems.length,
        placed: allSellerItems.filter(i => i.status === "PLACED").length,
        processing: allSellerItems.filter(i => i.status === "PROCESSING").length,
        shipped: allSellerItems.filter(i => i.status === "SHIPPED").length,
        delivered: allSellerItems.filter(i => i.status === "DELIVERED").length,
        cancelled: allSellerItems.filter(i => i.status === "CANCELLED").length
    };

    return {
        success: true,
        data: {
            orders,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            stats
        }
    };
};

const updateOrderItemStatus = async (orderItemId: string, sellerId: string, status: OrderStatus) => {
    try {
        if (!orderItemId || !sellerId || !status) {
            return {
                success: false,
                message: "Order Item ID, Seller ID, and Status are required"
            };
        }

        // Verify order item belongs to seller
        const orderItem = await prisma.orderItem.findFirst({
            where: {
                id: orderItemId,
                sellerId
            },
            include: {
                order: true,
                medicine: true
            }
        });

        if (!orderItem) {
            return {
                success: false,
                message: "Order item not found or you don't have permission to update it"
            };
        }

        // Prevent invalid status transitions
        const invalidTransitions: Record<string, string[]> = {
            "DELIVERED": ["CANCELLED"],
            "CANCELLED": ["PROCESSING", "SHIPPED", "DELIVERED"]
        };

        if (invalidTransitions[orderItem.status]?.includes(status)) {
            return {
                success: false,
                message: `Cannot change status from ${orderItem.status} to ${status}`
            };
        }

        // Update the order item status
        const updatedOrderItem = await prisma.orderItem.update({
            where: { id: orderItemId },
            data: { status },
            include: {
                order: {
                    select: {
                        id: true,
                        totalAmount: true,
                        shippingAddress: true,
                        phone: true,
                        customerId: true
                    }
                },
                medicine: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        manufacturer: true,
                        imageUrl: true
                    }
                }
            }
        });

        return {
            success: true,
            message: `Order item status updated to ${status}`,
            data: updatedOrderItem
        };
    } catch (error) {
        console.error("Update order item status error:", error);
        return {
            success: false,
            message: "Failed to update order item status. Please try again."
        };
    }
};

const cancelOrder = async (orderId: string, customerId: string) => {
    try {
        if (!orderId || !customerId) {
            return {
                success: false,
                message: "Order ID and Customer ID are required"
            };
        }

        // First, find the order and verify it belongs to the customer
        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                customerId: customerId
            },
            include: {
                orderItems: true
            }
        });

        if (!order) {
            return {
                success: false,
                message: "Order not found"
            };
        }

        // Check if all order items can be cancelled (only PLACED or PROCESSING)
        const cancellableItems = order.orderItems.filter(
            item => item.status === "PLACED" || item.status === "PROCESSING"
        );

        if (cancellableItems.length === 0) {
            return {
                success: false,
                message: "No items in this order can be cancelled. Some items may have already been shipped or delivered."
            };
        }

        // Check if all items are cancellable (optional - could allow partial cancellation)
        if (cancellableItems.length !== order.orderItems.length) {
            return {
                success: false,
                message: "Cannot cancel this order because some items have already been shipped or delivered."
            };
        }

        // Use transaction to restore stock and update order item statuses
        const result = await prisma.$transaction(async (tx) => {
            // Restore stock for each item and update status to CANCELLED
            for (const item of order.orderItems) {
                // Restore stock
                await tx.medicine.update({
                    where: { id: item.medicineId },
                    data: {
                        stock: {
                            increment: item.quantity
                        }
                    }
                });

                // Update order item status to CANCELLED
                await tx.orderItem.update({
                    where: { id: item.id },
                    data: {
                        status: "CANCELLED",
                        updatedAt: new Date()
                    }
                });
            }

            // Return the updated order with its items
            const cancelledOrder = await tx.order.findUnique({
                where: { id: orderId },
                include: {
                    orderItems: {
                        include: {
                            medicine: {
                                select: {
                                    id: true,
                                    name: true,
                                    imageUrl: true,
                                    price: true,
                                    manufacturer: true
                                }
                            }
                        }
                    }
                }
            });

            return cancelledOrder;
        });

        return {
            success: true,
            message: "Order cancelled successfully",
            data: result
        };
    } catch (error) {
        console.error("Cancel order error:", error);
        return {
            success: false,
            message: "Failed to cancel order. Please try again."
        };
    }
};

const getAllOrders = async (params?: {
    status?: string;  // This will filter orders where ANY item has this status
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    fromDate?: Date;
    toDate?: Date;
}) => {
    const page = params?.page || 1;
    const limit = 10;
    const skip = (page - 1) * limit;
    const sortBy = params?.sortBy || "createdAt";
    const sortOrder = params?.sortOrder || "desc";

    // Build where conditions for orders
    const whereConditions: Prisma.OrderWhereInput[] = [];

    // Search filter (by order ID or customer name/email)
    if (params?.search) {
        whereConditions.push({
            OR: [
                { id: { contains: params.search, mode: "insensitive" } },
                { customer: { name: { contains: params.search, mode: "insensitive" } } },
                { customer: { email: { contains: params.search, mode: "insensitive" } } }
            ]
        });
    }

    // Date range filter
    if (params?.fromDate || params?.toDate) {
        const dateCondition: Prisma.DateTimeFilter = {};
        if (params?.fromDate) dateCondition.gte = params.fromDate;
        if (params?.toDate) dateCondition.lte = params.toDate;
        whereConditions.push({ createdAt: dateCondition });
    }

    // Status filter - orders that have at least one item with this status
    // This requires a subquery or separate approach
    if (params?.status && params.status !== "all") {
        const orderItemsWithStatus = await prisma.orderItem.findMany({
            where: { status: params.status as OrderStatus },
            select: { orderId: true },
            distinct: ['orderId']
        });
        const statusFilterOrders = orderItemsWithStatus.map(item => item.orderId);

        if (statusFilterOrders.length === 0) {
            // No orders match the status filter
            return {
                success: true,
                data: {
                    orders: [],
                    pagination: { total: 0, page, limit, totalPages: 0 },
                    stats: {
                        total: 0,
                        placed: 0,
                        processing: 0,
                        shipped: 0,
                        delivered: 0,
                        cancelled: 0
                    }
                }
            };
        }
        whereConditions.push({ id: { in: statusFilterOrders } });
    }

    // Build where clause
    const where = whereConditions.length > 0 ? { AND: whereConditions } : {};

    // Get orders with pagination
    const [orders, total] = await Promise.all([
        prisma.order.findMany({
            where,
            include: {
                orderItems: {
                    include: {
                        medicine: {
                            select: {
                                id: true,
                                name: true,
                                imageUrl: true,
                                price: true,
                                manufacturer: true,
                                requiresPrescription: true
                            }
                        }
                    }
                },
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true
                    }
                }
            },
            orderBy: { [sortBy]: sortOrder },
            take: limit,
            skip
        }),
        prisma.order.count({ where })
    ]);

    // Calculate stats based on order items
    const allOrderItems = await prisma.orderItem.findMany({
        select: { status: true }
    });

    const stats = {
        total: await prisma.order.count(),
        placed: allOrderItems.filter(i => i.status === "PLACED").length,
        processing: allOrderItems.filter(i => i.status === "PROCESSING").length,
        shipped: allOrderItems.filter(i => i.status === "SHIPPED").length,
        delivered: allOrderItems.filter(i => i.status === "DELIVERED").length,
        cancelled: allOrderItems.filter(i => i.status === "CANCELLED").length
    };

    // Transform data - calculate overall order status from items
    const formattedOrders = orders.map(order => {
        const items = order.orderItems;
        const statuses = items.map(i => i.status);

        // Calculate overall status (most advanced status)
        let overallStatus = "PLACED";
        if (statuses.some(s => s === "CANCELLED")) overallStatus = "CANCELLED";
        else if (statuses.some(s => s === "DELIVERED")) overallStatus = "DELIVERED";
        else if (statuses.some(s => s === "SHIPPED")) overallStatus = "SHIPPED";
        else if (statuses.some(s => s === "PROCESSING")) overallStatus = "PROCESSING";

        return {
            id: order.id,
            createdAt: order.createdAt,
            status: overallStatus,
            totalAmount: order.totalAmount,
            shippingAddress: order.shippingAddress,
            phone: order.phone,
            deliveryInstructions: (order as typeof order & { deliveryInstructions?: string }).deliveryInstructions,
            customer: order.customer,
            items: order.orderItems.map(item => ({
                id: item.id,
                medicineId: item.medicineId,
                name: item.medicine.name,
                price: item.price,
                quantity: item.quantity,
                imageUrl: item.medicine.imageUrl,
                manufacturer: item.medicine.manufacturer,
                requiresPrescription: item.medicine.requiresPrescription,
                status: item.status
            }))
        };
    });

    return {
        success: true,
        data: {
            orders: formattedOrders,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            stats
        }
    };
};

const adminUpdateOrderStatus = async (orderId: string, status: string, reason?: string, adminId?: string) => {
    void adminId;
    try {
        if (!orderId) {
            return {
                success: false,
                message: "Order ID is required"
            };
        }

        if (!status) {
            return {
                success: false,
                message: "Status is required"
            };
        }

        // Validate status is valid enum value
        const validStatuses = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
        if (!validStatuses.includes(status)) {
            return {
                success: false,
                message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`
            };
        }

        // Get current order with its items
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { orderItems: true }
        });

        if (!order) {
            return {
                success: false,
                message: "Order not found"
            };
        }

        // Check if all order items are already in the requested status
        const allItemsAlreadyInStatus = order.orderItems.every(item => item.status === status);
        if (allItemsAlreadyInStatus) {
            return {
                success: false,
                message: `All items in this order are already ${status.toLowerCase()}`
            };
        }

        const result = await prisma.$transaction(async (tx) => {
            // If cancelling, restore stock for all items
            if (status === "CANCELLED") {
                for (const item of order.orderItems) {
                    // Only restore stock if item wasn't already cancelled
                    if (item.status !== "CANCELLED") {
                        await tx.medicine.update({
                            where: { id: item.medicineId },
                            data: {
                                stock: {
                                    increment: item.quantity
                                }
                            }
                        });
                    }
                }
            }

            // Update all order items status
            await tx.orderItem.updateMany({
                where: { orderId },
                data: { status: status as OrderStatus }
            });

            // Return the updated order with its items
            const updatedOrder = await tx.order.findUnique({
                where: { id: orderId },
                include: {
                    orderItems: {
                        include: {
                            medicine: {
                                select: {
                                    id: true,
                                    name: true,
                                    price: true,
                                    manufacturer: true,
                                    imageUrl: true
                                }
                            }
                        }
                    },
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true
                        }
                    }
                }
            });

            return updatedOrder;
        });

        // Get previous statuses for message
        const previousStatuses = [...new Set(order.orderItems.map(i => i.status))];
        const previousStatusText = previousStatuses.join(", ");

        return {
            success: true,
            message: `Order items updated from [${previousStatusText}] to ${status}${reason ? ` (Reason: ${reason})` : ""}`,
            data: result
        };
    } catch (error) {
        console.error("Admin update order status error:", error);
        return {
            success: false,
            message: "Failed to update order status. Please try again."
        };
    }
};

const initiateOrderPayment = async (orderId: string, customerId: string) => {
    try {
        if (!orderId || !customerId) {
            return {
                success: false,
                message: "Order ID and Customer ID are required",
            };
        }

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                customerId,
            },
            include: {
                orderItems: true,
                orderPayment: true,
                customer: {
                    select: { email: true },
                },
            },
        });

        if (!order) {
            return {
                success: false,
                message: "Order not found",
            };
        }

        if (order.paymentStatus === PaymentStatus.PAID || order.orderPayment?.status === PaymentStatus.PAID) {
            return {
                success: false,
                message: "Payment already completed for this order",
            };
        }

        const isAllCancelled =
            order.orderItems.length > 0 &&
            order.orderItems.every((item) => item.status === OrderStatus.CANCELLED);

        if (isAllCancelled) {
            return {
                success: false,
                message: "Cannot pay for a cancelled order",
            };
        }

        if (order.totalAmount <= 0) {
            return {
                success: false,
                message: "Order total amount must be greater than 0",
            };
        }

        const orderPayment =
            order.orderPayment && order.orderPayment.paymentMethod === PaymentMethod.STRIPE
                ? order.orderPayment
                : await prisma.orderPayment.upsert({
                      where: { orderId: order.id },
                      create: {
                          orderId: order.id,
                          amount: order.totalAmount,
                          currency: "usd",
                          paymentMethod: PaymentMethod.STRIPE,
                          transactionId: randomUUID(),
                          status: PaymentStatus.UNPAID,
                      },
                      update: {
                          amount: order.totalAmount,
                          paymentMethod: PaymentMethod.STRIPE,
                          status: PaymentStatus.UNPAID,
                      },
                  });

        const session = await createOrderCheckoutSession({
            orderId: order.id,
            paymentId: orderPayment.id,
            amount: order.totalAmount,
            currency: orderPayment.currency,
            ...(order.customer?.email ? { customerEmail: order.customer.email } : {}),
        });

        await prisma.orderPayment.update({
            where: { id: orderPayment.id },
            data: { stripeSessionId: session.id },
        });

        return {
            success: true,
            data: {
                paymentUrl: session.url,
            },
        };
    } catch (error) {
        console.error("Initiate order payment error:", error);
        return {
            success: false,
            message: "Failed to initiate payment. Please try again.",
        };
    }
};

const adminCancelOrder = async (orderId: string, reason?: string, adminId?: string) => {
    return await adminUpdateOrderStatus(orderId, "CANCELLED", reason, adminId);
};

// Add to exports
export const orderService = {
    createOrder,
    initiateOrderPayment,
    getMyOrders,
    getOrderById,
    getSellerOrders,
    updateOrderItemStatus,
    cancelOrder,
    getAllOrders,
    adminUpdateOrderStatus,
    adminCancelOrder
};