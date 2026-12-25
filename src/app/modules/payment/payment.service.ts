import Stripe from "stripe";
import { Prisma } from "../../../generated/prisma/client";
import { AppointmentStatus, PaymentStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";

const handleStripeWebhookEvent = async (event: Stripe.Event) => {
    const existingPayment = await prisma.appointmentPayment.findFirst({
        where: {
            stripeEventId: event.id,
        },
    });

    if (existingPayment) {
        console.log(`Event ${event.id} already processed. Skipping.`);
        return { message: `Event ${event.id} already processed. Skipping` };
    }

    switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            const appointmentId = session.metadata?.appointmentId;
            const paymentId = session.metadata?.paymentId;

            if (!appointmentId || !paymentId) {
                console.error("Missing appointmentId or paymentId in session metadata");
                return { message: "Missing appointmentId or paymentId in session metadata" };
            }

            const appointment = await prisma.appointment.findUnique({
                where: { id: appointmentId },
            });

            if (!appointment) {
                console.error(`Appointment with id ${appointmentId} not found`);
                return { message: `Appointment with id ${appointmentId} not found` };
            }

            const isPaid = session.payment_status === "paid";

            await prisma.$transaction(async (tx) => {
                await tx.appointment.update({
                    where: { id: appointmentId },
                    data: {
                        paymentStatus: isPaid ? PaymentStatus.PAID : PaymentStatus.UNPAID,
                    },
                });

                await tx.appointmentPayment.update({
                    where: { id: paymentId },
                    data: {
                        stripeEventId: event.id,
                        stripeSessionId: session.id,
                        status: isPaid ? PaymentStatus.PAID : PaymentStatus.UNPAID,
                        paidAt: isPaid ? new Date() : null,
                        paymentGatewayData: session as unknown as Prisma.InputJsonValue,
                    },
                });
            });

            console.log(
                `Processed checkout.session.completed for appointment ${appointmentId} and payment ${paymentId}`
            );
            break;
        }

        case "checkout.session.expired": {
            const session = event.data.object as Stripe.Checkout.Session;
            const appointmentId = session.metadata?.appointmentId;
            const paymentId = session.metadata?.paymentId;

            if (appointmentId && paymentId) {
                await prisma.$transaction(async (tx) => {
                    await tx.appointmentPayment.updateMany({
                        where: {
                            id: paymentId,
                            status: PaymentStatus.UNPAID,
                        },
                        data: {
                            stripeEventId: event.id,
                            stripeSessionId: session.id,
                            status: PaymentStatus.FAILED,
                            paymentGatewayData: session as unknown as Prisma.InputJsonValue,
                        },
                    });

                    const appointment = await tx.appointment.findUnique({
                        where: { id: appointmentId },
                    });

                    if (
                        appointment &&
                        appointment.paymentStatus === PaymentStatus.UNPAID &&
                        appointment.status === AppointmentStatus.SCHEDULED
                    ) {
                        await tx.appointment.update({
                            where: { id: appointmentId },
                            data: {
                                paymentStatus: PaymentStatus.FAILED,
                                status: AppointmentStatus.CANCELED,
                                cancellationReason: "Checkout session expired",
                            },
                        });

                        await tx.doctorSchedule.update({
                            where: { id: appointment.doctorScheduleId },
                            data: { isBooked: false },
                        });
                    }
                });
            }

            console.log(`Checkout session ${session.id} expired.`);
            break;
        }

        case "payment_intent.payment_failed": {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            const appointmentId = paymentIntent.metadata?.appointmentId;
            const paymentId = paymentIntent.metadata?.paymentId;

            if (appointmentId && paymentId) {
                await prisma.$transaction(async (tx) => {
                    await tx.appointmentPayment.updateMany({
                        where: {
                            id: paymentId,
                            status: PaymentStatus.UNPAID,
                        },
                        data: {
                            stripeEventId: event.id,
                            status: PaymentStatus.FAILED,
                            paymentGatewayData: paymentIntent as unknown as Prisma.InputJsonValue,
                        },
                    });

                    await tx.appointment.updateMany({
                        where: {
                            id: appointmentId,
                            paymentStatus: PaymentStatus.UNPAID,
                        },
                        data: {
                            paymentStatus: PaymentStatus.FAILED,
                        },
                    });
                });
            }

            console.log(`Payment intent ${paymentIntent.id} failed.`);
            break;
        }

        default:
            console.log(`Unhandled Stripe event type ${event.type}`);
    }

    return { message: `Webhook Event ${event.id} processed successfully` };
};

export const PaymentService = {
    handleStripeWebhookEvent,
};
