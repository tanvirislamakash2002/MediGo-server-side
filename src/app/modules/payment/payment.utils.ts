import PDFDocument from "pdfkit";
import Stripe from "stripe";
import { envVars } from "../../config/env";
import { stripe } from "../../config/stripe.config";
import {
    ICreateStripeCheckoutSessionParams,
    IInvoiceData,
    IOrderInvoiceData,
} from "./payment.interface";

export const createStripeCheckoutSession = async (
    params: ICreateStripeCheckoutSessionParams
) => {
    const metadata: Record<string, string> = {
        paymentType: params.metadata.paymentType,
        paymentId: params.metadata.paymentId,
    };

    if (params.metadata.appointmentId) {
        metadata.appointmentId = params.metadata.appointmentId;
    }

    if (params.metadata.orderId) {
        metadata.orderId = params.metadata.orderId;
    }

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
        mode: "payment",
        line_items: params.lineItems,
        metadata,
        payment_intent_data: {
            metadata,
        },
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
    };

    if (params.customerEmail) {
        sessionParams.customer_email = params.customerEmail;
    }

    return await stripe.checkout.sessions.create(sessionParams);
};

export const generateInvoicePdf = async (invoiceData: IInvoiceData): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 50,
            });

            const chunks: Buffer[] = [];

            doc.on("data", (chunk: Buffer) => {
                chunks.push(chunk);
            });

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", (error: Error) => {
                reject(error);
            });

            const currency = invoiceData.currency.toUpperCase();

            // Header
            doc.fontSize(24).font("Helvetica-Bold").text("INVOICE", {
                align: "center",
            });

            doc.moveDown(0.5);
            doc.fontSize(11).font("Helvetica").text("MediGo Healthcare Services", {
                align: "center",
            });
            doc.fontSize(10).text("Your Trusted Online Medicine & Consultation Platform", {
                align: "center",
            });

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Invoice Details
            doc.fontSize(11).font("Helvetica-Bold").text("Invoice Details");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Invoice ID: ${invoiceData.invoiceId}`)
                .text(`Transaction ID: ${invoiceData.transactionId}`)
                .text(`Payment Date: ${new Date(invoiceData.paymentDate).toLocaleString()}`)
                .text("Payment Status: PAID");

            doc.moveDown(0.8);

            // Customer Information
            doc.fontSize(11).font("Helvetica-Bold").text("Customer Information");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Name: ${invoiceData.customerName}`)
                .text(`Email: ${invoiceData.customerEmail}`);

            doc.moveDown(0.8);

            // Consultation Information
            doc.fontSize(11).font("Helvetica-Bold").text("Consultation Details");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Doctor: Dr. ${invoiceData.doctorName}`)
                .text(
                    `Appointment Date: ${new Date(invoiceData.appointmentDate).toLocaleString()}`
                );

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Payment Summary
            doc.fontSize(11).font("Helvetica-Bold").text("Payment Summary");
            doc.moveDown(0.4);
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Consultation Fee: ${invoiceData.amount.toFixed(2)} ${currency}`);
            doc.moveDown(0.4);
            doc.fontSize(12)
                .font("Helvetica-Bold")
                .text(`Total Paid: ${invoiceData.amount.toFixed(2)} ${currency}`);

            doc.moveDown(1.5);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Footer
            doc.fontSize(9)
                .font("Helvetica")
                .text(
                    "This is an electronically generated invoice. Thank you for choosing MediGo!",
                    { align: "center" }
                );
            doc.text(`For more information, visit: ${envVars.FRONTEND_URL}`, {
                align: "center",
            });

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};

export const generateOrderInvoicePdf = async (
    invoiceData: IOrderInvoiceData
): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 50,
            });

            const chunks: Buffer[] = [];

            doc.on("data", (chunk: Buffer) => {
                chunks.push(chunk);
            });

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", (error: Error) => {
                reject(error);
            });

            const currency = invoiceData.currency.toUpperCase();

            // Header
            doc.fontSize(24).font("Helvetica-Bold").text("ORDER INVOICE", {
                align: "center",
            });

            doc.moveDown(0.5);
            doc.fontSize(11).font("Helvetica").text("MediGo Healthcare Services", {
                align: "center",
            });
            doc.fontSize(10).text("Your Trusted Online Medicine & Consultation Platform", {
                align: "center",
            });

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Invoice Details
            doc.fontSize(11).font("Helvetica-Bold").text("Invoice Details");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Invoice ID: ${invoiceData.invoiceId}`)
                .text(`Order ID: ${invoiceData.orderId}`)
                .text(`Transaction ID: ${invoiceData.transactionId}`)
                .text(`Payment Date: ${new Date(invoiceData.paymentDate).toLocaleString()}`)
                .text("Payment Status: PAID");

            doc.moveDown(0.8);

            // Customer & Shipping Information
            doc.fontSize(11).font("Helvetica-Bold").text("Customer & Shipping Details");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Name: ${invoiceData.customerName}`)
                .text(`Email: ${invoiceData.customerEmail}`)
                .text(`Phone: ${invoiceData.phone}`)
                .text(`Shipping Address: ${invoiceData.shippingAddress}`);

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Order Items
            doc.fontSize(11).font("Helvetica-Bold").text("Order Items");
            doc.moveDown(0.4);

            invoiceData.items.forEach((item, index) => {
                const lineTotal = item.price * item.quantity;
                doc.fontSize(10)
                    .font("Helvetica-Bold")
                    .text(`${index + 1}. ${item.medicineName}`);
                doc.fontSize(9)
                    .font("Helvetica")
                    .text(
                        `   Qty: ${item.quantity} x ${item.price.toFixed(2)} ${currency} = ${lineTotal.toFixed(2)} ${currency}`
                    );
                doc.moveDown(0.3);
            });

            doc.moveDown(0.5);
            doc.fontSize(12)
                .font("Helvetica-Bold")
                .text(`Total Paid: ${invoiceData.amount.toFixed(2)} ${currency}`);

            doc.moveDown(1.5);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Footer
            doc.fontSize(9)
                .font("Helvetica")
                .text(
                    "This is an electronically generated order invoice. Thank you for shopping with MediGo!",
                    { align: "center" }
                );
            doc.text(`For more information, visit: ${envVars.FRONTEND_URL}`, {
                align: "center",
            });

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};
