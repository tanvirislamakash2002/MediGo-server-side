import { prisma } from "../../../lib/prisma";
import { calculateChange, getDateRange } from "../dashboard.utils";
import * as helpers from "./adminDashboard.helpers";

const getMetrics = async (startDate: Date) => {
    const daysDiff = Math.ceil((new Date().getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const previousStartDate = new Date(startDate);
    previousStartDate.setDate(previousStartDate.getDate() - daysDiff);
    
    const [totalUsers, previousTotalUsers] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { createdAt: { lt: startDate } } })
    ]);
    
    const [totalOrders, previousTotalOrders] = await Promise.all([
        prisma.order.count(),
        prisma.order.count({ where: { createdAt: { lt: startDate } } })
    ]);
    
    const [pendingOrders, previousPendingOrders] = await Promise.all([
        prisma.order.count({
            where: {
                orderItems: {
                    some: { status: "PLACED" }
                }
            }
        }),
        prisma.order.count({
            where: {
                createdAt: { lt: startDate },
                orderItems: {
                    some: { status: "PLACED" }
                }
            }
        })
    ]);
    
    const [totalRevenue, previousTotalRevenue] = await Promise.all([
        prisma.order.aggregate({ _sum: { totalAmount: true } }),
        prisma.order.aggregate({
            where: { createdAt: { lt: startDate } },
            _sum: { totalAmount: true }
        })
    ]);
    
    const [lowStockItems, previousLowStockItems] = await Promise.all([
        prisma.medicine.count({ where: { stock: { lt: 10 } } }),
        prisma.medicine.count({
            where: {
                stock: { lt: 10 },
                createdAt: { lt: startDate }
            }
        })
    ]);
    
    const [totalProducts, previousTotalProducts] = await Promise.all([
        prisma.medicine.count(),
        prisma.medicine.count({ where: { createdAt: { lt: startDate } } })
    ]);
    
    return {
        totalUsers: { value: totalUsers, change: calculateChange(totalUsers, previousTotalUsers) },
        totalOrders: { value: totalOrders, change: calculateChange(totalOrders, previousTotalOrders) },
        totalRevenue: {
            value: totalRevenue._sum.totalAmount || 0,
            change: calculateChange(
                totalRevenue._sum.totalAmount || 0,
                previousTotalRevenue._sum.totalAmount || 0
            )
        },
        pendingOrders: { value: pendingOrders, change: calculateChange(pendingOrders, previousPendingOrders) },
        lowStockItems: { value: lowStockItems, change: calculateChange(lowStockItems, previousLowStockItems) },
        totalProducts: { value: totalProducts, change: calculateChange(totalProducts, previousTotalProducts) }
    };
};

export const getAdminDashboardStats = async (range: string = "week") => {
    const { startDate, endDate } = getDateRange(range);
    
    const [metrics, revenueData, orderStatusData, recentOrders, recentUsers, alerts, platformStats, topProducts, topSellers, recentActivities, systemHealth] = await Promise.all([
        getMetrics(startDate),
        helpers.getRevenueData(startDate, endDate),
        helpers.getOrderStatusDistribution(),
        helpers.getRecentOrders(),
        helpers.getRecentUsers(),
        helpers.getAlerts(),
        helpers.getPlatformStats(await prisma.order.count()),
        helpers.getTopProducts(),
        helpers.getTopSellers(),
        helpers.getRecentActivities(),
        helpers.getSystemHealth()
    ]);
    
    return {
        success: true,
        data: {
            metrics,
            revenueData,
            orderStatusData,
            recentOrders,
            recentUsers,
            alerts,
            platformStats,
            topProducts,
            topSellers,
            recentActivities,
            systemHealth
        }
    };
};