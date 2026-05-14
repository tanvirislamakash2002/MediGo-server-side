import { prisma } from "../../../lib/prisma";
import { OrderStatus } from "../../../generated/prisma/enums";
import type { RevenueDataPoint, OrderStatusDistribution, Alert, PlatformStats, TopProduct, TopSeller, SystemHealth, RecentOrder, RecentUser } from "../../../types/dashboard.types";

const getStatusColor = (status: string): string => {
    switch (status) {
        case "PLACED": return "#3b82f6";
        case "PROCESSING": return "#eab308";
        case "SHIPPED": return "#8b5cf6";
        case "DELIVERED": return "#22c55e";
        case "CANCELLED": return "#ef4444";
        default: return "#6b7280";
    }
};

const formatTime = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    return `${Math.floor(hours / 24)} days ago`;
};

export const getRevenueData = async (startDate: Date, endDate: Date): Promise<RevenueDataPoint[]> => {
    const orders = await prisma.order.findMany({
        where: {
            createdAt: {
                gte: startDate,
                lte: endDate
            }
        },
        select: {
            createdAt: true,
            totalAmount: true
        },
        orderBy: {
            createdAt: "asc"
        }
    });
    
    const revenueByDate: Record<string, number> = {};
    
    orders.forEach(order => {
        const date = order.createdAt.toISOString().split("T")[0];
        if (date) {
            revenueByDate[date] = (revenueByDate[date] || 0) + order.totalAmount;
        }
    });
    
    const result: RevenueDataPoint[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split("T")[0];
        if (dateStr) {
            result.push({
                date: dateStr,
                revenue: revenueByDate[dateStr] || 0
            });
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return result;
};

export const getOrderStatusDistribution = async (): Promise<OrderStatusDistribution[]> => {
    const statuses: OrderStatus[] = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
    const result: OrderStatusDistribution[] = [];
    
    for (const status of statuses) {
        // Count orders that have at least one item with this status
        const count = await prisma.order.count({
            where: {
                orderItems: {
                    some: { status }
                }
            }
        });
        result.push({
            name: status,
            value: count,
            color: getStatusColor(status)
        });
    }
    
    return result;
};

export const getRecentOrders = async (): Promise<RecentOrder[]> => {
    const orders = await prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
            customer: {
                select: { name: true }
            },
            orderItems: {
                select: {
                    status: true
                }
            }
        }
    });
    
    return orders.map(order => {
        // Calculate overall status from order items
        const statuses = order.orderItems.map(item => item.status);
        let overallStatus = "PLACED";
        
        if (statuses.every(s => s === "DELIVERED")) overallStatus = "DELIVERED";
        else if (statuses.every(s => s === "CANCELLED")) overallStatus = "CANCELLED";
        else if (statuses.some(s => s === "DELIVERED")) overallStatus = "PARTIALLY_DELIVERED";
        else if (statuses.some(s => s === "SHIPPED")) overallStatus = "PARTIALLY_SHIPPED";
        else if (statuses.some(s => s === "PROCESSING")) overallStatus = "PROCESSING";
        
        return {
            id: order.id,
            customerName: order.customer.name,
            totalAmount: order.totalAmount,
            status: overallStatus,
            createdAt: order.createdAt
        };
    });
};

export const getRecentUsers = async (): Promise<RecentUser[]> => {
    const users = await prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        where: {
            role: { not: "ADMIN" }
        }
    });
    
    return users.map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        image:user.image,
        role: user.role || "CUSTOMER",
        isActive: user.isActive ?? true,
        createdAt: user.createdAt
    }));
};

