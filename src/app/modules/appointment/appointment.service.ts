import { randomUUID } from "crypto";
import { StatusCodes } from "http-status-codes";
import { Appointment, Prisma } from "../../../generated/prisma/client";
import { AppointmentStatus, PaymentStatus, Role } from "../../../generated/prisma/enums";
import { envVars } from "../../config/env";
import { stripe } from "../../config/stripe.config";
import AppError from "../../errorHelpers/AppError";
import { IQueryParams } from "../../interfaces/query.interface";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";
import { QueryBuilder } from "../../utils/QueryBuilder";
import {
    IBookAppointmentPayload,
    IChangeAppointmentStatusPayload,
} from "./appointment.interface";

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

const createStripeCheckoutSession = async (params: {
    appointmentId: string;
    paymentId: string;
    doctorName: string;
    amount: number;
    currency: string;
}) => {
    return await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [
            {
                price_data: {
                    currency: params.currency,
                    product_data: {
                        name: `Appointment with Dr. ${params.doctorName}`,
                    },
                    unit_amount: Math.round(params.amount * 100),
                },
                quantity: 1,
            },
        ],
        metadata: {
            appointmentId: params.appointmentId,
            paymentId: params.paymentId,
        },
        payment_intent_data: {
            metadata: {
                appointmentId: params.appointmentId,
                paymentId: params.paymentId,
            },
        },
        success_url: `${envVars.FRONTEND_URL}/dashboard/payment/payment-success?appointment_id=${params.appointmentId}&payment_id=${params.paymentId}`,
        cancel_url: `${envVars.FRONTEND_URL}/dashboard/appointments?error=payment_cancelled`,
    });
};

const createBookedAppointmentInTx = async (
    payload: IBookAppointmentPayload,
    customerId: string
) => {
    const doctorData = await prisma.doctor.findFirst({
        where: {
            id: payload.doctorId,
            isDeleted: false,
        },
    });

    if (!doctorData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor not found");
    }

    const doctorSchedule = await prisma.doctorSchedule.findFirst({
        where: {
            id: payload.doctorScheduleId,
            doctorId: doctorData.id,
        },
    });

    if (!doctorSchedule) {
        throw new AppError(
            StatusCodes.NOT_FOUND,
            "Doctor schedule slot not found for this doctor"
        );
    }

    if (doctorSchedule.startDateTime <= new Date()) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Cannot book an appointment for a past schedule slot"
        );
    }

    if (doctorSchedule.isBooked) {
        throw new AppError(StatusCodes.CONFLICT, "This schedule slot is already booked");
    }

    return await prisma.$transaction(async (tx) => {
        const lockResult = await tx.doctorSchedule.updateMany({
            where: {
                id: doctorSchedule.id,
                doctorId: doctorData.id,
                isBooked: false,
            },
            data: {
                isBooked: true,
            },
        });

        if (lockResult.count === 0) {
            throw new AppError(StatusCodes.CONFLICT, "This schedule slot is already booked");
        }

        const appointmentData = await tx.appointment.create({
            data: {
                customerId,
                doctorId: doctorData.id,
                doctorScheduleId: doctorSchedule.id,
                appointmentFee: doctorData.appointmentFee,
                symptoms: payload.symptoms ?? null,
                videoCallingId: randomUUID(),
            },
            include: {
                doctor: true,
                doctorSchedule: true,
            },
        });

        const paymentData = await tx.appointmentPayment.create({
            data: {
                appointmentId: appointmentData.id,
                amount: doctorData.appointmentFee,
                currency: "usd",
                transactionId: randomUUID(),
            },
        });

        return {
            doctorData,
            appointmentData,
            paymentData,
        };
    });
};

// Pay Now Book Appointment
const bookAppointment = async (payload: IBookAppointmentPayload, user: IRequestUser) => {
    const customerData = await getCustomerByUser(user);

    const { doctorData, appointmentData, paymentData } = await createBookedAppointmentInTx(
        payload,
        customerData.id
    );

    try {
        const session = await createStripeCheckoutSession({
            appointmentId: appointmentData.id,
            paymentId: paymentData.id,
            doctorName: doctorData.name,
            amount: doctorData.appointmentFee,
            currency: paymentData.currency,
        });

        const updatedPayment = await prisma.appointmentPayment.update({
            where: { id: paymentData.id },
            data: { stripeSessionId: session.id },
        });

        return {
            appointment: appointmentData,
            payment: updatedPayment,
            paymentUrl: session.url,
        };
    } catch (error) {
        // Roll back booked slot and unpaid appointment if Stripe session creation fails
        await prisma.$transaction(async (tx) => {
            await tx.doctorSchedule.update({
                where: { id: appointmentData.doctorScheduleId },
                data: { isBooked: false },
            });
            await tx.appointment.delete({
                where: { id: appointmentData.id },
            });
        });
        throw error;
    }
};

