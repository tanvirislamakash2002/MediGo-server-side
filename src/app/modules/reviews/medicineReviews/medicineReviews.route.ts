import express, { Router } from "express";
import { MedicineReviewController } from "./medicineReviews.controller";
import { checkAuth } from "../../../middlewares/checkAuth";
import { Role } from "../../../../generated/prisma/enums";

const router = express.Router();

// Public routes
router.get(
    "/medicine/:medicineId",
    MedicineReviewController.getMedicineReviews
);

router.get(
    "/medicine/:medicineId/rating",
    MedicineReviewController.getMedicineRating
);

// Customer routes
router.post(
    "/",
    checkAuth(Role.CUSTOMER),
    MedicineReviewController.createMedicineReviews
);

router.get(
    "/my-reviews",
    checkAuth(Role.CUSTOMER),
    MedicineReviewController.getMyMedicineReviews
);

router.post(
    "/user/order",
    checkAuth(Role.CUSTOMER),
    MedicineReviewController.getUserReviewsOfMedicine
);

router.patch(
    "/:reviewId",
    checkAuth(Role.CUSTOMER),
    MedicineReviewController.updateMedicineReviews
);

router.delete(
    "/:reviewId",
    checkAuth(Role.CUSTOMER),
    MedicineReviewController.deleteMedicineReviews
);

// Seller routes
router.get(
    "/seller",
    checkAuth(Role.SELLER),
    MedicineReviewController.getSellerReviews
);
router.get(
    "/seller/stats",
    checkAuth(Role.SELLER),
    MedicineReviewController.getSellerReviewStats
);
router.post(
    "/:reviewId/respond",
    checkAuth(Role.SELLER),
    MedicineReviewController.respondToReview
);

// Admin routes 
router.get(
    "/admin/reviews",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    MedicineReviewController.getAllMedicineReviewsForAdmin
);
router.get(
    "/admin/stats",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    MedicineReviewController.getAdminMedicineReviewStats
);
router.patch(
    "/admin/reviews/:reviewId/status",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    MedicineReviewController.updateMedicineReviewStatus
);
router.patch(
    "/admin/reviews/bulk",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    MedicineReviewController.bulkUpdateMedicineReviewStatus
);

export const MedicineReviewsRoutes: Router = router;