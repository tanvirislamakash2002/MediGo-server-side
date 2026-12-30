import { StatusCodes } from "http-status-codes";
import { Prisma } from "../../../../generated/prisma/client";
import AppError from "../../../errorHelpers/AppError";
import { IRequestUser } from "../../../interfaces/requestUser.interface";
import { prisma } from "../../../lib/prisma";
import { IUpdateDoctorProfilePayload } from "./doctor-profile.interface";

const getProfile = async (user: IRequestUser) => {
    const doctor = await prisma.doctor.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true,
                    phone: true,
                    address: true,
                    role: true,
                    status: true,
                    emailVerified: true,
                    isActive: true,
                    createdAt: true,
                    updatedAt: true,
                },
            },
            specialties: {
                include: {
                    specialty: true,
                },
            },
            _count: {
                select: {
                    appointments: true,
                    doctorSchedules: true,
                    doctorReviews: true,
                },
            },
        },
    });

    if (!doctor) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor profile not found");
    }

    return doctor;
};

const updateProfile = async (
    user: IRequestUser,
    payload: IUpdateDoctorProfilePayload
) => {
    const existingDoctor = await prisma.doctor.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!existingDoctor) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor profile not found");
    }

    const { specialties, ...doctorFields } = payload;

    await prisma.$transaction(async (tx) => {
        const updateData: Prisma.DoctorUpdateInput = {};
        if (doctorFields.name !== undefined) updateData.name = doctorFields.name;
        if (doctorFields.profilePhoto !== undefined) updateData.profilePhoto = doctorFields.profilePhoto;
        if (doctorFields.contactNumber !== undefined) updateData.contactNumber = doctorFields.contactNumber;
        if (doctorFields.address !== undefined) updateData.address = doctorFields.address;
        if (doctorFields.experience !== undefined) updateData.experience = doctorFields.experience;
        if (doctorFields.gender !== undefined) updateData.gender = doctorFields.gender;
        if (doctorFields.appointmentFee !== undefined) updateData.appointmentFee = doctorFields.appointmentFee;
        if (doctorFields.qualification !== undefined) updateData.qualification = doctorFields.qualification;
        if (doctorFields.currentWorkingPlace !== undefined) {
            updateData.currentWorkingPlace = doctorFields.currentWorkingPlace;
        }
        if (doctorFields.designation !== undefined) updateData.designation = doctorFields.designation;
        if (doctorFields.bio !== undefined) updateData.bio = doctorFields.bio;
        if (doctorFields.consultationDuration !== undefined) {
            updateData.consultationDuration = doctorFields.consultationDuration;
        }
        if (doctorFields.isAvailable !== undefined) updateData.isAvailable = doctorFields.isAvailable;

        if (Object.keys(updateData).length > 0) {
            await tx.doctor.update({
                where: { id: existingDoctor.id },
                data: updateData,
            });
        }

        const userUpdateData: Prisma.UserUpdateInput = {};
        if (doctorFields.name !== undefined) userUpdateData.name = doctorFields.name;
        if (doctorFields.profilePhoto !== undefined) userUpdateData.image = doctorFields.profilePhoto;
        if (doctorFields.contactNumber !== undefined) userUpdateData.phone = doctorFields.contactNumber;
        if (doctorFields.address !== undefined) userUpdateData.address = doctorFields.address;

        if (Object.keys(userUpdateData).length > 0) {
            await tx.user.update({
                where: { id: existingDoctor.userId },
                data: userUpdateData,
            });
        }

        if (specialties && specialties.length > 0) {
            for (const item of specialties) {
                if (item.shouldDelete) {
                    await tx.doctorSpecialty.deleteMany({
                        where: {
                            doctorId: existingDoctor.id,
                            specialtyId: item.specialtyId,
                        },
                    });
                } else {
                    await tx.doctorSpecialty.upsert({
                        where: {
                            doctorId_specialtyId: {
                                doctorId: existingDoctor.id,
                                specialtyId: item.specialtyId,
                            },
                        },
                        create: {
                            doctorId: existingDoctor.id,
                            specialtyId: item.specialtyId,
                        },
                        update: {},
                    });
                }
            }
        }
    });

    return await getProfile(user);
};

const getActiveSessions = async (userId: string) => {
    return await prisma.session.findMany({
        where: {
            userId,
            expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            createdAt: true,
            expiresAt: true,
            ipAddress: true,
            userAgent: true,
        },
    });
};

const terminateSession = async (sessionId: string, userId: string) => {
    const session = await prisma.session.findFirst({
        where: { id: sessionId, userId },
    });

    if (!session) {
        throw new AppError(StatusCodes.NOT_FOUND, "Session not found");
    }

    await prisma.session.delete({ where: { id: sessionId } });
    return { message: "Session terminated successfully" };
};

const logoutOtherSessions = async (userId: string, currentSessionToken: string) => {
    await prisma.session.deleteMany({
        where: {
            userId,
            ...(currentSessionToken ? { token: { not: currentSessionToken } } : {}),
        },
    });

    return { message: "Logged out from all other devices" };
};

export const DoctorProfileService = {
    getProfile,
    updateProfile,
    getActiveSessions,
    terminateSession,
    logoutOtherSessions,
};