const bookAppointmentWithPayLater = async (
    payload: IBookAppointmentPayload,
    user: IRequestUser
) => {
    const customerData = await getCustomerByUser(user);

    const { appointmentData, paymentData } = await createBookedAppointmentInTx(
        payload,
        customerData.id
    );

    return {
        appointment: appointmentData,
        payment: paymentData,
    };
};

const getMyAppointments = async (user: IRequestUser) => {
    if (user.role === Role.CUSTOMER) {
        const customerData = await getCustomerByUser(user);
        return await prisma.appointment.findMany({
            where: {
                customerId: customerData.id,
            },
            include: {
                doctor: true,
                doctorSchedule: true,
                appointmentPayment: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
    }

    if (user.role === Role.DOCTOR) {
        const doctorData = await getDoctorByUser(user);
        return await prisma.appointment.findMany({
            where: {
                doctorId: doctorData.id,
            },
            include: {
                customer: true,
                doctorSchedule: true,
                appointmentPayment: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
    }

    throw new AppError(StatusCodes.FORBIDDEN, "Invalid role for viewing personal appointments");
};

const changeAppointmentStatus = async (
    appointmentId: string,
    payload: IChangeAppointmentStatusPayload,
    user: IRequestUser
) => {
    const appointmentData = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
            doctor: true,
            customer: true,
        },
    });

    if (!appointmentData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Appointment not found");
    }

    if (
        appointmentData.status === AppointmentStatus.COMPLETED ||
        appointmentData.status === AppointmentStatus.CANCELED
    ) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            `Cannot change status of an appointment that is already ${appointmentData.status.toLowerCase()}`
        );
    }

    if (user.role === Role.CUSTOMER) {
        if (appointmentData.customer.userId !== user.userId) {
            throw new AppError(StatusCodes.FORBIDDEN, "This is not your appointment");
        }
        if (
            appointmentData.status !== AppointmentStatus.SCHEDULED ||
            payload.status !== AppointmentStatus.CANCELED
        ) {
            throw new AppError(
                StatusCodes.BAD_REQUEST,
                "Customers can only cancel scheduled appointments"
            );
        }
    } else if (user.role === Role.DOCTOR) {
        if (appointmentData.doctor.userId !== user.userId) {
            throw new AppError(StatusCodes.FORBIDDEN, "This is not your appointment");
        }

        const isValidDoctorTransition =
            (appointmentData.status === AppointmentStatus.SCHEDULED &&
                (payload.status === AppointmentStatus.IN_PROGRESS ||
                    payload.status === AppointmentStatus.CANCELED)) ||
            (appointmentData.status === AppointmentStatus.IN_PROGRESS &&
                payload.status === AppointmentStatus.COMPLETED);

        if (!isValidDoctorTransition) {
            throw new AppError(
                StatusCodes.BAD_REQUEST,
                `Invalid status transition from ${appointmentData.status} to ${payload.status}`
            );
        }
    }

    return await prisma.$transaction(async (tx) => {
        const updateData: Prisma.AppointmentUpdateInput = {
            status: payload.status,
        };

        if (payload.status === AppointmentStatus.IN_PROGRESS && !appointmentData.callStartedAt) {
            updateData.callStartedAt = new Date();
        }

        if (payload.status === AppointmentStatus.COMPLETED && !appointmentData.callEndedAt) {
            updateData.callEndedAt = new Date();
        }

        if (payload.status === AppointmentStatus.CANCELED) {
            updateData.cancelledBy = user.userId;
            if (payload.cancellationReason !== undefined) {
                updateData.cancellationReason = payload.cancellationReason;
            }

            await tx.doctorSchedule.update({
                where: { id: appointmentData.doctorScheduleId },
                data: { isBooked: false },
            });
        }

        return await tx.appointment.update({
            where: { id: appointmentId },
            data: updateData,
            include: {
                doctor: true,
                customer: true,
                doctorSchedule: true,
                appointmentPayment: true,
            },
        });
    });
};

const getMySingleAppointment = async (appointmentId: string, user: IRequestUser) => {
    let appointment = null;

    if (user.role === Role.CUSTOMER) {
        const customerData = await getCustomerByUser(user);
        appointment = await prisma.appointment.findFirst({
            where: {
                id: appointmentId,
                customerId: customerData.id,
            },
            include: {
                doctor: true,
                doctorSchedule: true,
                appointmentPayment: true,
            },
        });
    } else if (user.role === Role.DOCTOR) {
        const doctorData = await getDoctorByUser(user);
        appointment = await prisma.appointment.findFirst({
            where: {
                id: appointmentId,
                doctorId: doctorData.id,
            },
            include: {
                customer: true,
                doctorSchedule: true,
                appointmentPayment: true,
            },
        });
    }

    if (!appointment) {
        throw new AppError(StatusCodes.NOT_FOUND, "Appointment not found");
    }

    return appointment;
};

const getAllAppointments = async (query: IQueryParams) => {
    const queryBuilder = new QueryBuilder<
        Appointment,
        Prisma.AppointmentWhereInput,
        Prisma.AppointmentInclude
    >(prisma.appointment, query, {
        searchableFields: ["doctor.name", "customer.name", "customer.email"],
        filterableFields: ["status", "paymentStatus", "doctorId", "customerId"],
    });

    return await queryBuilder
        .search()
        .filter()
        .paginate()
        .include({
            doctor: true,
            customer: true,
            doctorSchedule: true,
            appointmentPayment: true,
        })
        .sort()
        .execute();
};

const initiatePayment = async (appointmentId: string, user: IRequestUser) => {
    const customerData = await getCustomerByUser(user);

    const appointmentData = await prisma.appointment.findFirst({
        where: {
            id: appointmentId,
            customerId: customerData.id,
        },
        include: {
            doctor: true,
            appointmentPayment: true,
        },
    });

    if (!appointmentData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Appointment not found");
    }

    if (!appointmentData.appointmentPayment) {
        throw new AppError(StatusCodes.NOT_FOUND, "Payment data not found for this appointment");
    }

    if (appointmentData.appointmentPayment.status === PaymentStatus.PAID) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Payment already completed for this appointment"
        );
    }

    if (appointmentData.status === AppointmentStatus.CANCELED) {
        throw new AppError(StatusCodes.BAD_REQUEST, "Appointment is canceled");
    }

    const session = await createStripeCheckoutSession({
        appointmentId: appointmentData.id,
        paymentId: appointmentData.appointmentPayment.id,
        doctorName: appointmentData.doctor.name,
        amount: appointmentData.appointmentFee,
        currency: appointmentData.appointmentPayment.currency,
    });

    await prisma.appointmentPayment.update({
        where: { id: appointmentData.appointmentPayment.id },
        data: { stripeSessionId: session.id },
    });

    return {
        paymentUrl: session.url,
    };
};

