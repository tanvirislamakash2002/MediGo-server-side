import { Router } from "express"
import { UploadRoutes } from "../modules/upload/upload.route"
import { UserRoutes } from "../modules/user/user.route";
import { DashboardRoutes } from "../modules/dashboard/dashboard.route";
import { CategoryRoutes } from "../modules/category/category.route";
import { MedicineRoutes } from "../modules/medicine/medicine.route";
import { CartRoutes } from "../modules/cart/cart.route";
import { OrderRoutes } from "../modules/order/order.route";
import { MedicineReviewsRoutes } from "../modules/reviews/medicineReviews/medicineReviews.route";
import { DoctorReviewsRoutes } from "../modules/reviews/doctorReviews/doctorReviews.route";
import { WishlistRoutes } from "../modules/wishlist/wishlist.route";
import { AdminProfileRoutes, CustomerProfileRoutes, SellerProfileRoutes } from "../modules/profile";
import { AuthRoutes } from "../modules/auth/auth.route";
import { SpecialtyRoutes } from "../modules/specialty/specialty.route";
import { DoctorRoutes } from "../modules/doctor/doctor.route";
import { DoctorScheduleRoutes } from "../modules/doctorSchedule/doctorSchedule.route";
import { AppointmentRoutes } from "../modules/appointment/appointment.route";
import { CustomerRoutes } from "../modules/customer/customer.route";

const router = Router()

router.use("/auth", AuthRoutes)
router.use("/upload", UploadRoutes)
router.use('/users', UserRoutes);
router.use('/doctors', DoctorRoutes);
router.use('/doctor-schedules', DoctorScheduleRoutes);
router.use('/appointments', AppointmentRoutes);
router.use('/customers', CustomerRoutes);
router.use('/dashboard', DashboardRoutes);
router.use('/specialties', SpecialtyRoutes)
router.use('/category', CategoryRoutes)
router.use('/medicine', MedicineRoutes)
router.use('/cart', CartRoutes);
router.use('/order', OrderRoutes)
router.use('/medicine-reviews', MedicineReviewsRoutes);
router.use('/doctor-reviews', DoctorReviewsRoutes);
router.use('/wishlist', WishlistRoutes);

router.use('/admin/profile', AdminProfileRoutes);
router.use('/seller/profile', SellerProfileRoutes);
router.use('/customer/profile', CustomerProfileRoutes);
export const IndexRoutes = router