import { NextFunction, Request, RequestHandler, Response } from "express";
import { adminProfileService } from "./admin-profile.service";
import { uploadMiddleware } from "../../upload/upload.controller";
import { prisma } from "../../../app/lib/prisma";



// Avatar upload - reuse the middleware from upload module
const uploadAvatarHandler = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
            return;
        }

        const file = req.file;
        if (!file) {
            res.status(400).json({
                success: false,
                message: "No file uploaded"
            });
            return;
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

const removeAvatar = async (req: Request, res: Response, next: NextFunction) => {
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

// Use the centralized upload middleware
const uploadAvatar: RequestHandler[] = [uploadMiddleware, uploadAvatarHandler];


const getProfile = async (req: Request, res: Response, next: NextFunction) => {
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
const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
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

const changePassword = async (req: Request, res: Response, next: NextFunction) => {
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

const getActiveSessions = async (req: Request, res: Response, next: NextFunction) => {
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

const terminateSession = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { sessionId } = req.params;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await adminProfileService.terminateSession(sessionId as string, user.id);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const logoutOtherSessions = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Get all sessions for this user, ordered by most recent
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

        // The most recent session is the current one
        const currentSessionId = userSessions[0]!.id;

        // Delete all other sessions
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

const getActivityLogs = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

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

const updatePreferences = async (req: Request, res: Response, next: NextFunction) => {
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

const exportActivityLogs = async (req: Request, res: Response, next: NextFunction) => {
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

const exportAccountData = async (req: Request, res: Response, next: NextFunction) => {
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

const deleteAccount = async (req: Request, res: Response, next: NextFunction) => {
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

        // Clear session cookie
        res.clearCookie("better-auth.session_token");
        res.clearCookie("better-auth.session_data");

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

export const adminProfileController = {
    getProfile,
    updateProfile,
    uploadAvatar,
    removeAvatar,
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