import { z } from "zod";

const prescriptionItemZodSchema = z.object({
    medicineId: z.uuid("Medicine ID must be a valid UUID").optional(),
    medicineName: z.string("Medicine name is required").min(1, "Medicine name cannot be empty"),
    dosage: z.string("Dosage is required").min(1, "Dosage cannot be empty"),
    frequency: z.string("Frequency is required").min(1, "Frequency cannot be empty"),
    duration: z.string("Duration is required").min(1, "Duration cannot be empty"),
    instructions: z.string("Item instructions must be a string").optional(),
});

const createPrescriptionZodSchema = z.object({
    appointmentId: z.uuid("Appointment ID must be a valid UUID"),
    diagnosis: z.string("Diagnosis must be a string").max(2000).optional(),
    instructions: z.string("Instructions is required").min(1, "Instructions cannot be empty"),
    notes: z.string("Notes must be a string").max(2000).optional(),
    followUpDate: z
        .string("Follow-up date must be a valid date")
        .refine((val) => !isNaN(Date.parse(val)), "Invalid followUpDate format")
        .optional(),
    items: z.array(prescriptionItemZodSchema).optional(),
});

const updatePrescriptionZodSchema = z
    .object({
        diagnosis: z.string("Diagnosis must be a string").max(2000).optional(),
        instructions: z.string("Instructions cannot be empty").min(1, "Instructions cannot be empty").optional(),
        notes: z.string("Notes must be a string").max(2000).optional(),
        followUpDate: z
            .string("Follow-up date must be a valid date")
            .refine((val) => !isNaN(Date.parse(val)), "Invalid followUpDate format")
            .optional(),
        items: z.array(prescriptionItemZodSchema).optional(),
    })
    .refine(
        (data) =>
            data.diagnosis !== undefined ||
            data.instructions !== undefined ||
            data.notes !== undefined ||
            data.followUpDate !== undefined ||
            data.items !== undefined,
        {
            message: "At least one field must be provided to update the prescription",
        }
    );

export const PrescriptionValidation = {
    createPrescriptionZodSchema,
    updatePrescriptionZodSchema,
};
