import express, { Router } from "express";
import auth from "../../app/middlewares/auth";
import { Role } from "../../generated/prisma/enums";
import { reviewController } from "./review.controller";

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
    auth(Role.CUSTOMER),
    reviewController.createReview
);

router.get(
    "/my-reviews",
    auth(Role.CUSTOMER),
    reviewController.getMyReviews
);

router.post(
    "/user/order",
    auth(Role.CUSTOMER),
    reviewController.getUserReviewsForOrder
);

router.patch(
    "/:reviewId",
    auth(Role.CUSTOMER),
    reviewController.updateReview
);

router.delete(
    "/:reviewId",
    auth(Role.CUSTOMER),
    reviewController.deleteReview
);

// Seller routes
router.get(
    "/seller",
    auth(Role.SELLER),
    reviewController.getSellerReviews
);
router.get(
    "/seller/stats",
    auth(Role.SELLER),
    reviewController.getSellerReviewStats
);
router.post(
    "/:reviewId/respond",
    auth(Role.SELLER),
    reviewController.respondToReview
);

// Admin routes 
router.get(
    "/admin/reviews",
    auth(Role.ADMIN),
    reviewController.getAllReviewsForAdmin
);
router.get(
    "/admin/stats",
    auth(Role.ADMIN),
    reviewController.getAdminReviewStats
);
router.patch(
    "/admin/reviews/:reviewId/status",
    auth(Role.ADMIN),
    reviewController.updateReviewStatus
);
router.patch(
    "/admin/reviews/bulk",
    auth(Role.ADMIN),
    reviewController.bulkUpdateReviewStatus
);

export const reviewRouter: Router = router;