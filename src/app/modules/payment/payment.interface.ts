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
