import { deleteFileFromCloudinary } from "../../config/cloudinary.config";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";
import { IUpdateCustomerHealthDataPayload, IUpdateCustomerProfilePayload } from "./customer.interface";
import { convertToDateTime } from "./customer.utils";

const updateMyProfile = async (user: IRequestUser, payload: IUpdateCustomerProfilePayload) => {
    // throw new Error("This is an intentional error to test Sentry integration in the backend.");
    const customerData = await prisma.customer.findUniqueOrThrow({
        where: {
            email: user.email
        },
        include: {
            customerHealthData: true,
            medicalReports: true,
        }
    });

    await prisma.$transaction(async (tx) => {
        if (payload.customerInfo) {
            await tx.customer.update({
                where: {
                    id: customerData.id
                },
                data: {
                    ...payload.customerInfo
                }
            });

            if (payload.customerInfo.name || payload.customerInfo.profilePhoto) {
                const userData = {
                    name: payload.customerInfo.name ? payload.customerInfo.name : customerData.name,
                    image: payload.customerInfo.profilePhoto ? payload.customerInfo.profilePhoto : customerData.profilePhoto,
                }
                await tx.user.update({
                    where: {
                        id: customerData.userId
                    },
                    data: {
                        ...userData
                    }
                });
            };


        }

        if (payload.customerHealthData) {
            const healthDataToSave: IUpdateCustomerHealthDataPayload = {
                ...payload.customerHealthData,
            };

            if (payload.customerHealthData.dateOfBirth) {
                healthDataToSave.dateOfBirth = convertToDateTime(
                    typeof healthDataToSave.dateOfBirth === "string" ? healthDataToSave.dateOfBirth : undefined
                ) as Date;
            }

            await tx.customerHealthData.upsert({
                where: {
                    customerId: customerData.id
                },
                update: healthDataToSave,
                create: {
                    customerId: customerData.id,
                    ...healthDataToSave
                }
            })
        }

        if (payload.medicalReports && Array.isArray(payload.medicalReports) && payload.medicalReports.length > 0) {
            for (const report of payload.medicalReports) {
                if (report.shouldDelete && report.reportId) {
                    const deletedReport = await tx.medicalReport.delete({
                        where: {
                            id: report.reportId,
                        }
                    });

                    if (deletedReport.reportLink) {
                        await deleteFileFromCloudinary(deletedReport.reportLink);
                    }
                } else if (report.reportName && report.reportLink) {
                    await tx.medicalReport.create({
                        data: {
                            customerId: customerData.id,
                            reportName: report.reportName,
                            reportLink: report.reportLink,
                        }
                    });
                }
            }
        }
    });

    const result = await prisma.customer.findUnique({
        where: {
            id: customerData.id
        },
        include: {
            user: true,
            customerHealthData: true,
            medicalReports: true,
        }
    });

    return result;
};

export const CustomerService = {
    updateMyProfile,
}