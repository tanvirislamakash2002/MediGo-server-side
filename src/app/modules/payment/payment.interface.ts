import Stripe from "stripe";

export type PaymentType = "APPOINTMENT" | "ORDER";

export interface ICreateStripeCheckoutSessionParams {
    lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
    metadata: {
        paymentType: PaymentType;
        paymentId: string;
        appointmentId?: string;
        orderId?: string;
    };
    successUrl: string;
    cancelUrl: string;
    customerEmail?: string;
}

export interface IInvoiceData {
    invoiceId: string;
    customerName: string;
    customerEmail: string;
    doctorName: string;
    appointmentDate: Date | string;
    amount: number;
    currency: string;
    transactionId: string;
    paymentDate: Date | string;
}

export interface IOrderInvoiceItem {
    medicineName: string;
    quantity: number;
    price: number;
}

export interface IOrderInvoiceData {
    invoiceId: string;
    orderId: string;
    customerName: string;
    customerEmail: string;
    shippingAddress: string;
    phone: string;
    items: IOrderInvoiceItem[];
    amount: number;
    currency: string;
    transactionId: string;
    paymentDate: Date | string;
}
