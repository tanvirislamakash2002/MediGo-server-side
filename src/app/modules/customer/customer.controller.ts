import { Request, Response } from "express";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { CustomerService } from "./customer.service";
import { StatusCodes } from "http-status-codes";


const updateMyProfile = catchAsync(async (req: Request, res: Response) => {

    const user = req.user as IRequestUser;
    const payload = req.body;


    const result = await CustomerService.updateMyProfile(user, payload);

    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Profile updated successfully",
        data: result
    });
})

export const CustomerController = {
    updateMyProfile
}