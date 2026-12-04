import { Router } from "express"
import { uploadRouter } from "../modules/upload/upload.route"
import { userRouter } from "../modules/user/user.route";
import { dashboardRouter } from "../modules/dashboard/dashboard.route";
import { categoryRouter } from "../modules/category/category.route";
import { medicineRouter } from "../modules/medicine/medicine.route";
import { cartRouter } from "../modules/cart/cart.route";
import { orderRouter } from "../modules/order/order.route";
import { reviewRouter } from "../modules/review/review.route";
import { wishlistRouter } from "../modules/wishlist/wishlist.route";
import { adminProfileRouter, customerProfileRouter, sellerProfileRouter } from "../modules/profile";
import { AuthRoutes } from "../modules/auth/auth.route";

const router = Router()

router.use("/auth", AuthRoutes)
router.use("/upload", uploadRouter)
router.use('/admin/users', userRouter);
router.use('/dashboard', dashboardRouter);
router.use('/category', categoryRouter)
router.use('/medicine', medicineRouter)
router.use('/cart', cartRouter);
router.use('/order', orderRouter)
router.use('/reviews', reviewRouter);
router.use('/wishlist', wishlistRouter);

router.use('/admin/profile', adminProfileRouter);
router.use('/seller/profile', sellerProfileRouter);
router.use('/customer/profile', customerProfileRouter);
export const IndexRoutes = router