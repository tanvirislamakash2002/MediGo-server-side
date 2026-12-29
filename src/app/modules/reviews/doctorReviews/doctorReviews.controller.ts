import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { IRequestUser } from "../../../interfaces/requestUser.interface";
import { catchAsync } from "../../../shared/catchAsync";
import { sendResponse } from "../../../shared/sendResponse";
import { ReviewService } from "./doctorReviews.service";

const giveReview = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user as IRequestUser;
    const result = await ReviewService.giveReview(user, payload);
    sendResponse(res, {
        httpStatusCode: StatusCodes.CREATED,
        success: true,
        message: "Review created successfully",
        data: result,
    });
});

const getAllReviews = catchAsync(async (_req: Request, res: Response) => {
    const result = await ReviewService.getAllReviews();
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Reviews retrieved successfully",
        data: result,
    });
});

const myReviews = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const result = await ReviewService.myReviews(user);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Reviews retrieved successfully",
        data: result,
    });
});

const updateReview = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const reviewId = req.params.id as string;
    const payload = req.body;

    const result = await ReviewService.updateReview(user, reviewId, payload);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Review updated successfully",
        data: result,
    });
});

const deleteReview = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const reviewId = req.params.id as string;
    const result = await ReviewService.deleteReview(user, reviewId);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Review deleted successfully",
        data: result,
    });
});

export const ReviewController = {
    giveReview,
    getAllReviews,
    myReviews,
    updateReview,
    deleteReview,
};
