import { prisma } from "../../../lib/prisma";
import { calculateChange, getDateRange } from "../dashboard.utils";
import * as helpers from "./sellerDashboard.helpers";

const getSellerMetrics = async (sellerId: string, startDate: Date) => {
    const daysDiff = Math.ceil((new Date().getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const previousStartDate = new Date(startDate);
    previousStartDate.setDate(previousStartDate.getDate() - daysDiff);
    
    // Get seller's products
    const sellerProducts = await prisma.medicine.findMany({
        where: { sellerId },
        select: { id: true }
    });
    
    const productIds = sellerProducts.map(p => p.id);
    
    // Get seller's orders (orders containing seller's products)
    const sellerOrders = await prisma.orderItem.findMany({
        where: {
            medicineId: { in: productIds }
        },
        include: {
            order: true
        }
    });
    
    // Get orders within date range
    const ordersInRange = sellerOrders.filter(oi => oi.order.createdAt >= startDate);
    const previousOrders = sellerOrders.filter(oi => oi.order.createdAt < startDate && oi.order.createdAt >= previousStartDate);
    
    const totalSales = ordersInRange.reduce((sum, oi) => sum + (oi.price * oi.quantity), 0);
    const previousTotalSales = previousOrders.reduce((sum, oi) => sum + (oi.price * oi.quantity), 0);
    
    const totalOrdersCount = new Set(ordersInRange.map(oi => oi.orderId)).size;
    const previousTotalOrdersCount = new Set(previousOrders.map(oi => oi.orderId)).size;
    
    const totalProductsCount = sellerProducts.length;
    const previousTotalProductsCount = await prisma.medicine.count({
        where: {
            sellerId,
            createdAt: { lt: startDate }
        }
    });
    
    const lowStockItems = await prisma.medicine.count({
        where: {
            sellerId,
            stock: { lt: 10 }
        }
    });
    
    const previousLowStockItems = await prisma.medicine.count({
        where: {
            sellerId,
            stock: { lt: 10 },
            createdAt: { lt: startDate }
        }
    });
    
    const averageOrderValue = totalOrdersCount > 0 ? totalSales / totalOrdersCount : 0;
    const previousAverageOrderValue = previousTotalOrdersCount > 0 ? previousTotalSales / previousTotalOrdersCount : 0;
    
    return {
        totalSales: { value: totalSales, change: calculateChange(totalSales, previousTotalSales) },
        totalOrders: { value: totalOrdersCount, change: calculateChange(totalOrdersCount, previousTotalOrdersCount) },
        totalProducts: { value: totalProductsCount, change: calculateChange(totalProductsCount, previousTotalProductsCount) },
        lowStockItems: { value: lowStockItems, change: calculateChange(lowStockItems, previousLowStockItems) },
        averageOrderValue: { value: averageOrderValue, change: calculateChange(averageOrderValue, previousAverageOrderValue) },
        averageRating: { value: 4.5, change: 0 }
    };
};

export const getSellerDashboardStats = async (sellerId: string, range: string = "week") => {
    const { startDate, endDate } = getDateRange(range);
    
    // First, get metrics to have values for recommendations
    const metrics = await getSellerMetrics(sellerId, startDate);
    
    // Then, run all other independent queries in parallel
    const [salesData, recentOrders, lowStockProducts, topProducts, recentReviews, inventorySummary, categorySales, storePerformance, recentActivities] = await Promise.all([
        helpers.getSellerSalesData(sellerId, startDate, endDate),
        helpers.getSellerRecentOrders(sellerId),
        prisma.medicine.findMany({
            where: {
                sellerId,
                stock: { lt: 10 }
            },
            orderBy: { stock: "asc" },
            take: 10
        }),
        helpers.getSellerTopProducts(sellerId),
        Promise.resolve([]), // recentReviews
        helpers.getSellerInventorySummary(sellerId),
        helpers.getSellerCategorySales(sellerId),
        Promise.resolve({
            averageRating: 4.5,
            totalReviews: 128,
            totalViews: 12345,
            conversionRate: 3.2,
            repeatCustomers: 45,
            averageResponseTime: "2.4 hours"
        }),
        helpers.getSellerRecentActivities(sellerId)
    ]);
    
    // Now calculate recommendations using the resolved metrics
    const recommendations = await helpers.getSellerRecommendations(
        sellerId, 
        metrics.lowStockItems.value, 
        metrics.totalProducts.value
    );
    
    return {
        success: true,
        data: {
            metrics,
            salesData,
            recentOrders,
            lowStockProducts,
            topProducts,
            recentReviews,
            inventorySummary,
            categorySales,
            storePerformance,
            recentActivities,
            recommendations
        }
    };
};