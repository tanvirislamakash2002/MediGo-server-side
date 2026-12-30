import Stripe from "stripe";
import { Prisma } from "../../../generated/prisma/client";
import { AppointmentStatus, PaymentStatus } from "../../../generated/prisma/enums";
import { uploadFileToCloudinary } from "../../config/cloudinary.config";
import { envVars } from "../../config/env";
import { prisma } from "../../lib/prisma";
import { sendEmail } from "../../utils/email";
import { PaymentType } from "./payment.interface";
import { generateInvoicePdf, generateOrderInvoicePdf } from "./payment.utils";

const resolvePaymentType = (metadata?: Stripe.Metadata | null): PaymentType | null => {
    if (metadata?.paymentType === "APPOINTMENT" || metadata?.paymentType === "ORDER") {
        return metadata.paymentType;
    }
    if (metadata?.appointmentId) {
        return "APPOINTMENT";
    }
    if (metadata?.orderId) {
        return "ORDER";
    }
    return null;
};

const handleAppointmentCheckoutCompleted = async (
    event: Stripe.Event,
    session: Stripe.Checkout.Session
) => {
    const appointmentId = session.metadata?.appointmentId;
    const paymentId = session.metadata?.paymentId;

    if (!appointmentId || !paymentId) {
        console.error("Missing appointmentId or paymentId in session metadata");
        return { message: "Missing appointmentId or paymentId in session metadata" };
    }

    const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
            customer: true,
            doctor: true,
            doctorSchedule: true,
        },
    });

    if (!appointment) {
        console.error(`Appointment with id ${appointmentId} not found`);
        return { message: `Appointment with id ${appointmentId} not found` };
    }

    const isPaid = session.payment_status === "paid";
    const paidAt = isPaid ? new Date() : null;

    const updatedPayment = await prisma.$transaction(async (tx) => {
        await tx.appointment.update({
            where: { id: appointmentId },
            data: {
                paymentStatus: isPaid ? PaymentStatus.PAID : PaymentStatus.UNPAID,
            },
        });

        return await tx.appointmentPayment.update({
            where: { id: paymentId },
            data: {
                stripeEventId: event.id,
                stripeSessionId: session.id,
                status: isPaid ? PaymentStatus.PAID : PaymentStatus.UNPAID,
                paidAt,
                paymentGatewayData: session as unknown as Prisma.InputJsonValue,
            },
        });
    });

    if (isPaid && paidAt) {
        try {
            const currency = (updatedPayment.currency || "usd").toUpperCase();
            const pdfBuffer = await generateInvoicePdf({
                invoiceId: updatedPayment.id,
                customerName: appointment.customer.name,
                customerEmail: appointment.customer.email,
                doctorName: appointment.doctor.name,
                appointmentDate: appointment.doctorSchedule.startDateTime,
                amount: updatedPayment.amount,
                currency,
                transactionId: updatedPayment.transactionId,
                paymentDate: paidAt,
            });

            const fileName = `Invoice-${updatedPayment.id}-${Date.now()}.pdf`;
            const uploadedFile = await uploadFileToCloudinary(pdfBuffer, fileName);
            const invoiceUrl = uploadedFile.secure_url;

            await prisma.appointmentPayment.update({
                where: { id: updatedPayment.id },
                data: { invoiceUrl },
            });

            await sendEmail({
                to: appointment.customer.email,
                subject: `Payment Invoice - Appointment with Dr. ${appointment.doctor.name}`,
                templateName: "appointmentInvoice",
                templateData: {
                    customerName: appointment.customer.name,
                    invoiceId: updatedPayment.id,
                    transactionId: updatedPayment.transactionId,
                    paymentDate: paidAt.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                    }),
                    doctorName: appointment.doctor.name,
                    appointmentDate: appointment.doctorSchedule.startDateTime.toLocaleDateString(
                        "en-US",
                        {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                        }
                    ),
                    amount: updatedPayment.amount,
                    currency,
                    invoiceUrl,
                    frontendUrl: envVars.FRONTEND_URL,
                },
                attachments: [
                    {
                        filename: fileName,
                        content: pdfBuffer,
                        contentType: "application/pdf",
                    },
                ],
            });
        } catch (error) {
            console.error(
                `Failed to generate/send invoice for appointment ${appointmentId}:`,
                error
            );
        }
    }

    console.log(
        `Processed checkout.session.completed for appointment ${appointmentId} and payment ${paymentId}`
    );
    return null;
};

