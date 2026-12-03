import { toNodeHandler } from "better-auth/node";
import express, { Application, Request, Response } from "express"
import cookieParser from 'cookie-parser';
import { auth } from "./app/lib/auth";
import cors from "cors"
import { medicineRouter } from "./app/modules/medicine/medicine.route";
import { categoryRouter } from "./app/modules/category/category.route";
import { orderRouter } from "./app/modules/order/order.route";
import errorHandler from "./app/middlewares/globalErrorHandler";
import { notFound } from "./app/middlewares/notFound";
import { cartRouter } from "./app/modules/cart/cart.route";
import { userRouter } from "./app/modules/user/user.route";
import { dashboardRouter } from "./app/modules/dashboard/dashboard.route";
import { adminProfileRouter } from "./app/modules/profile/admin/admin-profile.route";
import { sellerProfileRouter } from "./app/modules/profile/seller/seller-profile.route";
import { customerProfileRouter } from "./app/modules/profile/customer/customer-profile.route";
import { uploadRouter } from "./app/modules/upload/upload.route";
import { reviewRouter } from "./app/modules/review/review.route";
import { wishlistRouter } from "./app/modules/wishlist/wishlist.route";

const app: Application = express()


const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:5000",
    "https://medigo1.vercel.app",
    "https://medigo-server-1.vercel.app",
    process.env.APP_URL,
    process.env.PROD_APP_URL,
].filter(Boolean);

app.post("/webhook", express.raw({ type: "application/json" }), async (req: Request, res: Response) => {
    console.log("Webhook received:", req.body)
    res.status(200).json({ received: true })
})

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
app.use(cookieParser());
app.use(express.json())
app.use(express.urlencoded({ extended: true }));


app.all("/api/auth/*splat", toNodeHandler(auth));

app.use('/api/v1/upload', uploadRouter);

app.use('/api/v1/admin/users', userRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/category', categoryRouter)
app.use('/api/v1/medicine', medicineRouter)
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/order', orderRouter)
app.use('/api/v1/reviews', reviewRouter);
app.use('/api/v1/wishlist', wishlistRouter);

app.use('/api/v1/admin/profile', adminProfileRouter);
app.use('/api/v1/seller/profile', sellerProfileRouter);
app.use('/api/v1/customer/profile', customerProfileRouter);

app.get("/", (req, res) => {
    res.send("Hello, World!")
})
app.use(notFound)
app.use(errorHandler)

export default app;