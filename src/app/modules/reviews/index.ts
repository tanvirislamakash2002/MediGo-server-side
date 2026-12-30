import { Router } from "express";
import { DoctorReviewsRoutes } from "./doctorReviews/doctorReviews.route";
import { MedicineReviewsRoutes } from "./medicineReviews/medicineReviews.route";

const router = Router();

router.use("/medicine", MedicineReviewsRoutes);
router.use("/doctor", DoctorReviewsRoutes);

export const ReviewRoutes = router;
