import { NextFunction, Request, Response } from "express";
import { reviewService } from "./review.service";

const createReview = async (req: Request, res: Response, next: NextFunction) => {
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

        const result = await reviewService.createReview({
            customerId: user.id,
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

const getMyReviews = async (req: Request, res: Response, next: NextFunction) => {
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

        const result = await reviewService.getMyReviews(user.id, page, limit);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const updateReview = async (req: Request, res: Response, next: NextFunction) => {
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

        const result = await reviewService.updateReview(reviewId as string, user.id, rating, comment);
        
        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const deleteReview = async (req: Request, res: Response, next: NextFunction) => {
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

        const result = await reviewService.deleteReview(reviewId as string, user.id);
        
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

        const result = await reviewService.getMedicineReviews(medicineId as string, page, limit);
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

        const result = await reviewService.getMedicineRating(medicineId as string);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const getUserReviewsForOrder = async (req: Request, res: Response, next: NextFunction) => {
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

        const result = await reviewService.getUserReviewsForOrder(user.id, medicineIds);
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

        const result = await reviewService.getSellerReviews(
            user.id,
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

        const result = await reviewService.getSellerReviewStats(user.id);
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

        const result = await reviewService.respondToReview(reviewId as string, user.id, response);
        
        if (result.success) {
            res.status(200).json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

export const reviewController = {
    createReview,
    getMyReviews,
    updateReview,
    deleteReview,
    getMedicineReviews,
    getMedicineRating,
    getUserReviewsForOrder,
    getSellerReviews,
    getSellerReviewStats,
    respondToReview
};