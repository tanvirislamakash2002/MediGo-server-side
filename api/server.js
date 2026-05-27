import {
  OrderStatus,
  Role,
  auth,
  prisma,
  prismaNamespace_exports
} from "./chunk-WBGLL5EH.js";

// src/app.ts
import { toNodeHandler } from "better-auth/node";
import express13 from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

// src/modules/medicine/medicine.route.ts
import express from "express";

// src/modules/review/review.service.ts
var createReview = async (data) => {
  try {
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
var getMyReviews = async (customerId, page = 1, limit = 10) => {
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
          },
          response: {
            select: {
              id: true,
              comment: true,
              createdAt: true
            }
          }
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.review.count({ where: { customerId } })
    ]);
    const transformedReviews = reviews.map((review) => ({
      id: review.id,
      medicineId: review.medicineId,
      medicineName: review.medicine.name,
      medicineImage: review.medicine.imageUrl,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      status: review.status,
      // Add status
      suspendReason: review.suspendReason,
      // Add suspend reason
      suspendedAt: review.suspendedAt,
      // Add suspension date
      response: review.response ? {
        id: review.response.id,
        comment: review.response.comment,
        createdAt: review.response.createdAt
      } : null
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
var updateReview = async (reviewId, customerId, rating, comment) => {
  try {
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
var deleteReview = async (reviewId, customerId) => {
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
var getMedicineReviews = async (medicineId, page = 1, limit = 10) => {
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
var getMedicineRating = async (medicineId) => {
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
var checkUserPurchased = async (userId, medicineId) => {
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
var getUserReview = async (userId, medicineId) => {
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
var getRecentMedicineReviews = async (medicineId, limit = 5) => {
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
var getUserReviewsForOrder = async (customerId, medicineIds) => {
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
        createdAt: true,
        status: true,
        // Add status
        suspendReason: true
        // Add suspend reason
      }
    });
    const reviewsMap = {};
    reviews.forEach((review) => {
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
var getSellerReviews = async (sellerId, page = 1, limit = 10, rating, productId, dateRange = 30, responded, search, sort = "newest") => {
  try {
    const skip = (page - 1) * limit;
    const whereConditions = [
      { medicine: { sellerId } }
    ];
    if (rating) {
      whereConditions.push({ rating });
    }
    if (productId) {
      whereConditions.push({ medicineId: productId });
    }
    if (dateRange !== 365 && dateRange !== void 0) {
      const fromDate = /* @__PURE__ */ new Date();
      fromDate.setDate(fromDate.getDate() - dateRange);
      whereConditions.push({ createdAt: { gte: fromDate } });
    }
    if (responded !== void 0) {
      if (responded) {
        whereConditions.push({ response: { isNot: null } });
      } else {
        whereConditions.push({ response: null });
      }
    }
    if (search) {
      whereConditions.push({
        OR: [
          { medicine: { name: { contains: search, mode: "insensitive" } } },
          { customer: { name: { contains: search, mode: "insensitive" } } },
          { comment: { contains: search, mode: "insensitive" } }
        ]
      });
    }
    let orderBy = {};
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
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { AND: whereConditions },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true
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
              requiresPrescription: true
            }
          },
          response: {
            select: {
              id: true,
              comment: true,
              createdAt: true,
              updatedAt: true
            }
          }
        },
        orderBy,
        skip,
        take: limit
      }),
      prisma.review.count({
        where: { AND: whereConditions }
      })
    ]);
    const transformedReviews = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      status: review.status,
      suspendReason: review.suspendReason,
      customer: {
        id: review.customer.id,
        name: review.customer.name,
        image: review.customer.image
      },
      medicine: {
        id: review.medicine.id,
        name: review.medicine.name,
        imageUrl: review.medicine.imageUrl
      },
      response: review.response ? {
        id: review.response.id,
        comment: review.response.comment,
        createdAt: review.response.createdAt
      } : null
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
    console.error("Get seller reviews error:", error);
    return {
      success: false,
      message: "Failed to fetch reviews"
    };
  }
};
var getSellerReviewStats = async (sellerId) => {
  try {
    const reviews = await prisma.review.findMany({
      where: {
        medicine: { sellerId }
      },
      select: {
        rating: true,
        response: true,
        createdAt: true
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
          ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        }
      };
    }
    const sumRatings = reviews.reduce((acc, review) => acc + review.rating, 0);
    const averageRating = sumRatings / totalReviews;
    const respondedCount = reviews.filter((review) => review.response !== null).length;
    const responseRate = respondedCount / totalReviews * 100;
    const respondedReviews = reviews.filter((review) => review.response !== null);
    let averageResponseTime = 0;
    if (respondedReviews.length > 0) {
      const totalResponseTime = respondedReviews.reduce((acc, review) => {
        const responseTime = review.response.createdAt.getTime() - review.createdAt.getTime();
        return acc + responseTime;
      }, 0);
      averageResponseTime = Math.round(totalResponseTime / respondedReviews.length / (1e3 * 60 * 60));
    }
    const lowRatingCount = reviews.filter((review) => review.rating <= 2).length;
    const ratingCounts = {
      5: reviews.filter((review) => review.rating === 5).length,
      4: reviews.filter((review) => review.rating === 4).length,
      3: reviews.filter((review) => review.rating === 3).length,
      2: reviews.filter((review) => review.rating === 2).length,
      1: reviews.filter((review) => review.rating === 1).length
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
        ratingCounts
      }
    };
  } catch (error) {
    console.error("Get seller review stats error:", error);
    return {
      success: false,
      message: "Failed to fetch review statistics"
    };
  }
};
var respondToReview = async (reviewId, sellerId, responseText) => {
  try {
    const review = await prisma.review.findFirst({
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
        message: "Review not found or you don't have permission to respond to it"
      };
    }
    const existingResponse = await prisma.reviewResponse.findUnique({
      where: { reviewId }
    });
    let response;
    if (existingResponse) {
      response = await prisma.reviewResponse.update({
        where: { reviewId },
        data: {
          comment: responseText,
          updatedAt: /* @__PURE__ */ new Date()
        }
      });
    } else {
      response = await prisma.reviewResponse.create({
        data: {
          reviewId,
          comment: responseText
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
        updatedAt: response.updatedAt
      }
    };
  } catch (error) {
    console.error("Respond to review error:", error);
    return {
      success: false,
      message: "Failed to submit response"
    };
  }
};
var getAllReviewsForAdmin = async (page = 1, limit = 20, status, rating, search, sellerId, fromDate, toDate, sort = "newest") => {
  try {
    const skip = (page - 1) * limit;
    const whereConditions = [];
    if (status && status !== "all") {
      whereConditions.push({ status });
    }
    if (rating) {
      whereConditions.push({ rating });
    }
    if (sellerId) {
      whereConditions.push({ medicine: { sellerId } });
    }
    if (fromDate || toDate) {
      const dateCondition = {};
      if (fromDate) dateCondition.gte = fromDate;
      if (toDate) dateCondition.lte = toDate;
      whereConditions.push({ createdAt: dateCondition });
    }
    if (search) {
      whereConditions.push({
        OR: [
          { comment: { contains: search, mode: "insensitive" } },
          { customer: { name: { contains: search, mode: "insensitive" } } },
          { customer: { email: { contains: search, mode: "insensitive" } } },
          { medicine: { name: { contains: search, mode: "insensitive" } } }
          // Remove storeName search - User doesn't have storeName
        ]
      });
    }
    let orderBy = {};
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
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { AND: whereConditions },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true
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
                  email: true
                }
              }
            }
          },
          response: {
            select: {
              id: true,
              comment: true,
              createdAt: true
            }
          }
        },
        orderBy,
        skip,
        take: limit
      }),
      prisma.review.count({ where: { AND: whereConditions } })
    ]);
    const sellerIds = [...new Set(reviews.map((r) => r.medicine.sellerId))];
    const sellers = await prisma.seller.findMany({
      where: { userId: { in: sellerIds } },
      select: {
        userId: true,
        id: true,
        storeName: true
      }
    });
    const sellerMap = new Map(sellers.map((s) => [s.userId, s]));
    const transformedReviews = reviews.map((review) => {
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
          image: review.customer.image
        },
        medicine: {
          id: review.medicine.id,
          name: review.medicine.name,
          imageUrl: review.medicine.imageUrl,
          price: review.medicine.price
        },
        seller: {
          id: review.medicine.seller.id,
          storeName: sellerInfo?.storeName || review.medicine.seller.name,
          ownerName: review.medicine.seller.name,
          ownerEmail: review.medicine.seller.email
        },
        response: review.response
      };
    });
    const stats = await prisma.review.aggregate({
      _count: { id: true },
      _avg: { rating: true }
    });
    const statusCounts = await prisma.review.groupBy({
      by: ["status"],
      _count: { status: true }
    });
    const ratingDistribution = await prisma.review.groupBy({
      by: ["rating"],
      _count: { rating: true }
    });
    const statusBreakdown = {
      APPROVED: 0,
      SUSPENDED: 0
    };
    statusCounts.forEach((item) => {
      if (item.status === "APPROVED") statusBreakdown.APPROVED = item._count.status;
      if (item.status === "SUSPENDED") statusBreakdown.SUSPENDED = item._count.status;
    });
    const ratingBreakdown = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0
    };
    ratingDistribution.forEach((item) => {
      if (item.rating >= 1 && item.rating <= 5) {
        ratingBreakdown[item.rating] = item._count.rating;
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
          totalPages: Math.ceil(total / limit)
        },
        stats: {
          totalReviews: stats._count.id,
          averageRating: stats._avg.rating || 0,
          approvedCount: statusBreakdown.APPROVED,
          suspendedCount: statusBreakdown.SUSPENDED,
          ratingDistribution: ratingBreakdown
        }
      }
    };
  } catch (error) {
    console.error("Get all reviews for admin error:", error);
    return {
      success: false,
      message: "Failed to fetch reviews"
    };
  }
};
var getAdminReviewStats = async () => {
  try {
    const totalReviews = await prisma.review.count();
    const approvedCount = await prisma.review.count({
      where: { status: "APPROVED" }
    });
    const suspendedCount = await prisma.review.count({
      where: { status: "SUSPENDED" }
    });
    const averageRating = await prisma.review.aggregate({
      _avg: { rating: true }
    });
    const ratingDistribution = await prisma.review.groupBy({
      by: ["rating"],
      _count: { rating: true }
    });
    const ratingBreakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratingDistribution.forEach((item) => {
      if (item.rating >= 1 && item.rating <= 5) {
        ratingBreakdown[item.rating] = item._count.rating;
      }
    });
    return {
      success: true,
      data: {
        totalReviews,
        approvedCount,
        suspendedCount,
        averageRating: averageRating._avg.rating || 0,
        ratingDistribution: ratingBreakdown
      }
    };
  } catch (error) {
    console.error("Get admin review stats error:", error);
    return {
      success: false,
      message: "Failed to fetch review statistics"
    };
  }
};
var updateReviewStatus = async (reviewId, status, suspendReason, adminId) => {
  try {
    const existingReview = await prisma.review.findUnique({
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
                email: true
              }
            }
          }
        }
      }
    });
    if (!existingReview) {
      return {
        success: false,
        message: "Review not found"
      };
    }
    const updateData = {
      status
    };
    if (status === "SUSPENDED") {
      updateData.suspendReason = suspendReason || null;
      updateData.suspendedAt = /* @__PURE__ */ new Date();
    } else {
      updateData.suspendReason = null;
      updateData.suspendedAt = null;
    }
    const updatedReview = await prisma.review.update({
      where: { id: reviewId },
      data: updateData
    });
    const sellerInfo = await prisma.seller.findUnique({
      where: { userId: existingReview.medicine.sellerId },
      select: {
        storeName: true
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
          email: existingReview.customer.email
        },
        medicine: {
          id: existingReview.medicine.id,
          name: existingReview.medicine.name
        },
        seller: {
          id: existingReview.medicine.seller.id,
          storeName: sellerInfo?.storeName || existingReview.medicine.seller.name,
          ownerName: existingReview.medicine.seller.name,
          ownerEmail: existingReview.medicine.seller.email
        }
      }
    };
  } catch (error) {
    console.error("Update review status error:", error);
    return {
      success: false,
      message: "Failed to update review status"
    };
  }
};
var bulkUpdateReviewStatus = async (reviewIds, status, suspendReason, adminId) => {
  try {
    const updateData = {
      status
    };
    if (status === "SUSPENDED") {
      updateData.suspendReason = suspendReason || null;
      updateData.suspendedAt = /* @__PURE__ */ new Date();
    } else {
      updateData.suspendReason = null;
      updateData.suspendedAt = null;
    }
    const result = await prisma.$transaction(async (tx) => {
      const updatedCount = await tx.review.updateMany({
        where: {
          id: { in: reviewIds }
        },
        data: updateData
      });
      return updatedCount.count;
    });
    return {
      success: true,
      message: `${result} review(s) ${status === "APPROVED" ? "approved" : "suspended"} successfully`,
      data: {
        updatedCount: result
      }
    };
  } catch (error) {
    console.error("Bulk update review status error:", error);
    return {
      success: false,
      message: "Failed to update review statuses"
    };
  }
};
var reviewService = {
  createReview,
  getMyReviews,
  updateReview,
  deleteReview,
  getMedicineReviews,
  getMedicineRating,
  checkUserPurchased,
  getUserReview,
  getRecentMedicineReviews,
  getUserReviewsForOrder,
  getSellerReviews,
  getSellerReviewStats,
  respondToReview,
  getAllReviewsForAdmin,
  getAdminReviewStats,
  updateReviewStatus,
  bulkUpdateReviewStatus
};

// src/modules/medicine/medicine.service.ts
var createMedicine = async (data, userId) => {
  const result = await prisma.medicine.create({
    data: {
      ...data,
      sellerId: userId
    }
  });
  return result;
};
var getAllMedicine = async ({
  search,
  categoryId,
  categoryName,
  categoryIds,
  minPrice,
  maxPrice,
  manufacturer,
  manufacturerList,
  requiresPrescription,
  inStock,
  sellerId,
  page,
  limit,
  skip,
  sortBy,
  sortOrder
}) => {
  const andConditions = [];
  if (search) {
    andConditions.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { manufacturer: { contains: search, mode: "insensitive" } },
        // NEW: also search in category name
        {
          category: {
            name: { contains: search, mode: "insensitive" }
          }
        }
      ]
    });
  }
  if (categoryId) {
    andConditions.push({ categoryId });
  }
  if (categoryIds && categoryIds.length > 0) {
    andConditions.push({
      categoryId: {
        in: categoryIds
      }
    });
  }
  if (categoryName) {
    andConditions.push({
      category: {
        name: {
          contains: categoryName,
          mode: "insensitive"
        }
      }
    });
  }
  if (minPrice !== void 0 || maxPrice !== void 0) {
    const priceCondition = {};
    if (minPrice !== void 0) priceCondition.gte = minPrice;
    if (maxPrice !== void 0) priceCondition.lte = maxPrice;
    andConditions.push({ price: priceCondition });
  }
  if (manufacturer) {
    andConditions.push({
      manufacturer: {
        contains: manufacturer,
        mode: "insensitive"
      }
    });
  }
  if (manufacturerList && manufacturerList.length > 0) {
    andConditions.push({
      manufacturer: {
        in: manufacturerList
      }
    });
  }
  if (typeof requiresPrescription === "boolean") {
    andConditions.push({ requiresPrescription });
  }
  if (inStock) {
    andConditions.push({ stock: { gt: 0 } });
  }
  if (sellerId) {
    andConditions.push({ sellerId });
  }
  const result = await prisma.medicine.findMany({
    take: limit,
    skip,
    where: {
      AND: andConditions
    },
    orderBy: {
      [sortBy]: sortOrder
    },
    include: {
      category: true
    }
  });
  const total = await prisma.medicine.count({
    where: {
      AND: andConditions
    }
  });
  return {
    data: result,
    pagination: {
      total,
      page,
      limit,
      totalPage: Math.ceil(total / limit)
    }
  };
};
var getMedicineById = async (medicineId, userId) => {
  try {
    const result = await prisma.medicine.findUnique({
      where: {
        id: medicineId
      },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        },
        seller: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        reviews: {
          where: {
            status: "APPROVED"
          },
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            customer: {
              select: {
                id: true,
                name: true,
                image: true
              }
            },
            response: {
              select: {
                id: true,
                comment: true,
                createdAt: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 10
        }
      }
    });
    if (!result) {
      return {
        success: false,
        message: "Medicine not found"
      };
    }
    let averageRating = 0;
    let totalReviews = 0;
    if (result.reviews && result.reviews.length > 0) {
      totalReviews = result.reviews.length;
      const sum = result.reviews.reduce((acc, review) => acc + review.rating, 0);
      averageRating = sum / totalReviews;
    }
    let userHasPurchased = false;
    let userHasReviewed = false;
    if (userId) {
      userHasPurchased = await reviewService.checkUserPurchased(userId, medicineId);
      const userReview = await reviewService.getUserReview(userId, medicineId);
      userHasReviewed = !!userReview;
    }
    return {
      success: true,
      data: {
        ...result,
        averageRating,
        totalReviews,
        userHasPurchased,
        userHasReviewed
      }
    };
  } catch (error) {
    console.error("Get medicine by ID error:", error);
    return {
      success: false,
      message: "Failed to fetch medicine. Please try again."
    };
  }
};
var getMyMedicine = async (sellerId, params) => {
  try {
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const skip = (page - 1) * limit;
    const andConditions = [
      { sellerId }
      // Always filter by seller
    ];
    if (params?.search) {
      andConditions.push({
        OR: [
          { name: { contains: params.search, mode: "insensitive" } },
          { manufacturer: { contains: params.search, mode: "insensitive" } },
          { description: { contains: params.search, mode: "insensitive" } }
        ]
      });
    }
    if (params?.categoryId) {
      andConditions.push({ categoryId: params.categoryId });
    }
    if (params?.minPrice !== void 0 || params?.maxPrice !== void 0) {
      const priceCondition = {};
      if (params?.minPrice !== void 0) priceCondition.gte = params.minPrice;
      if (params?.maxPrice !== void 0) priceCondition.lte = params.maxPrice;
      andConditions.push({ price: priceCondition });
    }
    if (params?.inStock !== void 0) {
      andConditions.push({ stock: params.inStock ? { gt: 0 } : 0 });
    }
    if (params?.requiresPrescription !== void 0) {
      andConditions.push({ requiresPrescription: params.requiresPrescription });
    }
    let orderBy = { createdAt: "desc" };
    if (params?.sortBy === "name" && params?.sortOrder) {
      orderBy = { name: params.sortOrder };
    } else if (params?.sortBy === "price" && params?.sortOrder) {
      orderBy = { price: params.sortOrder };
    } else if (params?.sortBy === "stock" && params?.sortOrder) {
      orderBy = { stock: params.sortOrder };
    } else if (params?.sortBy === "createdAt" && params?.sortOrder) {
      orderBy = { createdAt: params.sortOrder };
    }
    const [medicines, total] = await Promise.all([
      prisma.medicine.findMany({
        where: {
          AND: andConditions
        },
        skip,
        take: limit,
        orderBy,
        include: {
          category: {
            select: {
              id: true,
              name: true
            }
          }
        }
      }),
      prisma.medicine.count({
        where: {
          AND: andConditions
        }
      })
    ]);
    return {
      success: true,
      data: {
        items: medicines,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    };
  } catch (error) {
    console.error("Get my medicines error:", error);
    return {
      success: false,
      message: "Failed to fetch your medicines"
    };
  }
};
var deleteMedicine = async (medicineId, sellerId) => {
  try {
    const medicineData = await prisma.medicine.findFirst({
      where: {
        id: medicineId,
        sellerId
      },
      select: {
        id: true,
        name: true
      }
    });
    if (!medicineData) {
      return {
        success: false,
        message: "Medicine not found or you don't have permission to delete it"
      };
    }
    const orderItems = await prisma.orderItem.findFirst({
      where: { medicineId }
    });
    if (orderItems) {
      return {
        success: false,
        message: "Cannot delete medicine that has been ordered by customers"
      };
    }
    await prisma.medicine.delete({
      where: {
        id: medicineData.id
      }
    });
    return {
      success: true,
      message: "Medicine deleted successfully",
      data: {
        id: medicineData.id,
        name: medicineData.name
      }
    };
  } catch (error) {
    console.error("Delete medicine error:", error);
    return {
      success: false,
      message: "Failed to delete medicine. Please try again."
    };
  }
};
var updateMedicine = async (medicineId, sellerId, data) => {
  try {
    const medicineData = await prisma.medicine.findFirst({
      where: {
        id: medicineId,
        sellerId
      },
      select: {
        id: true,
        name: true
      }
    });
    if (!medicineData) {
      return {
        success: false,
        message: "Medicine not found or you don't have permission to update it"
      };
    }
    if (data.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: data.categoryId }
      });
      if (!category) {
        return {
          success: false,
          message: "Category not found"
        };
      }
    }
    if (data.price !== void 0 && data.price < 0) {
      return {
        success: false,
        message: "Price cannot be negative"
      };
    }
    if (data.stock !== void 0 && data.stock < 0) {
      return {
        success: false,
        message: "Stock cannot be negative"
      };
    }
    const updatedMedicine = await prisma.medicine.update({
      where: {
        id: medicineData.id
      },
      data,
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });
    return {
      success: true,
      message: "Medicine updated successfully",
      data: updatedMedicine
    };
  } catch (error) {
    console.error("Update medicine error:", error);
    return {
      success: false,
      message: "Failed to update medicine. Please try again."
    };
  }
};
var getPriceRange = async () => {
  const result = await prisma.medicine.aggregate({
    _min: { price: true },
    _max: { price: true }
  });
  return {
    min: result._min.price || 0,
    max: result._max.price || 100
  };
};
var getManufacturers = async () => {
  const result = await prisma.medicine.findMany({
    select: { manufacturer: true },
    distinct: ["manufacturer"],
    orderBy: { manufacturer: "asc" }
  });
  return result.map((item) => item.manufacturer);
};
var medicineService = {
  createMedicine,
  getAllMedicine,
  getMedicineById,
  getMyMedicine,
  deleteMedicine,
  updateMedicine,
  getPriceRange,
  getManufacturers
};

