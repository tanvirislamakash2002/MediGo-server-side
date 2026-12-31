import { StatusCodes } from "http-status-codes";
import { OrderStatus, PaymentStatus, Role } from "../../../generated/prisma/enums";
import AppError from "../../errorHelpers/AppError";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";

interface IMonthlyCount {
    month: Date;
    count: number;
}

const getDashboardStatsData = async (user: IRequestUser) => {
    switch (user.role) {
        case Role.SUPER_ADMIN:
            return await getSuperAdminStatsData();
        case Role.ADMIN:
            return await getAdminStatsData();
        case Role.DOCTOR:
            return await getDoctorStatsData(user);
        case Role.SELLER:
            return await getSellerStatsData(user);
        case Role.CUSTOMER:
            return await getCustomerStatsData(user);
        default:
            throw new AppError(StatusCodes.BAD_REQUEST, "Invalid user role");
    }
};

const getPlatformStats = async () => {
    const [
        appointmentCount,
        orderCount,
        doctorCount,
        sellerCount,
        customerCount,
        medicineCount,
        adminCount,
        userCount,
        appointmentPaymentCount,
        orderPaymentCount,
        appointmentRevenueResult,
        orderRevenueResult,
        pieChartData,
        barChartData,
    ] = await Promise.all([
        prisma.appointment.count(),
        prisma.order.count(),
        prisma.doctor.count({ where: { isDeleted: false } }),
        prisma.seller.count(),
        prisma.customer.count({ where: { isDeleted: false } }),
        prisma.medicine.count(),
        prisma.admin.count({ where: { isDeleted: false } }),
        prisma.user.count({ where: { isDeleted: false } }),
        prisma.appointmentPayment.count(),
        prisma.orderPayment.count(),
        prisma.appointmentPayment.aggregate({
            _sum: { amount: true },
            where: { status: PaymentStatus.PAID },
        }),
        prisma.orderPayment.aggregate({
            _sum: { amount: true },
            where: { status: PaymentStatus.PAID },
        }),
        getPieChartData(),
        getBarChartData(),
    ]);

    const appointmentRevenue = appointmentRevenueResult._sum.amount || 0;
    const orderRevenue = orderRevenueResult._sum.amount || 0;

    return {
        appointmentCount,
        orderCount,
        doctorCount,
        sellerCount,
        customerCount,
        medicineCount,
        adminCount,
        userCount,
        appointmentPaymentCount,
        orderPaymentCount,
        paymentCount: appointmentPaymentCount + orderPaymentCount,
        appointmentRevenue,
        orderRevenue,
        totalRevenue: appointmentRevenue + orderRevenue,
        pieChartData,
        barChartData,
    };
};

const getSuperAdminStatsData = async () => {
    const [superAdminCount, platformStats] = await Promise.all([
        prisma.admin.count({
            where: {
                isDeleted: false,
                user: {
                    role: Role.SUPER_ADMIN,
                },
            },
        }),
        getPlatformStats(),
    ]);

    return {
        ...platformStats,
        superAdminCount,
    };
};

const getAdminStatsData = async () => {
    return await getPlatformStats();
};

const getDoctorStatsData = async (user: IRequestUser) => {
    const doctorData = await prisma.doctor.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!doctorData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor profile not found");
    }

    const [
        reviewCount,
        customerGroups,
        appointmentCount,
        totalRevenueResult,
        appointmentStatusDistribution,
    ] = await Promise.all([
        prisma.doctorReviews.count({
            where: { doctorId: doctorData.id },
        }),
        prisma.appointment.groupBy({
            by: ["customerId"],
            _count: { id: true },
            where: { doctorId: doctorData.id },
        }),
        prisma.appointment.count({
            where: { doctorId: doctorData.id },
        }),
        prisma.appointmentPayment.aggregate({
            _sum: { amount: true },
            where: {
                appointment: { doctorId: doctorData.id },
                status: PaymentStatus.PAID,
            },
        }),
        prisma.appointment.groupBy({
            by: ["status"],
            _count: { id: true },
            where: { doctorId: doctorData.id },
        }),
    ]);

    const formattedAppointmentStatusDistribution = appointmentStatusDistribution.map(
        ({ _count, status }) => ({
            status,
            count: _count.id,
        })
    );

    return {
        reviewCount,
        customerCount: customerGroups.length,
        appointmentCount,
        totalRevenue: totalRevenueResult._sum.amount || 0,
        appointmentStatusDistribution: formattedAppointmentStatusDistribution,
    };
};

