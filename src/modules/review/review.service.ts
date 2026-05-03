// modules/review/review.service.ts
import { prisma } from "../../lib/prisma";

interface CreateReviewInput {
    customerId: string;
    medicineId: string;
    rating: number;
    comment: string;
}

const createReview = async (data: CreateReviewInput) => {
    try {
        // Check if user has already reviewed this medicine
        const existingReview = await prisma.review.findUnique({
            where: {
                customerId_medicineId: {
                    customerId: data.customerId,
                    medicineId: data.medicineId
                }
            }
        });

        if (existingReview) {
            return {
                success: false,
                message: "You have already reviewed this medicine"
            };
        }

        // Check if user has purchased this medicine (optional but recommended)
        const hasPurchased = await prisma.orderItem.findFirst({
            where: {
                medicineId: data.medicineId,
                order: {
                    customerId: data.customerId,
                    status: "DELIVERED"
                }
            }
        });

        if (!hasPurchased) {
            return {
                success: false,
                message: "You can only review medicines you have purchased and received"
            };
        }

        const review = await prisma.review.create({
            data: {
                customerId: data.customerId,
                medicineId: data.medicineId,
                rating: data.rating,
                comment: data.comment
            },
            include: {
                customer: {
                    select: {
                        id: true,
                        name: true,
                        image: true
                    }
                }
            }
        });

        return {
            success: true,
            message: "Review submitted successfully",
            data: review
        };
    } catch (error) {
        console.error("Create review error:", error);
        return {
            success: false,
            message: "Failed to submit review"
        };
    }
};

const getMyReviews = async (customerId: string, page: number = 1, limit: number = 10) => {
    try {
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: { customerId },
                include: {
                    medicine: {
                        select: {
                            id: true,
                            name: true,
                            imageUrl: true,
                            manufacturer: true
                        }
                    }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.review.count({ where: { customerId } })
        ]);

        return {
            success: true,
            data: {
                reviews,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        };
    } catch (error) {
        console.error("Get my reviews error:", error);
        return {
            success: false,
            message: "Failed to fetch reviews"
        };
    }
};

const deleteReview = async (reviewId: string, customerId: string) => {
    try {
        const review = await prisma.review.findFirst({
            where: {
                id: reviewId,
                customerId
            }
        });

        if (!review) {
            return {
                success: false,
                message: "Review not found or you don't have permission to delete it"
            };
        }

        await prisma.review.delete({
            where: { id: reviewId }
        });

        return {
            success: true,
            message: "Review deleted successfully"
        };
    } catch (error) {
        console.error("Delete review error:", error);
        return {
            success: false,
            message: "Failed to delete review"
        };
    }
};

const getMedicineReviews = async (medicineId: string, page: number = 1, limit: number = 10) => {
    try {
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: { medicineId },
                include: {
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            image: true
                        }
                    }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.review.count({ where: { medicineId } })
        ]);

        return {
            success: true,
            data: {
                reviews,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        };
    } catch (error) {
        console.error("Get medicine reviews error:", error);
        return {
            success: false,
            message: "Failed to fetch reviews"
        };
    }
};

const getMedicineRating = async (medicineId: string) => {
    try {
        const result = await prisma.review.aggregate({
            where: { medicineId },
            _avg: { rating: true },
            _count: { rating: true }
        });

        return {
            success: true,
            data: {
                averageRating: result._avg.rating || 0,
                totalReviews: result._count.rating
            }
        };
    } catch (error) {
        console.error("Get medicine rating error:", error);
        return {
            success: false,
            message: "Failed to fetch rating"
        };
    }
};

export const reviewService = {
    createReview,
    getMyReviews,
    deleteReview,
    getMedicineReviews,
    getMedicineRating
};