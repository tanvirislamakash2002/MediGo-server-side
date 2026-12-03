export interface Metric {
    value: number;
    change: number;
}

export interface AdminDashboardMetrics {
    totalUsers: Metric;
    totalOrders: Metric;
    totalRevenue: Metric;
    pendingOrders: Metric;
    lowStockItems: Metric;
    totalProducts: Metric;
}

export interface SellerDashboardMetrics {
    totalSales: Metric;
    totalOrders: Metric;
    totalProducts: Metric;
    lowStockItems: Metric;
    averageOrderValue: Metric;
    averageRating: Metric;
}

export interface Alert {
    type: "critical" | "warning" | "info" | "success";
    message: string;
}

export interface RevenueDataPoint {
    date: string;
    revenue: number;
}

export interface SalesDataPoint {
    date: string;
    revenue: number;
    orders: number;
}

export interface OrderStatusDistribution {
    name: string;
    value: number;
    color: string;
}

export interface RecentOrder {
    id: string;
    customerName: string;
    totalAmount: number;
    status: string;
    createdAt: Date;
}

export interface RecentUser {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: Date;
}

export interface PlatformStats {
    totalProducts: number;
    totalCategories: number;
    totalSellers: number;
    totalCustomers: number;
    averageOrderValue: number;
    conversionRate: number;
    activeSessions: number;
}

export interface TopProduct {
    name: string;
    sold: number;
    revenue: number;
}

export interface TopSeller {
    name: string;
    products: number;
    orders: number;
    revenue: number;
    rating: number;
}

export interface SystemHealth {
    api: "operational";
    database: "connected";
    storage: { used: number; total: number };
    cache: "active";
    backgroundJobs: "running";
    lastBackup: string;
}