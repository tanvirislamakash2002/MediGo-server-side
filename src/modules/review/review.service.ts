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
        const transformedReviews = reviews.map(review => ({
            id: review.id,
            medicineId: review.medicineId,
            medicineName: review.medicine.name,
            medicineImage: review.medicine.imageUrl,
            rating: review.rating,
            comment: review.comment,
            createdAt: review.createdAt,
            updatedAt: review.updatedAt
        }));
        return {
            success: true,
            data: {
                reviews: transformedReviews,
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

const updateReview = async (reviewId: string, customerId: string, rating: number, comment: string) => {
    try {
        // Verify review exists and belongs to the user
        const existingReview = await prisma.review.findFirst({
            where: {
                id: reviewId,
                customerId
            }
        });

        if (!existingReview) {
            return {
                success: false,
                message: "Review not found or you don't have permission to update it"
            };
        }

        // Update the review
        const updatedReview = await prisma.review.update({
            where: { id: reviewId },
            data: {
                rating,
                comment
            },
            include: {
                customer: {
                    select: {
                        id: true,
                        name: true,
                        image: true
                    }
                },
                medicine: {
                    select: {
                        id: true,
                        name: true,
                        imageUrl: true
                    }
                }
            }
        });

        return {
            success: true,
            message: "Review updated successfully",
            data: updatedReview
        };
    } catch (error) {
        console.error("Update review error:", error);
        return {
            success: false,
            message: "Failed to update review"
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

const checkUserPurchased = async (userId: string, medicineId: string) => {
    try {
        const orderItem = await prisma.orderItem.findFirst({
            where: {
                medicineId,
                order: {
                    customerId: userId,
                    status: "DELIVERED"
                }
            }
        });
        
        return !!orderItem;
    } catch (error) {
        console.error("Check user purchased error:", error);
        return false;
    }
};

const getUserReview = async (userId: string, medicineId: string) => {
    try {
        const review = await prisma.review.findFirst({
            where: {
                customerId: userId,
                medicineId
            }
        });
        
        return review;
    } catch (error) {
        console.error("Get user review error:", error);
        return null;
    }
};

// Also add a function to get reviews with limit (for product page)
const getRecentMedicineReviews = async (medicineId: string, limit: number = 5) => {
    try {
        const reviews = await prisma.review.findMany({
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
            take: limit
        });

        return reviews;
    } catch (error) {
        console.error("Get recent medicine reviews error:", error);
        return [];
    }
};

const getUserReviewsForOrder = async (customerId: string, medicineIds: string[]) => {
    try {
        const reviews = await prisma.review.findMany({
            where: {
                customerId,
                medicineId: {
                    in: medicineIds
                }
            },
            select: {
                medicineId: true,
                rating: true,
                comment: true,
                createdAt: true
            }
        });

        // Convert to object for easy lookup
        const reviewsMap: Record<string, any> = {};
        reviews.forEach(review => {
            reviewsMap[review.medicineId] = review;
        });

        return {
            success: true,
            data: reviewsMap
        };
    } catch (error) {
        console.error("Get user reviews for order error:", error);
        return {
            success: false,
            message: "Failed to fetch reviews"
        };
    }
};
export const reviewService = {
    createReview,
    getMyReviews,
    updateReview,
    deleteReview,
    getMedicineReviews,
    getMedicineRating,
    checkUserPurchased,
    getUserReview,
    getRecentMedicineReviews,
    getUserReviewsForOrder
};