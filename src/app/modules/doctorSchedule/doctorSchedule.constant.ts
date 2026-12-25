import { Prisma } from "../../../generated/prisma/client";

export const doctorScheduleSearchableFields = [
    "doctor.name",
    "doctor.email",
];

export const doctorScheduleFilterableFields = [
    "id",
    "doctorId",
    "isBooked",
    "startDateTime",
    "endDateTime",
    "createdAt",
    "updatedAt",
];

export const doctorScheduleIncludeConfig: Partial<
    Record<
        keyof Prisma.DoctorScheduleInclude,
        Prisma.DoctorScheduleInclude[keyof Prisma.DoctorScheduleInclude]
    >
> = {
    doctor: {
        include: {
            user: true,
            specialties: {
                include: {
                    specialty: true,
                },
            },
        },
    },
    appointments: true,
};
