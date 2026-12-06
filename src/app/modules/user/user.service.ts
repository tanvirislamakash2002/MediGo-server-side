import { StatusCodes } from "http-status-codes";
import { Prisma, Role, Specialty } from "../../../generated/prisma/client";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { GetAllUsersParams, UserWithStats } from "../../types/user.types";
import { ICreateAdminPayload, ICreateDoctorPayload } from "./user.interface";
import { auth } from "../../lib/auth";


const createDoctor = async (payload: ICreateDoctorPayload) => {

    const specialties: Specialty[] = [];

    for (const specialtyId of payload.specialties) {
        const specialty = await prisma.specialty.findUnique({
            where: {
                id: specialtyId
            }
        })
        if (!specialty) {
            // throw new Error(`Specialty with id ${specialtyId} not found`);
            throw new AppError(StatusCodes.NOT_FOUND, `Specialty with id ${specialtyId} not found`);
        }
        specialties.push(specialty);
    }


    const userExists = await prisma.user.findUnique({
        where: {
            email: payload.doctor.email
        }
    })

    if (userExists) {
        // throw new Error("User with this email already exists");
        throw new AppError(StatusCodes.CONFLICT, "User with this email already exists");
    }

    const userData = await auth.api.signUpEmail({
        body: {
            email: payload.doctor.email,
            password: payload.password,
            role: Role.DOCTOR,
            name: payload.doctor.name,
            needPasswordChange: true,
        }
    })


    try {
        const result = await prisma.$transaction(async (tx) => {
            const doctorData = await tx.doctor.create({
                data: {
                    userId: userData.user.id,
                    ...payload.doctor,
                }
            })

            const doctorSpecialtyData = specialties.map((specialty) => {
                return {
                    doctorId: doctorData.id,
                    specialtyId: specialty.id,
                }
            })

            await tx.doctorSpecialty.createMany({
                data: doctorSpecialtyData
            })

            const doctor = await tx.doctor.findUnique({
                where: {
                    id: doctorData.id
                },
                select: {
                    id: true,
                    userId: true,
                    name: true,
                    email: true,
                    profilePhoto: true,
                    contactNumber: true,
                    address: true,
                    registrationNumber: true,
                    experience: true,
                    gender: true,
                    appointmentFee: true,
                    qualification: true,
                    currentWorkingPlace: true,
                    designation: true,
                    createdAt: true,
                    updatedAt: true,
                    user: {
                        select: {
                            id: true,
                            email: true,
                            name: true,
                            role: true,
                            status: true,
                            emailVerified: true,
                            image: true,
                            isDeleted: true,
                            deletedAt: true,
                            createdAt: true,
                            updatedAt: true,
                        }
                    },
                    specialties: {
                        select: {
                            specialty: {
                                select: {
                                    title: true,
                                    id: true
                                }
                            }
                        }
                    }
                }
            })

            return doctor;

        })

        return result;
    } catch (error) {
        console.log("Transaction error : ", error);
        await prisma.user.delete({
            where: {
                id: userData.user.id
            }
        })
        throw error;
    }
}

const createAdmin = async (payload: ICreateAdminPayload) => {
    //TODO: Validate who is creating the admin user. Only super admin can create admin user and only super admin can create super admin user but admin user cannot create super admin user

    const userExists = await prisma.user.findUnique({
        where: {
            email: payload.admin.email
        }
    })

    if (userExists) {
        throw new AppError(status.CONFLICT, "User with this email already exists");
    }

    const { admin, role, password } = payload;



    const userData = await auth.api.signUpEmail({
        body: {
            ...admin,
            password,
            role,
            needPasswordChange: true,
        }
    })

    try {
        const adminData = await prisma.admin.create({
            data: {
                userId: userData.user.id,
                ...admin,
            }
        })

        return adminData;


    } catch (error: any) {
        console.log("Error creating admin: ", error);
        await prisma.user.delete({
            where: {
                id: userData.user.id
            }
        })
        throw error;
    }


}

// Get all users with filters and pagination
const getAllUsers = async (params: GetAllUsersParams) => {
    const page = params.page || 1;
    const limit = params.limit || 10;
    const skip = (page - 1) * limit;

    // Build where conditions
    const where: Prisma.UserWhereInput = {};

    // Role filter
    if (params.role && params.role !== "all") {
        where.role = params.role;
    }

    // Status filter (active/banned)
    if (params.status === "active") {
        where.isActive = true;
    } else if (params.status === "banned") {
        where.isActive = false;
    }

    // Verified filter
    if (params.verified === "verified") {
        where.emailVerified = true;
    } else if (params.verified === "unverified") {
        where.emailVerified = false;
    }

    // Search filter
    if (params.search) {
        where.OR = [
            { name: { contains: params.search, mode: "insensitive" } },
            { email: { contains: params.search, mode: "insensitive" } }
        ];
    }

    // Build orderBy
    let orderBy: Prisma.UserOrderByWithRelationInput;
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
            // Will handle after fetch
            orderBy = { createdAt: "desc" };
            break;
        default:
            orderBy = { createdAt: "desc" };
    }

    // Get users with order counts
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
    // Transform users to include stats 
    const formattedUsers: UserWithStats[] = users.map(user => {
        const baseUser: UserWithStats = {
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

        // Only add phone if it exists (not null/undefined)
        if (user.phone) {
            baseUser.phone = user.phone;
        }

        // Only add address if it exists (not null/undefined)
        if (user.address) {
            baseUser.address = user.address;
        }

        return baseUser;
    });

    // Sort by order count if needed
    if (params.sort === "orders") {
        formattedUsers.sort((a, b) => b.orderCount - a.orderCount);
    }

    // Calculate stats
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
}

// Get single user by ID
const getUserById = async (userId: string) => {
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

        const userWithStats: UserWithStats = {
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

        // Only add phone if it exists (not null/undefined)
        if (user.phone) {
            userWithStats.phone = user.phone;
        }

        // Only add address if it exists (not null/undefined)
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
}

// Ban user
const banUser = async (userId: string) => {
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

        // Check if user is already banned
        if (!user.isActive) {
            return {
                success: false,
                message: "User is already banned"
            };
        }

        // Prevent banning the last admin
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
}

// Unban user
const unbanUser = async (userId: string) => {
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

        // Check if user is already active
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
}

// Change user role
const changeUserRole = async (userId: string, newRole: string) => {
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

        // Validate new role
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

        // Check if user already has this role
        if (user.role === newRole) {
            return {
                success: false,
                message: `User already has role ${newRole}`
            };
        }

        // Prevent removing the last admin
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
}

// Verify user email
const verifyUserEmail = async (userId: string) => {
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

        // Check if user is already verified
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
}

// Delete user
const deleteUser = async (userId: string) => {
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

        // Prevent deleting the last admin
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

        // Check if user has any orders (optional - you might want to soft delete instead)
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
}

export const UserService = {
    createDoctor,
    createAdmin,
    getAllUsers,
    getUserById,
    banUser,
    unbanUser,
    changeUserRole,
    verifyUserEmail,
    deleteUser
};