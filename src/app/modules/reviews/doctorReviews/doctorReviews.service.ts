import { StatusCodes } from "http-status-codes";
import { Prisma } from "../../../../generated/prisma/client";
import {
    AppointmentStatus,
    PaymentStatus,
    ReviewStatus,
    Role,
} from "../../../../generated/prisma/enums";
import AppError from "../../../errorHelpers/AppError";
import { IRequestUser } from "../../../interfaces/requestUser.interface";
import { prisma } from "../../../lib/prisma";
import {
    ICreateDoctorReviewPayload,
    IUpdateDoctorReviewPayload,
} from "./doctorReviews.interface";

const getCustomerByUser = async (user: IRequestUser) => {
    const customer = await prisma.customer.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!customer) {
        throw new AppError(StatusCodes.NOT_FOUND, "Customer profile not found");
    }

    return customer;
};

const getDoctorByUser = async (user: IRequestUser) => {
    const doctor = await prisma.doctor.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!doctor) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor profile not found");
    }

    return doctor;
};

const syncDoctorRatingStats = async (tx: Prisma.TransactionClient, doctorId: string) => {
    const stats = await tx.doctorReviews.aggregate({
        where: {
            doctorId,
            status: ReviewStatus.APPROVED,
        },
        _avg: {
            rating: true,
        },
        _count: {
            rating: true,
        },
    });

    await tx.doctor.update({
        where: {
            id: doctorId,
        },
        data: {
            averageRating: stats._avg.rating ?? 0,
            totalReviews: stats._count.rating,
        },
    });
};

const giveDoctorReview = async (user: IRequestUser, payload: ICreateDoctorReviewPayload) => {
    const customerData = await getCustomerByUser(user);

    const appointmentData = await prisma.appointment.findUnique({
        where: {
            id: payload.appointmentId,
        },
    });

    if (!appointmentData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Appointment not found");
    }

    if (appointmentData.customerId !== customerData.id) {
        throw new AppError(StatusCodes.FORBIDDEN, "You can only review your own appointments");
    }

    if (appointmentData.status === AppointmentStatus.CANCELED) {
        throw new AppError(StatusCodes.BAD_REQUEST, "Cannot review a canceled appointment");
    }

    if (appointmentData.paymentStatus !== PaymentStatus.PAID) {
        throw new AppError(StatusCodes.BAD_REQUEST, "You can only review after payment is done");
    }

    const isReviewed = await prisma.doctorReviews.findUnique({
        where: {
            appointmentId: payload.appointmentId,
        },
    });

    if (isReviewed) {
        throw new AppError(
            StatusCodes.CONFLICT,
            "You have already reviewed this appointment. You can update your review instead."
        );
    }

    return await prisma.$transaction(async (tx) => {
        const review = await tx.doctorReviews.create({
            data: {
                appointmentId: appointmentData.id,
                customerId: appointmentData.customerId,
                doctorId: appointmentData.doctorId,
                rating: payload.rating,
                ...(payload.comment !== undefined ? { comment: payload.comment } : {}),
            },
            include: {
                doctor: true,
                customer: true,
                appointment: true,
            },
        });

        await syncDoctorRatingStats(tx, appointmentData.doctorId);

        return review;
    });
};

const getAllDoctorReviews = async () => {
    return await prisma.doctorReviews.findMany({
        where: {
            status: ReviewStatus.APPROVED,
        },
        include: {
            doctor: true,
            customer: true,
            appointment: true,
        },
        orderBy: {
            createdAt: "desc",
        },
    });
};

const myDoctorReviews = async (user: IRequestUser) => {
    if (user.role === Role.DOCTOR) {
        const doctorData = await getDoctorByUser(user);
        return await prisma.doctorReviews.findMany({
            where: {
                doctorId: doctorData.id,
            },
            include: {
                customer: true,
                appointment: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
    }

    if (user.role === Role.CUSTOMER) {
        const customerData = await getCustomerByUser(user);
        return await prisma.doctorReviews.findMany({
            where: {
                customerId: customerData.id,
            },
            include: {
                doctor: true,
                appointment: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
    }

    throw new AppError(StatusCodes.FORBIDDEN, "Only customers and doctors can view their reviews");
};

const updateDoctorReview = async (
    user: IRequestUser,
    reviewId: string,
    payload: IUpdateDoctorReviewPayload
) => {
    const customerData = await getCustomerByUser(user);

    const reviewData = await prisma.doctorReviews.findUnique({
        where: {
            id: reviewId,
        },
    });

    if (!reviewData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Review not found");
    }

    if (customerData.id !== reviewData.customerId) {
        throw new AppError(StatusCodes.FORBIDDEN, "This is not your review!");
    }

    const updateData: Prisma.DoctorReviewsUpdateInput = {};
    if (payload.rating !== undefined) {
        updateData.rating = payload.rating;
    }
    if (payload.comment !== undefined) {
        updateData.comment = payload.comment;
    }

    return await prisma.$transaction(async (tx) => {
        const updatedReview = await tx.doctorReviews.update({
            where: {
                id: reviewId,
            },
            data: updateData,
        });

        await syncDoctorRatingStats(tx, updatedReview.doctorId);

        return updatedReview;
    });
};

const deleteDoctorReview = async (user: IRequestUser, reviewId: string) => {
    const customerData = await getCustomerByUser(user);

    const reviewData = await prisma.doctorReviews.findUnique({
        where: {
            id: reviewId,
        },
    });

    if (!reviewData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Review not found");
    }

    if (customerData.id !== reviewData.customerId) {
        throw new AppError(StatusCodes.FORBIDDEN, "This is not your review!");
    }

    return await prisma.$transaction(async (tx) => {
        const deletedReview = await tx.doctorReviews.delete({
            where: {
                id: reviewId,
            },
        });

        await syncDoctorRatingStats(tx, deletedReview.doctorId);

        return deletedReview;
    });
};

export const DoctorReviewService = {
    giveDoctorReview,
    getAllDoctorReviews,
    myDoctorReviews,
    updateDoctorReview,
    deleteDoctorReview,
};
