import { Medicine, Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { MedicineReviewService } from "../reviews/medicineReviews/medicineReviews.service";

const createMedicine = async (data: Omit<Medicine, "id" | "createdAt" | "updatedAt" | "sellerId">, userId: string) => {
    const result = await prisma.medicine.create({
        data: {
            ...data,
            sellerId: userId
        }
    })
    return result
}

const getAllMedicine = async ({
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
}: {
    search: string | undefined,
    categoryId: string | undefined,
    categoryName: string | undefined,
    categoryIds: string[] | undefined,
    minPrice: number | undefined,
    maxPrice: number | undefined,
    manufacturer: string | undefined,
    manufacturerList: string[] | undefined,
    requiresPrescription: boolean | undefined,
    inStock: boolean | undefined,
    sellerId: string | undefined,
    page: number,
    limit: number,
    skip: number,
    sortBy: string,
    sortOrder: string | undefined
}) => {

    const andConditions: Prisma.MedicineWhereInput[] = []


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
        })
    }


    if (categoryId) {
        andConditions.push({ categoryId })
    }


    if (categoryIds && categoryIds.length > 0) {
        andConditions.push({
            categoryId: {
                in: categoryIds
            }
        })
    }

    if (categoryName) {
        andConditions.push({
            category: {
                name: {
                    contains: categoryName,
                    mode: "insensitive"
                }
            }
        })
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
        const priceCondition: Prisma.FloatFilter = {}
        if (minPrice !== undefined) priceCondition.gte = minPrice
        if (maxPrice !== undefined) priceCondition.lte = maxPrice
        andConditions.push({ price: priceCondition })
    }

    if (manufacturer) {
        andConditions.push({
            manufacturer: {
                contains: manufacturer,
                mode: "insensitive"
            }
        })
    }


    if (manufacturerList && manufacturerList.length > 0) {
        andConditions.push({
            manufacturer: {
                in: manufacturerList
            }
        })
    }


    if (typeof requiresPrescription === 'boolean') {
        andConditions.push({ requiresPrescription })
    }


    if (inStock) {
        andConditions.push({ stock: { gt: 0 } })
    }


    if (sellerId) {
        andConditions.push({ sellerId })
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
    })

    const total = await prisma.medicine.count({
        where: {
            AND: andConditions
        },
    })

    return {
        data: result,
        pagination: {
            total,
            page,
            limit,
            totalPage: Math.ceil(total / limit)
        }
    }
}

const getMedicineById = async (medicineId: string, userId?: string) => {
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
                                createdAt: true,
                            }
                        }
                    },
                    orderBy: {
                        createdAt: 'desc'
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

        // Calculate average rating
        let averageRating = 0;
        let totalReviews = 0;
        if (result.reviews && result.reviews.length > 0) {
            totalReviews = result.reviews.length;
            const sum = result.reviews.reduce((acc, review) => acc + review.rating, 0);
            averageRating = sum / totalReviews;
        }

        // Check user purchase and review status (if userId provided)
        let userHasPurchased = false;
        let userHasReviewed = false;

        if (userId) {
            userHasPurchased = await MedicineReviewService.checkUserPurchased(userId, medicineId);
            const userReview = await MedicineReviewService.getUserReviewsOfMedicine(userId, medicineId);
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

const getMyMedicine = async (
    sellerId: string,
    params?: {
        search?: string;
        categoryId?: string;
        minPrice?: number;
        maxPrice?: number;
        inStock?: boolean;
        requiresPrescription?: boolean;
        sortBy?: string;
        sortOrder?: string;
        page?: number;
        limit?: number;
    }
) => {
    try {
        const page = params?.page || 1;
        const limit = params?.limit || 10;
        const skip = (page - 1) * limit;

        // Build where conditions
        const andConditions: Prisma.MedicineWhereInput[] = [
            { sellerId } // Always filter by seller
        ];

        // Search by name or manufacturer
        if (params?.search) {
            andConditions.push({
                OR: [
                    { name: { contains: params.search, mode: "insensitive" } },
                    { manufacturer: { contains: params.search, mode: "insensitive" } },
                    { description: { contains: params.search, mode: "insensitive" } }
                ]
            });
        }

        // Filter by category
        if (params?.categoryId) {
            andConditions.push({ categoryId: params.categoryId });
        }

        // Filter by price range
        if (params?.minPrice !== undefined || params?.maxPrice !== undefined) {
            const priceCondition: Prisma.FloatFilter = {};
            if (params?.minPrice !== undefined) priceCondition.gte = params.minPrice;
            if (params?.maxPrice !== undefined) priceCondition.lte = params.maxPrice;
            andConditions.push({ price: priceCondition });
        }

        // Filter by stock availability
        if (params?.inStock !== undefined) {
            andConditions.push({ stock: params.inStock ? { gt: 0 } : 0 });
        }

        // Filter by prescription requirement
        if (params?.requiresPrescription !== undefined) {
            andConditions.push({ requiresPrescription: params.requiresPrescription });
        }

        // Build order by
        let orderBy: Prisma.MedicineOrderByWithRelationInput = { createdAt: "desc" };
        const sortOrder = params?.sortOrder as Prisma.SortOrder | undefined;
        if (params?.sortBy === "name" && sortOrder) {
            orderBy = { name: sortOrder };
        } else if (params?.sortBy === "price" && sortOrder) {
            orderBy = { price: sortOrder };
        } else if (params?.sortBy === "stock" && sortOrder) {
            orderBy = { stock: sortOrder };
        } else if (params?.sortBy === "createdAt" && sortOrder) {
            orderBy = { createdAt: sortOrder };
        }

        // Execute queries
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

const deleteMedicine = async (medicineId: string, sellerId: string) => {
    try {
        // Check if medicine exists and belongs to the seller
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

        // Check if medicine is in any orders
        const orderItems = await prisma.orderItem.findFirst({
            where: { medicineId }
        });

        if (orderItems) {
            return {
                success: false,
                message: "Cannot delete medicine that has been ordered by customers"
            };
        }

        // Delete the medicine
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

const updateMedicine = async (
    medicineId: string,
    sellerId: string,
    data: Partial<Omit<Medicine, "id" | "createdAt" | "updatedAt" | "sellerId">>
) => {
    try {
        // Verify medicine exists and belongs to the seller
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

        // If categoryId is being updated, verify the new category exists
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

        // If price is being updated, ensure it's positive
        if (data.price !== undefined && data.price < 0) {
            return {
                success: false,
                message: "Price cannot be negative"
            };
        }

        // If stock is being updated, ensure it's not negative
        if (data.stock !== undefined && data.stock < 0) {
            return {
                success: false,
                message: "Stock cannot be negative"
            };
        }

        // Update the medicine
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

const getPriceRange = async () => {

    const result = await prisma.medicine.aggregate({
        _min: { price: true },
        _max: { price: true }
    });

    return {
        min: result._min.price || 0,
        max: result._max.price || 100
    };



};

const getManufacturers = async () => {

    const result = await prisma.medicine.findMany({
        select: { manufacturer: true },
        distinct: ['manufacturer'],
        orderBy: { manufacturer: 'asc' }
    });

    return result.map(item => item.manufacturer);

};

export const medicineService = {
    createMedicine,
    getAllMedicine,
    getMedicineById,
    getMyMedicine,
    deleteMedicine,
    updateMedicine,
    getPriceRange,
    getManufacturers
}