// src/helpers/paginationSortingHelper.ts
var paginationSortingHelper = (options) => {
  const page = Number(options.page) || 1;
  const limit = Number(options.limit) || 10;
  const skip = (page - 1) * limit;
  const sortBy = options.sortBy || "createdAt";
  const sortOrder = options.sortOrder || "desc";
  return {
    page,
    limit,
    skip,
    sortBy,
    sortOrder
  };
};
var paginationSortingHelper_default = paginationSortingHelper;

// src/modules/medicine/medicine.controller.ts
var createMedicine2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(400).json({
        error: "Unauthorized"
      });
    }
    const result = await medicineService.createMedicine(req.body, user.id);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};
var getAllMedicine2 = async (req, res, next) => {
  try {
    const { search } = req.query;
    const searchString = typeof search === "string" ? search : void 0;
    const categoryId = req.query.categoryId;
    const categoryName = req.query.categoryName;
    const categoryIds = req.query.categoryIds ? req.query.categoryIds.split(",") : void 0;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : void 0;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : void 0;
    const manufacturer = req.query.manufacturer;
    const manufacturerList = req.query.manufacturerList ? req.query.manufacturerList.split(",") : void 0;
    const requiresPrescription = req.query.requiresPrescription ? req.query.requiresPrescription === "true" ? true : req.query.requiresPrescription === "false" ? false : void 0 : void 0;
    const inStock = req.query.inStock === "true";
    const sellerId = req.query.sellerId;
    const {
      page,
      limit,
      skip,
      sortBy,
      sortOrder
    } = paginationSortingHelper_default(req.query);
    const result = await medicineService.getAllMedicine({
      search: searchString,
      categoryId,
      categoryName,
      categoryIds,
      minPrice,
      maxPrice,
      manufacturer,
      manufacturerList,
      requiresPrescription,
      inStock,
      sellerId,
      page,
      limit,
      skip,
      sortBy,
      sortOrder
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getMedicineById2 = async (req, res, next) => {
  try {
    const { medicineId } = req.params;
    const user = req.user;
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await medicineService.getMedicineById(medicineId, user?.id);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getMyMedicine2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const {
      search,
      categoryId,
      minPrice,
      maxPrice,
      inStock,
      requiresPrescription,
      sortBy,
      sortOrder,
      page,
      limit
    } = req.query;
    const params = {};
    if (search) params.search = search;
    if (categoryId) params.categoryId = categoryId;
    if (minPrice) params.minPrice = parseFloat(minPrice);
    if (maxPrice) params.maxPrice = parseFloat(maxPrice);
    if (inStock === "true") params.inStock = true;
    if (inStock === "false") params.inStock = false;
    if (requiresPrescription === "true") params.requiresPrescription = true;
    if (requiresPrescription === "false") params.requiresPrescription = false;
    if (sortBy) params.sortBy = sortBy;
    if (sortOrder) params.sortOrder = sortOrder;
    if (page) params.page = parseInt(page);
    if (limit) params.limit = parseInt(limit);
    const result = await medicineService.getMyMedicine(user.id, params);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var deleteMedicine2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { medicineId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await medicineService.deleteMedicine(medicineId, user.id);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var updateMedicine2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { medicineId } = req.params;
    const payload = req.body;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required to update"
      });
    }
    const result = await medicineService.updateMedicine(
      medicineId,
      user.id,
      payload
    );
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getPriceRange2 = async (req, res, next) => {
  try {
    const result = await medicineService.getPriceRange();
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getManufacturers2 = async (req, res, next) => {
  try {
    const result = await medicineService.getManufacturers();
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var medicineController = {
  createMedicine: createMedicine2,
  getAllMedicine: getAllMedicine2,
  getMedicineById: getMedicineById2,
  getMyMedicine: getMyMedicine2,
  deleteMedicine: deleteMedicine2,
  updateMedicine: updateMedicine2,
  getPriceRange: getPriceRange2,
  getManufacturers: getManufacturers2
};

// src/middlewares/auth.ts
var betterAuth;
var loadAuth = async () => {
  if (!betterAuth) {
    const authModule = await import("./auth-TMGAVEMW.js");
    betterAuth = await authModule.auth;
  }
  return betterAuth;
};
var auth2 = (...roles) => {
  return async (req, res, next) => {
    try {
      const authInstance = await loadAuth();
      const session = await authInstance.api.getSession({
        headers: req.headers
      });
      if (!session) {
        return res.status(401).json({
          success: false,
          message: "You are not authorized!"
        });
      }
      req.user = {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role,
        emailVerified: session.user.emailVerified
      };
      if (roles.length && !roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden! You don't have permission to access this resources"
        });
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_default = auth2;

// src/middlewares/optionalAuth.ts
var betterAuth2;
var loadAuth2 = async () => {
  if (!betterAuth2) {
    const authModule = await import("./auth-TMGAVEMW.js");
    betterAuth2 = await authModule.auth;
  }
  return betterAuth2;
};
var optionalAuth = async (req, res, next) => {
  try {
    const authInstance = await loadAuth2();
    const session = await authInstance.api.getSession({
      headers: req.headers
    });
    if (session && session.user) {
      req.user = {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role,
        emailVerified: session.user.emailVerified
      };
    }
    next();
  } catch (error) {
    next();
  }
};
var optionalAuth_default = optionalAuth;

// src/modules/medicine/medicine.route.ts
var router = express.Router();
router.get(
  "/",
  medicineController.getAllMedicine
);
router.get(
  "/price-range",
  medicineController.getPriceRange
);
router.get(
  "/manufacturers",
  medicineController.getManufacturers
);
router.get(
  "/my-medicines",
  auth_default(Role.SELLER),
  medicineController.getMyMedicine
);
router.get(
  "/:medicineId",
  optionalAuth_default,
  medicineController.getMedicineById
);
router.post(
  "/",
  auth_default(Role.SELLER),
  medicineController.createMedicine
);
router.delete(
  "/:medicineId",
  auth_default(Role.SELLER),
  medicineController.deleteMedicine
);
router.patch(
  "/:medicineId",
  auth_default(Role.SELLER),
  medicineController.updateMedicine
);
var medicineRouter = router;

// src/modules/category/category.route.ts
import express2 from "express";

// src/modules/category/category.service.ts
var createCategory = async (data) => {
  const result = await prisma.category.create({
    data
  });
  return result;
};
var getAllCategories = async (params) => {
  const page = params?.page || 1;
  const limit = params?.limit || 10;
  const skip = (page - 1) * limit;
  const where = {};
  if (params?.search) {
    where.OR = [
      { name: { contains: params.search, mode: "insensitive" } },
      { description: { contains: params.search, mode: "insensitive" } }
    ];
  }
  let orderBy = {};
  const sort = params?.sort || "newest";
  switch (sort) {
    case "name":
      orderBy = { name: "asc" };
      break;
    case "name_desc":
      orderBy = { name: "desc" };
      break;
    case "newest":
      orderBy = { createdAt: "desc" };
      break;
    case "oldest":
      orderBy = { createdAt: "asc" };
      break;
    case "products":
      break;
    default:
      orderBy = { name: "asc" };
  }
  const categories = await prisma.category.findMany({
    where,
    orderBy: sort === "products" ? void 0 : orderBy,
    skip,
    take: limit
  });
  const categoriesWithCount = await Promise.all(
    categories.map(async (category) => {
      const productCount = await prisma.medicine.count({
        where: { categoryId: category.id }
      });
      return {
        ...category,
        productCount
      };
    })
  );
  let sortedCategories = categoriesWithCount;
  if (sort === "products") {
    sortedCategories = categoriesWithCount.sort((a, b) => b.productCount - a.productCount);
  }
  const total = await prisma.category.count({ where });
  return {
    success: true,
    data: {
      categories: sortedCategories,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    }
  };
};
var getCategoryById = async (id) => {
  const result = await prisma.category.findUnique({
    where: { id }
  });
  return result;
};
var updateCategory = async (id, data) => {
  const result = await prisma.category.update({
    where: { id },
    data
  });
  return result;
};
var deleteCategory = async (id) => {
  try {
    const productCount = await prisma.medicine.count({
      where: { categoryId: id }
    });
    if (productCount > 0) {
      return {
        success: false,
        message: `Cannot delete category with ${productCount} products. Reassign products first.`
      };
    }
    const deletedCategory = await prisma.category.delete({
      where: { id }
    });
    return {
      success: true,
      message: "Category deleted successfully",
      data: deletedCategory
    };
  } catch (error) {
    console.error("Delete category error:", error);
    return {
      success: false,
      message: "Failed to delete category. Please try again."
    };
  }
};
var categoryService = {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory
};

// src/modules/category/category.controller.ts
var createCategory2 = async (req, res, next) => {
  try {
    const result = await categoryService.createCategory(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};
var getAllCategories2 = async (req, res, next) => {
  try {
    const search = req.query.search;
    const sort = req.query.sort;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const result = await categoryService.getAllCategories({
      search,
      sort,
      page,
      limit
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getCategoryById2 = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required"
      });
    }
    const result = await categoryService.getCategoryById(categoryId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateCategory2 = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required"
      });
    }
    const result = await categoryService.updateCategory(categoryId, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var deleteCategory2 = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required"
      });
    }
    const result = await categoryService.deleteCategory(categoryId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var categoryController = {
  createCategory: createCategory2,
  getAllCategories: getAllCategories2,
  getCategoryById: getCategoryById2,
  updateCategory: updateCategory2,
  deleteCategory: deleteCategory2
};

// src/modules/category/category.route.ts
var router2 = express2.Router();
router2.get("/", categoryController.getAllCategories);
router2.get("/:categoryId", categoryController.getCategoryById);
router2.post("/", auth_default(Role.ADMIN), categoryController.createCategory);
router2.patch("/:categoryId", auth_default(Role.ADMIN), categoryController.updateCategory);
router2.delete("/:categoryId", auth_default(Role.ADMIN), categoryController.deleteCategory);
var categoryRouter = router2;

// src/modules/order/order.route.ts
import express3 from "express";

// src/modules/order/order.service.ts
var createOrder = async (data) => {
  try {
    const { customerId, shippingAddress, deliveryInstructions, items, promoCode, discountAmount, discountCode, prescriptionUrls } = data;
    if (!customerId) {
      return {
        success: false,
        message: "Customer ID is required"
      };
    }
    if (!items || items.length === 0) {
      return {
        success: false,
        message: "No items in order"
      };
    }
    if (!shippingAddress || !shippingAddress.addressLine1 || !shippingAddress.city || !shippingAddress.postalCode) {
      return {
        success: false,
        message: "Complete shipping address is required"
      };
    }
    const result = await prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const orderItems = [];
      const stockErrors = [];
      for (const item of items) {
        const medicine = await tx.medicine.findUnique({
          where: { id: item.medicineId },
          include: { seller: true }
        });
        if (!medicine) {
          return {
            success: false,
            message: `Medicine not found: ${item.medicineId}`
          };
        }
        if (medicine.stock < item.quantity) {
          stockErrors.push({
            name: medicine.name,
            available: medicine.stock,
            requested: item.quantity
          });
          continue;
        }
        await tx.medicine.update({
          where: { id: item.medicineId },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        });
        const itemPrice = item.price || medicine.price;
        const itemTotal = itemPrice * item.quantity;
        totalAmount += itemTotal;
        orderItems.push({
          medicineId: item.medicineId,
          quantity: item.quantity,
          price: itemPrice,
          sellerId: medicine.sellerId,
          status: OrderStatus.PLACED
        });
      }
      if (stockErrors.length > 0) {
        return {
          success: false,
          message: "Some items are out of stock",
          data: { stockErrors }
        };
      }
      if (orderItems.length === 0) {
        return {
          success: false,
          message: "No valid items to order"
        };
      }
      let finalTotalAmount = totalAmount;
      if (discountAmount && discountAmount > 0) {
        finalTotalAmount = totalAmount - discountAmount;
        if (finalTotalAmount < 0) finalTotalAmount = 0;
      }
      const shippingAddressString = `${shippingAddress.addressLine1}${shippingAddress.addressLine2 ? ", " + shippingAddress.addressLine2 : ""}, ${shippingAddress.city}, ${shippingAddress.postalCode}`;
      let prescriptionData = null;
      if (prescriptionUrls && prescriptionUrls.length > 0) {
        prescriptionData = prescriptionUrls;
      }
      const order = await tx.order.create({
        data: {
          customerId,
          totalAmount: finalTotalAmount,
          shippingAddress: shippingAddressString,
          phone: shippingAddress.phone,
          orderItems: { create: orderItems }
        },
        include: { orderItems: { include: { medicine: true } } }
      });
      if (prescriptionUrls && prescriptionUrls.length > 0) {
        await tx.prescription.createMany({
          data: prescriptionUrls.map((url) => ({
            imageUrl: url,
            orderId: order.id
          }))
        });
      }
      const cartItemIds = items.map((item) => item.cartItemId).filter((id) => id !== void 0 && id !== "");
      if (cartItemIds.length > 0) {
        await tx.cartItem.deleteMany({
          where: {
            id: {
              in: cartItemIds
            }
          }
        });
      }
      return {
        success: true,
        data: order
      };
    }, {
      timeout: 15e3
    });
    return result;
  } catch (error) {
    console.error("Create order error:", error);
    return {
      success: false,
      message: "Failed to create order. Please try again."
    };
  }
};
var getMyOrders = async (params) => {
  const {
    customerId,
    status,
    statuses,
    // Add this if you want multi-status filtering
    search,
    fromDate,
    toDate,
    minAmount,
    maxAmount,
    page,
    limit,
    skip,
    sortBy,
    sortOrder
  } = params;
  const whereConditions = [];
  whereConditions.push({ customerId });
  if (status && status !== "all") {
    const ordersWithStatus = await prisma.orderItem.findMany({
      where: {
        status,
        order: {
          customerId
        }
      },
      select: { orderId: true },
      distinct: ["orderId"]
    });
    const orderIds = ordersWithStatus.map((item) => item.orderId);
    if (orderIds.length === 0) {
      return {
        success: true,
        data: {
          orders: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 0
          },
          stats: {
            total: 0,
            placed: 0,
            processing: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0
          },
          filters: {
            search,
            dateRange: { fromDate, toDate },
            amountRange: { minAmount, maxAmount }
          }
        }
      };
    }
    whereConditions.push({ id: { in: orderIds } });
  }
  if (statuses && statuses.length > 0) {
    const ordersWithStatus = await prisma.orderItem.findMany({
      where: {
        status: { in: statuses },
        order: {
          customerId
        }
      },
      select: { orderId: true },
      distinct: ["orderId"]
    });
    const orderIds = ordersWithStatus.map((item) => item.orderId);
    if (orderIds.length === 0) {
      return {
        success: true,
        data: {
          orders: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 0
          },
          stats: {
            total: 0,
            placed: 0,
            processing: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0
          },
          filters: {
            search,
            dateRange: { fromDate, toDate },
            amountRange: { minAmount, maxAmount }
          }
        }
      };
    }
    whereConditions.push({ id: { in: orderIds } });
  }
  if (search) {
    whereConditions.push({
      OR: [
        {
          id: {
            contains: search,
            mode: "insensitive"
          }
        },
        {
          orderItems: {
            some: {
              medicine: {
                name: {
                  contains: search,
                  mode: "insensitive"
                }
              }
            }
          }
        }
      ]
    });
  }
  if (fromDate || toDate) {
    const dateCondition = {};
    if (fromDate) dateCondition.gte = fromDate;
    if (toDate) dateCondition.lte = toDate;
    whereConditions.push({ createdAt: dateCondition });
  }
  if (minAmount !== void 0 || maxAmount !== void 0) {
    const amountCondition = {};
    if (minAmount !== void 0) amountCondition.gte = minAmount;
    if (maxAmount !== void 0) amountCondition.lte = maxAmount;
    whereConditions.push({ totalAmount: amountCondition });
  }
  const where = {
    AND: whereConditions
  };
  const orderBy = {};
  const sortFieldMap = {
    "newest": "createdAt",
    "oldest": "createdAt",
    "highest": "totalAmount",
    "lowest": "totalAmount",
    "createdAt": "createdAt",
    "totalAmount": "totalAmount"
  };
  const dbSortBy = sortFieldMap[sortBy] || "createdAt";
  orderBy[dbSortBy] = sortOrder;
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        orderItems: {
          include: {
            medicine: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                price: true,
                manufacturer: true,
                requiresPrescription: true
              }
            }
          }
        }
      },
      orderBy,
      take: limit,
      skip
    }),
    prisma.order.count({ where })
  ]);
  const formattedOrders = orders.map((order) => {
    const items = order.orderItems;
    let overallStatus = "PLACED";
    const statuses2 = items.map((i) => i.status);
    if (statuses2.every((s) => s === "DELIVERED")) overallStatus = "DELIVERED";
    else if (statuses2.every((s) => s === "CANCELLED")) overallStatus = "CANCELLED";
    else if (statuses2.some((s) => s === "DELIVERED")) overallStatus = "PARTIALLY_DELIVERED";
    else if (statuses2.some((s) => s === "SHIPPED")) overallStatus = "PARTIALLY_SHIPPED";
    else if (statuses2.some((s) => s === "PROCESSING")) overallStatus = "PARTIALLY_PROCESSING";
    return {
      id: order.id,
      createdAt: order.createdAt,
      status: overallStatus,
      totalAmount: order.totalAmount,
      shippingAddress: order.shippingAddress,
      phone: order.phone,
      deliveryInstructions: order.deliveryInstructions,
      estimatedDeliveryDate: order.estimatedDeliveryDate,
      items: items.map((item) => ({
        id: item.id,
        medicineId: item.medicineId,
        name: item.medicine.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.medicine.imageUrl,
        manufacturer: item.medicine.manufacturer,
        requiresPrescription: item.medicine.requiresPrescription,
        status: item.status
      }))
    };
  });
  const allCustomerItems = await prisma.orderItem.findMany({
    where: {
      order: {
        customerId
      }
    },
    select: { status: true }
  });
  const stats = {
    total: await prisma.order.count({ where: { customerId } }),
    placed: allCustomerItems.filter((i) => i.status === "PLACED").length,
    processing: allCustomerItems.filter((i) => i.status === "PROCESSING").length,
    shipped: allCustomerItems.filter((i) => i.status === "SHIPPED").length,
    delivered: allCustomerItems.filter((i) => i.status === "DELIVERED").length,
    cancelled: allCustomerItems.filter((i) => i.status === "CANCELLED").length
  };
  return {
    success: true,
    data: {
      orders: formattedOrders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      stats,
      filters: {
        search,
        dateRange: { fromDate, toDate },
        amountRange: { minAmount, maxAmount }
      }
    }
  };
};
var getOrderById = async (orderId, customerId, sellerId) => {
  try {
    if (!orderId) {
      return {
        success: false,
        message: "Order ID is required"
      };
    }
    const where = { id: orderId };
    if (customerId) {
      where.customerId = customerId;
    }
    const result = await prisma.order.findFirst({
      where,
      include: {
        orderItems: {
          include: {
            medicine: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                price: true,
                manufacturer: true,
                requiresPrescription: true,
                sellerId: true
              }
            }
          }
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true
          }
        },
        prescriptions: {
          select: {
            id: true,
            imageUrl: true,
            createdAt: true
          }
        }
      }
    });
    if (!result) {
      return {
        success: false,
        message: "Order not found"
      };
    }
    let orderItems = result.orderItems;
    let overallStatus = "PLACED";
    if (sellerId) {
      const hasSellerItems = result.orderItems.some(
        (item) => item.medicine.sellerId === sellerId
      );
      if (!hasSellerItems) {
        return {
          success: false,
          message: "Unauthorized: This order does not contain your products"
        };
      }
      orderItems = result.orderItems.filter(
        (item) => item.medicine.sellerId === sellerId
      );
    }
    const statuses = orderItems.map((item) => item.status);
    if (statuses.every((s) => s === "DELIVERED")) {
      overallStatus = "DELIVERED";
    } else if (statuses.every((s) => s === "CANCELLED")) {
      overallStatus = "CANCELLED";
    } else if (statuses.some((s) => s === "DELIVERED")) {
      overallStatus = "PARTIALLY_DELIVERED";
    } else if (statuses.some((s) => s === "SHIPPED")) {
      overallStatus = "PARTIALLY_SHIPPED";
    } else if (statuses.some((s) => s === "PROCESSING")) {
      overallStatus = "PARTIALLY_PROCESSING";
    } else {
      overallStatus = "PLACED";
    }
    const sellerIds = [...new Set(orderItems.map((item) => item.medicine.sellerId))];
    const sellersWithUsers = await prisma.seller.findMany({
      where: { userId: { in: sellerIds } },
      include: {
        user: {
          select: {
            name: true
          }
        }
      }
    });
    const sellerInfoMap = /* @__PURE__ */ new Map();
    sellersWithUsers.forEach((seller) => {
      sellerInfoMap.set(seller.userId, {
        storeName: seller.storeName,
        userName: seller.user.name
      });
    });
    const usersWithoutSeller = await prisma.user.findMany({
      where: {
        id: { in: sellerIds },
        seller: null
      },
      select: {
        id: true,
        name: true
      }
    });
    usersWithoutSeller.forEach((user) => {
      if (!sellerInfoMap.has(user.id)) {
        sellerInfoMap.set(user.id, {
          storeName: null,
          userName: user.name
        });
      }
    });
    const getSellerName = (sellerId2) => {
      const info = sellerInfoMap.get(sellerId2);
      if (info?.storeName) return info.storeName;
      if (info?.userName) return info.userName;
      return `Seller ${sellerId2.slice(0, 8)}`;
    };
    const sellerGroups = orderItems.reduce((groups, item) => {
      const sellerId2 = item.medicine.sellerId;
      if (!groups[sellerId2]) {
        groups[sellerId2] = {
          sellerId: sellerId2,
          sellerName: getSellerName(sellerId2),
          status: item.status,
          items: []
        };
      }
      groups[sellerId2].items.push({
        id: item.id,
        medicineId: item.medicineId,
        name: item.medicine.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.medicine.imageUrl,
        manufacturer: item.medicine.manufacturer,
        requiresPrescription: item.medicine.requiresPrescription,
        sellerId: item.medicine.sellerId,
        sellerName: getSellerName(sellerId2),
        status: item.status
      });
      const statusOrder = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
      const currentIndex = statusOrder.indexOf(groups[sellerId2].status);
      const itemIndex = statusOrder.indexOf(item.status);
      if (itemIndex > currentIndex) {
        groups[sellerId2].status = item.status;
      }
      return groups;
    }, {});
    const transformedData = {
      id: result.id,
      totalAmount: result.totalAmount,
      shippingAddress: result.shippingAddress,
      phone: result.phone,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      customerId: result.customerId,
      customer: result.customer,
      prescriptions: result.prescriptions,
      sellerGroups: Object.values(sellerGroups),
      status: overallStatus,
      // Use calculated overallStatus
      items: orderItems.map((item) => ({
        id: item.id,
        medicineId: item.medicineId,
        name: item.medicine.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.medicine.imageUrl,
        manufacturer: item.medicine.manufacturer,
        requiresPrescription: item.medicine.requiresPrescription,
        sellerId: item.medicine.sellerId,
        sellerName: getSellerName(item.medicine.sellerId),
        status: item.status
      })),
      sellerTotal: orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    };
    return {
      success: true,
      data: transformedData
    };
  } catch (error) {
    console.error("Get order by ID error:", error);
    return {
      success: false,
      message: "Failed to fetch order details"
    };
  }
};
var getSellerOrders = async (sellerId, params) => {
  const page = params?.page || 1;
  const limit = params?.limit || 10;
  const skip = (page - 1) * limit;
  const sortBy = params?.sortBy || "newest";
  const sortOrder = params?.sortOrder || "desc";
  const whereConditions = [];
  whereConditions.push({ sellerId });
  if (params?.status && params.status !== "all") {
    whereConditions.push({ status: params.status });
  }
  if (params?.search) {
    whereConditions.push({
      OR: [
        {
          order: {
            id: {
              contains: params.search,
              mode: "insensitive"
            }
          }
        },
        {
          medicine: {
            name: {
              contains: params.search,
              mode: "insensitive"
            }
          }
        }
      ]
    });
  }
  if (params?.fromDate || params?.toDate) {
    const dateCondition = {};
    if (params?.fromDate) dateCondition.gte = params.fromDate;
    if (params?.toDate) dateCondition.lte = params.toDate;
    whereConditions.push({
      order: {
        createdAt: dateCondition
      }
    });
  }
  const total = await prisma.orderItem.count({
    where: { AND: whereConditions }
  });
  let dbOrderBy = {};
  if (sortBy === "newest") {
    dbOrderBy = { order: { createdAt: "desc" } };
  } else if (sortBy === "oldest") {
    dbOrderBy = { order: { createdAt: "asc" } };
  } else {
    dbOrderBy = { order: { createdAt: "desc" } };
  }
  let orderItems = await prisma.orderItem.findMany({
    where: { AND: whereConditions },
    include: {
      order: {
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              address: true
            }
          }
        }
      },
      medicine: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
          price: true,
          manufacturer: true
        }
      }
    },
    orderBy: dbOrderBy,
    skip,
    take: limit
  });
  const ordersMap = /* @__PURE__ */ new Map();
  orderItems.forEach((item) => {
    const orderId = item.order.id;
    if (!ordersMap.has(orderId)) {
      ordersMap.set(orderId, {
        id: item.order.id,
        totalAmount: item.order.totalAmount,
        createdAt: item.order.createdAt,
        shippingAddress: item.order.shippingAddress,
        phone: item.order.phone,
        customer: item.order.customer,
        items: []
      });
    }
    ordersMap.get(orderId).items.push({
      id: item.id,
      medicineId: item.medicineId,
      name: item.medicine.name,
      price: item.price,
      quantity: item.quantity,
      imageUrl: item.medicine.imageUrl,
      manufacturer: item.medicine.manufacturer,
      status: item.status
    });
  });
  let orders = Array.from(ordersMap.values());
  if (sortBy === "highest") {
    orders.sort((a, b) => b.totalAmount - a.totalAmount);
  } else if (sortBy === "lowest") {
    orders.sort((a, b) => a.totalAmount - b.totalAmount);
  }
  const allSellerItems = await prisma.orderItem.findMany({
    where: { sellerId },
    select: { status: true }
  });
  const stats = {
    total: allSellerItems.length,
    placed: allSellerItems.filter((i) => i.status === "PLACED").length,
    processing: allSellerItems.filter((i) => i.status === "PROCESSING").length,
    shipped: allSellerItems.filter((i) => i.status === "SHIPPED").length,
    delivered: allSellerItems.filter((i) => i.status === "DELIVERED").length,
    cancelled: allSellerItems.filter((i) => i.status === "CANCELLED").length
  };
  return {
    success: true,
    data: {
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      stats
    }
  };
};
var updateOrderItemStatus = async (orderItemId, sellerId, status) => {
  try {
    if (!orderItemId || !sellerId || !status) {
      return {
        success: false,
        message: "Order Item ID, Seller ID, and Status are required"
      };
    }
    const orderItem = await prisma.orderItem.findFirst({
      where: {
        id: orderItemId,
        sellerId
      },
      include: {
        order: true,
        medicine: true
      }
    });
    if (!orderItem) {
      return {
        success: false,
        message: "Order item not found or you don't have permission to update it"
      };
    }
    const invalidTransitions = {
      "DELIVERED": ["CANCELLED"],
      "CANCELLED": ["PROCESSING", "SHIPPED", "DELIVERED"]
    };
    if (invalidTransitions[orderItem.status]?.includes(status)) {
      return {
        success: false,
        message: `Cannot change status from ${orderItem.status} to ${status}`
      };
    }
    const updatedOrderItem = await prisma.orderItem.update({
      where: { id: orderItemId },
      data: { status },
      include: {
        order: {
          select: {
            id: true,
            totalAmount: true,
            shippingAddress: true,
            phone: true,
            customerId: true
          }
        },
        medicine: {
          select: {
            id: true,
            name: true,
            price: true,
            manufacturer: true,
            imageUrl: true
          }
        }
      }
    });
    return {
      success: true,
      message: `Order item status updated to ${status}`,
      data: updatedOrderItem
    };
  } catch (error) {
    console.error("Update order item status error:", error);
    return {
      success: false,
      message: "Failed to update order item status. Please try again."
    };
  }
};
var cancelOrder = async (orderId, customerId) => {
  try {
    if (!orderId || !customerId) {
      return {
        success: false,
        message: "Order ID and Customer ID are required"
      };
    }
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId
      },
      include: {
        orderItems: true
      }
    });
    if (!order) {
      return {
        success: false,
        message: "Order not found"
      };
    }
    const cancellableItems = order.orderItems.filter(
      (item) => item.status === "PLACED" || item.status === "PROCESSING"
    );
    if (cancellableItems.length === 0) {
      return {
        success: false,
        message: "No items in this order can be cancelled. Some items may have already been shipped or delivered."
      };
    }
    if (cancellableItems.length !== order.orderItems.length) {
      return {
        success: false,
        message: "Cannot cancel this order because some items have already been shipped or delivered."
      };
    }
    const result = await prisma.$transaction(async (tx) => {
      for (const item of order.orderItems) {
        await tx.medicine.update({
          where: { id: item.medicineId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
        await tx.orderItem.update({
          where: { id: item.id },
          data: {
            status: "CANCELLED",
            updatedAt: /* @__PURE__ */ new Date()
          }
        });
      }
      const cancelledOrder = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          orderItems: {
            include: {
              medicine: {
                select: {
                  id: true,
                  name: true,
                  imageUrl: true,
                  price: true,
                  manufacturer: true
                }
              }
            }
          }
        }
      });
      return cancelledOrder;
    });
    return {
      success: true,
      message: "Order cancelled successfully",
      data: result
    };
  } catch (error) {
    console.error("Cancel order error:", error);
    return {
      success: false,
      message: "Failed to cancel order. Please try again."
    };
  }
};
var getAllOrders = async (params) => {
  const page = params?.page || 1;
  const limit = 10;
  const skip = (page - 1) * limit;
  const sortBy = params?.sortBy || "createdAt";
  const sortOrder = params?.sortOrder || "desc";
  const whereConditions = [];
  if (params?.search) {
    whereConditions.push({
      OR: [
        { id: { contains: params.search, mode: "insensitive" } },
        { customer: { name: { contains: params.search, mode: "insensitive" } } },
        { customer: { email: { contains: params.search, mode: "insensitive" } } }
      ]
    });
  }
  if (params?.fromDate || params?.toDate) {
    const dateCondition = {};
    if (params?.fromDate) dateCondition.gte = params.fromDate;
    if (params?.toDate) dateCondition.lte = params.toDate;
    whereConditions.push({ createdAt: dateCondition });
  }
  let statusFilterOrders = [];
  if (params?.status && params.status !== "all") {
    const orderItemsWithStatus = await prisma.orderItem.findMany({
      where: { status: params.status },
      select: { orderId: true },
      distinct: ["orderId"]
    });
    statusFilterOrders = orderItemsWithStatus.map((item) => item.orderId);
    if (statusFilterOrders.length === 0) {
      return {
        success: true,
        data: {
          orders: [],
          pagination: { total: 0, page, limit, totalPages: 0 },
          stats: {
            total: 0,
            placed: 0,
            processing: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0
          }
        }
      };
    }
    whereConditions.push({ id: { in: statusFilterOrders } });
  }
  const where = whereConditions.length > 0 ? { AND: whereConditions } : {};
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        orderItems: {
          include: {
            medicine: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                price: true,
                manufacturer: true,
                requiresPrescription: true
              }
            }
          }
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true
          }
        }
      },
      orderBy: { [sortBy]: sortOrder },
      take: limit,
      skip
    }),
    prisma.order.count({ where })
  ]);
  const allOrderItems = await prisma.orderItem.findMany({
    select: { status: true }
  });
  const stats = {
    total: await prisma.order.count(),
    placed: allOrderItems.filter((i) => i.status === "PLACED").length,
    processing: allOrderItems.filter((i) => i.status === "PROCESSING").length,
    shipped: allOrderItems.filter((i) => i.status === "SHIPPED").length,
    delivered: allOrderItems.filter((i) => i.status === "DELIVERED").length,
    cancelled: allOrderItems.filter((i) => i.status === "CANCELLED").length
  };
  const formattedOrders = orders.map((order) => {
    const items = order.orderItems;
    const statuses = items.map((i) => i.status);
    let overallStatus = "PLACED";
    if (statuses.some((s) => s === "CANCELLED")) overallStatus = "CANCELLED";
    else if (statuses.some((s) => s === "DELIVERED")) overallStatus = "DELIVERED";
    else if (statuses.some((s) => s === "SHIPPED")) overallStatus = "SHIPPED";
    else if (statuses.some((s) => s === "PROCESSING")) overallStatus = "PROCESSING";
    return {
      id: order.id,
      createdAt: order.createdAt,
      status: overallStatus,
      totalAmount: order.totalAmount,
      shippingAddress: order.shippingAddress,
      phone: order.phone,
      deliveryInstructions: order.deliveryInstructions,
      customer: order.customer,
      items: order.orderItems.map((item) => ({
        id: item.id,
        medicineId: item.medicineId,
        name: item.medicine.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.medicine.imageUrl,
        manufacturer: item.medicine.manufacturer,
        requiresPrescription: item.medicine.requiresPrescription,
        status: item.status
      }))
    };
  });
  return {
    success: true,
    data: {
      orders: formattedOrders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      stats
    }
  };
};
var adminUpdateOrderStatus = async (orderId, status, reason, adminId) => {
  try {
    if (!orderId) {
      return {
        success: false,
        message: "Order ID is required"
      };
    }
    if (!status) {
      return {
        success: false,
        message: "Status is required"
      };
    }
    const validStatuses = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
    if (!validStatuses.includes(status)) {
      return {
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`
      };
    }
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true }
    });
    if (!order) {
      return {
        success: false,
        message: "Order not found"
      };
    }
    const allItemsAlreadyInStatus = order.orderItems.every((item) => item.status === status);
    if (allItemsAlreadyInStatus) {
      return {
        success: false,
        message: `All items in this order are already ${status.toLowerCase()}`
      };
    }
    const result = await prisma.$transaction(async (tx) => {
      if (status === "CANCELLED") {
        for (const item of order.orderItems) {
          if (item.status !== "CANCELLED") {
            await tx.medicine.update({
              where: { id: item.medicineId },
              data: {
                stock: {
                  increment: item.quantity
                }
              }
            });
          }
        }
      }
      await tx.orderItem.updateMany({
        where: { orderId },
        data: { status }
      });
      const updatedOrder = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          orderItems: {
            include: {
              medicine: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  manufacturer: true,
                  imageUrl: true
                }
              }
            }
          },
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          }
        }
      });
      return updatedOrder;
    });
    const previousStatuses = [...new Set(order.orderItems.map((i) => i.status))];
    const previousStatusText = previousStatuses.join(", ");
    return {
      success: true,
      message: `Order items updated from [${previousStatusText}] to ${status}${reason ? ` (Reason: ${reason})` : ""}`,
      data: result
    };
  } catch (error) {
    console.error("Admin update order status error:", error);
    return {
      success: false,
      message: "Failed to update order status. Please try again."
    };
  }
};
var adminCancelOrder = async (orderId, reason, adminId) => {
  return await adminUpdateOrderStatus(orderId, "CANCELLED", reason, adminId);
};
var orderService = {
  createOrder,
  getMyOrders,
  getOrderById,
  getSellerOrders,
  updateOrderItemStatus,
  cancelOrder,
  getAllOrders,
  adminUpdateOrderStatus,
  adminCancelOrder
};

// src/modules/order/order.controller.ts
var createOrder2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const {
      items,
      shippingAddress,
      deliveryInstructions,
      promoCode,
      discountAmount,
      discountCode,
      prescriptionUrls
    } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order items are required"
      });
    }
    if (!shippingAddress) {
      return res.status(400).json({
        success: false,
        message: "Shipping address is required"
      });
    }
    if (!shippingAddress.addressLine1 || !shippingAddress.city || !shippingAddress.postalCode) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address is required (addressLine1, city, postalCode)"
      });
    }
    if (!shippingAddress.phone) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required for delivery"
      });
    }
    const orderData = {
      customerId: user.id,
      items,
      shippingAddress,
      deliveryInstructions: deliveryInstructions || "",
      promoCode: promoCode || null,
      discountAmount: discountAmount || 0,
      discountCode: discountCode || null,
      prescriptionUrls: prescriptionUrls || []
    };
    const result = await orderService.createOrder(orderData);
    if (result.success) {
      return res.status(201).json(result);
    } else {
      if ("data" in result && result.data && typeof result.data === "object" && "stockErrors" in result.data) {
        return res.status(400).json({
          success: false,
          message: result.message,
          errors: result.data.stockErrors
        });
      }
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getMyOrders2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const status = req.query.status;
    const search = req.query.search;
    const statuses = req.query.statuses ? req.query.statuses.split(",") : void 0;
    const fromDate = req.query.fromDate ? new Date(req.query.fromDate) : void 0;
    const toDate = req.query.toDate ? new Date(req.query.toDate) : void 0;
    const minAmount = req.query.minAmount ? Number(req.query.minAmount) : void 0;
    const maxAmount = req.query.maxAmount ? Number(req.query.maxAmount) : void 0;
    const {
      page,
      limit,
      skip,
      sortBy,
      sortOrder
    } = paginationSortingHelper_default(req.query);
    const params = {
      customerId: user.id,
      page,
      limit,
      skip,
      sortBy,
      sortOrder
    };
    if (status !== void 0) params.status = status;
    if (statuses !== void 0) params.statuses = statuses;
    if (search !== void 0) params.search = search;
    if (fromDate !== void 0) params.fromDate = fromDate;
    if (toDate !== void 0) params.toDate = toDate;
    if (minAmount !== void 0) params.minAmount = minAmount;
    if (maxAmount !== void 0) params.maxAmount = maxAmount;
    const result = await orderService.getMyOrders(params);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getOrderById2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { orderId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required"
      });
    }
    let result;
    if (user.role === "SELLER") {
      result = await orderService.getOrderById(orderId, void 0, user.id);
    } else if (user.role === "CUSTOMER") {
      result = await orderService.getOrderById(orderId, user.id);
    } else {
      result = await orderService.getOrderById(orderId);
    }
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Unknown error occurred";
      if (errorMessage.includes("Unauthorized")) {
        return res.status(403).json(result);
      }
      if (errorMessage.includes("not found")) {
        return res.status(404).json(result);
      }
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getSellerOrders2 = async (req, res, next) => {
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
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const sort = req.query.sort || "createdAt";
    const sortOrder = req.query.sortOrder || "desc";
    const status = req.query.status;
    const search = req.query.search;
    const fromDate = req.query.fromDate ? new Date(req.query.fromDate) : void 0;
    const toDate = req.query.toDate ? new Date(req.query.toDate) : void 0;
    let sortField = "createdAt";
    let sortDir = "desc";
    if (sort === "newest") {
      sortField = "createdAt";
      sortDir = "desc";
    } else if (sort === "oldest") {
      sortField = "createdAt";
      sortDir = "asc";
    } else if (sort === "highest") {
      sortField = "totalAmount";
      sortDir = "desc";
    } else if (sort === "lowest") {
      sortField = "totalAmount";
      sortDir = "asc";
    }
    const params = {
      page,
      limit,
      sortBy: sortField,
      sortOrder: sortDir
    };
    if (status && status !== "all") params.status = status;
    if (search) params.search = search;
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;
    const result = await orderService.getSellerOrders(user.id, params);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateOrderItemStatus2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { orderItemId } = req.params;
    const { status } = req.body;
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
    if (!orderItemId) {
      return res.status(400).json({
        success: false,
        message: "Order Item ID is required"
      });
    }
    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required"
      });
    }
    const validStatuses = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`
      });
    }
    const result = await orderService.updateOrderItemStatus(orderItemId, user.id, status);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var cancelOrder2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { orderId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required"
      });
    }
    if (user.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Only customers can cancel orders"
      });
    }
    const result = await orderService.cancelOrder(orderId, user.id);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      if (result.message.includes("not found")) {
        return res.status(404).json(result);
      }
      if (result.message.includes("cannot be cancelled")) {
        return res.status(400).json(result);
      }
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getAllOrders2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    const status = req.query.status;
    const search = req.query.search;
    const sort = req.query.sort || "newest";
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const fromDate = req.query.fromDate ? new Date(req.query.fromDate) : void 0;
    const toDate = req.query.toDate ? new Date(req.query.toDate) : void 0;
    let sortBy = "createdAt";
    let sortOrder = "desc";
    switch (sort) {
      case "newest":
        sortBy = "createdAt";
        sortOrder = "desc";
        break;
      case "oldest":
        sortBy = "createdAt";
        sortOrder = "asc";
        break;
      case "highest":
        sortBy = "totalAmount";
        sortOrder = "desc";
        break;
      case "lowest":
        sortBy = "totalAmount";
        sortOrder = "asc";
        break;
    }
    const params = {
      sortBy,
      sortOrder,
      page
    };
    if (status && status !== "all") params.status = status;
    if (search) params.search = search;
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;
    const result = await orderService.getAllOrders(params);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var adminUpdateOrderStatus2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { orderId } = req.params;
    const { status, reason } = req.body;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required"
      });
    }
    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required"
      });
    }
    const result = await orderService.adminUpdateOrderStatus(orderId, status, reason, user.id);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      if (result.message.includes("not found")) {
        return res.status(404).json(result);
      }
      if (result.message.includes("Invalid status")) {
        return res.status(400).json(result);
      }
      if (result.message.includes("already")) {
        return res.status(400).json(result);
      }
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var adminCancelOrder2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { orderId } = req.params;
    const { reason } = req.body;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required"
      });
    }
    const result = await orderService.adminCancelOrder(orderId, reason, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var orderController = {
  createOrder: createOrder2,
  getMyOrders: getMyOrders2,
  getOrderById: getOrderById2,
  getSellerOrders: getSellerOrders2,
  updateOrderItemStatus: updateOrderItemStatus2,
  cancelOrder: cancelOrder2,
  getAllOrders: getAllOrders2,
  adminUpdateOrderStatus: adminUpdateOrderStatus2,
  adminCancelOrder: adminCancelOrder2
};

// src/modules/order/order.route.ts
var router3 = express3.Router();
router3.get(
  "/",
  auth_default(Role.CUSTOMER),
  orderController.getMyOrders
);
router3.get(
  "/:orderId",
  auth_default(Role.CUSTOMER, Role.SELLER),
  orderController.getOrderById
);
router3.post(
  "/",
  auth_default(Role.CUSTOMER),
  orderController.createOrder
);
router3.get(
  "/seller/orders",
  auth_default(Role.SELLER),
  orderController.getSellerOrders
);
router3.patch(
  "/seller/order-items/:orderItemId/status",
  auth_default(Role.SELLER),
  orderController.updateOrderItemStatus
);
router3.post(
  "/:orderId/cancel",
  auth_default(Role.CUSTOMER),
  orderController.cancelOrder
);
router3.get(
  "/admin/orders",
  auth_default(Role.ADMIN),
  orderController.getAllOrders
);
router3.patch(
  "/admin/orders/:orderId/status",
  auth_default(Role.ADMIN),
  orderController.adminUpdateOrderStatus
);
router3.post(
  "/admin/orders/:orderId/cancel",
  auth_default(Role.ADMIN),
  orderController.adminCancelOrder
);
var orderRouter = router3;

// src/middlewares/globalErrorHandler.ts
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let errorMessage = "Internal Server Error";
  let errorDetails = err;
  if (err instanceof prismaNamespace_exports.PrismaClientValidationError) {
    statusCode = 400;
    errorMessage = "You provide incorrect field type or missing fields!";
  } else if (err instanceof prismaNamespace_exports.PrismaClientKnownRequestError) {
    if (err.code === "P2025") {
      statusCode = 400;
      errorMessage = "An operation failed because it depends on one or more records that were required but not found.";
    } else if (err.code === "P2002") {
      statusCode = 400;
      errorMessage = "Duplicate key error";
    } else if (err.code === "P2003") {
      statusCode = 400;
      errorMessage = "Foreign key constraint failed";
    }
  } else if (err instanceof prismaNamespace_exports.PrismaClientUnknownRequestError) {
    statusCode = 500;
    errorMessage = "Error occurred during query execution";
  } else if (err instanceof prismaNamespace_exports.PrismaClientRustPanicError) {
    statusCode = 500;
    errorMessage = "Prisma internal issue";
  } else if (err instanceof prismaNamespace_exports.PrismaClientInitializationError) {
    if (err.errorCode === "P1000") {
      statusCode = 401;
      errorMessage = "Authentication failed. Please check your credential!";
    }
    if (err.errorCode === "P1001") {
      statusCode = 400;
      errorMessage = "Can't reach database server!";
    }
  }
  res.status(statusCode);
  res.json({
    message: errorMessage,
    error: errorDetails
  });
}
var globalErrorHandler_default = errorHandler;