const getSellerStatsData = async (user: IRequestUser) => {
    const sellerData = await prisma.seller.findUnique({
        where: {
            userId: user.userId,
        },
    });

    if (!sellerData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Seller profile not found");
    }

    const [
        medicineCount,
        lowStockMedicineCount,
        orderItemCount,
        orderGroups,
        reviewCount,
        paidOrderItems,
        orderStatusDistribution,
        barChartData,
    ] = await Promise.all([
        prisma.medicine.count({
            where: { sellerId: user.userId },
        }),
        prisma.medicine.count({
            where: {
                sellerId: user.userId,
                stock: { lte: 10 },
            },
        }),
        prisma.orderItem.count({
            where: { sellerId: user.userId },
        }),
        prisma.orderItem.groupBy({
            by: ["orderId"],
            _count: { id: true },
            where: { sellerId: user.userId },
        }),
        prisma.medicineReviews.count({
            where: {
                medicine: {
                    sellerId: user.userId,
                },
            },
        }),
        prisma.orderItem.findMany({
            where: {
                sellerId: user.userId,
                status: { not: OrderStatus.CANCELLED },
                order: {
                    paymentStatus: PaymentStatus.PAID,
                },
            },
            select: {
                price: true,
                quantity: true,
            },
        }),
        prisma.orderItem.groupBy({
            by: ["status"],
            _count: { id: true },
            where: { sellerId: user.userId },
        }),
        prisma.$queryRaw<IMonthlyCount[]>`
            SELECT DATE_TRUNC('month', "createdAt") AS month,
            CAST(COUNT(*) AS INTEGER) AS count
            FROM "order_items"
            WHERE "sellerId" = ${user.userId}
            GROUP BY month
            ORDER BY month ASC;
        `,
    ]);

    const totalRevenue = paidOrderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const formattedOrderStatusDistribution = orderStatusDistribution.map(
        ({ _count, status }) => ({
            status,
            count: _count.id,
        })
    );

    return {
        medicineCount,
        lowStockMedicineCount,
        orderItemCount,
        orderCount: orderGroups.length,
        reviewCount,
        totalRevenue,
        orderStatusDistribution: formattedOrderStatusDistribution,
        barChartData,
    };
};

const getCustomerStatsData = async (user: IRequestUser) => {
    const customerData = await prisma.customer.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!customerData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Customer profile not found");
    }

    const [
        appointmentCount,
        orderCount,
        doctorReviewCount,
        medicineReviewCount,
        appointmentStatusDistribution,
    ] = await Promise.all([
        prisma.appointment.count({
            where: { customerId: customerData.id },
        }),
        prisma.order.count({
            where: { customerId: user.userId },
        }),
        prisma.doctorReviews.count({
            where: { customerId: customerData.id },
        }),
        prisma.medicineReviews.count({
            where: { customerId: user.userId },
        }),
        prisma.appointment.groupBy({
            by: ["status"],
            _count: { id: true },
            where: { customerId: customerData.id },
        }),
    ]);

    const formattedAppointmentStatusDistribution = appointmentStatusDistribution.map(
        ({ _count, status }) => ({
            status,
            count: _count.id,
        })
    );

    return {
        appointmentCount,
        orderCount,
        doctorReviewCount,
        medicineReviewCount,
        reviewCount: doctorReviewCount + medicineReviewCount,
        appointmentStatusDistribution: formattedAppointmentStatusDistribution,
    };
};

const getPieChartData = async () => {
    const appointmentStatusDistribution = await prisma.appointment.groupBy({
        by: ["status"],
        _count: { id: true },
    });

    return appointmentStatusDistribution.map(({ _count, status }) => ({
        status,
        count: _count.id,
    }));
};

const getBarChartData = async () => {
    const appointmentCountByMonth = await prisma.$queryRaw<IMonthlyCount[]>`
        SELECT DATE_TRUNC('month', "createdAt") AS month,
        CAST(COUNT(*) AS INTEGER) AS count
        FROM "appointments"
        GROUP BY month
        ORDER BY month ASC;
    `;

    return appointmentCountByMonth;
};

export const StatsService = {
    getDashboardStatsData,
};
