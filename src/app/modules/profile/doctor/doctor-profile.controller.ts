import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { IRequestUser } from "../../../interfaces/requestUser.interface";
import { catchAsync } from "../../../shared/catchAsync";
import { sendResponse } from "../../../shared/sendResponse";
import { DoctorProfileService } from "./doctor-profile.service";

const getProfile = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const result = await DoctorProfileService.getProfile(user);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Doctor profile fetched successfully",
        data: result,
    });
});

const updateProfile = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const result = await DoctorProfileService.updateProfile(user, req.body);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Doctor profile updated successfully",
        data: result,
    });
});

const getActiveSessions = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const result = await DoctorProfileService.getActiveSessions(user.userId);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Active sessions fetched successfully",
        data: result,
    });
});

const terminateSession = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const sessionId = req.params.sessionId as string;
    const result = await DoctorProfileService.terminateSession(sessionId, user.userId);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: result.message,
    });
});

const logoutOtherSessions = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const currentSessionToken = req.cookies["better-auth.session_token"] || "";
    const result = await DoctorProfileService.logoutOtherSessions(
        user.userId,
        currentSessionToken
    );

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: result.message,
    });
});

export const DoctorProfileController = {
    getProfile,
    updateProfile,
    getActiveSessions,
    terminateSession,
    logoutOtherSessions,
};
