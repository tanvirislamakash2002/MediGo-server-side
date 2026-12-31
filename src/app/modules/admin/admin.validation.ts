import z from "zod";
import { Role, UserStatus } from "../../../generated/prisma/enums";

export const updateAdminZodSchema = z.object({
    admin: z
        .object({
            name: z.string("Name must be a string").optional(),
            profilePhoto: z.url("Profile photo must be a valid URL").optional(),
            contactNumber: z
                .string("Contact number must be a string")
                .min(11, "Contact number must be at least 11 characters")
                .max(14, "Contact number must be at most 14 characters")
                .optional(),
        })
        .optional(),
});

export const changeUserStatusZodSchema = z.object({
    userId: z.string("User ID is required").min(1, "User ID is required"),
    userStatus: z.enum(UserStatus, "Invalid user status"),
});

export const changeUserRoleZodSchema = z.object({
    userId: z.string("User ID is required").min(1, "User ID is required"),
    role: z.enum(Role, "Invalid user role"),
});
