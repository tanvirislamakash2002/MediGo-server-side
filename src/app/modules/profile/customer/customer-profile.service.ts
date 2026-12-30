import bcrypt from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import { deleteFileFromCloudinary } from "../../../config/cloudinary.config";
import AppError from "../../../errorHelpers/AppError";
import { uploadService } from "../../upload/upload.service";
import { prisma } from "../../../lib/prisma";
import { Prisma } from "../../../../generated/prisma/client";
import { IUpdateCustomerProfilePayload } from "./customer-profile.interface";
import { convertToDateTime } from "./customer-profile.utils";

const omitUndefined = <T extends Record<string, unknown>>(obj: T): Partial<T> => {
    const cleaned: Partial<T> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
            (cleaned as Record<string, unknown>)[key] = value;
        }
    }
    return cleaned;
};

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

        const updateData: Prisma.UserUpdateInput = {};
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

        const existingCustomer = await prisma.customer.findFirst({
            where: { userId, isDeleted: false },
            select: { id: true }
        });

        if (existingCustomer) {
            const customerSyncData: Prisma.CustomerUpdateInput = {};
            if (data.name !== undefined) customerSyncData.name = data.name;
            if (data.email !== undefined) customerSyncData.email = data.email;
            if (data.phone !== undefined) customerSyncData.contactNumber = data.phone;
            if (data.address !== undefined) customerSyncData.address = data.address;

            if (Object.keys(customerSyncData).length > 0) {
                await prisma.customer.update({
                    where: { id: existingCustomer.id },
                    data: customerSyncData
                });
            }
        }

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

const addAddress = async (userId: string, data: {
    recipientName: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
    isDefault?: boolean;
}) => {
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

const updateAddress = async (addressId: string, userId: string, data: Partial<{
    recipientName: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
    isDefault: boolean;
}>) => {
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

        const { recipientName, street, city, state, postalCode, country, phone, isDefault } = data;

        if (isDefault) {
            await prisma.customerAddress.updateMany({
                where: { userId, isDefault: true },
                data: { isDefault: false }
            });
        }

        const updateData: Prisma.CustomerAddressUpdateInput = {};
        if (recipientName !== undefined) updateData.recipientName = recipientName;
        if (street !== undefined) updateData.street = street;
        if (city !== undefined) updateData.city = city;
        if (state !== undefined) updateData.state = state;
        if (postalCode !== undefined) updateData.postalCode = postalCode;
        if (country !== undefined) updateData.country = country;
        if (phone !== undefined) updateData.phone = phone;
        if (isDefault !== undefined) updateData.isDefault = isDefault;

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

// Notification preferences
const updateNotificationPreferences = async (userId: string, preferences: Prisma.InputJsonValue) => {
    try {
        await prisma.user.update({
            where: { id: userId },
            data: {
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
    void reason;
    try {
        // if (reason) {
        //     console.log(`Customer account deletion requested for ${userId}. Reason: ${reason}`);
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

const updateMyProfile = async (
    userId: string,
    payload: IUpdateCustomerProfilePayload
) => {
    const customerData = await prisma.customer.findFirst({
        where: {
            userId,
            isDeleted: false,
        },
        include: {
            customerHealthData: true,
            medicalReports: true,
        },
    });

    if (!customerData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Customer profile not found");
    }

    const cloudinaryUrlsToDelete: string[] = [];

    await prisma.$transaction(async (tx) => {
        if (payload.customerInfo) {
            const customerUpdateData = omitUndefined(
                payload.customerInfo as Record<string, unknown>
            ) as Prisma.CustomerUpdateInput;

            if (Object.keys(customerUpdateData).length > 0) {
                await tx.customer.update({
                    where: { id: customerData.id },
                    data: customerUpdateData,
                });
            }

            if (
                payload.customerInfo.name !== undefined ||
                payload.customerInfo.profilePhoto !== undefined ||
                payload.customerInfo.contactNumber !== undefined ||
                payload.customerInfo.address !== undefined
            ) {
                const userUpdateData: Prisma.UserUpdateInput = {};
                if (payload.customerInfo.name !== undefined) {
                    userUpdateData.name = payload.customerInfo.name;
                }
                if (payload.customerInfo.profilePhoto !== undefined) {
                    userUpdateData.image = payload.customerInfo.profilePhoto;
                }
                if (payload.customerInfo.contactNumber !== undefined) {
                    userUpdateData.phone = payload.customerInfo.contactNumber;
                }
                if (payload.customerInfo.address !== undefined) {
                    userUpdateData.address = payload.customerInfo.address;
                }

                await tx.user.update({
                    where: { id: customerData.userId },
                    data: userUpdateData,
                });
            }
        }

        if (payload.customerHealthData) {
            const { dateOfBirth, ...restHealthData } = payload.customerHealthData;
            const cleanedHealthFields = omitUndefined(
                restHealthData as Record<string, unknown>
            );

            if (dateOfBirth !== undefined) {
                const parsedDate = convertToDateTime(dateOfBirth);
                if (!parsedDate) {
                    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid dateOfBirth format");
                }
                (cleanedHealthFields as Record<string, unknown>).dateOfBirth = parsedDate;
            }

            await tx.customerHealthData.upsert({
                where: { customerId: customerData.id },
                update: cleanedHealthFields as Prisma.CustomerHealthDataUpdateInput,
                create: {
                    customerId: customerData.id,
                    ...(cleanedHealthFields as Omit<
                        Prisma.CustomerHealthDataUncheckedCreateInput,
                        "customerId"
                    >),
                },
            });
        }

        if (
            payload.medicalReports &&
            Array.isArray(payload.medicalReports) &&
            payload.medicalReports.length > 0
        ) {
            for (const report of payload.medicalReports) {
                if (report.shouldDelete && report.reportId) {
                    const existingReport = await tx.medicalReport.findFirst({
                        where: {
                            id: report.reportId,
                            customerId: customerData.id,
                        },
                    });

                    if (!existingReport) {
                        throw new AppError(
                            StatusCodes.NOT_FOUND,
                            `Medical report ${report.reportId} not found`
                        );
                    }

                    await tx.medicalReport.delete({
                        where: { id: existingReport.id },
                    });

                    if (existingReport.reportLink) {
                        cloudinaryUrlsToDelete.push(existingReport.reportLink);
                    }
                } else if (report.reportName && report.reportLink) {
                    await tx.medicalReport.create({
                        data: {
                            customerId: customerData.id,
                            reportName: report.reportName,
                            reportLink: report.reportLink,
                        },
                    });
                }
            }
        }
    });

    if (cloudinaryUrlsToDelete.length > 0) {
        await Promise.allSettled(
            cloudinaryUrlsToDelete.map((url) => deleteFileFromCloudinary(url))
        );
    }

    return await prisma.customer.findUnique({
        where: { id: customerData.id },
        include: {
            user: true,
            customerHealthData: true,
            medicalReports: true,
        },
    });
};

export const customerProfileService = {
    getProfile,
    updateProfile,
    updateMyProfile,
    uploadAvatar,
    changePassword,
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getOrders,
    getWishlist,
    getActiveSessions,
    terminateSession,
    logoutOtherSessions,
    updateNotificationPreferences,
    deleteAccount
};