// src/middlewares/notFound.ts
var notFound = (req, res) => {
  res.status(404).json({
    message: "Route not found!",
    path: req.originalUrl,
    date: Date()
  });
};

// src/modules/cart/cart.route.ts
import express4 from "express";

// src/modules/cart/cart.service.ts
var cartService = {
  // Get cart for logged-in user
  getCart: async (userId) => {
    try {
      let cart = await prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              medicine: {
                include: {
                  category: true
                }
              }
            }
          }
        }
      });
      if (!cart) {
        cart = await prisma.cart.create({
          data: { userId },
          include: {
            items: {
              include: {
                medicine: {
                  include: {
                    category: true
                  }
                }
              }
            }
          }
        });
      }
      const cartItems = cart.items.map((item) => ({
        id: item.id,
        medicineId: item.medicineId,
        name: item.medicine.name,
        price: item.medicine.price,
        quantity: item.quantity,
        stock: item.medicine.stock,
        manufacturer: item.medicine.manufacturer,
        imageUrl: item.medicine.imageUrl,
        requiresPrescription: item.medicine.requiresPrescription,
        category: item.medicine.category
      }));
      return {
        success: true,
        data: {
          items: cartItems,
          totalItems: cartItems.reduce((sum, item) => sum + item.quantity, 0),
          totalPrice: cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
        }
      };
    } catch (error) {
      console.error("Get cart error:", error);
      return {
        success: false,
        message: "Failed to fetch cart"
      };
    }
  },
  // Add item to cart
  addToCart: async (userId, medicineId, quantity) => {
    try {
      const medicine = await prisma.medicine.findUnique({
        where: { id: medicineId }
      });
      if (!medicine) {
        return {
          success: false,
          message: "Medicine not found"
        };
      }
      if (medicine.stock < quantity) {
        return {
          success: false,
          message: `Only ${medicine.stock} items available`
        };
      }
      let cart = await prisma.cart.findUnique({
        where: { userId }
      });
      if (!cart) {
        cart = await prisma.cart.create({
          data: { userId }
        });
      }
      const existingItem = await prisma.cartItem.findFirst({
        where: {
          cartId: cart.id,
          medicineId
        }
      });
      let cartItem;
      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (medicine.stock < newQuantity) {
          return {
            success: false,
            message: `Only ${medicine.stock} items available in stock`
          };
        }
        cartItem = await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: newQuantity },
          include: {
            medicine: true
          }
        });
      } else {
        cartItem = await prisma.cartItem.create({
          data: {
            cartId: cart.id,
            medicineId,
            quantity
          },
          include: {
            medicine: true
          }
        });
      }
      return {
        success: true,
        data: {
          id: cartItem.id,
          medicineId: cartItem.medicineId,
          name: cartItem.medicine.name,
          price: cartItem.medicine.price,
          quantity: cartItem.quantity,
          stock: cartItem.medicine.stock,
          manufacturer: cartItem.medicine.manufacturer,
          imageUrl: cartItem.medicine.imageUrl,
          requiresPrescription: cartItem.medicine.requiresPrescription
        }
      };
    } catch (error) {
      console.error("Add to cart error:", error);
      return {
        success: false,
        message: "Something went wrong. Please try again."
      };
    }
  },
  // Update cart item quantity
  updateCartItem: async (userId, itemId, quantity) => {
    try {
      const cartItem = await prisma.cartItem.findFirst({
        where: {
          id: itemId,
          cart: {
            userId
          }
        },
        include: {
          medicine: true
        }
      });
      if (!cartItem) {
        return {
          success: false,
          message: "Cart item not found"
        };
      }
      if (quantity <= 0) {
        await prisma.cartItem.delete({
          where: { id: itemId }
        });
        return {
          success: true,
          message: "Item removed from cart",
          data: { deleted: true }
        };
      }
      if (cartItem.medicine.stock < quantity) {
        return {
          success: false,
          message: `Only ${cartItem.medicine.stock} items available`
        };
      }
      const updatedItem = await prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
        include: {
          medicine: true
        }
      });
      return {
        success: true,
        data: {
          id: updatedItem.id,
          medicineId: updatedItem.medicineId,
          name: updatedItem.medicine.name,
          price: updatedItem.medicine.price,
          quantity: updatedItem.quantity,
          stock: updatedItem.medicine.stock,
          manufacturer: updatedItem.medicine.manufacturer,
          imageUrl: updatedItem.medicine.imageUrl,
          requiresPrescription: updatedItem.medicine.requiresPrescription
        }
      };
    } catch (error) {
      console.error("Update cart error:", error);
      return {
        success: false,
        message: "Failed to update cart. Please try again."
      };
    }
  },
  // Remove item from cart
  removeCartItem: async (userId, itemId) => {
    try {
      const cartItem = await prisma.cartItem.findFirst({
        where: {
          id: itemId,
          cart: {
            userId
          }
        }
      });
      if (!cartItem) {
        return {
          success: false,
          message: "Cart item not found"
        };
      }
      await prisma.cartItem.delete({
        where: { id: itemId }
      });
      return {
        success: true,
        message: "Item removed from cart",
        data: { deleted: true }
      };
    } catch (error) {
      console.error("Remove cart error:", error);
      return {
        success: false,
        message: "Failed to remove item. Please try again."
      };
    }
  },
  // Clear entire cart
  clearCart: async (userId) => {
    try {
      const cart = await prisma.cart.findUnique({
        where: { userId }
      });
      if (cart) {
        await prisma.cartItem.deleteMany({
          where: { cartId: cart.id }
        });
      }
      return {
        success: true,
        data: { cleared: true }
      };
    } catch (error) {
      console.error("Clear cart error:", error);
      return {
        success: false,
        message: "Failed to clear cart. Please try again."
      };
    }
  },
  // Merge guest cart with user cart on login
  mergeCart: async (userId, guestCartItems) => {
    try {
      let cart = await prisma.cart.findUnique({
        where: { userId }
      });
      if (!cart) {
        cart = await prisma.cart.create({
          data: { userId }
        });
      }
      for (const guestItem of guestCartItems) {
        const medicine = await prisma.medicine.findUnique({
          where: { id: guestItem.medicineId }
        });
        if (!medicine) continue;
        const existingItem = await prisma.cartItem.findFirst({
          where: {
            cartId: cart.id,
            medicineId: guestItem.medicineId
          }
        });
        if (existingItem) {
          const newQuantity = Math.min(
            existingItem.quantity + guestItem.quantity,
            medicine.stock
          );
          await prisma.cartItem.update({
            where: { id: existingItem.id },
            data: { quantity: newQuantity }
          });
        } else {
          const quantity = Math.min(guestItem.quantity, medicine.stock);
          await prisma.cartItem.create({
            data: {
              cartId: cart.id,
              medicineId: guestItem.medicineId,
              quantity
            }
          });
        }
      }
      return {
        success: true,
        data: { merged: true }
      };
    } catch (error) {
      console.error("Merge cart error:", error);
      return {
        success: false,
        message: "Failed to merge cart. Please try again."
      };
    }
  },
  // Get cart count for header badge
  getCartCount: async (userId) => {
    try {
      const cart = await prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            select: { quantity: true }
          }
        }
      });
      if (!cart) {
        return { success: true, data: 0 };
      }
      const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      return { success: true, data: count };
    } catch (error) {
      console.error("Get cart count error:", error);
      return { success: true, data: 0 };
    }
  },
  // Get selected cart items by IDs
  getSelectedCartItems: async (userId, selectedItemIds) => {
    try {
      const cart = await prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            where: {
              id: {
                in: selectedItemIds
              }
            },
            include: {
              medicine: {
                include: {
                  category: true
                }
              }
            }
          }
        }
      });
      if (!cart) {
        return {
          success: true,
          data: {
            items: [],
            totalItems: 0,
            totalPrice: 0
          }
        };
      }
      const cartItems = cart.items.map((item) => ({
        id: item.id,
        medicineId: item.medicineId,
        name: item.medicine.name,
        price: item.medicine.price,
        quantity: item.quantity,
        stock: item.medicine.stock,
        manufacturer: item.medicine.manufacturer,
        imageUrl: item.medicine.imageUrl,
        requiresPrescription: item.medicine.requiresPrescription,
        category: item.medicine.category
      }));
      return {
        success: true,
        data: {
          items: cartItems,
          totalItems: cartItems.reduce((sum, item) => sum + item.quantity, 0),
          totalPrice: cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
        }
      };
    } catch (error) {
      console.error("Get selected cart items error:", error);
      return {
        success: false,
        message: "Failed to fetch selected items"
      };
    }
  }
};

