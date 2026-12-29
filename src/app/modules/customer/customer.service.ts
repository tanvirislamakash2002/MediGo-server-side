import { StatusCodes } from "http-status-codes";
import { Prisma } from "../../../generated/prisma/client";
import { deleteFileFromCloudinary } from "../../config/cloudinary.config";
import AppError from "../../errorHelpers/AppError";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";
import { IUpdateCustomerProfilePayload } from "./customer.interface";
import { convertToDateTime } from "./customer.utils";

const omitUndefined = <T extends Record<string, unknown>>(obj: T): Partial<T> => {
    const cleaned: Partial<T> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
            (cleaned as Record<string, unknown>)[key] = value;
        }
    }
    return cleaned;
};

const updateMyProfile = async (
    user: IRequestUser,
    payload: IUpdateCustomerProfilePayload
) => {
    const customerData = await prisma.customer.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
        include: {
            customerHealthData: true,
            medicalReports: true,
        },
    });

    if (!customerData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Customer profile not found");
    }

    const cloudinaryUrlsToDelete: string[] = [];

    await prisma.$transaction(async (tx) => {
        if (payload.customerInfo) {
            const customerUpdateData = omitUndefined(
                payload.customerInfo as Record<string, unknown>
            ) as Prisma.CustomerUpdateInput;

            if (Object.keys(customerUpdateData).length > 0) {
                await tx.customer.update({
                    where: {
                        id: customerData.id,
                    },
                    data: customerUpdateData,
                });
            }

            if (
                payload.customerInfo.name !== undefined ||
                payload.customerInfo.profilePhoto !== undefined
            ) {
                const userUpdateData: Prisma.UserUpdateInput = {};
                if (payload.customerInfo.name !== undefined) {
                    userUpdateData.name = payload.customerInfo.name;
                }
                if (payload.customerInfo.profilePhoto !== undefined) {
                    userUpdateData.image = payload.customerInfo.profilePhoto;
                }

                await tx.user.update({
                    where: {
                        id: customerData.userId,
                    },
                    data: userUpdateData,
                });
            }
        }

        if (payload.customerHealthData) {
            const { dateOfBirth, ...restHealthData } = payload.customerHealthData;
            const cleanedHealthFields = omitUndefined(
                restHealthData as Record<string, unknown>
            );

            if (dateOfBirth !== undefined) {
                const parsedDate = convertToDateTime(dateOfBirth);
                if (!parsedDate) {
                    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid dateOfBirth format");
                }
                (cleanedHealthFields as Record<string, unknown>).dateOfBirth = parsedDate;
            }

            await tx.customerHealthData.upsert({
                where: {
                    customerId: customerData.id,
                },
                update: cleanedHealthFields as Prisma.CustomerHealthDataUpdateInput,
                create: {
                    customerId: customerData.id,
                    ...(cleanedHealthFields as Omit<
                        Prisma.CustomerHealthDataUncheckedCreateInput,
                        "customerId"
                    >),
                },
            });
        }

        if (
            payload.medicalReports &&
            Array.isArray(payload.medicalReports) &&
            payload.medicalReports.length > 0
        ) {
            for (const report of payload.medicalReports) {
                if (report.shouldDelete && report.reportId) {
                    const existingReport = await tx.medicalReport.findFirst({
                        where: {
                            id: report.reportId,
                            customerId: customerData.id,
                        },
                    });

                    if (!existingReport) {
                        throw new AppError(
                            StatusCodes.NOT_FOUND,
                            `Medical report ${report.reportId} not found`
                        );
                    }

                    await tx.medicalReport.delete({
                        where: {
                            id: existingReport.id,
                        },
                    });

                    if (existingReport.reportLink) {
                        cloudinaryUrlsToDelete.push(existingReport.reportLink);
                    }
                } else if (report.reportName && report.reportLink) {
                    await tx.medicalReport.create({
                        data: {
                            customerId: customerData.id,
                            reportName: report.reportName,
                            reportLink: report.reportLink,
                        },
                    });
                }
            }
        }
    });

    if (cloudinaryUrlsToDelete.length > 0) {
        await Promise.allSettled(
            cloudinaryUrlsToDelete.map((url) => deleteFileFromCloudinary(url))
        );
    }

    return await prisma.customer.findUnique({
        where: {
            id: customerData.id,
        },
        include: {
            user: true,
            customerHealthData: true,
            medicalReports: true,
        },
    });
};

export const CustomerService = {
    updateMyProfile,
};
