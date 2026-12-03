// modules/wishlist/wishlist.service.ts
import { prisma } from "../../app/lib/prisma";

const addToWishlist = async (userId: string, medicineId: string) => {
    try {
        // Check if medicine exists
        const medicine = await prisma.medicine.findUnique({
            where: { id: medicineId }
        });

        if (!medicine) {
            return {
                success: false,
                message: "Medicine not found"
            };
        }

        // Check if already in wishlist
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

const removeFromWishlist = async (userId: string, medicineId: string) => {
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

const getWishlist = async (userId: string, page: number = 1, limit: number = 10) => {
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

        // Transform data to frontend-friendly format
        const items = wishlistItems.map(item => ({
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

const checkInWishlist = async (userId: string, medicineId: string) => {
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

export const wishlistService = {
    addToWishlist,
    removeFromWishlist,
    getWishlist,
    checkInWishlist
};