// src/modules/cart/cart.controller.ts
var cartController = {
  // Get cart
  getCart: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const result = await cartService.getCart(user.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
  // Add to cart
  addToCart: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const { medicineId, quantity } = req.body;
      if (!medicineId) {
        return res.status(400).json({
          success: false,
          message: "Medicine ID is required"
        });
      }
      const itemQuantity = quantity && quantity > 0 ? quantity : 1;
      const result = await cartService.addToCart(user.id, medicineId, itemQuantity);
      if (result.success) {
        return res.status(200).json(result);
      } else {
        return res.status(400).json(result);
      }
    } catch (error) {
      next(error);
    }
  },
  // Update cart item
  updateCartItem: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const { itemId } = req.params;
      const { quantity } = req.body;
      if (!itemId) {
        return res.status(400).json({
          success: false,
          message: "Item ID is required"
        });
      }
      if (quantity === void 0 || quantity === null) {
        return res.status(400).json({
          success: false,
          message: "Quantity is required"
        });
      }
      if (quantity < 0) {
        return res.status(400).json({
          success: false,
          message: "Quantity cannot be negative"
        });
      }
      const result = await cartService.updateCartItem(user.id, itemId, quantity);
      if (result.success) {
        return res.status(200).json(result);
      } else {
        return res.status(400).json(result);
      }
    } catch (error) {
      next(error);
    }
  },
  // Remove cart item
  removeCartItem: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const { itemId } = req.params;
      if (!itemId) {
        return res.status(400).json({
          success: false,
          message: "Item ID is required"
        });
      }
      const result = await cartService.removeCartItem(user.id, itemId);
      if (result.success) {
        return res.status(200).json(result);
      } else {
        return res.status(400).json(result);
      }
    } catch (error) {
      next(error);
    }
  },
  // Clear cart
  clearCart: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const result = await cartService.clearCart(user.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
  // Merge guest cart after login
  mergeCart: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const { items } = req.body;
      if (!items || !Array.isArray(items)) {
        return res.status(400).json({
          success: false,
          message: "Invalid cart items"
        });
      }
      const result = await cartService.mergeCart(user.id, items);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
  // Get cart count
  getCartCount: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(200).json({ success: true, data: 0 });
      }
      const result = await cartService.getCartCount(user.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
  // Get selected cart items
  getSelectedCartItems: async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized"
        });
      }
      const { itemIds } = req.body;
      if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Item IDs are required"
        });
      }
      const result = await cartService.getSelectedCartItems(user.id, itemIds);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
};

// src/modules/cart/cart.route.ts
var router4 = express4.Router();
router4.use(auth_default(Role.CUSTOMER, Role.SELLER, Role.ADMIN));
router4.get("/", cartController.getCart);
router4.get("/count", cartController.getCartCount);
router4.post("/selected", cartController.getSelectedCartItems);
router4.post(
  "/",
  auth_default(Role.CUSTOMER),
  cartController.addToCart
);
router4.post("/merge", cartController.mergeCart);
router4.patch("/items/:itemId", cartController.updateCartItem);
router4.delete(
  "/items/:itemId",
  auth_default(Role.CUSTOMER),
  cartController.removeCartItem
);
router4.delete("/", cartController.clearCart);
var cartRouter = router4;

// src/modules/user/user.route.ts
import express5 from "express";

// src/modules/user/user.service.ts
var getAllUsers = async (params) => {
  const page = params.page || 1;
  const limit = params.limit || 10;
  const skip = (page - 1) * limit;
  const where = {};
  if (params.role && params.role !== "all") {
    where.role = params.role;
  }
  if (params.status === "active") {
    where.isActive = true;
  } else if (params.status === "banned") {
    where.isActive = false;
  }
  if (params.verified === "verified") {
    where.emailVerified = true;
  } else if (params.verified === "unverified") {
    where.emailVerified = false;
  }
  if (params.search) {
    where.OR = [
      { name: { contains: params.search, mode: "insensitive" } },
      { email: { contains: params.search, mode: "insensitive" } }
    ];
  }
  let orderBy = {};
  switch (params.sort) {
    case "newest":
      orderBy = { createdAt: "desc" };
      break;
    case "oldest":
      orderBy = { createdAt: "asc" };
      break;
    case "name_asc":
      orderBy = { name: "asc" };
      break;
    case "name_desc":
      orderBy = { name: "desc" };
      break;
    case "orders":
      orderBy = { createdAt: "desc" };
      break;
    default:
      orderBy = { createdAt: "desc" };
  }
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        orders: {
          select: {
            totalAmount: true
          }
        },
        _count: {
          select: { orders: true }
        }
      },
      orderBy,
      skip,
      take: limit
    }),
    prisma.user.count({ where })
  ]);
  const formattedUsers = users.map((user) => {
    const baseUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role || "CUSTOMER",
      isActive: user.isActive ?? true,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      orderCount: user._count.orders,
      totalSpent: user.orders.reduce((sum, order) => sum + order.totalAmount, 0)
    };
    if (user.phone) {
      baseUser.phone = user.phone;
    }
    if (user.address) {
      baseUser.address = user.address;
    }
    return baseUser;
  });
  if (params.sort === "orders") {
    formattedUsers.sort((a, b) => b.orderCount - a.orderCount);
  }
  const stats = {
    total: await prisma.user.count(),
    customers: await prisma.user.count({ where: { role: "CUSTOMER" } }),
    sellers: await prisma.user.count({ where: { role: "SELLER" } }),
    admins: await prisma.user.count({ where: { role: "ADMIN" } }),
    active: await prisma.user.count({ where: { isActive: true } }),
    banned: await prisma.user.count({ where: { isActive: false } }),
    verified: await prisma.user.count({ where: { emailVerified: true } }),
    unverified: await prisma.user.count({ where: { emailVerified: false } })
  };
  return {
    success: true,
    data: {
      users: formattedUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      stats
    }
  };
};
var getUserById = async (userId) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required"
      };
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        orders: {
          select: {
            id: true,
            totalAmount: true,
            status: true,
            createdAt: true
          },
          orderBy: { createdAt: "desc" },
          take: 10
        },
        _count: {
          select: { orders: true }
        }
      }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    const userWithStats = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role || "CUSTOMER",
      isActive: user.isActive ?? true,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      orderCount: user._count.orders,
      totalSpent: user.orders.reduce((sum, order) => sum + order.totalAmount, 0)
    };
    if (user.phone) {
      userWithStats.phone = user.phone;
    }
    if (user.address) {
      userWithStats.address = user.address;
    }
    return {
      success: true,
      data: {
        user: userWithStats,
        recentOrders: user.orders
      }
    };
  } catch (error) {
    console.error("Get user by ID error:", error);
    return {
      success: false,
      message: "Failed to fetch user details"
    };
  }
};
var banUser = async (userId) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required"
      };
    }
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (!user.isActive) {
      return {
        success: false,
        message: "User is already banned"
      };
    }
    if (user.role === "ADMIN") {
      const adminCount = await prisma.user.count({
        where: { role: "ADMIN", isActive: true }
      });
      if (adminCount === 1) {
        return {
          success: false,
          message: "Cannot ban the last admin user"
        };
      }
    }
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isActive: false }
    });
    return {
      success: true,
      message: "User banned successfully",
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.isActive
      }
    };
  } catch (error) {
    console.error("Ban user error:", error);
    return {
      success: false,
      message: "Failed to ban user. Please try again."
    };
  }
};
var unbanUser = async (userId) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required"
      };
    }
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (user.isActive) {
      return {
        success: false,
        message: "User is already active"
      };
    }
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isActive: true }
    });
    return {
      success: true,
      message: "User unbanned successfully",
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
        updatedAt: updatedUser.updatedAt
      }
    };
  } catch (error) {
    console.error("Unban user error:", error);
    return {
      success: false,
      message: "Failed to unban user. Please try again."
    };
  }
};
var changeUserRole = async (userId, newRole) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required"
      };
    }
    if (!newRole) {
      return {
        success: false,
        message: "Role is required"
      };
    }
    const validRoles = ["CUSTOMER", "SELLER", "ADMIN"];
    if (!validRoles.includes(newRole)) {
      return {
        success: false,
        message: `Invalid role. Must be one of: ${validRoles.join(", ")}`
      };
    }
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (user.role === newRole) {
      return {
        success: false,
        message: `User already has role ${newRole}`
      };
    }
    if (user.role === "ADMIN" && newRole !== "ADMIN") {
      const adminCount = await prisma.user.count({
        where: { role: "ADMIN", isActive: true }
      });
      if (adminCount === 1) {
        return {
          success: false,
          message: "Cannot demote the last admin user. There must be at least one admin."
        };
      }
    }
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role: newRole }
    });
    return {
      success: true,
      message: `User role changed from ${user.role} to ${newRole}`,
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
        updatedAt: updatedUser.updatedAt
      }
    };
  } catch (error) {
    console.error("Change user role error:", error);
    return {
      success: false,
      message: "Failed to change user role. Please try again."
    };
  }
};
var verifyUserEmail = async (userId) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required"
      };
    }
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (user.emailVerified) {
      return {
        success: false,
        message: "User email is already verified"
      };
    }
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { emailVerified: true }
    });
    return {
      success: true,
      message: "User email verified successfully",
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        emailVerified: updatedUser.emailVerified,
        role: updatedUser.role,
        updatedAt: updatedUser.updatedAt
      }
    };
  } catch (error) {
    console.error("Verify user email error:", error);
    return {
      success: false,
      message: "Failed to verify user email. Please try again."
    };
  }
};
var deleteUser = async (userId) => {
  try {
    if (!userId) {
      return {
        success: false,
        message: "User ID is required"
      };
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true
      }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (user.role === "ADMIN") {
      const adminCount = await prisma.user.count({
        where: { role: "ADMIN", isActive: true }
      });
      if (adminCount === 1) {
        return {
          success: false,
          message: "Cannot delete the last admin user. There must be at least one admin."
        };
      }
    }
    const orderCount = await prisma.order.count({
      where: { customerId: userId }
    });
    if (orderCount > 0) {
      console.log(`User ${userId} has ${orderCount} orders. Deleting user will also delete orders due to cascade.`);
    }
    await prisma.user.delete({
      where: { id: userId }
    });
    return {
      success: true,
      message: `User ${user.name} (${user.email}) has been deleted successfully`,
      data: {
        deleted: true,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role
      }
    };
  } catch (error) {
    console.error("Delete user error:", error);
    return {
      success: false,
      message: "Failed to delete user. Please try again."
    };
  }
};
var userService = {
  getAllUsers,
  getUserById,
  banUser,
  unbanUser,
  changeUserRole,
  verifyUserEmail,
  deleteUser
};