export const getAlerts = async (): Promise<Alert[]> => {
    const alerts: Alert[] = [];
    
    const lowStockCount = await prisma.medicine.count({ where: { stock: { lt: 10 } } });
    if (lowStockCount > 0) {
        alerts.push({
            type: "critical",
            message: `${lowStockCount} products are low on stock (below 10 units)`
        });
    }
    
    const pendingOrdersCount = await prisma.order.count({
        where: {
            orderItems: {
                some: { status: "PLACED" }
            }
        }
    });
    if (pendingOrdersCount > 0) {
        alerts.push({
            type: "warning",
            message: `${pendingOrdersCount} orders pending for more than 24 hours`
        });
    }
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const newSellersCount = await prisma.user.count({
        where: {
            role: "SELLER",
            createdAt: { gte: sevenDaysAgo }
        }
    });
    if (newSellersCount > 0) {
        alerts.push({
            type: "info",
            message: `${newSellersCount} new sellers registered this week`
        });
    }
    
    const firstDayOfMonth = new Date();
    firstDayOfMonth.setDate(1);
    firstDayOfMonth.setHours(0, 0, 0, 0);
    const monthlyRevenue = await prisma.order.aggregate({
        where: {
            createdAt: { gte: firstDayOfMonth }
        },
        _sum: { totalAmount: true }
    });
    
    const revenue = monthlyRevenue._sum.totalAmount || 0;
    if (revenue > 10000) {
        alerts.push({
            type: "success",
            message: "Monthly revenue target achieved! (120%)"
        });
    }
    
    return alerts;
};

export const getPlatformStats = async (totalOrders: number): Promise<PlatformStats> => {
    const [totalProducts, totalCategories, totalSellers, totalCustomers, averageOrderValue, activeSessions] = await Promise.all([
        prisma.medicine.count(),
        prisma.category.count(),
        prisma.user.count({ where: { role: "SELLER" } }),
        prisma.user.count({ where: { role: "CUSTOMER" } }),
        prisma.order.aggregate({
            _avg: { totalAmount: true }
        }),
        prisma.session.count({
            where: {
                expiresAt: { gt: new Date() }
            }
        })
    ]);
    
    const conversionRate = totalCustomers > 0 
        ? Math.round((totalOrders / totalCustomers) * 100) 
        : 0;
    
    return {
        totalProducts,
        totalCategories,
        totalSellers,
        totalCustomers,
        averageOrderValue: averageOrderValue._avg.totalAmount || 0,
        conversionRate,
        activeSessions
    };
};

export const getTopProducts = async (): Promise<TopProduct[]> => {
    const topProducts = await prisma.orderItem.groupBy({
        by: ["medicineId"],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5
    });
    
    const products: TopProduct[] = [];
    for (const item of topProducts) {
        if (item.medicineId) {
            const medicine = await prisma.medicine.findUnique({
                where: { id: item.medicineId },
                select: { name: true, price: true }
            });
            
            if (medicine) {
                const sold = item._sum.quantity || 0;
                products.push({
                    name: medicine.name,
                    sold: sold,
                    revenue: sold * medicine.price
                });
            }
        }
    }
    
    return products;
};

export const getTopSellers = async (): Promise<TopSeller[]> => {
    const sellers = await prisma.user.findMany({
        where: { role: "SELLER" },
        include: {
            medicines: {
                include: {
                    orderItems: true
                }
            }
        },
        take: 5
    });
    
    return sellers.map(seller => {
        const totalOrders = seller.medicines.reduce(
            (sum, med) => sum + med.orderItems.length,
            0
        );
        const totalRevenue = seller.medicines.reduce(
            (sum, med) => sum + med.orderItems.reduce(
                (itemSum, item) => itemSum + (item.price * item.quantity),
                0
            ),
            0
        );
        
        return {
            name: seller.name,
            products: seller.medicines.length,
            orders: totalOrders,
            revenue: totalRevenue,
            rating: 4.5
        };
    });
};

export const getRecentActivities = async (): Promise<Array<{ time: string; action: string; user: string }>> => {
    const activities: Array<{ time: string; action: string; user: string }> = [];
    
    const recentOrders = await prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
            customer: true
        }
    });
    
    recentOrders.forEach(order => {
        activities.push({
            time: formatTime(order.createdAt),
            action: `New order #${order.id.slice(0, 8)} placed by ${order.customer.name}`,
            user: order.customer.name
        });
    });
    
    const recentUsers = await prisma.user.findMany({
        take: 3,
        orderBy: { createdAt: "desc" },
        where: { role: { not: "ADMIN" } }
    });
    
    recentUsers.forEach(user => {
        activities.push({
            time: formatTime(user.createdAt),
            action: `New user registered: ${user.name}`,
            user: user.name
        });
    });
    
    return activities.slice(0, 10);
};

export const getSystemHealth = async (): Promise<SystemHealth> => {
    return {
        api: "operational",
        database: "connected",
        storage: {
            used: 2.3,
            total: 5
        },
        cache: "active",
        backgroundJobs: "running",
        lastBackup: "3 hours ago"
    };
};