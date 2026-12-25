import { StatusCodes } from "http-status-codes";
import { DoctorSchedule, Prisma } from "../../../generated/prisma/client";
import AppError from "../../errorHelpers/AppError";
import { IQueryParams } from "../../interfaces/query.interface";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";
import { QueryBuilder } from "../../utils/QueryBuilder";
import {
    doctorScheduleFilterableFields,
    doctorScheduleIncludeConfig,
    doctorScheduleSearchableFields,
} from "./doctorSchedule.constant";
import {
    ICreateDoctorSchedulePayload,
    IUpdateDoctorSchedulePayload,
} from "./doctorSchedule.interface";

const getAuthenticatedDoctor = async (user: IRequestUser) => {
    const doctor = await prisma.doctor.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!doctor) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor profile not found");
    }

    return doctor;
};

const parseUtcDateParts = (dateStr: string): [number, number, number] => {
    const [yearStr, monthStr, dayStr] = dateStr.split("-");
    return [Number(yearStr), Number(monthStr), Number(dayStr)];
};

const parseTimeParts = (timeStr: string): [number, number] => {
    const [hourStr, minuteStr] = timeStr.split(":");
    return [Number(hourStr), Number(minuteStr)];
};

const createMyDoctorSchedule = async (
    user: IRequestUser,
    payload: ICreateDoctorSchedulePayload
) => {
    const doctorData = await getAuthenticatedDoctor(user);

    const consultationDuration = doctorData.consultationDuration > 0 ? doctorData.consultationDuration : 30;
    const intervalMs = consultationDuration * 60 * 1000;

    const [startYear, startMonth, startDay] = parseUtcDateParts(payload.startDate);
    const [endYear, endMonth, endDay] = parseUtcDateParts(payload.endDate);
    const [startHour, startMinute] = parseTimeParts(payload.startTime);
    const [endHour, endMinute] = parseTimeParts(payload.endTime);

    const currentDay = new Date(Date.UTC(startYear, startMonth - 1, startDay));
    const lastDay = new Date(Date.UTC(endYear, endMonth - 1, endDay));

    const slotsToCreate: {
        doctorId: string;
        startDateTime: Date;
        endDateTime: Date;
    }[] = [];

    const nowMs = Date.now();

    while (currentDay <= lastDay) {
        const y = currentDay.getUTCFullYear();
        const m = currentDay.getUTCMonth();
        const d = currentDay.getUTCDate();

        const dayStartMs = Date.UTC(y, m, d, startHour, startMinute, 0, 0);
        const dayEndMs = Date.UTC(y, m, d, endHour, endMinute, 0, 0);

        let slotStartMs = dayStartMs;
        while (slotStartMs + intervalMs <= dayEndMs) {
            const slotEndMs = slotStartMs + intervalMs;

            if (slotStartMs <= nowMs) {
                throw new AppError(
                    StatusCodes.BAD_REQUEST,
                    "Cannot create schedule slots in the past"
                );
            }

            slotsToCreate.push({
                doctorId: doctorData.id,
                startDateTime: new Date(slotStartMs),
                endDateTime: new Date(slotEndMs),
            });

            slotStartMs = slotEndMs;
        }

        currentDay.setUTCDate(currentDay.getUTCDate() + 1);
    }

    if (slotsToCreate.length === 0) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            `Time window is shorter than your consultation duration (${consultationDuration} minutes)`
        );
    }

    const firstSlot = slotsToCreate[0]!;
    const lastSlot = slotsToCreate[slotsToCreate.length - 1]!;

    const existingSchedules = await prisma.doctorSchedule.findMany({
        where: {
            doctorId: doctorData.id,
            startDateTime: { lt: lastSlot.endDateTime },
            endDateTime: { gt: firstSlot.startDateTime },
        },
        select: {
            startDateTime: true,
            endDateTime: true,
        },
    });

    const overlappingSlot = slotsToCreate.find((newSlot) =>
        existingSchedules.some(
            (existing) =>
                existing.startDateTime < newSlot.endDateTime &&
                existing.endDateTime > newSlot.startDateTime
        )
    );

    if (overlappingSlot) {
        throw new AppError(
            StatusCodes.CONFLICT,
            `Schedule overlaps with an existing slot around ${overlappingSlot.startDateTime.toISOString()}`
        );
    }

    await prisma.doctorSchedule.createMany({
        data: slotsToCreate,
    });

    const createdSchedules = await prisma.doctorSchedule.findMany({
        where: {
            doctorId: doctorData.id,
            startDateTime: { gte: firstSlot.startDateTime },
            endDateTime: { lte: lastSlot.endDateTime },
        },
        orderBy: {
            startDateTime: "asc",
        },
    });

    return createdSchedules;
};