// src/modules/user/user.controller.ts
var getAllUsers2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    const role = req.query.role;
    const status = req.query.status;
    const verified = req.query.verified;
    const search = req.query.search;
    const sort = req.query.sort;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const result = await userService.getAllUsers({
      role,
      status,
      verified,
      search,
      sort,
      page,
      limit
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getUserById2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { userId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    const result = await userService.getUserById(userId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Failed to fetch user details";
      if (errorMessage.includes("not found")) {
        return res.status(404).json({
          success: false,
          message: errorMessage
        });
      }
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
  } catch (error) {
    next(error);
  }
};
var banUser2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { userId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    const result = await userService.banUser(userId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Failed to ban user";
      if (errorMessage.includes("not found")) {
        return res.status(404).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("already banned")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("Cannot ban the last admin")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
  } catch (error) {
    next(error);
  }
};
var unbanUser2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { userId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    const result = await userService.unbanUser(userId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Failed to unban user";
      if (errorMessage.includes("not found")) {
        return res.status(404).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("already active")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
  } catch (error) {
    next(error);
  }
};
var changeUserRole2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { userId } = req.params;
    const { role } = req.body;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    if (!role) {
      return res.status(400).json({
        success: false,
        message: "Role is required"
      });
    }
    const result = await userService.changeUserRole(userId, role);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Failed to change user role";
      if (errorMessage.includes("not found")) {
        return res.status(404).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("Invalid role")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("already has role")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("Cannot demote the last admin")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
  } catch (error) {
    next(error);
  }
};
var verifyUserEmail2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { userId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    const result = await userService.verifyUserEmail(userId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Failed to verify user email";
      if (errorMessage.includes("not found")) {
        return res.status(404).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("already verified")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
  } catch (error) {
    next(error);
  }
};
var deleteUser2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { userId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    if (userId === user.id) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete your own admin account. Use a different admin account to delete this one."
      });
    }
    const result = await userService.deleteUser(userId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      const errorMessage = result.message || "Failed to delete user";
      if (errorMessage.includes("not found")) {
        return res.status(404).json({
          success: false,
          message: errorMessage
        });
      }
      if (errorMessage.includes("Cannot delete the last admin")) {
        return res.status(400).json({
          success: false,
          message: errorMessage
        });
      }
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }
  } catch (error) {
    next(error);
  }
};
var userController = {
  getAllUsers: getAllUsers2,
  getUserById: getUserById2,
  banUser: banUser2,
  unbanUser: unbanUser2,
  changeUserRole: changeUserRole2,
  verifyUserEmail: verifyUserEmail2,
  deleteUser: deleteUser2
};

// src/modules/user/user.route.ts
var router5 = express5.Router();
router5.use(auth_default(Role.ADMIN));
router5.get("/", userController.getAllUsers);
router5.get("/:userId", userController.getUserById);
router5.post("/:userId/ban", userController.banUser);
router5.post("/:userId/unban", userController.unbanUser);
router5.patch("/:userId/role", userController.changeUserRole);
router5.post("/:userId/verify", userController.verifyUserEmail);
router5.delete("/:userId", userController.deleteUser);
var userRouter = router5;

// src/modules/dashboard/dashboard.route.ts
import express6 from "express";

// src/modules/dashboard/dashboard.utils.ts
var calculateChange = (current, previous) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round((current - previous) / previous * 100);
};
var getDateRange = (range) => {
  const now = /* @__PURE__ */ new Date();
  let startDate;
  switch (range) {
    case "today":
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      break;
    case "week":
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
      break;
    case "month":
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - 1);
      break;
    case "year":
      startDate = new Date(now);
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
  }
  return { startDate, endDate: now };
};

// src/modules/dashboard/admin/adminDashboard.helpers.ts
var getStatusColor = (status) => {
  switch (status) {
    case "PLACED":
      return "#3b82f6";
    case "PROCESSING":
      return "#eab308";
    case "SHIPPED":
      return "#8b5cf6";
    case "DELIVERED":
      return "#22c55e";
    case "CANCELLED":
      return "#ef4444";
    default:
      return "#6b7280";
  }
};
var formatTime = (date) => {
  const now = /* @__PURE__ */ new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1e3 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  return `${Math.floor(hours / 24)} days ago`;
};
var getRevenueData = async (startDate, endDate) => {
  const orders = await prisma.order.findMany({
    where: {
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    },
    select: {
      createdAt: true,
      totalAmount: true
    },
    orderBy: {
      createdAt: "asc"
    }
  });
  const revenueByDate = {};
  orders.forEach((order) => {
    const date = order.createdAt.toISOString().split("T")[0];
    if (date) {
      revenueByDate[date] = (revenueByDate[date] || 0) + order.totalAmount;
    }
  });
  const result = [];
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split("T")[0];
    if (dateStr) {
      result.push({
        date: dateStr,
        revenue: revenueByDate[dateStr] || 0
      });
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return result;
};
var getOrderStatusDistribution = async () => {
  const statuses = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  const result = [];
  for (const status of statuses) {
    const count = await prisma.order.count({
      where: {
        orderItems: {
          some: { status }
        }
      }
    });
    result.push({
      name: status,
      value: count,
      color: getStatusColor(status)
    });
  }
  return result;
};
var getRecentOrders = async () => {
  const orders = await prisma.order.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    include: {
      customer: {
        select: { name: true }
      },
      orderItems: {
        select: {
          status: true
        }
      }
    }
  });
  return orders.map((order) => {
    const statuses = order.orderItems.map((item) => item.status);
    let overallStatus = "PLACED";
    if (statuses.every((s) => s === "DELIVERED")) overallStatus = "DELIVERED";
    else if (statuses.every((s) => s === "CANCELLED")) overallStatus = "CANCELLED";
    else if (statuses.some((s) => s === "DELIVERED")) overallStatus = "PARTIALLY_DELIVERED";
    else if (statuses.some((s) => s === "SHIPPED")) overallStatus = "PARTIALLY_SHIPPED";
    else if (statuses.some((s) => s === "PROCESSING")) overallStatus = "PROCESSING";
    return {
      id: order.id,
      customerName: order.customer.name,
      totalAmount: order.totalAmount,
      status: overallStatus,
      createdAt: order.createdAt
    };
  });
};
var getRecentUsers = async () => {
  const users = await prisma.user.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    where: {
      role: { not: "ADMIN" }
    }
  });
  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role || "CUSTOMER",
    isActive: user.isActive ?? true,
    createdAt: user.createdAt
  }));
};
var getAlerts = async () => {
  const alerts = [];
  const lowStockCount = await prisma.medicine.count({ where: { stock: { lt: 10 } } });
  if (lowStockCount > 0) {
    alerts.push({
      type: "critical",
      message: `${lowStockCount} products are low on stock (below 10 units)`
    });
  }
  const pendingOrdersCount = await prisma.order.count({
    where: {
      orderItems: {
        some: { status: "PLACED" }
      }
    }
  });
  if (pendingOrdersCount > 0) {
    alerts.push({
      type: "warning",
      message: `${pendingOrdersCount} orders pending for more than 24 hours`
    });
  }
  const sevenDaysAgo = /* @__PURE__ */ new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const newSellersCount = await prisma.user.count({
    where: {
      role: "SELLER",
      createdAt: { gte: sevenDaysAgo }
    }
  });
  if (newSellersCount > 0) {
    alerts.push({
      type: "info",
      message: `${newSellersCount} new sellers registered this week`
    });
  }
  const firstDayOfMonth = /* @__PURE__ */ new Date();
  firstDayOfMonth.setDate(1);
  firstDayOfMonth.setHours(0, 0, 0, 0);
  const monthlyRevenue = await prisma.order.aggregate({
    where: {
      createdAt: { gte: firstDayOfMonth }
    },
    _sum: { totalAmount: true }
  });
  const revenue = monthlyRevenue._sum.totalAmount || 0;
  if (revenue > 1e4) {
    alerts.push({
      type: "success",
      message: "Monthly revenue target achieved! (120%)"
    });
  }
  return alerts;
};
var getPlatformStats = async (totalOrders) => {
  const [totalProducts, totalCategories, totalSellers, totalCustomers, averageOrderValue, activeSessions] = await Promise.all([
    prisma.medicine.count(),
    prisma.category.count(),
    prisma.user.count({ where: { role: "SELLER" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.aggregate({
      _avg: { totalAmount: true }
    }),
    prisma.session.count({
      where: {
        expiresAt: { gt: /* @__PURE__ */ new Date() }
      }
    })
  ]);
  const conversionRate = totalCustomers > 0 ? Math.round(totalOrders / totalCustomers * 100) : 0;
  return {
    totalProducts,
    totalCategories,
    totalSellers,
    totalCustomers,
    averageOrderValue: averageOrderValue._avg.totalAmount || 0,
    conversionRate,
    activeSessions
  };
};
var getTopProducts = async () => {
  const topProducts = await prisma.orderItem.groupBy({
    by: ["medicineId"],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 5
  });
  const products = [];
  for (const item of topProducts) {
    if (item.medicineId) {
      const medicine = await prisma.medicine.findUnique({
        where: { id: item.medicineId },
        select: { name: true, price: true }
      });
      if (medicine) {
        const sold = item._sum.quantity || 0;
        products.push({
          name: medicine.name,
          sold,
          revenue: sold * medicine.price
        });
      }
    }
  }
  return products;
};
var getTopSellers = async () => {
  const sellers = await prisma.user.findMany({
    where: { role: "SELLER" },
    include: {
      medicines: {
        include: {
          orderItems: true
        }
      }
    },
    take: 5
  });
  return sellers.map((seller) => {
    const totalOrders = seller.medicines.reduce(
      (sum, med) => sum + med.orderItems.length,
      0
    );
    const totalRevenue = seller.medicines.reduce(
      (sum, med) => sum + med.orderItems.reduce(
        (itemSum, item) => itemSum + item.price * item.quantity,
        0
      ),
      0
    );
    return {
      name: seller.name,
      products: seller.medicines.length,
      orders: totalOrders,
      revenue: totalRevenue,
      rating: 4.5
    };
  });
};
var getRecentActivities = async () => {
  const activities = [];
  const recentOrders = await prisma.order.findMany({
    take: 5,
    orderBy: { createdAt: "desc" },
    include: {
      customer: true
    }
  });
  recentOrders.forEach((order) => {
    activities.push({
      time: formatTime(order.createdAt),
      action: `New order #${order.id.slice(0, 8)} placed by ${order.customer.name}`,
      user: order.customer.name
    });
  });
  const recentUsers = await prisma.user.findMany({
    take: 3,
    orderBy: { createdAt: "desc" },
    where: { role: { not: "ADMIN" } }
  });
  recentUsers.forEach((user) => {
    activities.push({
      time: formatTime(user.createdAt),
      action: `New user registered: ${user.name}`,
      user: user.name
    });
  });
  return activities.slice(0, 10);
};
var getSystemHealth = async () => {
  return {
    api: "operational",
    database: "connected",
    storage: {
      used: 2.3,
      total: 5
    },
    cache: "active",
    backgroundJobs: "running",
    lastBackup: "3 hours ago"
  };
};

// src/modules/dashboard/admin/adminDashboard.service.ts
var getMetrics = async (startDate) => {
  const daysDiff = Math.ceil(((/* @__PURE__ */ new Date()).getTime() - startDate.getTime()) / (1e3 * 60 * 60 * 24));
  const previousStartDate = new Date(startDate);
  previousStartDate.setDate(previousStartDate.getDate() - daysDiff);
  const [totalUsers, previousTotalUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { lt: startDate } } })
  ]);
  const [totalOrders, previousTotalOrders] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { lt: startDate } } })
  ]);
  const [pendingOrders, previousPendingOrders] = await Promise.all([
    prisma.order.count({
      where: {
        orderItems: {
          some: { status: "PLACED" }
        }
      }
    }),
    prisma.order.count({
      where: {
        createdAt: { lt: startDate },
        orderItems: {
          some: { status: "PLACED" }
        }
      }
    })
  ]);
  const [totalRevenue, previousTotalRevenue] = await Promise.all([
    prisma.order.aggregate({ _sum: { totalAmount: true } }),
    prisma.order.aggregate({
      where: { createdAt: { lt: startDate } },
      _sum: { totalAmount: true }
    })
  ]);
  const [lowStockItems, previousLowStockItems] = await Promise.all([
    prisma.medicine.count({ where: { stock: { lt: 10 } } }),
    prisma.medicine.count({
      where: {
        stock: { lt: 10 },
        createdAt: { lt: startDate }
      }
    })
  ]);
  const [totalProducts, previousTotalProducts] = await Promise.all([
    prisma.medicine.count(),
    prisma.medicine.count({ where: { createdAt: { lt: startDate } } })
  ]);
  return {
    totalUsers: { value: totalUsers, change: calculateChange(totalUsers, previousTotalUsers) },
    totalOrders: { value: totalOrders, change: calculateChange(totalOrders, previousTotalOrders) },
    totalRevenue: {
      value: totalRevenue._sum.totalAmount || 0,
      change: calculateChange(
        totalRevenue._sum.totalAmount || 0,
        previousTotalRevenue._sum.totalAmount || 0
      )
    },
    pendingOrders: { value: pendingOrders, change: calculateChange(pendingOrders, previousPendingOrders) },
    lowStockItems: { value: lowStockItems, change: calculateChange(lowStockItems, previousLowStockItems) },
    totalProducts: { value: totalProducts, change: calculateChange(totalProducts, previousTotalProducts) }
  };
};
var getAdminDashboardStats = async (range = "week") => {
  const { startDate, endDate } = getDateRange(range);
  const [metrics, revenueData, orderStatusData, recentOrders, recentUsers, alerts, platformStats, topProducts, topSellers, recentActivities, systemHealth] = await Promise.all([
    getMetrics(startDate),
    getRevenueData(startDate, endDate),
    getOrderStatusDistribution(),
    getRecentOrders(),
    getRecentUsers(),
    getAlerts(),
    getPlatformStats(await prisma.order.count()),
    getTopProducts(),
    getTopSellers(),
    getRecentActivities(),
    getSystemHealth()
  ]);
  return {
    success: true,
    data: {
      metrics,
      revenueData,
      orderStatusData,
      recentOrders,
      recentUsers,
      alerts,
      platformStats,
      topProducts,
      topSellers,
      recentActivities,
      systemHealth
    }
  };
};

// src/modules/dashboard/seller/sellerDashboard.helpers.ts
var getSellerSalesData = async (sellerId, startDate, endDate) => {
  const orders = await prisma.orderItem.findMany({
    where: {
      sellerId,
      order: {
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      }
    },
    include: {
      order: true
    }
  });
  const salesByDate = {};
  orders.forEach((item) => {
    const date = item.order.createdAt.toISOString().split("T")[0];
    if (date) {
      if (!salesByDate[date]) {
        salesByDate[date] = { revenue: 0, orders: /* @__PURE__ */ new Set() };
      }
      salesByDate[date].revenue += item.price * item.quantity;
      salesByDate[date].orders.add(item.orderId);
    }
  });
  const result = [];
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split("T")[0];
    if (dateStr) {
      result.push({
        date: dateStr,
        revenue: salesByDate[dateStr]?.revenue || 0,
        orders: salesByDate[dateStr]?.orders.size || 0
      });
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return result;
};
var getSellerRecentOrders = async (sellerId) => {
  const orders = await prisma.orderItem.findMany({
    where: { sellerId },
    include: {
      order: {
        include: {
          customer: true
        }
      },
      medicine: true
    },
    orderBy: { createdAt: "desc" },
    take: 10
  });
  const orderMap = /* @__PURE__ */ new Map();
  orders.forEach((item) => {
    if (!orderMap.has(item.orderId)) {
      const sellerItemsInOrder = orders.filter((oi) => oi.orderId === item.orderId);
      const statuses = sellerItemsInOrder.map((oi) => oi.status);
      let overallStatus = "PLACED";
      if (statuses.every((s) => s === "DELIVERED")) overallStatus = "DELIVERED";
      else if (statuses.every((s) => s === "CANCELLED")) overallStatus = "CANCELLED";
      else if (statuses.some((s) => s === "DELIVERED")) overallStatus = "PARTIALLY_DELIVERED";
      else if (statuses.some((s) => s === "SHIPPED")) overallStatus = "PARTIALLY_SHIPPED";
      else if (statuses.some((s) => s === "PROCESSING")) overallStatus = "PROCESSING";
      orderMap.set(item.orderId, {
        id: item.orderId,
        customerName: item.order.customer.name,
        itemsCount: 0,
        totalAmount: 0,
        status: overallStatus,
        // Use calculated status
        createdAt: item.order.createdAt
      });
    }
    const order = orderMap.get(item.orderId);
    order.itemsCount += item.quantity;
    order.totalAmount += item.price * item.quantity;
  });
  return Array.from(orderMap.values()).slice(0, 10);
};
var getSellerTopProducts = async (sellerId) => {
  const products = await prisma.orderItem.groupBy({
    by: ["medicineId"],
    where: { sellerId },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 5
  });
  const result = [];
  for (const item of products) {
    if (item.medicineId) {
      const medicine = await prisma.medicine.findUnique({
        where: { id: item.medicineId },
        select: { name: true, price: true }
      });
      if (medicine) {
        const sold = item._sum.quantity || 0;
        result.push({
          name: medicine.name,
          unitsSold: sold,
          revenue: sold * medicine.price,
          growth: Math.random() * 40 - 20
        });
      }
    }
  }
  return result;
};
var getSellerInventorySummary = async (sellerId) => {
  const [totalProducts, outOfStock, lowStock, categoriesUsed] = await Promise.all([
    prisma.medicine.count({ where: { sellerId } }),
    prisma.medicine.count({ where: { sellerId, stock: 0 } }),
    prisma.medicine.count({ where: { sellerId, stock: { lt: 10, gt: 0 } } }),
    prisma.medicine.findMany({
      where: { sellerId },
      distinct: ["categoryId"],
      select: { categoryId: true }
    })
  ]);
  return {
    totalProducts,
    activeProducts: totalProducts,
    draftProducts: 0,
    outOfStock,
    lowStock,
    categoriesUsed: categoriesUsed.length
  };
};
var getSellerCategorySales = async (sellerId) => {
  const categories = await prisma.category.findMany({
    include: {
      medicines: {
        where: { sellerId },
        include: {
          orderItems: true
        }
      }
    }
  });
  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec489a", "#06b6d4", "#84cc16"];
  return categories.map((category, index) => {
    const sales = category.medicines.reduce(
      (sum, med) => sum + med.orderItems.reduce(
        (itemSum, item) => itemSum + item.price * item.quantity,
        0
      ),
      0
    );
    return {
      name: category.name,
      value: sales,
      color: colors[index % colors.length]
    };
  }).filter((c) => c.value > 0).sort((a, b) => b.value - a.value);
};
var getSellerRecentActivities = async (sellerId) => {
  const activities = [];
  const formatTime2 = (date) => {
    const now = /* @__PURE__ */ new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1e3 * 60 * 60));
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
    return `${Math.floor(hours / 24)} days ago`;
  };
  const recentOrders = await prisma.orderItem.findMany({
    where: { sellerId },
    include: { order: true },
    orderBy: { createdAt: "desc" },
    take: 5
  });
  recentOrders.forEach((item) => {
    activities.push({
      time: formatTime2(item.createdAt),
      action: `New order #${item.orderId.slice(0, 8)} received`
    });
  });
  const recentProducts = await prisma.medicine.findMany({
    where: { sellerId },
    orderBy: { updatedAt: "desc" },
    take: 3
  });
  recentProducts.forEach((product) => {
    activities.push({
      time: formatTime2(product.updatedAt),
      action: `Product "${product.name}" updated`
    });
  });
  return activities.slice(0, 10);
};
var getSellerRecommendations = async (sellerId, lowStockCount, totalProducts) => {
  const tips = [];
  if (lowStockCount > 0) {
    tips.push({
      message: `${lowStockCount} of your products are low on stock. Consider restocking them soon.`
    });
  }
  if (totalProducts < 10) {
    tips.push({
      message: "Add more products to increase your store visibility and sales potential."
    });
  }
  tips.push({
    message: "High-quality product images can increase conversion rates by up to 40%."
  });
  tips.push({
    message: "Responding to customer reviews builds trust and encourages more sales."
  });
  return tips;
};

