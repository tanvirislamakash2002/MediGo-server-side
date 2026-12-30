import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { PrescriptionService } from "./prescription.service";

const givePrescription = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user as IRequestUser;
    const result = await PrescriptionService.givePrescription(user, payload);
    sendResponse(res, {
        httpStatusCode: StatusCodes.CREATED,
        success: true,
        message: "Prescription created successfully",
        data: result,
    });
});

const myPrescriptions = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const result = await PrescriptionService.myPrescriptions(user);
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Prescriptions fetched successfully",
        data: result,
    });
});

const getAllPrescriptions = catchAsync(async (_req: Request, res: Response) => {
    const result = await PrescriptionService.getAllPrescriptions();
    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Prescriptions retrieved successfully",
        data: result,
    });
});

const updatePrescription = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const prescriptionId = req.params.id as string;
    const payload = req.body;
    const result = await PrescriptionService.updatePrescription(user, prescriptionId, payload);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Prescription updated successfully",
        data: result,
    });
});

const deletePrescription = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const prescriptionId = req.params.id as string;
    await PrescriptionService.deletePrescription(user, prescriptionId);

    sendResponse(res, {
        httpStatusCode: StatusCodes.OK,
        success: true,
        message: "Prescription deleted successfully",
    });
});

export const PrescriptionController = {
    givePrescription,
    myPrescriptions,
    getAllPrescriptions,
    updatePrescription,
    deletePrescription,
};
