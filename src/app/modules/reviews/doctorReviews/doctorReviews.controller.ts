import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { IRequestUser } from "../../../interfaces/requestUser.interface";
import { catchAsync } from "../../../shared/catchAsync";
import { sendResponse } from "../../../shared/sendResponse";
import { DoctorReviewService } from "./doctorReviews.service";

const giveDoctorReview = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user as IRequestUser;
    const result = await DoctorReviewService.giveDoctorReview(user, payload);
    sendResponse(res, {
        httpStatusCode: StatusCodes.CREATED,
        success: true,
        message: "Review created successfully",
        data: result,
    });
});

const getAllDoctorReviews = catchAsync(async (_req: Request, res: Response) => {
    const result = await DoctorReviewService.getAllDoctorReviews();
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Reviews retrieved successfully",
        data: result,
    });
});

const myDoctorReviews = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const result = await DoctorReviewService.myDoctorReviews(user);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Reviews retrieved successfully",
        data: result,
    });
});

const updateDoctorReview = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const reviewId = req.params.id as string;
    const payload = req.body;

    const result = await DoctorReviewService.updateDoctorReview(user, reviewId, payload);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Review updated successfully",
        data: result,
    });
});

const deleteDoctorReview = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const reviewId = req.params.id as string;
    const result = await DoctorReviewService.deleteDoctorReview(user, reviewId);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Review deleted successfully",
        data: result,
    });
});

export const DoctorReviewController = {
    giveDoctorReview,
    getAllDoctorReviews,
    myDoctorReviews,
    updateDoctorReview,
    deleteDoctorReview,
};