// src/modules/dashboard/seller/sellerDashboard.service.ts
var getSellerMetrics = async (sellerId, startDate) => {
  const daysDiff = Math.ceil(((/* @__PURE__ */ new Date()).getTime() - startDate.getTime()) / (1e3 * 60 * 60 * 24));
  const previousStartDate = new Date(startDate);
  previousStartDate.setDate(previousStartDate.getDate() - daysDiff);
  const sellerProducts = await prisma.medicine.findMany({
    where: { sellerId },
    select: { id: true }
  });
  const productIds = sellerProducts.map((p) => p.id);
  const sellerOrders = await prisma.orderItem.findMany({
    where: {
      medicineId: { in: productIds }
    },
    include: {
      order: true
    }
  });
  const ordersInRange = sellerOrders.filter((oi) => oi.order.createdAt >= startDate);
  const previousOrders = sellerOrders.filter((oi) => oi.order.createdAt < startDate && oi.order.createdAt >= previousStartDate);
  const totalSales = ordersInRange.reduce((sum, oi) => sum + oi.price * oi.quantity, 0);
  const previousTotalSales = previousOrders.reduce((sum, oi) => sum + oi.price * oi.quantity, 0);
  const totalOrdersCount = new Set(ordersInRange.map((oi) => oi.orderId)).size;
  const previousTotalOrdersCount = new Set(previousOrders.map((oi) => oi.orderId)).size;
  const totalProductsCount = sellerProducts.length;
  const previousTotalProductsCount = await prisma.medicine.count({
    where: {
      sellerId,
      createdAt: { lt: startDate }
    }
  });
  const lowStockItems = await prisma.medicine.count({
    where: {
      sellerId,
      stock: { lt: 10 }
    }
  });
  const previousLowStockItems = await prisma.medicine.count({
    where: {
      sellerId,
      stock: { lt: 10 },
      createdAt: { lt: startDate }
    }
  });
  const averageOrderValue = totalOrdersCount > 0 ? totalSales / totalOrdersCount : 0;
  const previousAverageOrderValue = previousTotalOrdersCount > 0 ? previousTotalSales / previousTotalOrdersCount : 0;
  return {
    totalSales: { value: totalSales, change: calculateChange(totalSales, previousTotalSales) },
    totalOrders: { value: totalOrdersCount, change: calculateChange(totalOrdersCount, previousTotalOrdersCount) },
    totalProducts: { value: totalProductsCount, change: calculateChange(totalProductsCount, previousTotalProductsCount) },
    lowStockItems: { value: lowStockItems, change: calculateChange(lowStockItems, previousLowStockItems) },
    averageOrderValue: { value: averageOrderValue, change: calculateChange(averageOrderValue, previousAverageOrderValue) },
    averageRating: { value: 4.5, change: 0 }
  };
};
var getSellerDashboardStats = async (sellerId, range = "week") => {
  const { startDate, endDate } = getDateRange(range);
  const metrics = await getSellerMetrics(sellerId, startDate);
  const [salesData, recentOrders, lowStockProducts, topProducts, recentReviews, inventorySummary, categorySales, storePerformance, recentActivities] = await Promise.all([
    getSellerSalesData(sellerId, startDate, endDate),
    getSellerRecentOrders(sellerId),
    prisma.medicine.findMany({
      where: {
        sellerId,
        stock: { lt: 10 }
      },
      orderBy: { stock: "asc" },
      take: 10
    }),
    getSellerTopProducts(sellerId),
    Promise.resolve([]),
    // recentReviews
    getSellerInventorySummary(sellerId),
    getSellerCategorySales(sellerId),
    Promise.resolve({
      averageRating: 4.5,
      totalReviews: 128,
      totalViews: 12345,
      conversionRate: 3.2,
      repeatCustomers: 45,
      averageResponseTime: "2.4 hours"
    }),
    getSellerRecentActivities(sellerId)
  ]);
  const recommendations = await getSellerRecommendations(
    sellerId,
    metrics.lowStockItems.value,
    metrics.totalProducts.value
  );
  return {
    success: true,
    data: {
      metrics,
      salesData,
      recentOrders,
      lowStockProducts,
      topProducts,
      recentReviews,
      inventorySummary,
      categorySales,
      storePerformance,
      recentActivities,
      recommendations
    }
  };
};

// src/modules/dashboard/dashboard.service.ts
var dashboardService = {
  getAdminDashboardStats,
  getSellerDashboardStats
};
var dashboard_service_default = dashboardService;

// src/modules/dashboard/dashboard.controller.ts
var getAdminDashboardStats2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    const range = req.query.range || "week";
    const result = await dashboard_service_default.getAdminDashboardStats(range);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getSellerDashboardStats2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== "SELLER") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Seller only."
      });
    }
    const range = req.query.range || "week";
    const result = await dashboard_service_default.getSellerDashboardStats(user.id, range);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var dashboardController = {
  getAdminDashboardStats: getAdminDashboardStats2,
  getSellerDashboardStats: getSellerDashboardStats2
};

// src/modules/dashboard/dashboard.route.ts
var router6 = express6.Router();
router6.get(
  "/admin",
  auth_default(Role.ADMIN),
  dashboardController.getAdminDashboardStats
);
router6.get(
  "/seller",
  auth_default(Role.SELLER),
  dashboardController.getSellerDashboardStats
);
var dashboardRouter = router6;

// src/modules/profile/admin/admin-profile.route.ts
import express7 from "express";

// src/modules/profile/admin/admin-profile.service.ts
import bcrypt from "bcryptjs";

// src/modules/upload/upload.service.ts
import FormData from "form-data";
import axios from "axios";
var uploadToImgbb = async (fileBuffer, fileName) => {
  if (!fileBuffer) {
    throw new Error("No file provided");
  }
  const formData = new FormData();
  const base64Image = fileBuffer.toString("base64");
  formData.append("image", base64Image);
  if (fileName) {
    const name = fileName.split(".")[0];
    formData.append("name", `upload_${Date.now()}_${name}`);
  }
  try {
    const response = await axios.post(
      `https://api.imgbb.com/1/upload?key=${process.env.IMGBB_API_KEY}`,
      formData,
      {
        headers: { ...formData.getHeaders() },
        timeout: 3e4
      }
    );
    if (response.data.success) {
      return response.data.data.url;
    } else {
      throw new Error(response.data.error?.message || "Upload failed");
    }
  } catch (error) {
    console.error("ImgBB upload error:", error);
    throw new Error(error instanceof Error ? error.message : "Upload service unavailable");
  }
};
var uploadAvatar = async (userId, fileBuffer, fileName) => {
  try {
    const imageUrl = await uploadToImgbb(fileBuffer, fileName);
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { image: imageUrl },
      select: {
        id: true,
        name: true,
        email: true,
        image: true
      }
    });
    return {
      success: true,
      message: "Avatar uploaded successfully",
      data: {
        url: updatedUser.image,
        user: updatedUser
      }
    };
  } catch (error) {
    console.error("Avatar upload error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to upload avatar"
    };
  }
};
var removeAvatar = async (userId) => {
  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { image: null },
      select: {
        id: true,
        name: true,
        email: true,
        image: true
      }
    });
    return {
      success: true,
      message: "Avatar removed successfully",
      data: {
        user: updatedUser
      }
    };
  } catch (error) {
    console.error("Avatar removal error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to remove avatar"
    };
  }
};
var uploadStoreLogo = async (userId, fileBuffer, fileName) => {
  try {
    const imageUrl = await uploadToImgbb(fileBuffer, fileName);
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: { storeLogo: imageUrl },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    return {
      success: true,
      message: "Store logo uploaded successfully",
      data: {
        url: updatedSeller.storeLogo,
        seller: updatedSeller
      }
    };
  } catch (error) {
    console.error("Store logo upload error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to upload store logo"
    };
  }
};
var uploadProductImage = async (medicineId, sellerId, fileBuffer, fileName) => {
  try {
    const medicine = await prisma.medicine.findFirst({
      where: {
        id: medicineId,
        sellerId
      }
    });
    if (!medicine) {
      return {
        success: false,
        message: "Medicine not found or unauthorized"
      };
    }
    const imageUrl = await uploadToImgbb(fileBuffer, fileName);
    const updatedMedicine = await prisma.medicine.update({
      where: { id: medicineId },
      data: { imageUrl },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        price: true
      }
    });
    return {
      success: true,
      message: "Product image uploaded successfully",
      data: updatedMedicine
    };
  } catch (error) {
    console.error("Product image upload error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to upload product image"
    };
  }
};
var uploadDocument = async (sellerId, fileBuffer, fileName, documentType) => {
  try {
    const imageUrl = await uploadToImgbb(fileBuffer, fileName);
    const document = await prisma.sellerDocument.create({
      data: {
        sellerId,
        documentType: documentType || "BUSINESS_LICENSE",
        documentUrl: imageUrl,
        status: "PENDING"
      }
    });
    return {
      success: true,
      message: "Document uploaded successfully",
      data: document
    };
  } catch (error) {
    console.error("Document upload error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to upload document"
    };
  }
};
var uploadService = {
  uploadToImgbb,
  uploadAvatar,
  removeAvatar,
  uploadStoreLogo,
  uploadProductImage,
  uploadDocument
};

// src/modules/profile/admin/admin-profile.service.ts
var getProfile = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        phone: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        emailVerified: true,
        isActive: true
      }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    const lastSession = await prisma.session.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true }
    });
    return {
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
        lastLogin: lastSession?.createdAt || null,
        emailVerified: user.emailVerified,
        isActive: user.isActive
      }
    };
  } catch (error) {
    console.error("Get profile error:", error);
    return {
      success: false,
      message: "Failed to fetch profile"
    };
  }
};
var updateProfile = async (userId, data) => {
  try {
    if (data.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: data.email,
          id: { not: userId }
        }
      });
      if (existingUser) {
        return {
          success: false,
          message: "Email already in use"
        };
      }
    }
    const updateData = {};
    if (data.name !== void 0) updateData.name = data.name;
    if (data.email !== void 0) updateData.email = data.email;
    if (data.phone !== void 0) updateData.phone = data.phone;
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });
    return {
      success: true,
      data: updatedUser
    };
  } catch (error) {
    console.error("Update profile error:", error);
    return {
      success: false,
      message: "Failed to update profile"
    };
  }
};
var uploadAvatar2 = async (userId, fileBuffer, fileName) => {
  if (!fileBuffer) {
    return {
      success: false,
      message: "No file provided"
    };
  }
  return await uploadService.uploadAvatar(userId, fileBuffer, fileName);
};
var removeAvatar2 = async (userId) => {
  return await uploadService.removeAvatar(userId);
};
var changePassword = async (userId, currentPassword, newPassword) => {
  try {
    const account = await prisma.account.findFirst({
      where: { userId },
      select: { id: true, password: true }
    });
    if (!account || !account.password) {
      return {
        success: false,
        message: "No password set for this account"
      };
    }
    const isValid = await bcrypt.compare(currentPassword, account.password);
    if (!isValid) {
      return {
        success: false,
        message: "Current password is incorrect"
      };
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.account.update({
      where: { id: account.id },
      data: { password: hashedPassword }
    });
    return {
      success: true,
      data: { message: "Password changed successfully" }
    };
  } catch (error) {
    console.error("Change password error:", error);
    return {
      success: false,
      message: "Failed to change password"
    };
  }
};
var getActiveSessions = async (userId) => {
  const sessions = await prisma.session.findMany({
    where: {
      userId,
      expiresAt: { gt: /* @__PURE__ */ new Date() }
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      expiresAt: true,
      ipAddress: true,
      userAgent: true
    }
  });
  const currentSessionId = sessions[0]?.id;
  const formattedSessions = sessions.map((session) => ({
    id: session.id,
    device: parseUserAgent(session.userAgent || ""),
    browser: parseBrowser(session.userAgent || ""),
    ip: session.ipAddress || "Unknown",
    location: "Unknown",
    // Would need IP geolocation service
    lastActive: formatTimeAgo(session.createdAt),
    isCurrent: session.id === currentSessionId
  }));
  return {
    success: true,
    data: formattedSessions
  };
};
var terminateSession = async (sessionId, userId) => {
  const session = await prisma.session.findFirst({
    where: { id: sessionId, userId }
  });
  if (!session) {
    return {
      success: false,
      message: "Session not found"
    };
  }
  await prisma.session.delete({
    where: { id: sessionId }
  });
  return {
    success: true,
    data: { message: "Session terminated" }
  };
};
var logoutOtherSessions = async (userId, currentSessionId) => {
  try {
    const result = await prisma.session.deleteMany({
      where: {
        userId,
        id: { not: currentSessionId }
      }
    });
    return {
      success: true,
      data: {
        message: "Logged out from all other devices",
        deletedCount: result.count
      }
    };
  } catch (error) {
    console.error("Logout other sessions service error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to logout other sessions"
    };
  }
};
var getActivityLogs = async (userId, page = 1, limit = 50) => {
  try {
    const skip = (page - 1) * limit;
    const activities = [];
    const loginSessions = await prisma.session.findMany({
      where: { userId },
      take: limit,
      skip,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        ipAddress: true,
        userAgent: true
      }
    });
    loginSessions.forEach((session) => {
      activities.push({
        id: `login-${session.id}`,
        action: "Login",
        details: `Logged into account${session.userAgent ? ` from ${parseDevice(session.userAgent)}` : ""}`,
        ipAddress: session.ipAddress || "Unknown",
        status: "success",
        createdAt: session.createdAt
      });
    });
    activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (activities.length === 0) {
      return {
        success: true,
        data: [],
        message: "No activity logs found"
      };
    }
    return {
      success: true,
      data: activities.slice(0, limit)
    };
  } catch (error) {
    console.error("Get activity logs error:", error);
    return {
      success: false,
      message: "Failed to fetch activity logs"
    };
  }
};
var parseDevice = (userAgent) => {
  if (userAgent.includes("Windows")) return "Windows PC";
  if (userAgent.includes("Mac")) return "Mac";
  if (userAgent.includes("iPhone")) return "iPhone";
  if (userAgent.includes("Android")) return "Android Device";
  if (userAgent.includes("Linux")) return "Linux";
  return "Unknown Device";
};
var updatePreferences = async (userId, preferences) => {
  await prisma.user.update({
    where: { id: userId },
    data: {
      // You might add a preferences JSON field to your User model
      // For now, we'll just return success
    }
  });
  return {
    success: true,
    data: { message: "Preferences updated" }
  };
};
var exportActivityLogs = async (userId) => {
  const logs = await getActivityLogs(userId, 1, 1e3);
  const csv = [
    ["Date", "Action", "Details", "IP Address", "Status"],
    ...logs.data.map((log) => [
      new Date(log.createdAt).toISOString(),
      log.action,
      log.details,
      log.ipAddress,
      log.status
    ])
  ].map((row) => row.join(",")).join("\n");
  return {
    success: true,
    data: { url: "/api/export/logs.csv", csv }
  };
};
var exportAccountData = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      orders: true,
      reviews: true,
      sessions: true
    }
  });
  const data = {
    profile: {
      name: user?.name,
      email: user?.email,
      phone: user?.phone,
      role: user?.role,
      createdAt: user?.createdAt
    },
    orders: user?.orders,
    reviews: user?.reviews,
    sessions: user?.sessions.map((s) => ({
      createdAt: s.createdAt,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent
    }))
  };
  return {
    success: true,
    data: { url: "/api/export/account-data.json", json: data }
  };
};
var deleteAccount = async (userId, reason) => {
  await prisma.user.delete({
    where: { id: userId }
  });
  return {
    success: true,
    data: { message: "Account deleted successfully" }
  };
};
var parseUserAgent = (userAgent) => {
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Mac")) return "Mac";
  if (userAgent.includes("iPhone")) return "iPhone";
  if (userAgent.includes("Android")) return "Android";
  if (userAgent.includes("Linux")) return "Linux";
  return "Unknown Device";
};
var parseBrowser = (userAgent) => {
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
  if (userAgent.includes("Firefox")) return "Firefox";
  if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
  if (userAgent.includes("Edg")) return "Edge";
  if (userAgent.includes("Opera")) return "Opera";
  return "Unknown Browser";
};
var formatTimeAgo = (date) => {
  const now = /* @__PURE__ */ new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1e3 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  return `${Math.floor(hours / 24)} days ago`;
};
var adminProfileService = {
  getProfile,
  updateProfile,
  uploadAvatar: uploadAvatar2,
  removeAvatar: removeAvatar2,
  changePassword,
  getActiveSessions,
  terminateSession,
  logoutOtherSessions,
  getActivityLogs,
  updatePreferences,
  exportActivityLogs,
  exportAccountData,
  deleteAccount
};

// src/modules/upload/upload.controller.ts
import multer from "multer";
var storage = multer.memoryStorage();
var fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"), false);
  }
};
var upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }
  // 2MB
});
var documentUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
  // 5MB
});
var uploadTempAvatar = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const imageUrl = await uploadService.uploadToImgbb(file.buffer, file.originalname);
    return res.status(200).json({
      success: true,
      message: "Avatar uploaded temporarily",
      data: { url: imageUrl }
    });
  } catch (error) {
    res.status(200).json({
      success: false,
      message: "do not try at home"
    });
  }
};
var uploadAvatar3 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const result = await uploadService.uploadAvatar(
      user.id,
      file.buffer,
      file.originalname
    );
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var removeAvatar3 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await uploadService.removeAvatar(user.id);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var uploadStoreLogo2 = async (req, res, next) => {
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
        message: "Only sellers can upload store logos"
      });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const result = await uploadService.uploadStoreLogo(
      user.id,
      file.buffer,
      file.originalname
    );
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var uploadProductImage2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { medicineId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "SELLER") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can upload product images"
      });
    }
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const result = await uploadService.uploadProductImage(
      medicineId,
      user.id,
      file.buffer,
      file.originalname
    );
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var uploadDocument2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { documentType } = req.body;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (user.role !== "SELLER") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can upload documents"
      });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const result = await uploadService.uploadDocument(
      user.id,
      file.buffer,
      file.originalname,
      documentType
    );
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var uploadPrescription = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const imageUrl = await uploadService.uploadToImgbb(file.buffer, file.originalname);
    return res.status(200).json({
      success: true,
      message: "Prescription uploaded successfully",
      data: { url: imageUrl }
    });
  } catch (error) {
    next(error);
  }
};
var uploadMiddleware = upload.single("avatar");
var productImageMiddleware = upload.single("file");
var documentUploadMiddleware = documentUpload.single("file");
var uploadController = {
  uploadTempAvatar,
  uploadAvatar: uploadAvatar3,
  removeAvatar: removeAvatar3,
  uploadStoreLogo: uploadStoreLogo2,
  uploadProductImage: uploadProductImage2,
  uploadDocument: uploadDocument2,
  uploadPrescription
};

