import { NextFunction, Request, Response } from "express";
import { UserService } from "./user.service";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { StatusCodes } from "http-status-codes";

const createDoctor = catchAsync(
    async (req: Request, res: Response) => {
        const payload = req.body;

        const result = await UserService.createDoctor(payload);

        sendResponse(res, {
            httpStatusCode: StatusCodes.CREATED,
            success: true,
            message: "Doctor registered successfully",
            data: result,
        })
    }
)

const createAdmin = catchAsync(
    async (req: Request, res: Response) => {
        const payload = req.body;

        const result = await UserService.createAdmin(payload);

        sendResponse(res, {
            httpStatusCode: StatusCodes.CREATED,
            success: true,
            message: "Admin registered successfully",
            data: result,
        })
    }
)

const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;

        // Check if user is admin
        if (!user || user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const role = req.query.role as string;
        const status = req.query.status as string;
        const verified = req.query.verified as string;
        const search = req.query.search as string;
        const sort = req.query.sort as string;
        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

        const result = await UserService.getAllUsers({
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

const getUserById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        // Check authentication
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check admin role
        if (user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        // Validate userId
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        const result = await UserService.getUserById(userId as string);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            // Safe access with fallback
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

const banUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        // Check authentication
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check admin role
        if (user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        // Validate userId
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        const result = await UserService.banUser(userId as string);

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

const unbanUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        // Check authentication
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check admin role
        if (user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        // Validate userId
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        const result = await UserService.unbanUser(userId as string);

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

const changeUserRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { userId } = req.params;
        const { role } = req.body;

        // Check authentication
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check admin role
        if (user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        // Validate userId
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        // Validate role
        if (!role) {
            return res.status(400).json({
                success: false,
                message: "Role is required"
            });
        }

        const result = await UserService.changeUserRole(userId as string, role);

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

const verifyUserEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        // Check authentication
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check admin role
        if (user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        // Validate userId
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        const result = await UserService.verifyUserEmail(userId as string);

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

const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        // Check authentication
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check admin role
        if (user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        // Validate userId
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        // Prevent admin from deleting themselves
        if (userId === user.id) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete your own admin account. Use a different admin account to delete this one."
            });
        }

        const result = await UserService.deleteUser(userId as string);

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

export const UserController = {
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