const handleOrderCheckoutCompleted = async (
    event: Stripe.Event,
    session: Stripe.Checkout.Session
) => {
    const orderId = session.metadata?.orderId;
    const paymentId = session.metadata?.paymentId;

    if (!orderId || !paymentId) {
        console.error("Missing orderId or paymentId in session metadata");
        return { message: "Missing orderId or paymentId in session metadata" };
    }

    const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
            customer: true,
            orderItems: {
                include: {
                    medicine: true,
                },
            },
        },
    });

    if (!order) {
        console.error(`Order with id ${orderId} not found`);
        return { message: `Order with id ${orderId} not found` };
    }

    const isPaid = session.payment_status === "paid";
    const paidAt = isPaid ? new Date() : null;

    const updatedPayment = await prisma.$transaction(async (tx) => {
        await tx.order.update({
            where: { id: orderId },
            data: {
                paymentStatus: isPaid ? PaymentStatus.PAID : PaymentStatus.UNPAID,
            },
        });

        return await tx.orderPayment.update({
            where: { id: paymentId },
            data: {
                stripeEventId: event.id,
                stripeSessionId: session.id,
                status: isPaid ? PaymentStatus.PAID : PaymentStatus.UNPAID,
                paidAt,
                paymentGatewayData: session as unknown as Prisma.InputJsonValue,
            },
        });
    });

    if (isPaid && paidAt) {
        try {
            const currency = (updatedPayment.currency || "usd").toUpperCase();
            const transactionId = updatedPayment.transactionId || session.id;
            const items = order.orderItems.map((item) => ({
                medicineName: item.medicine.name,
                quantity: item.quantity,
                price: item.price,
            }));

            const pdfBuffer = await generateOrderInvoicePdf({
                invoiceId: updatedPayment.id,
                orderId: order.id,
                customerName: order.customer.name,
                customerEmail: order.customer.email,
                shippingAddress: order.shippingAddress,
                phone: order.phone,
                items,
                amount: updatedPayment.amount,
                currency,
                transactionId,
                paymentDate: paidAt,
            });

            const fileName = `Order-Invoice-${order.id}-${Date.now()}.pdf`;
            const uploadedFile = await uploadFileToCloudinary(pdfBuffer, fileName);
            const invoiceUrl = uploadedFile.secure_url;

            await prisma.orderPayment.update({
                where: { id: updatedPayment.id },
                data: { invoiceUrl },
            });

            await sendEmail({
                to: order.customer.email,
                subject: `Order Invoice - MediGo Order #${order.id.slice(0, 8)}`,
                templateName: "orderInvoice",
                templateData: {
                    customerName: order.customer.name,
                    invoiceId: updatedPayment.id,
                    orderId: order.id,
                    transactionId,
                    paymentDate: paidAt.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                    }),
                    shippingAddress: order.shippingAddress,
                    phone: order.phone,
                    items,
                    amount: updatedPayment.amount,
                    currency,
                    invoiceUrl,
                    frontendUrl: envVars.FRONTEND_URL,
                },
                attachments: [
                    {
                        filename: fileName,
                        content: pdfBuffer,
                        contentType: "application/pdf",
                    },
                ],
            });
        } catch (error) {
            console.error(
                `Failed to generate/send invoice for order ${orderId}:`,
                error
            );
        }
    }

    console.log(
        `Processed checkout.session.completed for order ${orderId} and payment ${paymentId}`
    );
    return null;
};

const handleAppointmentSessionExpired = async (
    event: Stripe.Event,
    session: Stripe.Checkout.Session
) => {
    const appointmentId = session.metadata?.appointmentId;
    const paymentId = session.metadata?.paymentId;

    if (!appointmentId || !paymentId) {
        return;
    }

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
};

const handleOrderSessionExpired = async (
    event: Stripe.Event,
    session: Stripe.Checkout.Session
) => {
    const orderId = session.metadata?.orderId;
    const paymentId = session.metadata?.paymentId;

    if (!orderId || !paymentId) {
        return;
    }

    await prisma.$transaction(async (tx) => {
        await tx.orderPayment.updateMany({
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

        await tx.order.updateMany({
            where: {
                id: orderId,
                paymentStatus: PaymentStatus.UNPAID,
            },
            data: {
                paymentStatus: PaymentStatus.FAILED,
            },
        });
    });
};

const handlePaymentIntentFailed = async (
    event: Stripe.Event,
    paymentIntent: Stripe.PaymentIntent
) => {
    const paymentType = resolvePaymentType(paymentIntent.metadata);
    const paymentId = paymentIntent.metadata?.paymentId;

    if (!paymentType || !paymentId) {
        return;
    }

    if (paymentType === "APPOINTMENT") {
        const appointmentId = paymentIntent.metadata?.appointmentId;
        if (!appointmentId) return;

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
        return;
    }

    const orderId = paymentIntent.metadata?.orderId;
    if (!orderId) return;

    await prisma.$transaction(async (tx) => {
        await tx.orderPayment.updateMany({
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

        await tx.order.updateMany({
            where: {
                id: orderId,
                paymentStatus: PaymentStatus.UNPAID,
            },
            data: {
                paymentStatus: PaymentStatus.FAILED,
            },
        });
    });
};

const handleStripeWebhookEvent = async (event: Stripe.Event) => {
    const [existingAppointmentPayment, existingOrderPayment] = await Promise.all([
        prisma.appointmentPayment.findFirst({
            where: { stripeEventId: event.id },
        }),
        prisma.orderPayment.findFirst({
            where: { stripeEventId: event.id },
        }),
    ]);

    if (existingAppointmentPayment || existingOrderPayment) {
        console.log(`Event ${event.id} already processed. Skipping.`);
        return { message: `Event ${event.id} already processed. Skipping` };
    }

    switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            const paymentType = resolvePaymentType(session.metadata);

            if (paymentType === "APPOINTMENT") {
                const earlyReturn = await handleAppointmentCheckoutCompleted(event, session);
                if (earlyReturn) return earlyReturn;
            } else if (paymentType === "ORDER") {
                const earlyReturn = await handleOrderCheckoutCompleted(event, session);
                if (earlyReturn) return earlyReturn;
            } else {
                console.error("Missing paymentType/target ID in checkout session metadata");
                return { message: "Missing paymentType/target ID in session metadata" };
            }
            break;
        }

        case "checkout.session.expired": {
            const session = event.data.object as Stripe.Checkout.Session;
            const paymentType = resolvePaymentType(session.metadata);

            if (paymentType === "APPOINTMENT") {
                await handleAppointmentSessionExpired(event, session);
            } else if (paymentType === "ORDER") {
                await handleOrderSessionExpired(event, session);
            }

            console.log(`Checkout session ${session.id} expired.`);
            break;
        }

        case "payment_intent.payment_failed": {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            await handlePaymentIntentFailed(event, paymentIntent);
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
