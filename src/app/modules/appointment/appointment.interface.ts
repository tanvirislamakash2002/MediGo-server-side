import { AppointmentStatus } from "../../../generated/prisma/enums";

export interface IBookAppointmentPayload {
    doctorId: string;
    doctorScheduleId: string;
    symptoms?: string;
}

export interface IChangeAppointmentStatusPayload {
    status: AppointmentStatus;
    cancellationReason?: string;
}
