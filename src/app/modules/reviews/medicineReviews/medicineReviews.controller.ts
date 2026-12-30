import { NextFunction, Request, Response } from "express";
import { MedicineReviewService } from "./medicineReviews.service";

const createMedicineReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const { medicineId, rating, comment } = req.body;

        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        const result = await MedicineReviewService.createMedicineReviews({
            customerId: user.userId,
            medicineId,
            rating,
            comment: comment || ""
        });

        if (result.success) {
            return res.status(201).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const getMyMedicineReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

        const result = await MedicineReviewService.getMyMedicineReviews(user.userId, page, limit);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const updateMedicineReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { reviewId } = req.params;
        const { rating, comment } = req.body;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (!reviewId) {
            return res.status(400).json({
                success: false,
                message: "Review ID is required"
            });
        }

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        if (!comment || comment.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Comment is required"
            });
        }

        const result = await MedicineReviewService.updateMedicineReviews(reviewId as string, user.userId, rating, comment);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const deleteMedicineReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { reviewId } = req.params;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (!reviewId) {
            return res.status(400).json({
                success: false,
                message: "Review ID is required"
            });
        }

        const result = await MedicineReviewService.deleteMedicineReviews(reviewId as string, user.userId);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(404).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const getMedicineReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { medicineId } = req.params;
        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        const result = await MedicineReviewService.getMedicineReviews(medicineId as string, page, limit);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const getMedicineRating = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { medicineId } = req.params;

        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        const result = await MedicineReviewService.getMedicineRating(medicineId as string);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const getUserReviewsOfMedicine = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const { medicineIds } = req.body;
        if (!medicineIds || !Array.isArray(medicineIds)) {
            return res.status(400).json({
                success: false,
                message: "Medicine IDs are required"
            });
        }

        const result = await MedicineReviewService.getUserReviewsForOrder(user.userId, medicineIds);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// Get seller reviews
const getSellerReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (user.role !== "SELLER") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Seller only."
            });
        }

        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
        const rating = req.query.rating ? parseInt(req.query.rating as string) : undefined;
        const productId = req.query.productId as string | undefined;
        const dateRange = req.query.dateRange ? parseInt(req.query.dateRange as string) : 30;
        const responded = req.query.responded === "true" ? true : req.query.responded === "false" ? false : undefined;
        const search = req.query.search as string | undefined;
        const sort = req.query.sort as string || "newest";

        const result = await MedicineReviewService.getSellerReviews(
            user.userId,
            page,
            limit,
            rating,
            productId,
            dateRange,
            responded,
            search,
            sort
        );

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// Get seller review statistics
const getSellerReviewStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (user.role !== "SELLER") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Seller only."
            });
        }

        const result = await MedicineReviewService.getSellerReviewStats(user.userId);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// Respond to a review
const respondToReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { reviewId } = req.params;
        const { response } = req.body;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (user.role !== "SELLER") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Seller only."
            });
        }

        if (!reviewId) {
            return res.status(400).json({
                success: false,
                message: "Review ID is required"
            });
        }

        if (!response || response.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Response text is required"
            });
        }

        const result = await MedicineReviewService.respondToReview(reviewId as string, user.userId, response);

        if (result.success) {
            res.status(200).json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};
// Get all reviews for admin (with filters)
const getAllMedicineReviewsForAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
        const status = req.query.status as string | undefined;
        const rating = req.query.rating ? parseInt(req.query.rating as string) : undefined;
        const search = req.query.search as string | undefined;
        const sellerId = req.query.sellerId as string | undefined;
        const fromDate = req.query.fromDate ? new Date(req.query.fromDate as string) : undefined;
        const toDate = req.query.toDate ? new Date(req.query.toDate as string) : undefined;
        const sort = req.query.sort as string || "newest";

        const result = await MedicineReviewService.getAllMedicineReviewsForAdmin(
            page,
            limit,
            status,
            rating,
            search,
            sellerId,
            fromDate,
            toDate,
            sort
        );

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const getAdminMedicineReviewStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const result = await MedicineReviewService.getAdminMedicineReviewStats();
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// Update review status (approve/suspend)
const updateMedicineReviewStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { reviewId } = req.params;
        const { status, suspendReason } = req.body;

        if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        if (!reviewId) {
            return res.status(400).json({
                success: false,
                message: "Review ID is required"
            });
        }

        if (!status || !["APPROVED", "SUSPENDED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Valid status (APPROVED or SUSPENDED) is required"
            });
        }

        // If suspending, suspend reason is recommended but not required
        if (status === "SUSPENDED" && !suspendReason) {
            return res.status(400).json({
                success: false,
                message: "Suspend reason is required when suspending a review"
            });
        }

        const result = await MedicineReviewService.updateMedicineReviewStatus(
            reviewId as string,
            status,
            suspendReason,
            user.userId
        );

        if (result.success) {
            res.status(200).json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

// Bulk update review status
const bulkUpdateMedicineReviewStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { reviewIds, status, suspendReason } = req.body;

        if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        if (!reviewIds || !Array.isArray(reviewIds) || reviewIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Review IDs array is required"
            });
        }

        if (!status || !["APPROVED", "SUSPENDED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Valid status (APPROVED or SUSPENDED) is required"
            });
        }

        const result = await MedicineReviewService.bulkUpdateMedicineReviewStatus(
            reviewIds,
            status,
            suspendReason,
            user.userId
        );

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};


export const MedicineReviewController = {
    createMedicineReviews,
    getMyMedicineReviews,
    updateMedicineReviews,
    deleteMedicineReviews,
    getMedicineReviews,
    getMedicineRating,
    getUserReviewsOfMedicine,
    getSellerReviews,
    getSellerReviewStats,
    respondToReview,
    getAllMedicineReviewsForAdmin,
    getAdminMedicineReviewStats,
    updateMedicineReviewStatus,
    bulkUpdateMedicineReviewStatus
};