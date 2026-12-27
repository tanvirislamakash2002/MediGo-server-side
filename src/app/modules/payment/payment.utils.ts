import Stripe from "stripe";
import { stripe } from "../../config/stripe.config";
import { ICreateStripeCheckoutSessionParams } from "./payment.interface";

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