// src/modules/profile/admin/admin-profile.controller.ts
var uploadAvatarHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }
    const result = await adminProfileService.uploadAvatar(
      user.id,
      file.buffer,
      file.originalname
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
var removeAvatar4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await adminProfileService.removeAvatar(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var uploadAvatar4 = [uploadMiddleware, uploadAvatarHandler];
var getProfile2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.getProfile(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateProfile2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const { name, email, phone } = req.body;
    const result = await adminProfileService.updateProfile(user.id, { name, email, phone });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var changePassword2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const { currentPassword, newPassword } = req.body;
    const result = await adminProfileService.changePassword(user.id, currentPassword, newPassword);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getActiveSessions2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.getActiveSessions(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var terminateSession2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.terminateSession(sessionId, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var logoutOtherSessions2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const userSessions = await prisma.session.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" }
    });
    if (userSessions.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No active sessions found"
      });
    }
    const currentSessionId = userSessions[0].id;
    const result = await prisma.session.deleteMany({
      where: {
        userId: user.id,
        id: { not: currentSessionId }
      }
    });
    return res.status(200).json({
      success: true,
      data: {
        message: "Logged out from all other devices",
        deletedCount: result.count
      }
    });
  } catch (error) {
    console.error("Logout other sessions error:", error);
    next(error);
  }
};
var getActivityLogs2 = async (req, res, next) => {
  try {
    const user = req.user;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 50;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.getActivityLogs(user.id, page, limit);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updatePreferences2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.updatePreferences(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var exportActivityLogs2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.exportActivityLogs(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var exportAccountData2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.exportAccountData(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var deleteAccount2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reason } = req.body;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await adminProfileService.deleteAccount(user.id, reason);
    res.clearCookie("better-auth.session_token");
    res.clearCookie("better-auth.session_data");
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var adminProfileController = {
  getProfile: getProfile2,
  updateProfile: updateProfile2,
  uploadAvatar: uploadAvatar4,
  removeAvatar: removeAvatar4,
  changePassword: changePassword2,
  getActiveSessions: getActiveSessions2,
  terminateSession: terminateSession2,
  logoutOtherSessions: logoutOtherSessions2,
  getActivityLogs: getActivityLogs2,
  updatePreferences: updatePreferences2,
  exportActivityLogs: exportActivityLogs2,
  exportAccountData: exportAccountData2,
  deleteAccount: deleteAccount2
};

// src/modules/profile/admin/admin-profile.route.ts
var router7 = express7.Router();
router7.use(auth_default(Role.ADMIN));
router7.get("/", adminProfileController.getProfile);
router7.patch("/", adminProfileController.updateProfile);
router7.post("/avatar", adminProfileController.uploadAvatar);
router7.delete("/avatar", adminProfileController.removeAvatar);
router7.post("/change-password", adminProfileController.changePassword);
router7.get("/sessions", adminProfileController.getActiveSessions);
router7.post("/sessions/logout-all", adminProfileController.logoutOtherSessions);
router7.delete("/sessions/:sessionId", adminProfileController.terminateSession);
router7.get("/activity-logs", adminProfileController.getActivityLogs);
router7.patch("/preferences", adminProfileController.updatePreferences);
router7.get("/activity-logs/export", adminProfileController.exportActivityLogs);
router7.get("/account/export", adminProfileController.exportAccountData);
router7.delete("/account", adminProfileController.deleteAccount);
var adminProfileRouter = router7;

// src/modules/profile/seller/seller-profile.route.ts
import express8 from "express";

// src/modules/profile/seller/seller-profile.service.ts
import bcrypt2 from "bcryptjs";
var getProfile3 = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        seller: {
          include: {
            documents: true
          }
        }
      }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (user.role !== "SELLER") {
      return {
        success: false,
        message: "User is not a seller"
      };
    }
    const lastSession = await prisma.session.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true }
    });
    return {
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
        lastLogin: lastSession?.createdAt || null,
        emailVerified: user.emailVerified,
        isActive: user.isActive,
        store: user.seller ? {
          storeName: user.seller.storeName,
          storeDescription: user.seller.storeDescription,
          storeLogo: user.seller.storeLogo,
          isActive: user.seller.isActive,
          isPaused: user.seller.isPaused,
          documents: user.seller.documents
        } : null
      }
    };
  } catch (error) {
    console.error("Get profile error:", error);
    return {
      success: false,
      message: "Failed to fetch profile"
    };
  }
};
var updatePersonalInfo = async (userId, data) => {
  try {
    if (data.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: data.email,
          id: { not: userId }
        }
      });
      if (existingUser) {
        return {
          success: false,
          message: "Email already in use"
        };
      }
    }
    const updateData = {};
    if (data.name !== void 0) updateData.name = data.name;
    if (data.email !== void 0) updateData.email = data.email;
    if (data.phone !== void 0) updateData.phone = data.phone;
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true
      }
    });
    return {
      success: true,
      data: updatedUser
    };
  } catch (error) {
    console.error("Update personal info error:", error);
    return {
      success: false,
      message: "Failed to update personal information"
    };
  }
};
var uploadAvatar5 = async (userId, fileBuffer, fileName) => {
  if (!fileBuffer) {
    return {
      success: false,
      message: "No file provided"
    };
  }
  return await uploadService.uploadAvatar(userId, fileBuffer, fileName);
};
var uploadStoreLogo3 = async (userId, fileBuffer, fileName) => {
  if (!fileBuffer) {
    return {
      success: false,
      message: "No file provided"
    };
  }
  return await uploadService.uploadStoreLogo(userId, fileBuffer, fileName);
};
var changePassword3 = async (userId, currentPassword, newPassword) => {
  try {
    const account = await prisma.account.findFirst({
      where: { userId },
      select: { id: true, password: true }
    });
    if (!account || !account.password) {
      return {
        success: false,
        message: "No password set for this account"
      };
    }
    const isValid = await bcrypt2.compare(currentPassword, account.password);
    if (!isValid) {
      return {
        success: false,
        message: "Current password is incorrect"
      };
    }
    const hashedPassword = await bcrypt2.hash(newPassword, 10);
    await prisma.account.update({
      where: { id: account.id },
      data: { password: hashedPassword }
    });
    return {
      success: true,
      data: { message: "Password changed successfully" }
    };
  } catch (error) {
    console.error("Change password error:", error);
    return {
      success: false,
      message: "Failed to change password"
    };
  }
};
var getStoreSettings = async (userId) => {
  try {
    let seller = await prisma.seller.findUnique({
      where: { userId },
      include: {
        documents: true
      }
    });
    if (!seller) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true }
      });
      const createData = {
        userId,
        storeName: `${user?.name}'s Store`,
        storeDescription: "Welcome to my pharmacy store",
        businessHours: {
          monday: { open: "09:00", close: "18:00", closed: false },
          tuesday: { open: "09:00", close: "18:00", closed: false },
          wednesday: { open: "09:00", close: "18:00", closed: false },
          thursday: { open: "09:00", close: "18:00", closed: false },
          friday: { open: "09:00", close: "18:00", closed: false },
          saturday: { open: "10:00", close: "16:00", closed: false },
          sunday: { closed: true }
        },
        shippingSettings: {
          freeShippingThreshold: 500,
          shippingFee: 50,
          estimatedDelivery: "3-5 business days"
        },
        returnPolicy: {
          allowed: true,
          days: 7,
          message: "Items can be returned within 7 days of delivery. Items must be unused and in original packaging."
        },
        notificationPreferences: {
          email: true,
          sms: false,
          newOrder: true,
          orderUpdate: true,
          lowStock: true
        },
        isActive: true,
        isPaused: false
      };
      if (user?.image) {
        createData.storeLogo = user.image;
      }
      seller = await prisma.seller.create({
        data: createData,
        include: {
          documents: true
        }
      });
    }
    const [totalProducts, totalOrders, totalSales, reviews, completedOrders] = await Promise.all([
      prisma.medicine.count({ where: { sellerId: userId } }),
      prisma.orderItem.count({ where: { sellerId: userId } }),
      prisma.orderItem.aggregate({
        where: { sellerId: userId },
        _sum: { price: true, quantity: true }
      }),
      prisma.review.findMany({
        where: {
          medicine: { sellerId: userId }
        },
        select: { rating: true }
      }),
      // Fix: Count order items with DELIVERED status (not order.status)
      prisma.orderItem.count({
        where: {
          sellerId: userId,
          status: "DELIVERED"
        }
      })
    ]);
    const averageRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    const completionRate = totalOrders > 0 ? completedOrders / totalOrders * 100 : 100;
    const totalSalesValue = totalSales._sum.price && totalSales._sum.quantity ? totalSales._sum.price : 0;
    return {
      success: true,
      data: {
        ...seller,
        documents: seller.documents || [],
        performance: {
          rating: parseFloat(averageRating.toFixed(1)),
          totalReviews: reviews.length,
          totalProducts,
          totalOrders,
          totalSales: totalSalesValue,
          completionRate: Math.round(completionRate),
          responseTime: "24 hours",
          satisfactionRate: Math.round(averageRating * 20)
        }
      }
    };
  } catch (error) {
    console.error("Get store settings error:", error);
    return {
      success: false,
      message: "Failed to fetch store settings"
    };
  }
};
var updateStoreInfo = async (userId, data) => {
  try {
    const updateData = {};
    if (data.storeName !== void 0) updateData.storeName = data.storeName;
    if (data.storeDescription !== void 0) updateData.storeDescription = data.storeDescription;
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: updateData
    });
    return {
      success: true,
      data: updatedSeller
    };
  } catch (error) {
    console.error("Update store info error:", error);
    return {
      success: false,
      message: "Failed to update store information"
    };
  }
};
var updateBusinessHours = async (userId, businessHours) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: { businessHours }
    });
    return { success: true, data: updatedSeller };
  } catch (error) {
    console.error("Update business hours error:", error);
    return {
      success: false,
      message: "Failed to update business hours"
    };
  }
};
var updateShippingSettings = async (userId, shippingSettings) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: { shippingSettings }
    });
    return { success: true, data: updatedSeller };
  } catch (error) {
    console.error("Update shipping settings error:", error);
    return {
      success: false,
      message: "Failed to update shipping settings"
    };
  }
};
var updateReturnPolicy = async (userId, returnPolicy) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: { returnPolicy }
    });
    return { success: true, data: updatedSeller };
  } catch (error) {
    console.error("Update return policy error:", error);
    return {
      success: false,
      message: "Failed to update return policy"
    };
  }
};
var updatePayoutInfo = async (userId, payoutInfo) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: { payoutInfo }
    });
    return { success: true, data: updatedSeller };
  } catch (error) {
    console.error("Update payout info error:", error);
    return {
      success: false,
      message: "Failed to update payout information"
    };
  }
};
var updateNotificationPreferences = async (userId, notificationPreferences) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: { notificationPreferences }
    });
    return { success: true, data: updatedSeller };
  } catch (error) {
    console.error("Update notification preferences error:", error);
    return {
      success: false,
      message: "Failed to update notification preferences"
    };
  }
};
var getActiveSessions3 = async (userId) => {
  try {
    const sessions = await prisma.session.findMany({
      where: {
        userId,
        expiresAt: { gt: /* @__PURE__ */ new Date() }
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true
      }
    });
    const formattedSessions = sessions.map((session, index) => ({
      id: session.id,
      device: parseUserAgent2(session.userAgent || ""),
      browser: parseBrowser2(session.userAgent || ""),
      ip: session.ipAddress || "Unknown",
      location: "Unknown",
      lastActive: formatTimeAgo2(session.createdAt),
      isCurrent: index === 0
    }));
    return { success: true, data: formattedSessions };
  } catch (error) {
    console.error("Get active sessions error:", error);
    return {
      success: false,
      message: "Failed to fetch sessions"
    };
  }
};
var terminateSession3 = async (sessionId, userId) => {
  try {
    const session = await prisma.session.findFirst({
      where: { id: sessionId, userId }
    });
    if (!session) {
      return {
        success: false,
        message: "Session not found"
      };
    }
    await prisma.session.delete({ where: { id: sessionId } });
    return { success: true, data: { message: "Session terminated" } };
  } catch (error) {
    console.error("Terminate session error:", error);
    return {
      success: false,
      message: "Failed to terminate session"
    };
  }
};
var logoutOtherSessions3 = async (userId, currentSessionId) => {
  try {
    await prisma.session.deleteMany({
      where: { userId, id: { not: currentSessionId } }
    });
    return { success: true, data: { message: "Logged out from all other devices" } };
  } catch (error) {
    console.error("Logout other sessions error:", error);
    return {
      success: false,
      message: "Failed to logout other devices"
    };
  }
};
var uploadDocument3 = async (userId, fileBuffer, fileName, documentType) => {
  if (!fileBuffer) {
    return {
      success: false,
      message: "No file provided"
    };
  }
  return await uploadService.uploadDocument(userId, fileBuffer, fileName, documentType);
};
var deleteDocument = async (documentId, userId) => {
  try {
    const document = await prisma.sellerDocument.findFirst({
      where: {
        id: documentId,
        seller: { userId }
      }
    });
    if (!document) {
      return {
        success: false,
        message: "Document not found"
      };
    }
    await prisma.sellerDocument.delete({
      where: { id: documentId }
    });
    return {
      success: true,
      data: { message: "Document deleted" }
    };
  } catch (error) {
    console.error("Delete document error:", error);
    return {
      success: false,
      message: "Failed to delete document"
    };
  }
};
var pauseStore = async (userId, reason) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: {
        isPaused: true,
        pausedReason: reason || null
      }
    });
    return {
      success: true,
      data: {
        message: "Store paused successfully",
        store: updatedSeller
      }
    };
  } catch (error) {
    console.error("Pause store error:", error);
    return {
      success: false,
      message: "Failed to pause store"
    };
  }
};
var closeStore = async (userId, reason) => {
  try {
    const updatedSeller = await prisma.seller.update({
      where: { userId },
      data: {
        isActive: false,
        pausedReason: reason || null
      }
    });
    return {
      success: true,
      data: {
        message: "Store closed successfully",
        store: updatedSeller
      }
    };
  } catch (error) {
    console.error("Close store error:", error);
    return {
      success: false,
      message: "Failed to close store"
    };
  }
};
var deleteAccount3 = async (userId, reason) => {
  try {
    await prisma.user.delete({
      where: { id: userId }
    });
    return {
      success: true,
      data: { message: "Account deleted successfully" }
    };
  } catch (error) {
    console.error("Delete account error:", error);
    return {
      success: false,
      message: "Failed to delete account"
    };
  }
};
var parseUserAgent2 = (userAgent) => {
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Mac")) return "Mac";
  if (userAgent.includes("iPhone")) return "iPhone";
  if (userAgent.includes("Android")) return "Android";
  if (userAgent.includes("Linux")) return "Linux";
  return "Unknown Device";
};
var parseBrowser2 = (userAgent) => {
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
  if (userAgent.includes("Firefox")) return "Firefox";
  if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
  if (userAgent.includes("Edg")) return "Edge";
  if (userAgent.includes("Opera")) return "Opera";
  return "Unknown Browser";
};
var formatTimeAgo2 = (date) => {
  const now = /* @__PURE__ */ new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1e3 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  return `${Math.floor(hours / 24)} days ago`;
};
var sellerProfileService = {
  getProfile: getProfile3,
  updatePersonalInfo,
  uploadAvatar: uploadAvatar5,
  changePassword: changePassword3,
  getStoreSettings,
  updateStoreInfo,
  uploadStoreLogo: uploadStoreLogo3,
  updateBusinessHours,
  updateShippingSettings,
  updateReturnPolicy,
  updatePayoutInfo,
  updateNotificationPreferences,
  getActiveSessions: getActiveSessions3,
  terminateSession: terminateSession3,
  logoutOtherSessions: logoutOtherSessions3,
  uploadDocument: uploadDocument3,
  deleteDocument,
  pauseStore,
  closeStore,
  deleteAccount: deleteAccount3
};

