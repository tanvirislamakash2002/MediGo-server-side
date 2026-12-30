import { Prisma } from "../../../../generated/prisma/client";
import { ReviewStatus } from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { ICreateMedicineReviewPayload } from "./medicineReviews.interface";


const createMedicineReviews = async (data: ICreateMedicineReviewPayload) => {
    try {
        // Check if user has already reviewed this medicine
        const existingReview = await prisma.medicineReviews.findUnique({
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

        // Check if user has purchased and received this medicine
        const hasPurchased = await prisma.order.findFirst({
            where: {
                customerId: data.customerId,
                orderItems: {
                    some: {
                        medicineId: data.medicineId,
                        status: "DELIVERED"
                    }
                }
            }
        });

        if (!hasPurchased) {
            return {
                success: false,
                message: "You can only review medicines you have purchased and received"
            };
        }

        const review = await prisma.medicineReviews.create({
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

const getMyMedicineReviews = async (customerId: string, page: number = 1, limit: number = 10) => {
    try {
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            prisma.medicineReviews.findMany({
                where: { customerId },
                include: {
                    medicine: {
                        select: {
                            id: true,
                            name: true,
                            imageUrl: true,
                            manufacturer: true
                        }
                    },
                    response: {
                        select: {
                            id: true,
                            comment: true,
                            createdAt: true,
                        }
                    }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.medicineReviews.count({ where: { customerId } })
        ]);

        const transformedReviews = reviews.map(review => ({
            id: review.id,
            medicineId: review.medicineId,
            medicineName: review.medicine.name,
            medicineImage: review.medicine.imageUrl,
            rating: review.rating,
            comment: review.comment,
            createdAt: review.createdAt,
            updatedAt: review.updatedAt,
            status: review.status, // Add status
            suspendReason: review.suspendReason, // Add suspend reason
            suspendedAt: review.suspendedAt, // Add suspension date
            response: review.response ? {
                id: review.response.id,
                comment: review.response.comment,
                createdAt: review.response.createdAt,
            } : null,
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

const updateMedicineReviews = async (reviewId: string, customerId: string, rating: number, comment: string) => {
    try {
        // Verify review exists and belongs to the user
        const existingReview = await prisma.medicineReviews.findFirst({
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
        const updatedReview = await prisma.medicineReviews.update({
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

const deleteMedicineReviews = async (reviewId: string, customerId: string) => {
    try {
        const review = await prisma.medicineReviews.findFirst({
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

        await prisma.medicineReviews.delete({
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
            prisma.medicineReviews.findMany({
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
            prisma.medicineReviews.count({ where: { medicineId } })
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
        const result = await prisma.medicineReviews.aggregate({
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
                status: "DELIVERED",
                order: {
                    customerId: userId,
                }
            }
        });

        return !!orderItem;
    } catch (error) {
        console.error("Check user purchased error:", error);
        return false;
    }
};

const getUserReviewsOfMedicine = async (userId: string, medicineId: string) => {
    try {
        const review = await prisma.medicineReviews.findFirst({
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
        const reviews = await prisma.medicineReviews.findMany({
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
        const reviews = await prisma.medicineReviews.findMany({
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
                createdAt: true,
                status: true, // Add status
                suspendReason: true // Add suspend reason
            }
        });

        // Convert to object for easy lookup
        const reviewsMap: Record<string, {
            rating: number;
            comment: string | null;
            createdAt: Date;
            status: ReviewStatus;
            suspendReason: string | null;
        }> = {};
        reviews.forEach(review => {
            reviewsMap[review.medicineId] = {
                rating: review.rating,
                comment: review.comment,
                createdAt: review.createdAt,
                status: review.status,
                suspendReason: review.suspendReason
            };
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

//Get seller reviews with filters
const getSellerReviews = async (
    sellerId: string,
    page: number = 1,
    limit: number = 10,
    rating?: number,
    productId?: string,
    dateRange: number = 30,
    responded?: boolean,
    search?: string,
    sort: string = "newest"
) => {
    try {
        const skip = (page - 1) * limit;

        // Build where conditions
        const whereConditions: Prisma.MedicineReviewsWhereInput[] = [
            { medicine: { sellerId } }
        ];

        // Rating filter
        if (rating) {
            whereConditions.push({ rating });
        }

        // Product filter
        if (productId) {
            whereConditions.push({ medicineId: productId });
        }

        // Date range filter
        if (dateRange !== 365 && dateRange !== undefined) {
            const fromDate = new Date();
            fromDate.setDate(fromDate.getDate() - dateRange);
            whereConditions.push({ createdAt: { gte: fromDate } });
        }

        // Response status filter
        if (responded !== undefined) {
            if (responded) {
                whereConditions.push({ response: { isNot: null } });
            } else {
                whereConditions.push({ response: null });
            }
        }

        // Search filter (product name or customer name)
        if (search) {
            whereConditions.push({
                OR: [
                    { medicine: { name: { contains: search, mode: "insensitive" } } },
                    { customer: { name: { contains: search, mode: "insensitive" } } },
                    { comment: { contains: search, mode: "insensitive" } }
                ]
            });
        }

        // Build order by
        let orderBy: Prisma.MedicineReviewsOrderByWithRelationInput = {};
        switch (sort) {
            case "oldest":
                orderBy = { createdAt: "asc" };
                break;
            case "highest":
                orderBy = { rating: "desc" };
                break;
            case "lowest":
                orderBy = { rating: "asc" };
                break;
            default: // newest
                orderBy = { createdAt: "desc" };
        }

        // Execute queries
        const [reviews, total] = await Promise.all([
            prisma.medicineReviews.findMany({
                where: { AND: whereConditions },
                include: {
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            image: true,
                        }
                    },
                    medicine: {
                        select: {
                            id: true,
                            name: true,
                            imageUrl: true,
                            price: true,
                            stock: true,
                            manufacturer: true,
                            requiresPrescription: true,
                        }
                    },
                    response: {
                        select: {
                            id: true,
                            comment: true,
                            createdAt: true,
                            updatedAt: true,
                        }
                    }
                },
                orderBy,
                skip,
                take: limit,
            }),
            prisma.medicineReviews.count({
                where: { AND: whereConditions }
            })
        ]);

        // Transform reviews for frontend
        const transformedReviews = reviews.map(review => ({
            id: review.id,
            rating: review.rating,
            comment: review.comment,
            createdAt: review.createdAt,
            status: review.status,
            suspendReason: review.suspendReason,
            customer: {
                id: review.customer.id,
                name: review.customer.name,
                image: review.customer.image,
            },
            medicine: {
                id: review.medicine.id,
                name: review.medicine.name,
                imageUrl: review.medicine.imageUrl,
            },
            response: review.response ? {
                id: review.response.id,
                comment: review.response.comment,
                createdAt: review.response.createdAt,
            } : null,
        }));

        return {
            success: true,
            data: {
                reviews: transformedReviews,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            },
        };
    } catch (error) {
        console.error("Get seller reviews error:", error);
        return {
            success: false,
            message: "Failed to fetch reviews",
        };
    }
};

//Get seller review statistics
const getSellerReviewStats = async (sellerId: string) => {
    try {
        // Get all reviews for seller's products
        const reviews = await prisma.medicineReviews.findMany({
            where: {
                medicine: { sellerId }
            },
            select: {
                rating: true,
                response: true,
                createdAt: true,
            }
        });

        const totalReviews = reviews.length;

        if (totalReviews === 0) {
            return {
                success: true,
                data: {
                    averageRating: 0,
                    totalReviews: 0,
                    respondedCount: 0,
                    responseRate: 0,
                    averageResponseTime: 0,
                    lowRatingCount: 0,
                    ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
                },
            };
        }

        // Calculate average rating
        const sumRatings = reviews.reduce((acc, review) => acc + review.rating, 0);
        const averageRating = sumRatings / totalReviews;

        // Calculate response rate
        const respondedCount = reviews.filter(review => review.response !== null).length;
        const responseRate = (respondedCount / totalReviews) * 100;

        // Calculate average response time (in hours)
        const respondedReviews = reviews.filter(review => review.response !== null);
        let averageResponseTime = 0;
        if (respondedReviews.length > 0) {
            const totalResponseTime = respondedReviews.reduce((acc, review) => {
                const responseTime = review.response!.createdAt.getTime() - review.createdAt.getTime();
                return acc + responseTime;
            }, 0);
            averageResponseTime = Math.round(totalResponseTime / respondedReviews.length / (1000 * 60 * 60));
        }

        // Count low rating reviews (1-2 stars)
        const lowRatingCount = reviews.filter(review => review.rating <= 2).length;

        // Rating distribution
        const ratingCounts = {
            5: reviews.filter(review => review.rating === 5).length,
            4: reviews.filter(review => review.rating === 4).length,
            3: reviews.filter(review => review.rating === 3).length,
            2: reviews.filter(review => review.rating === 2).length,
            1: reviews.filter(review => review.rating === 1).length,
        };

        return {
            success: true,
            data: {
                averageRating: parseFloat(averageRating.toFixed(1)),
                totalReviews,
                respondedCount,
                responseRate: Math.round(responseRate),
                averageResponseTime,
                lowRatingCount,
                ratingCounts,
            },
        };
    } catch (error) {
        console.error("Get seller review stats error:", error);
        return {
            success: false,
            message: "Failed to fetch review statistics",
        };
    }
};

//Respond to a review
const respondToReview = async (reviewId: string, sellerId: string, responseText: string) => {
    try {
        // Verify the review belongs to a product owned by this seller
        const review = await prisma.medicineReviews.findFirst({
            where: {
                id: reviewId,
                medicine: { sellerId }
            },
            include: {
                medicine: {
                    select: { name: true }
                }
            }
        });

        if (!review) {
            return {
                success: false,
                message: "Review not found or you don't have permission to respond to it",
            };
        }

        // Check if response already exists
        const existingResponse = await prisma.reviewResponse.findUnique({
            where: { reviewId }
        });

        let response;
        if (existingResponse) {
            // Update existing response
            response = await prisma.reviewResponse.update({
                where: { reviewId },
                data: {
                    comment: responseText,
                    updatedAt: new Date(),
                }
            });
        } else {
            // Create new response
            response = await prisma.reviewResponse.create({
                data: {
                    reviewId,
                    comment: responseText,
                }
            });
        }

        return {
            success: true,
            message: existingResponse ? "Response updated successfully" : "Response added successfully",
            data: {
                id: response.id,
                comment: response.comment,
                createdAt: response.createdAt,
                updatedAt: response.updatedAt,
            },
        };
    } catch (error) {
        console.error("Respond to review error:", error);
        return {
            success: false,
            message: "Failed to submit response",
        };
    }
};

//Get all reviews for admin with filters
const getAllMedicineReviewsForAdmin = async (
    page: number = 1,
    limit: number = 20,
    status?: string,
    rating?: number,
    search?: string,
    sellerId?: string,
    fromDate?: Date,
    toDate?: Date,
    sort: string = "newest"
) => {
    try {
        const skip = (page - 1) * limit;

        // Build where conditions
        const whereConditions: Prisma.MedicineReviewsWhereInput[] = [];

        // Status filter
        if (status && status !== "all") {
            whereConditions.push({ status: status as ReviewStatus });
        }

        // Rating filter
        if (rating) {
            whereConditions.push({ rating });
        }

        // Seller filter
        if (sellerId) {
            whereConditions.push({ medicine: { sellerId } });
        }

        // Date range filter
        if (fromDate || toDate) {
            const dateCondition: Prisma.DateTimeFilter = {};
            if (fromDate) dateCondition.gte = fromDate;
            if (toDate) dateCondition.lte = toDate;
            whereConditions.push({ createdAt: dateCondition });
        }

        // Search filter - removed storeName search (can't search by store name directly)
        if (search) {
            whereConditions.push({
                OR: [
                    { comment: { contains: search, mode: "insensitive" } },
                    { customer: { name: { contains: search, mode: "insensitive" } } },
                    { customer: { email: { contains: search, mode: "insensitive" } } },
                    { medicine: { name: { contains: search, mode: "insensitive" } } },
                    // Remove storeName search - User doesn't have storeName
                ]
            });
        }

        // Build order by
        let orderBy: Prisma.MedicineReviewsOrderByWithRelationInput = {};
        switch (sort) {
            case "oldest":
                orderBy = { createdAt: "asc" };
                break;
            case "highest":
                orderBy = { rating: "desc" };
                break;
            case "lowest":
                orderBy = { rating: "asc" };
                break;
            default:
                orderBy = { createdAt: "desc" };
        }

        // First, get reviews with basic info
        const [reviews, total] = await Promise.all([
            prisma.medicineReviews.findMany({
                where: { AND: whereConditions },
                include: {
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            image: true,
                        }
                    },
                    medicine: {
                        select: {
                            id: true,
                            name: true,
                            imageUrl: true,
                            price: true,
                            sellerId: true,
                            seller: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                }
                            }
                        }
                    },
                    response: {
                        select: {
                            id: true,
                            comment: true,
                            createdAt: true,
                        }
                    }
                },
                orderBy,
                skip,
                take: limit,
            }),
            prisma.medicineReviews.count({ where: { AND: whereConditions } })
        ]);

        // Get seller info for all unique sellerIds from Seller model
        const sellerIds = [...new Set(reviews.map(r => r.medicine.sellerId))];
        const sellers = await prisma.seller.findMany({
            where: { userId: { in: sellerIds } },
            select: {
                userId: true,
                id: true,
                storeName: true,
            }
        });

        // Create a map for quick lookup
        const sellerMap = new Map(sellers.map(s => [s.userId, s]));

        // Transform reviews for frontend
        const transformedReviews = reviews.map(review => {
            const sellerInfo = sellerMap.get(review.medicine.sellerId);

            return {
                id: review.id,
                rating: review.rating,
                comment: review.comment,
                status: review.status,
                suspendReason: review.suspendReason,
                createdAt: review.createdAt,
                updatedAt: review.updatedAt,
                customer: {
                    id: review.customer.id,
                    name: review.customer.name,
                    email: review.customer.email,
                    image: review.customer.image,
                },
                medicine: {
                    id: review.medicine.id,
                    name: review.medicine.name,
                    imageUrl: review.medicine.imageUrl,
                    price: review.medicine.price,
                },
                seller: {
                    id: review.medicine.seller.id,
                    storeName: sellerInfo?.storeName || review.medicine.seller.name,
                    ownerName: review.medicine.seller.name,
                    ownerEmail: review.medicine.seller.email,
                },
                response: review.response,
            };
        });

        // Calculate summary stats
        const stats = await prisma.medicineReviews.aggregate({
            _count: { id: true },
            _avg: { rating: true },
        });

        const statusCounts = await prisma.medicineReviews.groupBy({
            by: ["status"],
            _count: { status: true },
        });

        const ratingDistribution = await prisma.medicineReviews.groupBy({
            by: ["rating"],
            _count: { rating: true },
        });

        const statusBreakdown = {
            APPROVED: 0,
            SUSPENDED: 0,
        };
        statusCounts.forEach(item => {
            if (item.status === "APPROVED") statusBreakdown.APPROVED = item._count.status;
            if (item.status === "SUSPENDED") statusBreakdown.SUSPENDED = item._count.status;
        });

        const ratingBreakdown = {
            1: 0, 2: 0, 3: 0, 4: 0, 5: 0,
        };
        ratingDistribution.forEach(item => {
            if (item.rating >= 1 && item.rating <= 5) {
                ratingBreakdown[item.rating as keyof typeof ratingBreakdown] = item._count.rating;
            }
        });

        return {
            success: true,
            data: {
                reviews: transformedReviews,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
                stats: {
                    totalReviews: stats._count.id,
                    averageRating: stats._avg.rating || 0,
                    approvedCount: statusBreakdown.APPROVED,
                    suspendedCount: statusBreakdown.SUSPENDED,
                    ratingDistribution: ratingBreakdown,
                },
            },
        };
    } catch (error) {
        console.error("Get all reviews for admin error:", error);
        return {
            success: false,
            message: "Failed to fetch reviews",
        };
    }
};

const getAdminMedicineReviewStats = async () => {
    try {
        const totalReviews = await prisma.medicineReviews.count();

        const approvedCount = await prisma.medicineReviews.count({
            where: { status: "APPROVED" }
        });

        const suspendedCount = await prisma.medicineReviews.count({
            where: { status: "SUSPENDED" }
        });

        const averageRating = await prisma.medicineReviews.aggregate({
            _avg: { rating: true }
        });

        const ratingDistribution = await prisma.medicineReviews.groupBy({
            by: ["rating"],
            _count: { rating: true }
        });

        const ratingBreakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        ratingDistribution.forEach(item => {
            if (item.rating >= 1 && item.rating <= 5) {
                ratingBreakdown[item.rating as keyof typeof ratingBreakdown] = item._count.rating;
            }
        });

        return {
            success: true,
            data: {
                totalReviews,
                approvedCount,
                suspendedCount,
                averageRating: averageRating._avg.rating || 0,
                ratingDistribution: ratingBreakdown,
            }
        };
    } catch (error) {
        console.error("Get admin review stats error:", error);
        return {
            success: false,
            message: "Failed to fetch review statistics",
        };
    }
};

// Update review status (approve/suspend)
const updateMedicineReviewStatus = async (
    reviewId: string,
    status: string,
    suspendReason?: string,
    adminId?: string
) => {
    void adminId;
    try {
        // Check if review exists
        const existingReview = await prisma.medicineReviews.findUnique({
            where: { id: reviewId },
            include: {
                customer: true,
                medicine: {
                    select: {
                        id: true,
                        name: true,
                        sellerId: true,
                        seller: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            }
                        }
                    }
                }
            },
        });

        if (!existingReview) {
            return {
                success: false,
                message: "Review not found",
            };
        }

        // Build update data
        const updateData: Prisma.MedicineReviewsUpdateInput = {
            status: status as ReviewStatus,
        };

        if (status === "SUSPENDED") {
            updateData.suspendReason = suspendReason || null;
            updateData.suspendedAt = new Date();
        } else {
            updateData.suspendReason = null;
            updateData.suspendedAt = null;
        }

        // Update review status
        const updatedReview = await prisma.medicineReviews.update({
            where: { id: reviewId },
            data: updateData,
        });

        // Get seller store info separately
        const sellerInfo = await prisma.seller.findUnique({
            where: { userId: existingReview.medicine.sellerId },
            select: {
                storeName: true,
            }
        });

        return {
            success: true,
            message: `Review ${status === "APPROVED" ? "approved" : "suspended"} successfully`,
            data: {
                id: updatedReview.id,
                status: updatedReview.status,
                suspendReason: updatedReview.suspendReason,
                suspendedAt: updatedReview.suspendedAt,
                updatedAt: updatedReview.updatedAt,
                customer: {
                    id: existingReview.customer.id,
                    name: existingReview.customer.name,
                    email: existingReview.customer.email,
                },
                medicine: {
                    id: existingReview.medicine.id,
                    name: existingReview.medicine.name,
                },
                seller: {
                    id: existingReview.medicine.seller.id,
                    storeName: sellerInfo?.storeName || existingReview.medicine.seller.name,
                    ownerName: existingReview.medicine.seller.name,
                    ownerEmail: existingReview.medicine.seller.email,
                },
            },
        };
    } catch (error) {
        console.error("Update review status error:", error);
        return {
            success: false,
            message: "Failed to update review status",
        };
    }
};

// Bulk update review status
const bulkUpdateMedicineReviewStatus = async (
    reviewIds: string[],
    status: string,
    suspendReason?: string,
    adminId?: string
) => {
    void adminId;
    try {
        // Build the update data object properly
        const updateData: Prisma.MedicineReviewsUpdateManyMutationInput = {
            status: status as ReviewStatus,
        };

        // Only add suspendReason if suspending
        if (status === "SUSPENDED") {
            updateData.suspendReason = suspendReason || null;
            updateData.suspendedAt = new Date();
        } else {
            updateData.suspendReason = null;
            updateData.suspendedAt = null;
        }

        const result = await prisma.$transaction(async (tx) => {
            const updatedCount = await tx.medicineReviews.updateMany({
                where: {
                    id: { in: reviewIds },
                },
                data: updateData,
            });

            return updatedCount.count;
        });

        return {
            success: true,
            message: `${result} review(s) ${status === "APPROVED" ? "approved" : "suspended"} successfully`,
            data: {
                updatedCount: result,
            },
        };
    } catch (error) {
        console.error("Bulk update review status error:", error);
        return {
            success: false,
            message: "Failed to update review statuses",
        };
    }
};

export const MedicineReviewService = {
    createMedicineReviews,
    getMyMedicineReviews,
    updateMedicineReviews,
    deleteMedicineReviews,
    getMedicineReviews,
    getMedicineRating,
    checkUserPurchased,
    getUserReviewsOfMedicine,
    getRecentMedicineReviews,
    getUserReviewsForOrder,
    getSellerReviews,
    getSellerReviewStats,
    respondToReview,
    getAllMedicineReviewsForAdmin,
    getAdminMedicineReviewStats,
    updateMedicineReviewStatus,
    bulkUpdateMedicineReviewStatus
};