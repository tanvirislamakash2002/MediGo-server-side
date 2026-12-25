import z from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const isValidCalendarDate = (value: string) => {
    if (!dateRegex.test(value)) return false;
    const parts = value.split("-").map(Number);
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    if (!year || !month || !day) return false;
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
};

const createDoctorScheduleZodSchema = z
    .object({
        startDate: z
            .string("Start date is required")
            .refine(isValidCalendarDate, "Start date must be a valid YYYY-MM-DD date"),
        endDate: z
            .string("End date is required")
            .refine(isValidCalendarDate, "End date must be a valid YYYY-MM-DD date"),
        startTime: z
            .string("Start time is required")
            .regex(timeRegex, "Start time must be in HH:mm (24-hour) format"),
        endTime: z
            .string("End time is required")
            .regex(timeRegex, "End time must be in HH:mm (24-hour) format"),
    })
    .refine((data) => data.startDate <= data.endDate, {
        message: "End date must be on or after start date",
        path: ["endDate"],
    })
    .refine((data) => data.startTime < data.endTime, {
        message: "End time must be after start time",
        path: ["endTime"],
    });

const updateDoctorScheduleZodSchema = z
    .object({
        startDateTime: z
            .string("Start date time is required")
            .refine((val) => !isNaN(Date.parse(val)), "Invalid startDateTime format"),
        endDateTime: z
            .string("End date time is required")
            .refine((val) => !isNaN(Date.parse(val)), "Invalid endDateTime format"),
    })
    .refine((data) => new Date(data.startDateTime) < new Date(data.endDateTime), {
        message: "endDateTime must be after startDateTime",
        path: ["endDateTime"],
    });

export const DoctorScheduleValidation = {
    createDoctorScheduleZodSchema,
    updateDoctorScheduleZodSchema,
};
