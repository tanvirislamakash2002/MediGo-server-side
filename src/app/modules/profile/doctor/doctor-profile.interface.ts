import { Gender } from "../../../../generated/prisma/enums";

export interface IUpdateDoctorProfileSpecialtyItem {
    specialtyId: string;
    shouldDelete?: boolean;
}

export interface IUpdateDoctorProfilePayload {
    name?: string;
    profilePhoto?: string;
    contactNumber?: string;
    address?: string;
    experience?: number;
    gender?: Gender;
    appointmentFee?: number;
    qualification?: string;
    currentWorkingPlace?: string;
    designation?: string;
    bio?: string;
    consultationDuration?: number;
    isAvailable?: boolean;
    specialties?: IUpdateDoctorProfileSpecialtyItem[];
}
