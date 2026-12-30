import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import AppError from "../../../errorHelpers/AppError";
import {
    IUpdateCustomerInfoPayload,
    IUpdateCustomerProfilePayload,
} from "./customer-profile.interface";

export const updateMyCustomerProfileMiddleware = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    try {
        let rawBody: unknown = req.body ?? {};

        if (
            rawBody &&
            typeof rawBody === "object" &&
            "data" in rawBody &&
            typeof (rawBody as { data?: unknown }).data === "string"
        ) {
            rawBody = JSON.parse((rawBody as { data: string }).data);
        }

        const payload: IUpdateCustomerProfilePayload =
            rawBody && typeof rawBody === "object"
                ? { ...(rawBody as IUpdateCustomerProfilePayload) }
                : {};

        const files = req.files as
            | { [fieldName: string]: Express.Multer.File[] | undefined }
            | undefined;

        if (files?.profilePhoto?.[0]) {
            payload.customerInfo = {
                ...(payload.customerInfo ?? ({} as IUpdateCustomerInfoPayload)),
                profilePhoto: files.profilePhoto[0].path,
            };
        }

        if (files?.medicalReports && files.medicalReports.length > 0) {
            const newReports = files.medicalReports.map((file) => ({
                reportName: file.originalname || `Medical Report - ${Date.now()}`,
                reportLink: file.path,
            }));

            if (payload.medicalReports && Array.isArray(payload.medicalReports)) {
                payload.medicalReports = [...payload.medicalReports, ...newReports];
            } else {
                payload.medicalReports = newReports;
            }
        }

        req.body = payload;
        next();
    } catch {
        next(new AppError(StatusCodes.BAD_REQUEST, "Invalid JSON payload in data field"));
    }
};
