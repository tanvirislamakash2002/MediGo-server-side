import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { IQueryParams } from "../../interfaces/query.interface";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { AppointmentService } from "./appointment.service";

const bookAppointment = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user as IRequestUser;
    const appointment = await AppointmentService.bookAppointment(payload, user);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.CREATED,
        message: "Appointment booked successfully",
        data: appointment,
    });
});

const getMyAppointments = catchAsync(async (req: Request, res: Response) => {
    const user = req.user as IRequestUser;
    const appointments = await AppointmentService.getMyAppointments(user);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Appointments retrieved successfully",
        data: appointments,
    });
});

const changeAppointmentStatus = catchAsync(async (req: Request, res: Response) => {
    const appointmentId = req.params.id as string;
    const payload = req.body;
    const user = req.user as IRequestUser;

    const updatedAppointment = await AppointmentService.changeAppointmentStatus(
        appointmentId,
        payload,
        user
    );
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Appointment status updated successfully",
        data: updatedAppointment,
    });
});

const getMySingleAppointment = catchAsync(async (req: Request, res: Response) => {
    const appointmentId = req.params.id as string;
    const user = req.user as IRequestUser;

    const appointment = await AppointmentService.getMySingleAppointment(appointmentId, user);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Appointment retrieved successfully",
        data: appointment,
    });
});

const getAllAppointments = catchAsync(async (req: Request, res: Response) => {
    const result = await AppointmentService.getAllAppointments(req.query as IQueryParams);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "All appointments retrieved successfully",
        data: result.data,
        meta: result.meta,
    });
});

const bookAppointmentWithPayLater = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user as IRequestUser;
    const appointment = await AppointmentService.bookAppointmentWithPayLater(payload, user);
    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.CREATED,
        message: "Appointment booked successfully with Pay Later option",
        data: appointment,
    });
});

const initiatePayment = catchAsync(async (req: Request, res: Response) => {
    const appointmentId = req.params.id as string;
    const user = req.user as IRequestUser;
    const paymentInfo = await AppointmentService.initiatePayment(appointmentId, user);

    sendResponse(res, {
        success: true,
        httpStatusCode: StatusCodes.OK,
        message: "Payment initiated successfully",
        data: paymentInfo,
    });
});

export const AppointmentController = {
    bookAppointment,
    getMyAppointments,
    changeAppointmentStatus,
    getMySingleAppointment,
    getAllAppointments,
    bookAppointmentWithPayLater,
    initiatePayment,
};
