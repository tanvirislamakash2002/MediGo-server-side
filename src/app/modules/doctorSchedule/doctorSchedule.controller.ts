import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { IQueryParams } from "../../interfaces/query.interface";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { DoctorScheduleService } from "./doctorSchedule.service";

const createMyDoctorSchedule = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user;
    const doctorSchedule = await DoctorScheduleService.createMyDoctorSchedule(
        user as IRequestUser,
        payload
    );
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.CREATED,
        message: "Doctor schedule created successfully",
        data: doctorSchedule,
    });
});

const getMyDoctorSchedules = catchAsync(async (req: Request, res: Response) => {
    const user = req.user;
    const query = req.query;
    const result = await DoctorScheduleService.getMyDoctorSchedules(
        user as IRequestUser,
        query as IQueryParams
    );
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Doctor schedules retrieved successfully",
        data: result.data,
        meta: result.meta,
    });
});

const getAvailableDoctorSchedules = catchAsync(async (req: Request, res: Response) => {
    const doctorId = req.params.doctorId as string;
    const query = req.query;
    const result = await DoctorScheduleService.getAvailableDoctorSchedules(
        doctorId,
        query as IQueryParams
    );
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Available doctor schedules retrieved successfully",
        data: result.data,
        meta: result.meta,
    });
});

const getAllDoctorSchedules = catchAsync(async (req: Request, res: Response) => {
    const query = req.query;
    const result = await DoctorScheduleService.getAllDoctorSchedules(query as IQueryParams);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "All doctor schedules retrieved successfully",
        data: result.data,
        meta: result.meta,
    });
});

const getDoctorScheduleById = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const doctorSchedule = await DoctorScheduleService.getDoctorScheduleById(id);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Doctor schedule retrieved successfully",
        data: doctorSchedule,
    });
});

const updateMyDoctorSchedule = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const payload = req.body;
    const user = req.user;
    const updatedDoctorSchedule = await DoctorScheduleService.updateMyDoctorSchedule(
        id,
        user as IRequestUser,
        payload
    );
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Doctor schedule updated successfully",
        data: updatedDoctorSchedule,
    });
});

const deleteMyDoctorSchedule = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const user = req.user;
    await DoctorScheduleService.deleteMyDoctorSchedule(id, user as IRequestUser);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Doctor schedule deleted successfully",
    });
});

export const DoctorScheduleController = {
    createMyDoctorSchedule,
    getMyDoctorSchedules,
    getAvailableDoctorSchedules,
    getAllDoctorSchedules,
    getDoctorScheduleById,
    updateMyDoctorSchedule,
    deleteMyDoctorSchedule,
};
