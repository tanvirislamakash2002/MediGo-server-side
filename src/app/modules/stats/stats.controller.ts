import { Request, Response } from "express"
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { StatsService } from "./stats.service";
import { StatusCodes } from "http-status-codes";
import { IRequestUser } from "../../interfaces/requestUser.interface";

const getDashboardStatsData = catchAsync(async (req: Request, res: Response) => {
    const user = req.user;
    const result = await StatsService.getDashboardStatsData(user as IRequestUser);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Stats data retrieved successfully!",
        data: result
    })
});

export const StatsController = {
    getDashboardStatsData
}