const getMyDoctorSchedules = async (user: IRequestUser, query: IQueryParams) => {
    const doctorData = await getAuthenticatedDoctor(user);

    const queryBuilder = new QueryBuilder<
        DoctorSchedule,
        Prisma.DoctorScheduleWhereInput,
        Prisma.DoctorScheduleInclude
    >(
        prisma.doctorSchedule,
        {
            sortBy: "startDateTime",
            sortOrder: "asc",
            ...query,
        },
        {
            filterableFields: doctorScheduleFilterableFields,
            searchableFields: doctorScheduleSearchableFields,
        }
    );

    return await queryBuilder
        .search()
        .filter()
        .where({
            doctorId: doctorData.id,
        })
        .paginate()
        .include({
            doctor: {
                include: {
                    user: true,
                },
            },
        })
        .sort()
        .fields()
        .dynamicInclude(doctorScheduleIncludeConfig)
        .execute();
};

const getAvailableDoctorSchedules = async (doctorId: string, query: IQueryParams) => {
    const doctor = await prisma.doctor.findFirst({
        where: {
            id: doctorId,
            isDeleted: false,
        },
    });

    if (!doctor) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor not found");
    }

    const queryBuilder = new QueryBuilder<
        DoctorSchedule,
        Prisma.DoctorScheduleWhereInput,
        Prisma.DoctorScheduleInclude
    >(
        prisma.doctorSchedule,
        {
            sortBy: "startDateTime",
            sortOrder: "asc",
            ...query,
        },
        {
            filterableFields: doctorScheduleFilterableFields,
            searchableFields: doctorScheduleSearchableFields,
        }
    );

    return await queryBuilder
        .filter()
        .where({
            doctorId,
            isBooked: false,
            startDateTime: {
                gt: new Date(),
            },
        })
        .paginate()
        .sort()
        .fields()
        .execute();
};

const getAllDoctorSchedules = async (query: IQueryParams) => {
    const queryBuilder = new QueryBuilder<
        DoctorSchedule,
        Prisma.DoctorScheduleWhereInput,
        Prisma.DoctorScheduleInclude
    >(prisma.doctorSchedule, query, {
        filterableFields: doctorScheduleFilterableFields,
        searchableFields: doctorScheduleSearchableFields,
    });

    return await queryBuilder
        .search()
        .filter()
        .paginate()
        .dynamicInclude(doctorScheduleIncludeConfig)
        .sort()
        .execute();
};

const getDoctorScheduleById = async (id: string) => {
    const doctorSchedule = await prisma.doctorSchedule.findUnique({
        where: { id },
        include: {
            doctor: true,
            appointments: true,
        },
    });

    if (!doctorSchedule) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor schedule not found");
    }

    return doctorSchedule;
};

const updateMyDoctorSchedule = async (
    id: string,
    user: IRequestUser,
    payload: IUpdateDoctorSchedulePayload
) => {
    const doctorData = await getAuthenticatedDoctor(user);

    const existingSchedule = await prisma.doctorSchedule.findUnique({
        where: { id },
    });

    if (!existingSchedule) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor schedule not found");
    }

    if (existingSchedule.doctorId !== doctorData.id) {
        throw new AppError(
            StatusCodes.FORBIDDEN,
            "You do not have permission to update this schedule"
        );
    }

    if (existingSchedule.isBooked) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Cannot update a schedule that is already booked"
        );
    }

    const startDateTime = new Date(payload.startDateTime);
    const endDateTime = new Date(payload.endDateTime);

    if (startDateTime.getTime() <= Date.now()) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Cannot update a schedule slot to a past time"
        );
    }

    const overlappingSchedule = await prisma.doctorSchedule.findFirst({
        where: {
            id: { not: id },
            doctorId: doctorData.id,
            startDateTime: { lt: endDateTime },
            endDateTime: { gt: startDateTime },
        },
    });

    if (overlappingSchedule) {
        throw new AppError(
            StatusCodes.CONFLICT,
            "Updated time overlaps with an existing schedule slot"
        );
    }

    return await prisma.doctorSchedule.update({
        where: { id },
        data: {
            startDateTime,
            endDateTime,
        },
    });
};

const deleteMyDoctorSchedule = async (id: string, user: IRequestUser) => {
    const doctorData = await getAuthenticatedDoctor(user);

    const existingSchedule = await prisma.doctorSchedule.findUnique({
        where: { id },
    });

    if (!existingSchedule) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor schedule not found");
    }

    if (existingSchedule.doctorId !== doctorData.id) {
        throw new AppError(
            StatusCodes.FORBIDDEN,
            "You do not have permission to delete this schedule"
        );
    }

    if (existingSchedule.isBooked) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Cannot delete a schedule that is already booked"
        );
    }

    await prisma.doctorSchedule.delete({
        where: { id },
    });
};

export const DoctorScheduleService = {
    createMyDoctorSchedule,
    getMyDoctorSchedules,
    getAvailableDoctorSchedules,
    getAllDoctorSchedules,
    getDoctorScheduleById,
    updateMyDoctorSchedule,
    deleteMyDoctorSchedule,
};
