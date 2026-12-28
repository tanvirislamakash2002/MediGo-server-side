/* eslint-disable @typescript-eslint/no-explicit-any */
import express, { Application } from "express"
import cookieParser from 'cookie-parser';
import cors from "cors"
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import { notFound } from "./app/middlewares/notFound";
import { IndexRoutes } from "./app/routes";
import { envVars } from "./app/config/env";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./app/lib/auth";
import { PaymentController } from "./app/modules/payment/payment.controller";
import path from "path";
import qs from "qs";
import cron from "node-cron";
import { AppointmentService } from "./app/modules/appointment/appointment.service";


const app: Application = express()
app.set("query parser", (str: string) => qs.parse(str))

const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:5000",
    "https://medigo1.vercel.app",
    "https://medigo-server-1.vercel.app",
    envVars.APP_URL,
    envVars.PROD_APP_URL,
].filter(Boolean);

app.post(
    "/webhook",
    express.raw({ type: "application/json" }),
    PaymentController.handleStripeWebhookEvent
);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (mobile apps, Postman, etc.)
            if (!origin) return callback(null, true);

            // Check if origin is in allowedOrigins or matches Vercel preview pattern
            const isAllowed =
                allowedOrigins.includes(origin) ||
                /^https:\/\/invio-.*\.vercel\.app$/.test(origin) ||  // ← CHANGE to your frontend name
                /^https:\/\/.*\.vercel\.app$/.test(origin); // Any Vercel deployment

            if (isAllowed) {
                callback(null, true);
            } else {
                callback(new Error(`Origin ${origin} not allowed by CORS`));
            }
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
        exposedHeaders: ["Set-Cookie"],
    }),
);

app.set("view engine", "ejs")
app.set("views", path.resolve(process.cwd(), `src/app/templates`))

app.use("/api/auth", toNodeHandler(auth))
app.use(cookieParser());
app.use(express.json())
app.use(express.urlencoded({ extended: true }));

cron.schedule("*/5 * * * *", async () => {
    try {
        console.log("Running corn  job to cancel unpaid appointment...")
        await AppointmentService.cancelUnpaidAppointments();
    } catch (error: any) {
        console.error("Error occurred while canceling unpaid appointments:", error.message)
    }
})

app.use('/api/v1', IndexRoutes);

app.get("/", (req, res) => {
    res.send("Hello, World!")
})
app.use(globalErrorHandler)
app.use(notFound)
// app.use(errorHandler)

export default app;