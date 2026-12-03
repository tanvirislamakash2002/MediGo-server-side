import { getAdminDashboardStats } from "./admin/adminDashboard.service";
import { getSellerDashboardStats } from "./seller/sellerDashboard.service";

const dashboardService = {
    getAdminDashboardStats,
    getSellerDashboardStats
};

export default dashboardService;