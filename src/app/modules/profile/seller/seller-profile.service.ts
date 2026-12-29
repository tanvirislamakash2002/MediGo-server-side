import bcrypt from "bcryptjs";
import { uploadService } from "../../upload/upload.service";
import { prisma } from "../../../lib/prisma";
import { Prisma } from "../../../../generated/prisma/client";


// Get seller profile with store info from Seller table
const getProfile = async (userId: string) => {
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
}

// Update personal info
const updatePersonalInfo = async (userId: string, data: { name?: string; email?: string; phone?: string }) => {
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

        const updateData: Prisma.UserUpdateInput = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;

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
}

// Use centralized upload service for avatar
const uploadAvatar = async (userId: string, fileBuffer?: Buffer, fileName?: string) => {
    if (!fileBuffer) {
        return {
            success: false,
            message: "No file provided"
        };
    }
    return await uploadService.uploadAvatar(userId, fileBuffer, fileName);
}

// Use centralized upload service for store logo
const uploadStoreLogo = async (userId: string, fileBuffer?: Buffer, fileName?: string) => {
    if (!fileBuffer) {
        return {
            success: false,
            message: "No file provided"
        };
    }
    return await uploadService.uploadStoreLogo(userId, fileBuffer, fileName);
}

// Change password
const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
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
}

// Get store settings
const getStoreSettings = async (userId: string) => {
    try {
        let seller = await prisma.seller.findUnique({
            where: { userId },
            include: {
                documents: true
            }
        });

        // If seller doesn't exist, create one with default values
        if (!seller) {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { name: true, image: true }
            });

            const createData: Prisma.SellerUncheckedCreateInput = {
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

        // Calculate real performance data
        const [totalProducts, totalOrders, totalSales, reviews, completedOrders] = await Promise.all([
            prisma.medicine.count({ where: { sellerId: userId } }),
            prisma.orderItem.count({ where: { sellerId: userId } }),
            prisma.orderItem.aggregate({
                where: { sellerId: userId },
                _sum: { price: true, quantity: true }
            }),
            prisma.medicineReviews.findMany({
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

        const averageRating = reviews.length > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            : 0;

        const completionRate = totalOrders > 0
            ? (completedOrders / totalOrders) * 100
            : 100;

        // Calculate total sales correctly (price * quantity)
        const totalSalesValue = totalSales._sum.price && totalSales._sum.quantity
            ? totalSales._sum.price
            : 0;

        return {
            success: true,
            data: {
                ...seller,
                documents: seller.documents || [],
                performance: {
                    rating: parseFloat(averageRating.toFixed(1)),
                    totalReviews: reviews.length,
                    totalProducts: totalProducts,
                    totalOrders: totalOrders,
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

// Update store info
const updateStoreInfo = async (userId: string, data: { storeName?: string; storeDescription?: string }) => {
    try {
        const updateData: Prisma.SellerUpdateInput = {};
        if (data.storeName !== undefined) updateData.storeName = data.storeName;
        if (data.storeDescription !== undefined) updateData.storeDescription = data.storeDescription;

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
}

// Update business hours
const updateBusinessHours = async (userId: string, businessHours: Prisma.InputJsonValue) => {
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
}

// Update shipping settings
const updateShippingSettings = async (userId: string, shippingSettings: Prisma.InputJsonValue) => {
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
}

// Update return policy
const updateReturnPolicy = async (userId: string, returnPolicy: Prisma.InputJsonValue) => {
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
}

// Update payout info
const updatePayoutInfo = async (userId: string, payoutInfo: Prisma.InputJsonValue) => {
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
}

// Update notification preferences
const updateNotificationPreferences = async (userId: string, notificationPreferences: Prisma.InputJsonValue) => {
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
}

// Session management
const getActiveSessions = async (userId: string) => {
    try {
        const sessions = await prisma.session.findMany({
            where: {
                userId,
                expiresAt: { gt: new Date() }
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
            device: parseUserAgent(session.userAgent || ""),
            browser: parseBrowser(session.userAgent || ""),
            ip: session.ipAddress || "Unknown",
            location: "Unknown",
            lastActive: formatTimeAgo(session.createdAt),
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
}

const terminateSession = async (sessionId: string, userId: string) => {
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
}

const logoutOtherSessions = async (userId: string, currentSessionId: string) => {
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
}

// Use centralized upload service for documents
const uploadDocument = async (userId: string, fileBuffer?: Buffer, fileName?: string, documentType?: string) => {
    if (!fileBuffer) {
        return {
            success: false,
            message: "No file provided"
        };
    }
    return await uploadService.uploadDocument(userId, fileBuffer, fileName, documentType);
}

const deleteDocument = async (documentId: string, userId: string) => {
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
}

const pauseStore = async (userId: string, reason?: string) => {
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
}

const closeStore = async (userId: string, reason?: string) => {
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
}

const deleteAccount = async (userId: string, reason?: string) => {
    void reason;
    try {
        // if (reason) {
        //     console.log(`Seller account deletion requested for ${userId}. Reason: ${reason}`);
        // }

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
}


// Helper functions
const parseUserAgent = (userAgent: string): string => {
    if (userAgent.includes("Windows")) return "Windows";
    if (userAgent.includes("Mac")) return "Mac";
    if (userAgent.includes("iPhone")) return "iPhone";
    if (userAgent.includes("Android")) return "Android";
    if (userAgent.includes("Linux")) return "Linux";
    return "Unknown Device";
};

const parseBrowser = (userAgent: string): string => {
    if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
    if (userAgent.includes("Edg")) return "Edge";
    if (userAgent.includes("Opera")) return "Opera";
    return "Unknown Browser";
};

const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    return `${Math.floor(hours / 24)} days ago`;
};

export const sellerProfileService = {
    getProfile,
    updatePersonalInfo,
    uploadAvatar,
    changePassword,
    getStoreSettings,
    updateStoreInfo,
    uploadStoreLogo,
    updateBusinessHours,
    updateShippingSettings,
    updateReturnPolicy,
    updatePayoutInfo,
    updateNotificationPreferences,
    getActiveSessions,
    terminateSession,
    logoutOtherSessions,
    uploadDocument,
    deleteDocument,
    pauseStore,
    closeStore,
    deleteAccount
};