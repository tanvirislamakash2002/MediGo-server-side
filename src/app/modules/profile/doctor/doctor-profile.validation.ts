import z from "zod";
import { Gender } from "../../../../generated/prisma/enums";

const updateDoctorProfileZodSchema = z.object({
    name: z
        .string("Name must be a string")
        .min(2, "Name must be at least 2 characters")
        .max(100, "Name must be at most 100 characters")
        .optional(),
    profilePhoto: z.url("Profile photo must be a valid URL").optional(),
    contactNumber: z
        .string("Contact number must be a string")
        .min(6, "Contact number must be at least 6 characters")
        .max(20, "Contact number must be at most 20 characters")
        .optional(),
    address: z
        .string("Address must be a string")
        .min(2, "Address must be at least 2 characters")
        .max(200, "Address must be at most 200 characters")
        .optional(),
    experience: z
        .number("Experience must be a number")
        .int("Experience must be an integer")
        .nonnegative("Experience cannot be negative")
        .optional(),
    gender: z.enum([Gender.MALE, Gender.FEMALE, Gender.OTHER]).optional(),
    appointmentFee: z
        .number("Appointment fee must be a number")
        .nonnegative("Appointment fee cannot be negative")
        .optional(),
    qualification: z
        .string("Qualification must be a string")
        .min(2, "Qualification must be at least 2 characters")
        .max(100, "Qualification must be at most 100 characters")
        .optional(),
    currentWorkingPlace: z
        .string("Current working place must be a string")
        .min(2, "Current working place must be at least 2 characters")
        .max(100, "Current working place must be at most 100 characters")
        .optional(),
    designation: z
        .string("Designation must be a string")
        .min(2, "Designation must be at least 2 characters")
        .max(100, "Designation must be at most 100 characters")
        .optional(),
    bio: z.string("Bio must be a string").max(2000, "Bio cannot exceed 2000 characters").optional(),
    consultationDuration: z
        .number("Consultation duration must be a number")
        .int("Consultation duration must be an integer")
        .min(5, "Consultation duration must be at least 5 minutes")
        .max(180, "Consultation duration cannot exceed 180 minutes")
        .optional(),
    isAvailable: z.boolean("isAvailable must be a boolean").optional(),
    specialties: z
        .array(
            z.object({
                specialtyId: z.uuid("Specialty ID must be a valid UUID"),
                shouldDelete: z.boolean().optional(),
            })
        )
        .optional(),
});

export const DoctorProfileValidation = {
    updateDoctorProfileZodSchema,
};
