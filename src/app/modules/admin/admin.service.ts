import { StatusCodes } from "http-status-codes";
import { Role, UserStatus } from "../../../generated/prisma/enums";
import AppError from "../../errorHelpers/AppError";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";
import {
    IChangeUserRolePayload,
    IChangeUserStatusPayload,
    IUpdateAdminPayload,
} from "./admin.interface";

const getAllAdmins = async () => {
    const admins = await prisma.admin.findMany({
        where: { isDeleted: false },
        include: {
            user: true,
        },
    });
    return admins;
};

const getAdminById = async (id: string) => {
    const admin = await prisma.admin.findUnique({
        where: {
            id,
        },
        include: {
            user: true,
        },
    });
    return admin;
};

const updateAdmin = async (id: string, payload: IUpdateAdminPayload) => {
    const isAdminExist = await prisma.admin.findUnique({
        where: {
            id,
        },
    });

    if (!isAdminExist || isAdminExist.isDeleted) {
        throw new AppError(StatusCodes.NOT_FOUND, "Admin or Super Admin not found");
    }

    const { admin } = payload;

    const updatedAdmin = await prisma.admin.update({
        where: {
            id,
        },
        data: {
            ...admin,
        },
    });

    return updatedAdmin;
};

// Soft delete admin user by setting isDeleted to true and deleting session/account
const deleteAdmin = async (id: string, user: IRequestUser) => {
    const isAdminExist = await prisma.admin.findUnique({
        where: {
            id,
        },
    });

    if (!isAdminExist || isAdminExist.isDeleted) {
        throw new AppError(StatusCodes.NOT_FOUND, "Admin or Super Admin not found");
    }

    if (isAdminExist.userId === user.userId) {
        throw new AppError(StatusCodes.BAD_REQUEST, "You cannot delete yourself");
    }

    const result = await prisma.$transaction(async (tx) => {
        await tx.admin.update({
            where: { id },
            data: {
                isDeleted: true,
                deletedAt: new Date(),
            },
        });

        await tx.user.update({
            where: { id: isAdminExist.userId },
            data: {
                isDeleted: true,
                deletedAt: new Date(),
                isActive: false,
                status: UserStatus.DELETED,
            },
        });

        await tx.session.deleteMany({
            where: { userId: isAdminExist.userId },
        });

        await tx.account.deleteMany({
            where: { userId: isAdminExist.userId },
        });

        return await tx.admin.findUnique({
            where: { id },
            include: {
                user: true,
            },
        });
    });

    return result;
};

const changeUserStatus = async (user: IRequestUser, payload: IChangeUserStatusPayload) => {
    // 1. Super admin can change the status of any user (admin, doctor, seller, customer) except himself.
    // 2. Admin can change the status of doctor, seller, and customer except himself, super admin, or other admins.

    const requestingAdmin = await prisma.admin.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
        include: {
            user: true,
        },
    });

    if (!requestingAdmin) {
        throw new AppError(StatusCodes.NOT_FOUND, "Admin profile not found");
    }

    const { userId, userStatus } = payload;

    const userToChangeStatus = await prisma.user.findUnique({
        where: {
            id: userId,
        },
    });

    if (!userToChangeStatus || userToChangeStatus.isDeleted) {
        throw new AppError(StatusCodes.NOT_FOUND, "User not found");
    }

    if (requestingAdmin.userId === userId) {
        throw new AppError(StatusCodes.BAD_REQUEST, "You cannot change your own status");
    }

    if (
        requestingAdmin.user.role === Role.ADMIN &&
        userToChangeStatus.role === Role.SUPER_ADMIN
    ) {
        throw new AppError(
            StatusCodes.FORBIDDEN,
            "You cannot change the status of a super admin"
        );
    }

    if (
        requestingAdmin.user.role === Role.ADMIN &&
        userToChangeStatus.role === Role.ADMIN
    ) {
        throw new AppError(
            StatusCodes.FORBIDDEN,
            "You cannot change the status of another admin"
        );
    }

    if (userStatus === UserStatus.DELETED) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "You cannot set user status to DELETED. Use the role-specific delete API instead."
        );
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
        const updated = await tx.user.update({
            where: { id: userId },
            data: {
                status: userStatus,
                isActive: userStatus === UserStatus.ACTIVE,
            },
        });

        if (userStatus === UserStatus.BLOCKED) {
            await tx.session.deleteMany({
                where: { userId },
            });
        }

        return updated;
    });

    return updatedUser;
};

const changeUserRole = async (user: IRequestUser, payload: IChangeUserRolePayload) => {
    // 1. Only super admin can change roles, and only between ADMIN and SUPER_ADMIN.
    // 2. Super admin cannot change his own role.
    // 3. DOCTOR, SELLER, and CUSTOMER roles cannot be changed via this endpoint because they have role-specific profiles.

    const requestingSuperAdmin = await prisma.admin.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
            user: {
                role: Role.SUPER_ADMIN,
            },
        },
        include: {
            user: true,
        },
    });

    if (!requestingSuperAdmin) {
        throw new AppError(StatusCodes.FORBIDDEN, "Only a super admin can change user roles");
    }

    const { userId, role } = payload;

    const userToChangeRole = await prisma.user.findUnique({
        where: {
            id: userId,
        },
    });

    if (!userToChangeRole || userToChangeRole.isDeleted) {
        throw new AppError(StatusCodes.NOT_FOUND, "User not found");
    }

    if (requestingSuperAdmin.userId === userId) {
        throw new AppError(StatusCodes.BAD_REQUEST, "You cannot change your own role");
    }

    if (
        userToChangeRole.role === Role.DOCTOR ||
        userToChangeRole.role === Role.SELLER ||
        userToChangeRole.role === Role.CUSTOMER
    ) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "You cannot change the role of a doctor, seller, or customer user. Delete and recreate the user with the desired role instead."
        );
    }

    if (role !== Role.ADMIN && role !== Role.SUPER_ADMIN) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "You can only assign ADMIN or SUPER_ADMIN roles using this endpoint."
        );
    }

    const updatedUser = await prisma.user.update({
        where: {
            id: userId,
        },
        data: {
            role,
        },
    });

    return updatedUser;
};

export const AdminService = {
    getAllAdmins,
    getAdminById,
    updateAdmin,
    deleteAdmin,
    changeUserStatus,
    changeUserRole,
};
