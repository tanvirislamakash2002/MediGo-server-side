import { z } from "zod";

const createReviewZodSchema = z.object({
    appointmentId: z.uuid("Appointment ID must be a valid UUID"),
    rating: z
        .number("Rating is required")
        .min(1, "Rating must be at least 1")
        .max(5, "Rating cannot be more than 5"),
    comment: z.string("Comment must be a string").trim().min(1, "Comment cannot be empty").optional(),
});

const updateReviewZodSchema = z
    .object({
        rating: z
            .number("Rating must be a number")
            .min(1, "Rating must be at least 1")
            .max(5, "Rating cannot be more than 5")
            .optional(),
        comment: z
            .string("Comment must be a string")
            .trim()
            .min(1, "Comment cannot be empty")
            .optional(),
    })
    .refine((data) => data.rating !== undefined || data.comment !== undefined, {
        message: "At least one of rating or comment is required",
    });

export const DoctorReviewValidation = {
    createReviewZodSchema,
    updateReviewZodSchema,
};