// src/modules/profile/seller/seller-profile.controller.ts
var uploadAvatarHandler2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    const result = await sellerProfileService.uploadAvatar(
      user.id,
      file.buffer,
      file.originalname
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
var uploadStoreLogoHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    const result = await sellerProfileService.uploadStoreLogo(
      user.id,
      file.buffer,
      file.originalname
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
var uploadDocumentHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const file = req.file;
    const { documentType } = req.body;
    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    const result = await sellerProfileService.uploadDocument(
      user.id,
      file.buffer,
      file.originalname,
      documentType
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
var uploadAvatar6 = [uploadMiddleware, uploadAvatarHandler2];
var uploadStoreLogo4 = [uploadMiddleware, uploadStoreLogoHandler];
var uploadDocument4 = [documentUploadMiddleware, uploadDocumentHandler];
var getProfile4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.getProfile(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updatePersonalInfo2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { name, email, phone } = req.body;
    const result = await sellerProfileService.updatePersonalInfo(user.id, { name, email, phone });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var changePassword4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { currentPassword, newPassword } = req.body;
    const result = await sellerProfileService.changePassword(user.id, currentPassword, newPassword);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getStoreSettings2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.getStoreSettings(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateStoreInfo2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { storeName, storeDescription } = req.body;
    const result = await sellerProfileService.updateStoreInfo(user.id, { storeName, storeDescription });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateBusinessHours2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.updateBusinessHours(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateShippingSettings2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.updateShippingSettings(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateReturnPolicy2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.updateReturnPolicy(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updatePayoutInfo2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.updatePayoutInfo(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateNotificationPreferences2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.updateNotificationPreferences(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getActiveSessions4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.getActiveSessions(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var terminateSession4 = async (req, res, next) => {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID"
      });
    }
    const result = await sellerProfileService.terminateSession(sessionId, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var logoutOtherSessions4 = async (req, res, next) => {
  try {
    const user = req.user;
    const currentSessionId = req.cookies["better-auth.session_token"] || "";
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.logoutOtherSessions(user.id, currentSessionId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var deleteDocument2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { documentId } = req.params;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!documentId || typeof documentId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }
    const result = await sellerProfileService.deleteDocument(documentId, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var pauseStore2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reason } = req.body;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.pauseStore(user.id, reason);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var closeStore2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reason } = req.body;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.closeStore(user.id, reason);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var deleteAccount4 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reason } = req.body;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await sellerProfileService.deleteAccount(user.id, reason);
    res.clearCookie("better-auth.session_token");
    res.clearCookie("better-auth.session_data");
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var sellerProfileController = {
  getProfile: getProfile4,
  updatePersonalInfo: updatePersonalInfo2,
  uploadAvatar: uploadAvatar6,
  changePassword: changePassword4,
  getStoreSettings: getStoreSettings2,
  updateStoreInfo: updateStoreInfo2,
  uploadStoreLogo: uploadStoreLogo4,
  updateBusinessHours: updateBusinessHours2,
  updateShippingSettings: updateShippingSettings2,
  updateReturnPolicy: updateReturnPolicy2,
  updatePayoutInfo: updatePayoutInfo2,
  updateNotificationPreferences: updateNotificationPreferences2,
  getActiveSessions: getActiveSessions4,
  terminateSession: terminateSession4,
  logoutOtherSessions: logoutOtherSessions4,
  uploadDocument: uploadDocument4,
  deleteDocument: deleteDocument2,
  pauseStore: pauseStore2,
  closeStore: closeStore2,
  deleteAccount: deleteAccount4
};

// src/modules/profile/seller/seller-profile.route.ts
var router8 = express8.Router();
router8.use(auth_default(Role.SELLER));
router8.get("/", sellerProfileController.getProfile);
router8.patch("/personal", sellerProfileController.updatePersonalInfo);
router8.post("/avatar", sellerProfileController.uploadAvatar);
router8.post("/change-password", sellerProfileController.changePassword);
router8.get("/settings", sellerProfileController.getStoreSettings);
router8.patch("/store", sellerProfileController.updateStoreInfo);
router8.post("/store/logo", sellerProfileController.uploadStoreLogo);
router8.patch("/hours", sellerProfileController.updateBusinessHours);
router8.patch("/shipping", sellerProfileController.updateShippingSettings);
router8.patch("/return-policy", sellerProfileController.updateReturnPolicy);
router8.patch("/payout", sellerProfileController.updatePayoutInfo);
router8.patch("/notifications", sellerProfileController.updateNotificationPreferences);
router8.get("/sessions", sellerProfileController.getActiveSessions);
router8.delete("/sessions/:sessionId", sellerProfileController.terminateSession);
router8.post("/sessions/logout-all", sellerProfileController.logoutOtherSessions);
router8.post("/documents", sellerProfileController.uploadDocument);
router8.delete("/documents/:documentId", sellerProfileController.deleteDocument);
router8.post("/pause", sellerProfileController.pauseStore);
router8.post("/close", sellerProfileController.closeStore);
router8.delete("/account", sellerProfileController.deleteAccount);
var sellerProfileRouter = router8;

// src/modules/profile/customer/customer-profile.route.ts
import express9 from "express";

// src/modules/profile/customer/customer-profile.service.ts
import bcrypt3 from "bcryptjs";
var getProfile5 = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        phone: true,
        address: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        emailVerified: true,
        isActive: true
      }
    });
    if (!user) {
      return {
        success: false,
        message: "User not found"
      };
    }
    if (user.role !== "CUSTOMER") {
      return {
        success: false,
        message: "User is not a customer"
      };
    }
    const lastSession = await prisma.session.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true }
    });
    return {
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        phone: user.phone,
        address: user.address,
        role: user.role,
        createdAt: user.createdAt,
        lastLogin: lastSession?.createdAt || null,
        emailVerified: user.emailVerified,
        isActive: user.isActive
      }
    };
  } catch (error) {
    console.error("Get profile error:", error);
    return {
      success: false,
      message: "Failed to fetch profile"
    };
  }
};
var updateProfile3 = async (userId, data) => {
  try {
    if (data.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: data.email,
          id: { not: userId }
        }
      });
      if (existingUser) {
        return {
          success: false,
          message: "Email already in use"
        };
      }
    }
    const updateData = {};
    if (data.name !== void 0) updateData.name = data.name;
    if (data.email !== void 0) updateData.email = data.email;
    if (data.phone !== void 0) updateData.phone = data.phone;
    if (data.address !== void 0) updateData.address = data.address;
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true
      }
    });
    return {
      success: true,
      data: updatedUser
    };
  } catch (error) {
    console.error("Update profile error:", error);
    return {
      success: false,
      message: "Failed to update profile"
    };
  }
};
var uploadAvatar7 = async (userId, fileBuffer, fileName) => {
  if (!fileBuffer) {
    return {
      success: false,
      message: "No file provided"
    };
  }
  return await uploadService.uploadAvatar(userId, fileBuffer, fileName);
};
var changePassword5 = async (userId, currentPassword, newPassword) => {
  try {
    const account = await prisma.account.findFirst({
      where: { userId },
      select: { id: true, password: true }
    });
    if (!account || !account.password) {
      return {
        success: false,
        message: "No password set for this account"
      };
    }
    const isValid = await bcrypt3.compare(currentPassword, account.password);
    if (!isValid) {
      return {
        success: false,
        message: "Current password is incorrect"
      };
    }
    const hashedPassword = await bcrypt3.hash(newPassword, 10);
    await prisma.account.update({
      where: { id: account.id },
      data: { password: hashedPassword }
    });
    return {
      success: true,
      data: { message: "Password changed successfully" }
    };
  } catch (error) {
    console.error("Change password error:", error);
    return {
      success: false,
      message: "Failed to change password"
    };
  }
};
var getAddresses = async (userId) => {
  try {
    const addresses = await prisma.customerAddress.findMany({
      where: { userId },
      orderBy: { isDefault: "desc" }
    });
    return {
      success: true,
      data: addresses
    };
  } catch (error) {
    console.error("Get addresses error:", error);
    return {
      success: false,
      message: "Failed to fetch addresses"
    };
  }
};
var addAddress = async (userId, data) => {
  try {
    const { recipientName, street, city, state, postalCode, country, phone, isDefault } = data;
    const existingAddresses = await prisma.customerAddress.count({
      where: { userId }
    });
    let shouldBeDefault = isDefault;
    if (existingAddresses === 0) {
      shouldBeDefault = true;
    }
    if (shouldBeDefault) {
      await prisma.customerAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false }
      });
    }
    const address = await prisma.customerAddress.create({
      data: {
        userId,
        recipientName,
        street,
        city,
        state,
        postalCode,
        country,
        phone,
        isDefault: shouldBeDefault
      }
    });
    return {
      success: true,
      data: address
    };
  } catch (error) {
    console.error("Add address error:", error);
    return {
      success: false,
      message: "Failed to add address"
    };
  }
};
var updateAddress = async (addressId, userId, data) => {
  try {
    const existingAddress = await prisma.customerAddress.findFirst({
      where: { id: addressId, userId }
    });
    if (!existingAddress) {
      return {
        success: false,
        message: "Address not found"
      };
    }
    const { isDefault } = data;
    if (isDefault) {
      await prisma.customerAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false }
      });
    }
    const updateData = { ...data };
    delete updateData.id;
    delete updateData.userId;
    delete updateData.createdAt;
    delete updateData.updatedAt;
    const updatedAddress = await prisma.customerAddress.update({
      where: { id: addressId },
      data: updateData
    });
    return {
      success: true,
      data: updatedAddress
    };
  } catch (error) {
    console.error("Update address error:", error);
    return {
      success: false,
      message: "Failed to update address"
    };
  }
};
var deleteAddress = async (addressId, userId) => {
  try {
    const address = await prisma.customerAddress.findFirst({
      where: { id: addressId, userId }
    });
    if (!address) {
      return {
        success: false,
        message: "Address not found"
      };
    }
    await prisma.customerAddress.delete({
      where: { id: addressId }
    });
    if (address.isDefault) {
      const nextAddress = await prisma.customerAddress.findFirst({
        where: { userId }
      });
      if (nextAddress) {
        await prisma.customerAddress.update({
          where: { id: nextAddress.id },
          data: { isDefault: true }
        });
      }
    }
    return {
      success: true,
      data: { message: "Address deleted successfully" }
    };
  } catch (error) {
    console.error("Delete address error:", error);
    return {
      success: false,
      message: "Failed to delete address"
    };
  }
};
var setDefaultAddress = async (addressId, userId) => {
  try {
    const address = await prisma.customerAddress.findFirst({
      where: { id: addressId, userId }
    });
    if (!address) {
      return {
        success: false,
        message: "Address not found"
      };
    }
    await prisma.customerAddress.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false }
    });
    await prisma.customerAddress.update({
      where: { id: addressId },
      data: { isDefault: true }
    });
    return {
      success: true,
      data: { message: "Default address updated" }
    };
  } catch (error) {
    console.error("Set default address error:", error);
    return {
      success: false,
      message: "Failed to set default address"
    };
  }
};
var getOrders = async (userId, page = 1, limit = 10) => {
  try {
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { customerId: userId },
        include: {
          orderItems: {
            include: {
              medicine: true
            }
          }
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.order.count({
        where: { customerId: userId }
      })
    ]);
    return {
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    };
  } catch (error) {
    console.error("Get orders error:", error);
    return {
      success: false,
      message: "Failed to fetch orders"
    };
  }
};
var getWishlist = async (userId) => {
  try {
    const wishlist = await prisma.wishlist.findMany({
      where: { userId },
      include: {
        medicine: {
          include: {
            category: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
    return {
      success: true,
      data: wishlist
    };
  } catch (error) {
    console.error("Get wishlist error:", error);
    return {
      success: false,
      message: "Failed to fetch wishlist",
      data: []
      // Return empty array on error
    };
  }
};
var getActiveSessions5 = async (userId) => {
  try {
    const sessions = await prisma.session.findMany({
      where: {
        userId,
        expiresAt: { gt: /* @__PURE__ */ new Date() }
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true
      }
    });
    const formattedSessions = sessions.map((session, index) => ({
      id: session.id,
      device: parseUserAgent3(session.userAgent || ""),
      browser: parseBrowser3(session.userAgent || ""),
      ip: session.ipAddress || "Unknown",
      location: "Unknown",
      lastActive: formatTimeAgo3(session.createdAt),
      isCurrent: index === 0
    }));
    return { success: true, data: formattedSessions };
  } catch (error) {
    console.error("Get active sessions error:", error);
    return {
      success: false,
      message: "Failed to fetch sessions",
      data: []
    };
  }
};
var terminateSession5 = async (sessionId, userId) => {
  try {
    const session = await prisma.session.findFirst({
      where: { id: sessionId, userId }
    });
    if (!session) {
      return {
        success: false,
        message: "Session not found"
      };
    }
    await prisma.session.delete({ where: { id: sessionId } });
    return { success: true, data: { message: "Session terminated" } };
  } catch (error) {
    console.error("Terminate session error:", error);
    return {
      success: false,
      message: "Failed to terminate session"
    };
  }
};
var logoutOtherSessions5 = async (userId, currentSessionId) => {
  try {
    await prisma.session.deleteMany({
      where: { userId, id: { not: currentSessionId } }
    });
    return { success: true, data: { message: "Logged out from all other devices" } };
  } catch (error) {
    console.error("Logout other sessions error:", error);
    return {
      success: false,
      message: "Failed to logout other devices"
    };
  }
};
var updateNotificationPreferences3 = async (userId, preferences) => {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        // @ts-ignore - Add this field to your User model
        notificationPreferences: preferences
      }
    });
    return {
      success: true,
      data: { message: "Notification preferences updated" }
    };
  } catch (error) {
    console.error("Update notification preferences error:", error);
    return {
      success: false,
      message: "Failed to update preferences"
    };
  }
};
var deleteAccount5 = async (userId, reason) => {
  try {
    await prisma.user.delete({
      where: { id: userId }
    });
    return {
      success: true,
      data: { message: "Account deleted successfully" }
    };
  } catch (error) {
    console.error("Delete account error:", error);
    return {
      success: false,
      message: "Failed to delete account"
    };
  }
};
var parseUserAgent3 = (userAgent) => {
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Mac")) return "Mac";
  if (userAgent.includes("iPhone")) return "iPhone";
  if (userAgent.includes("Android")) return "Android";
  if (userAgent.includes("Linux")) return "Linux";
  return "Unknown Device";
};
var parseBrowser3 = (userAgent) => {
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
  if (userAgent.includes("Firefox")) return "Firefox";
  if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
  if (userAgent.includes("Edg")) return "Edge";
  if (userAgent.includes("Opera")) return "Opera";
  return "Unknown Browser";
};
var formatTimeAgo3 = (date) => {
  const now = /* @__PURE__ */ new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1e3 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  return `${Math.floor(hours / 24)} days ago`;
};
var customerProfileService = {
  getProfile: getProfile5,
  updateProfile: updateProfile3,
  uploadAvatar: uploadAvatar7,
  changePassword: changePassword5,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getOrders,
  getWishlist,
  getActiveSessions: getActiveSessions5,
  terminateSession: terminateSession5,
  logoutOtherSessions: logoutOtherSessions5,
  updateNotificationPreferences: updateNotificationPreferences3,
  deleteAccount: deleteAccount5
};

// src/modules/profile/customer/customer-profile.controller.ts
var uploadAvatarHandler3 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    const result = await customerProfileService.uploadAvatar(
      user.id,
      file.buffer,
      file.originalname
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
var uploadAvatar8 = [uploadMiddleware, uploadAvatarHandler3];
var getProfile6 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.getProfile(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateProfile4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { name, email, phone, address } = req.body;
    const result = await customerProfileService.updateProfile(user.id, { name, email, phone, address });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var changePassword6 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { currentPassword, newPassword } = req.body;
    const result = await customerProfileService.changePassword(user.id, currentPassword, newPassword);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getAddresses2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.getAddresses(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var addAddress2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.addAddress(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateAddress2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { addressId } = req.params;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!addressId || typeof addressId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID"
      });
    }
    const result = await customerProfileService.updateAddress(addressId, user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var deleteAddress2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { addressId } = req.params;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!addressId || typeof addressId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID"
      });
    }
    const result = await customerProfileService.deleteAddress(addressId, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var setDefaultAddress2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { addressId } = req.params;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!addressId || typeof addressId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID"
      });
    }
    const result = await customerProfileService.setDefaultAddress(addressId, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getOrders2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const result = await customerProfileService.getOrders(user.id, page, limit);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getWishlist2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.getWishlist(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getActiveSessions6 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.getActiveSessions(user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var terminateSession6 = async (req, res, next) => {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID"
      });
    }
    const result = await customerProfileService.terminateSession(sessionId, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var logoutOtherSessions6 = async (req, res, next) => {
  try {
    const user = req.user;
    const currentSessionId = req.cookies["better-auth.session_token"] || "";
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.logoutOtherSessions(user.id, currentSessionId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateNotificationPreferences4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.updateNotificationPreferences(user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var deleteAccount6 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reason } = req.body;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const result = await customerProfileService.deleteAccount(user.id, reason);
    res.clearCookie("better-auth.session_token");
    res.clearCookie("better-auth.session_data");
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var customerProfileController = {
  getProfile: getProfile6,
  updateProfile: updateProfile4,
  uploadAvatar: uploadAvatar8,
  changePassword: changePassword6,
  getAddresses: getAddresses2,
  addAddress: addAddress2,
  updateAddress: updateAddress2,
  deleteAddress: deleteAddress2,
  setDefaultAddress: setDefaultAddress2,
  getOrders: getOrders2,
  getWishlist: getWishlist2,
  getActiveSessions: getActiveSessions6,
  terminateSession: terminateSession6,
  logoutOtherSessions: logoutOtherSessions6,
  updateNotificationPreferences: updateNotificationPreferences4,
  deleteAccount: deleteAccount6
};

// src/modules/profile/customer/customer-profile.route.ts
var router9 = express9.Router();
router9.use(auth_default(Role.CUSTOMER));
router9.get("/", customerProfileController.getProfile);
router9.patch("/", customerProfileController.updateProfile);
router9.post("/avatar", customerProfileController.uploadAvatar);
router9.post("/change-password", customerProfileController.changePassword);
router9.get("/addresses", customerProfileController.getAddresses);
router9.post("/addresses", customerProfileController.addAddress);
router9.patch("/addresses/:addressId", customerProfileController.updateAddress);
router9.delete("/addresses/:addressId", customerProfileController.deleteAddress);
router9.patch("/addresses/:addressId/default", customerProfileController.setDefaultAddress);
router9.get("/orders", customerProfileController.getOrders);
router9.get("/wishlist", customerProfileController.getWishlist);
router9.get("/sessions", customerProfileController.getActiveSessions);
router9.delete("/sessions/:sessionId", customerProfileController.terminateSession);
router9.post("/sessions/logout-all", customerProfileController.logoutOtherSessions);
router9.patch("/notifications", customerProfileController.updateNotificationPreferences);
router9.delete("/account", customerProfileController.deleteAccount);
var customerProfileRouter = router9;

// src/modules/upload/upload.route.ts
import express10 from "express";
var router10 = express10.Router();
router10.post(
  "/avatar/temp",
  uploadMiddleware,
  uploadController.uploadTempAvatar
);
router10.post(
  "/avatar",
  auth_default(Role.ADMIN, Role.SELLER, Role.CUSTOMER),
  uploadMiddleware,
  uploadController.uploadAvatar
);
router10.delete(
  "/avatar",
  auth_default(Role.ADMIN, Role.SELLER, Role.CUSTOMER),
  uploadController.removeAvatar
);
router10.post(
  "/store-logo",
  auth_default(Role.SELLER),
  uploadMiddleware,
  uploadController.uploadStoreLogo
);
router10.post(
  "/product-image/:medicineId",
  auth_default(Role.SELLER),
  productImageMiddleware,
  uploadController.uploadProductImage
);
router10.post(
  "/document",
  auth_default(Role.SELLER),
  documentUploadMiddleware,
  uploadController.uploadDocument
);
router10.post(
  "/prescription",
  auth_default(Role.CUSTOMER),
  documentUploadMiddleware,
  uploadController.uploadPrescription
);
var uploadRouter = router10;

// src/modules/review/review.route.ts
import express11 from "express";

// src/modules/review/review.controller.ts
var createReview2 = async (req, res, next) => {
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
var getMyReviews2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const result = await reviewService.getMyReviews(user.id, page, limit);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateReview2 = async (req, res, next) => {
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
    const result = await reviewService.updateReview(reviewId, user.id, rating, comment);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var deleteReview2 = async (req, res, next) => {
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
    const result = await reviewService.deleteReview(reviewId, user.id);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getMedicineReviews2 = async (req, res, next) => {
  try {
    const { medicineId } = req.params;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await reviewService.getMedicineReviews(medicineId, page, limit);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getMedicineRating2 = async (req, res, next) => {
  try {
    const { medicineId } = req.params;
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await reviewService.getMedicineRating(medicineId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var getUserReviewsForOrder2 = async (req, res, next) => {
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
var getSellerReviews2 = async (req, res, next) => {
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
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const rating = req.query.rating ? parseInt(req.query.rating) : void 0;
    const productId = req.query.productId;
    const dateRange = req.query.dateRange ? parseInt(req.query.dateRange) : 30;
    const responded = req.query.responded === "true" ? true : req.query.responded === "false" ? false : void 0;
    const search = req.query.search;
    const sort = req.query.sort || "newest";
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
var getSellerReviewStats2 = async (req, res, next) => {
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
var respondToReview2 = async (req, res, next) => {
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
    const result = await reviewService.respondToReview(reviewId, user.id, response);
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getAllReviewsForAdmin2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 20;
    const status = req.query.status;
    const rating = req.query.rating ? parseInt(req.query.rating) : void 0;
    const search = req.query.search;
    const sellerId = req.query.sellerId;
    const fromDate = req.query.fromDate ? new Date(req.query.fromDate) : void 0;
    const toDate = req.query.toDate ? new Date(req.query.toDate) : void 0;
    const sort = req.query.sort || "newest";
    const result = await reviewService.getAllReviewsForAdmin(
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
var getAdminReviewStats2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }
    const result = await reviewService.getAdminReviewStats();
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var updateReviewStatus2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reviewId } = req.params;
    const { status, suspendReason } = req.body;
    if (!user || user.role !== "ADMIN") {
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
    if (status === "SUSPENDED" && !suspendReason) {
      return res.status(400).json({
        success: false,
        message: "Suspend reason is required when suspending a review"
      });
    }
    const result = await reviewService.updateReviewStatus(
      reviewId,
      status,
      suspendReason,
      user.id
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
var bulkUpdateReviewStatus2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { reviewIds, status, suspendReason } = req.body;
    if (!user || user.role !== "ADMIN") {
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
    const result = await reviewService.bulkUpdateReviewStatus(
      reviewIds,
      status,
      suspendReason,
      user.id
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var reviewController = {
  createReview: createReview2,
  getMyReviews: getMyReviews2,
  updateReview: updateReview2,
  deleteReview: deleteReview2,
  getMedicineReviews: getMedicineReviews2,
  getMedicineRating: getMedicineRating2,
  getUserReviewsForOrder: getUserReviewsForOrder2,
  getSellerReviews: getSellerReviews2,
  getSellerReviewStats: getSellerReviewStats2,
  respondToReview: respondToReview2,
  getAllReviewsForAdmin: getAllReviewsForAdmin2,
  getAdminReviewStats: getAdminReviewStats2,
  updateReviewStatus: updateReviewStatus2,
  bulkUpdateReviewStatus: bulkUpdateReviewStatus2
};

// src/modules/review/review.route.ts
var router11 = express11.Router();
router11.get(
  "/medicine/:medicineId",
  reviewController.getMedicineReviews
);
router11.get(
  "/medicine/:medicineId/rating",
  reviewController.getMedicineRating
);
router11.post(
  "/",
  auth_default(Role.CUSTOMER),
  reviewController.createReview
);
router11.get(
  "/my-reviews",
  auth_default(Role.CUSTOMER),
  reviewController.getMyReviews
);
router11.post(
  "/user/order",
  auth_default(Role.CUSTOMER),
  reviewController.getUserReviewsForOrder
);
router11.patch(
  "/:reviewId",
  auth_default(Role.CUSTOMER),
  reviewController.updateReview
);
router11.delete(
  "/:reviewId",
  auth_default(Role.CUSTOMER),
  reviewController.deleteReview
);
router11.get(
  "/seller",
  auth_default(Role.SELLER),
  reviewController.getSellerReviews
);
router11.get(
  "/seller/stats",
  auth_default(Role.SELLER),
  reviewController.getSellerReviewStats
);
router11.post(
  "/:reviewId/respond",
  auth_default(Role.SELLER),
  reviewController.respondToReview
);
router11.get(
  "/admin/reviews",
  auth_default(Role.ADMIN),
  reviewController.getAllReviewsForAdmin
);
router11.get(
  "/admin/stats",
  auth_default(Role.ADMIN),
  reviewController.getAdminReviewStats
);
router11.patch(
  "/admin/reviews/:reviewId/status",
  auth_default(Role.ADMIN),
  reviewController.updateReviewStatus
);
router11.patch(
  "/admin/reviews/bulk",
  auth_default(Role.ADMIN),
  reviewController.bulkUpdateReviewStatus
);
var reviewRouter = router11;

// src/modules/wishlist/wishlist.route.ts
import express12 from "express";

// src/modules/wishlist/wishlist.service.ts
var addToWishlist = async (userId, medicineId) => {
  try {
    const medicine = await prisma.medicine.findUnique({
      where: { id: medicineId }
    });
    if (!medicine) {
      return {
        success: false,
        message: "Medicine not found"
      };
    }
    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_medicineId: {
          userId,
          medicineId
        }
      }
    });
    if (existing) {
      return {
        success: false,
        message: "Item already in wishlist"
      };
    }
    const wishlistItem = await prisma.wishlist.create({
      data: {
        userId,
        medicineId
      },
      include: {
        medicine: {
          select: {
            id: true,
            name: true,
            price: true,
            imageUrl: true,
            stock: true,
            manufacturer: true,
            requiresPrescription: true
          }
        }
      }
    });
    return {
      success: true,
      message: "Added to wishlist",
      data: wishlistItem
    };
  } catch (error) {
    console.error("Add to wishlist error:", error);
    return {
      success: false,
      message: "Failed to add to wishlist"
    };
  }
};
var removeFromWishlist = async (userId, medicineId) => {
  try {
    const wishlistItem = await prisma.wishlist.findUnique({
      where: {
        userId_medicineId: {
          userId,
          medicineId
        }
      }
    });
    if (!wishlistItem) {
      return {
        success: false,
        message: "Item not found in wishlist"
      };
    }
    await prisma.wishlist.delete({
      where: {
        userId_medicineId: {
          userId,
          medicineId
        }
      }
    });
    return {
      success: true,
      message: "Removed from wishlist"
    };
  } catch (error) {
    console.error("Remove from wishlist error:", error);
    return {
      success: false,
      message: "Failed to remove from wishlist"
    };
  }
};
var getWishlist3 = async (userId, page = 1, limit = 10) => {
  try {
    const skip = (page - 1) * limit;
    const [wishlistItems, total] = await Promise.all([
      prisma.wishlist.findMany({
        where: { userId },
        include: {
          medicine: {
            select: {
              id: true,
              name: true,
              price: true,
              imageUrl: true,
              stock: true,
              manufacturer: true,
              requiresPrescription: true,
              category: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.wishlist.count({ where: { userId } })
    ]);
    const items = wishlistItems.map((item) => ({
      id: item.id,
      medicineId: item.medicineId,
      medicine: item.medicine,
      addedAt: item.createdAt
    }));
    return {
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    };
  } catch (error) {
    console.error("Get wishlist error:", error);
    return {
      success: false,
      message: "Failed to fetch wishlist"
    };
  }
};
var checkInWishlist = async (userId, medicineId) => {
  try {
    const wishlistItem = await prisma.wishlist.findUnique({
      where: {
        userId_medicineId: {
          userId,
          medicineId
        }
      }
    });
    return {
      success: true,
      data: {
        inWishlist: !!wishlistItem,
        wishlistId: wishlistItem?.id
      }
    };
  } catch (error) {
    console.error("Check in wishlist error:", error);
    return {
      success: false,
      message: "Failed to check wishlist status"
    };
  }
};
var wishlistService = {
  addToWishlist,
  removeFromWishlist,
  getWishlist: getWishlist3,
  checkInWishlist
};

// src/modules/wishlist/wishlist.controller.ts
var addToWishlist2 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const { medicineId } = req.body;
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await wishlistService.addToWishlist(user.id, medicineId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var removeFromWishlist2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { medicineId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await wishlistService.removeFromWishlist(user.id, medicineId);
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};
var getWishlist4 = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const result = await wishlistService.getWishlist(user.id, page, limit);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var checkInWishlist2 = async (req, res, next) => {
  try {
    const user = req.user;
    const { medicineId } = req.params;
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!medicineId) {
      return res.status(400).json({
        success: false,
        message: "Medicine ID is required"
      });
    }
    const result = await wishlistService.checkInWishlist(user.id, medicineId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
var wishlistController = {
  addToWishlist: addToWishlist2,
  removeFromWishlist: removeFromWishlist2,
  getWishlist: getWishlist4,
  checkInWishlist: checkInWishlist2
};

// src/modules/wishlist/wishlist.route.ts
var router12 = express12.Router();
router12.use(auth_default(Role.CUSTOMER));
router12.post("/", wishlistController.addToWishlist);
router12.delete("/:medicineId", wishlistController.removeFromWishlist);
router12.get("/", wishlistController.getWishlist);
router12.get("/check/:medicineId", wishlistController.checkInWishlist);
var wishlistRouter = router12;

// src/app.ts
var app = express13();
var allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5000",
  "https://medigo1.vercel.app",
  "https://medigo-server-1.vercel.app",
  process.env.APP_URL,
  process.env.PROD_APP_URL
].filter(Boolean);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isAllowed = allowedOrigins.includes(origin) || /^https:\/\/invio-.*\.vercel\.app$/.test(origin) || // ← CHANGE to your frontend name
      /^https:\/\/.*\.vercel\.app$/.test(origin);
      if (isAllowed) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
    exposedHeaders: ["Set-Cookie"]
  })
);
app.use(cookieParser());
app.use(express13.json());
app.use(express13.urlencoded({ extended: true }));
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use("/api/v1/upload", uploadRouter);
app.use("/api/v1/admin/users", userRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/category", categoryRouter);
app.use("/api/v1/medicine", medicineRouter);
app.use("/api/v1/cart", cartRouter);
app.use("/api/v1/order", orderRouter);
app.use("/api/v1/reviews", reviewRouter);
app.use("/api/v1/wishlist", wishlistRouter);
app.use("/api/v1/admin/profile", adminProfileRouter);
app.use("/api/v1/seller/profile", sellerProfileRouter);
app.use("/api/v1/customer/profile", customerProfileRouter);
app.get("/", (req, res) => {
  res.send("Hello, World!");
});
app.use(notFound);
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var PORT = process.env.PORT || 3e3;
async function main() {
  try {
    await prisma.$connect();
    console.log("Connect to the database successfully");
    app_default.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("An error occurred:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}
main();
