import z from "zod";
import { AppointmentStatus } from "../../../generated/prisma/enums";

const bookAppointmentZodSchema = z.object({
    doctorId: z.uuid("Doctor ID must be a valid UUID"),
    doctorScheduleId: z.uuid("Doctor schedule ID must be a valid UUID"),
    symptoms: z.string("Symptoms must be a string").max(2000, "Symptoms cannot exceed 2000 characters").optional(),
});

const changeAppointmentStatusZodSchema = z.object({
    status: z.enum(
        [
            AppointmentStatus.SCHEDULED,
            AppointmentStatus.IN_PROGRESS,
            AppointmentStatus.COMPLETED,
            AppointmentStatus.CANCELED,
        ],
        "Invalid appointment status"
    ),
    cancellationReason: z
        .string("Cancellation reason must be a string")
        .max(1000, "Cancellation reason cannot exceed 1000 characters")
        .optional(),
});

export const AppointmentValidation = {
    bookAppointmentZodSchema,
    changeAppointmentStatusZodSchema,
};
