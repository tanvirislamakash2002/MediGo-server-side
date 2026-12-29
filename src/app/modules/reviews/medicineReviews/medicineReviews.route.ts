import express, { Router } from "express";
import { reviewController } from "./medicineReviews.controller";
import { checkAuth } from "../../../middlewares/checkAuth";
import { Role } from "../../../../generated/prisma/enums";

const router = express.Router();

// Public routes
router.get(
    "/medicine/:medicineId",
    reviewController.getMedicineReviews
);

router.get(
    "/medicine/:medicineId/rating",
    reviewController.getMedicineRating
);

// Customer routes
router.post(
    "/",
    checkAuth(Role.CUSTOMER),
    reviewController.createMedicineReviews
);

router.get(
    "/my-reviews",
    checkAuth(Role.CUSTOMER),
    reviewController.getMyMedicineReviews
);

router.post(
    "/user/order",
    checkAuth(Role.CUSTOMER),
    reviewController.getUserReviewsOfMedicine
);

router.patch(
    "/:reviewId",
    checkAuth(Role.CUSTOMER),
    reviewController.updateMedicineReviews
);

router.delete(
    "/:reviewId",
    checkAuth(Role.CUSTOMER),
    reviewController.deleteMedicineReviews
);

// Seller routes
router.get(
    "/seller",
    checkAuth(Role.SELLER),
    reviewController.getSellerReviews
);
router.get(
    "/seller/stats",
    checkAuth(Role.SELLER),
    reviewController.getSellerReviewStats
);
router.post(
    "/:reviewId/respond",
    checkAuth(Role.SELLER),
    reviewController.respondToReview
);

// Admin routes 
router.get(
    "/admin/reviews",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    reviewController.getAllMedicineReviewsForAdmin
);
router.get(
    "/admin/stats",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    reviewController.getAdminMedicineReviewStats
);
router.patch(
    "/admin/reviews/:reviewId/status",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    reviewController.updateMedicineReviewStatus
);
router.patch(
    "/admin/reviews/bulk",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    reviewController.bulkUpdateMedicineReviewStatus
);

export const MedicineReviewsRoutes: Router = router;