const cancelUnpaidAppointments = async () => {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

    const unpaidAppointments = await prisma.appointment.findMany({
        where: {
            status: AppointmentStatus.SCHEDULED,
            createdAt: {
                lte: thirtyMinutesAgo,
            },
            paymentStatus: PaymentStatus.UNPAID,
        },
        select: {
            id: true,
            doctorScheduleId: true,
        },
    });

    if (unpaidAppointments.length === 0) {
        return;
    }

    const appointmentIds = unpaidAppointments.map((appointment) => appointment.id);
    const scheduleIds = unpaidAppointments.map((appointment) => appointment.doctorScheduleId);

    await prisma.$transaction(async (tx) => {
        await tx.appointment.updateMany({
            where: {
                id: { in: appointmentIds },
            },
            data: {
                status: AppointmentStatus.CANCELED,
                cancellationReason: "Automatically canceled due to unpaid timeout",
            },
        });

        await tx.appointmentPayment.updateMany({
            where: {
                appointmentId: { in: appointmentIds },
                status: PaymentStatus.UNPAID,
            },
            data: {
                status: PaymentStatus.FAILED,
            },
        });

        await tx.doctorSchedule.updateMany({
            where: {
                id: { in: scheduleIds },
            },
            data: {
                isBooked: false,
            },
        });
    });
};

export const AppointmentService = {
    bookAppointment,
    getMyAppointments,
    changeAppointmentStatus,
    getMySingleAppointment,
    getAllAppointments,
    bookAppointmentWithPayLater,
    initiatePayment,
    cancelUnpaidAppointments,
};
