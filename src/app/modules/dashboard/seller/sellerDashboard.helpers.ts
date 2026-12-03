import { prisma } from "../../../app/lib/prisma";

export const getSellerSalesData = async (sellerId: string, startDate: Date, endDate: Date) => {
    const orders = await prisma.orderItem.findMany({
        where: {
            sellerId,
            order: {
                createdAt: {
                    gte: startDate,
                    lte: endDate
                }
            }
        },
        include: {
            order: true
        }
    });

    const salesByDate: Record<string, { revenue: number; orders: Set<string> }> = {};

    orders.forEach(item => {
        const date = item.order.createdAt.toISOString().split("T")[0];
        if (date) {
            if (!salesByDate[date]) {
                salesByDate[date] = { revenue: 0, orders: new Set() };
            }
            salesByDate[date].revenue += item.price * item.quantity;
            salesByDate[date].orders.add(item.orderId);
        }
    });

    const result = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split("T")[0];
        if (dateStr) {
            result.push({
                date: dateStr,
                revenue: salesByDate[dateStr]?.revenue || 0,
                orders: salesByDate[dateStr]?.orders.size || 0
            });
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return result;
};

export const getSellerRecentOrders = async (sellerId: string) => {
    const orders = await prisma.orderItem.findMany({
        where: { sellerId },
        include: {
            order: {
                include: {
                    customer: true
                }
            },
            medicine: true
        },
        orderBy: { createdAt: "desc" },
        take: 10
    });

    const orderMap = new Map();

    orders.forEach(item => {
        if (!orderMap.has(item.orderId)) {
            // Calculate overall status for this seller's items in this order
            const sellerItemsInOrder = orders.filter(oi => oi.orderId === item.orderId);
            const statuses = sellerItemsInOrder.map(oi => oi.status);

            let overallStatus = "PLACED";
            if (statuses.every(s => s === "DELIVERED")) overallStatus = "DELIVERED";
            else if (statuses.every(s => s === "CANCELLED")) overallStatus = "CANCELLED";
            else if (statuses.some(s => s === "DELIVERED")) overallStatus = "PARTIALLY_DELIVERED";
            else if (statuses.some(s => s === "SHIPPED")) overallStatus = "PARTIALLY_SHIPPED";
            else if (statuses.some(s => s === "PROCESSING")) overallStatus = "PROCESSING";

            orderMap.set(item.orderId, {
                id: item.orderId,
                customerName: item.order.customer.name,
                itemsCount: 0,
                totalAmount: 0,
                status: overallStatus, // Use calculated status
                createdAt: item.order.createdAt
            });
        }

        const order = orderMap.get(item.orderId);
        order.itemsCount += item.quantity;
        order.totalAmount += item.price * item.quantity;
    });

    return Array.from(orderMap.values()).slice(0, 10);
};

export const getSellerTopProducts = async (sellerId: string) => {
    const products = await prisma.orderItem.groupBy({
        by: ["medicineId"],
        where: { sellerId },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5
    });

    const result = [];
    for (const item of products) {
        if (item.medicineId) {
            const medicine = await prisma.medicine.findUnique({
                where: { id: item.medicineId },
                select: { name: true, price: true }
            });

            if (medicine) {
                const sold = item._sum.quantity || 0;
                result.push({
                    name: medicine.name,
                    unitsSold: sold,
                    revenue: sold * medicine.price,
                    growth: Math.random() * 40 - 20
                });
            }
        }
    }

    return result;
};

export const getSellerInventorySummary = async (sellerId: string) => {
    const [totalProducts, outOfStock, lowStock, categoriesUsed] = await Promise.all([
        prisma.medicine.count({ where: { sellerId } }),
        prisma.medicine.count({ where: { sellerId, stock: 0 } }),
        prisma.medicine.count({ where: { sellerId, stock: { lt: 10, gt: 0 } } }),
        prisma.medicine.findMany({
            where: { sellerId },
            distinct: ["categoryId"],
            select: { categoryId: true }
        })
    ]);

    return {
        totalProducts,
        activeProducts: totalProducts,
        draftProducts: 0,
        outOfStock,
        lowStock,
        categoriesUsed: categoriesUsed.length
    };
};

export const getSellerCategorySales = async (sellerId: string) => {
    const categories = await prisma.category.findMany({
        include: {
            medicines: {
                where: { sellerId },
                include: {
                    orderItems: true
                }
            }
        }
    });

    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec489a", "#06b6d4", "#84cc16"];

    return categories
        .map((category, index) => {
            const sales = category.medicines.reduce(
                (sum, med) => sum + med.orderItems.reduce(
                    (itemSum, item) => itemSum + (item.price * item.quantity),
                    0
                ),
                0
            );
            return {
                name: category.name,
                value: sales,
                color: colors[index % colors.length]
            };
        })
        .filter(c => c.value > 0)
        .sort((a, b) => b.value - a.value);
};

export const getSellerRecentActivities = async (sellerId: string) => {
    const activities: Array<{ time: string; action: string }> = [];

    const formatTime = (date: Date): string => {
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const hours = Math.floor(diff / (1000 * 60 * 60));

        if (hours < 1) return "Just now";
        if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
        return `${Math.floor(hours / 24)} days ago`;
    };

    const recentOrders = await prisma.orderItem.findMany({
        where: { sellerId },
        include: { order: true },
        orderBy: { createdAt: "desc" },
        take: 5
    });

    recentOrders.forEach(item => {
        activities.push({
            time: formatTime(item.createdAt),
            action: `New order #${item.orderId.slice(0, 8)} received`
        });
    });

    const recentProducts = await prisma.medicine.findMany({
        where: { sellerId },
        orderBy: { updatedAt: "desc" },
        take: 3
    });

    recentProducts.forEach(product => {
        activities.push({
            time: formatTime(product.updatedAt),
            action: `Product "${product.name}" updated`
        });
    });

    return activities.slice(0, 10);
};

export const getSellerRecommendations = async (sellerId: string, lowStockCount: number, totalProducts: number) => {
    const tips: Array<{ message: string }> = [];

    if (lowStockCount > 0) {
        tips.push({
            message: `${lowStockCount} of your products are low on stock. Consider restocking them soon.`
        });
    }

    if (totalProducts < 10) {
        tips.push({
            message: "Add more products to increase your store visibility and sales potential."
        });
    }

    tips.push({
        message: "High-quality product images can increase conversion rates by up to 40%."
    });

    tips.push({
        message: "Responding to customer reviews builds trust and encourages more sales."
    });

    return tips;
};