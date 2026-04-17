import { prisma } from "../../../lib/prisma";
import bcrypt from "bcryptjs";
import { uploadService } from "../../upload/upload.service";

// Get customer profile
const getProfile = async (userId: string) => {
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
}

// Update profile
const updateProfile = async (userId: string, data: { name?: string; email?: string; phone?: string; address?: string }) => {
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

        const updateData: any = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.address !== undefined) updateData.address = data.address;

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
}

// Upload avatar
const uploadAvatar = async (userId: string, fileBuffer?: Buffer, fileName?: string) => {
    if (!fileBuffer) {
        return {
            success: false,
            message: "No file provided"
        };
    }

    return await uploadService.uploadAvatar(userId, fileBuffer, fileName);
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

// Address management
const getAddresses = async (userId: string) => {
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
}

const addAddress = async (userId: string, data: any) => {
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
}

const updateAddress = async (addressId: string, userId: string, data: any) => {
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

        const updateData: any = { ...data };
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
}

const deleteAddress = async (addressId: string, userId: string) => {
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
}

const setDefaultAddress = async (addressId: string, userId: string) => {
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
}

// Order management
const getOrders = async (userId: string, page: number = 1, limit: number = 10) => {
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
}

// Wishlist management
const getWishlist = async (userId: string) => {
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
            data: [] // Return empty array on error
        };
    }
}

// Review management
const getReviews = async (userId: string, page: number = 1, limit: number = 10) => {
    try {
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: { customerId: userId },
                include: {
                    medicine: {
                        include: {
                            category: true
                        }
                    }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.review.count({
                where: { customerId: userId }
            })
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
        console.error("Get reviews error:", error);
        return {
            success: false,
            message: "Failed to fetch reviews"
        };
    }
}

const deleteReview = async (reviewId: string, userId: string) => {
    try {
        const review = await prisma.review.findFirst({
            where: { id: reviewId, customerId: userId }
        });

        if (!review) {
            return {
                success: false,
                message: "Review not found"
            };
        }

        await prisma.review.delete({
            where: { id: reviewId }
        });

        return {
            success: true,
            data: { message: "Review deleted successfully" }
        };
    } catch (error) {
        console.error("Delete review error:", error);
        return {
            success: false,
            message: "Failed to delete review"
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
            message: "Failed to fetch sessions",
            data: []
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

// ✅ Fixed: Notification preferences
const updateNotificationPreferences = async (userId: string, preferences: any) => {
    try {
        // Store preferences in a JSON field or create a separate model
        // For now, we'll assume you have a notificationPreferences JSON field in User model
        // If not, add this to your schema.prisma:
        // notificationPreferences Json?
        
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
}

// Delete account
const deleteAccount = async (userId: string, reason?: string) => {
    try {
        if (reason) {
            console.log(`Customer account deletion requested for ${userId}. Reason: ${reason}`);
            // Optionally store deletion reason in a separate table
        }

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

export const customerProfileService = {
    getProfile,
    updateProfile,
    uploadAvatar,
    changePassword,
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getOrders,
    getWishlist,
    getReviews,
    deleteReview,
    getActiveSessions,
    terminateSession,
    logoutOtherSessions,
    updateNotificationPreferences,
    deleteAccount
};