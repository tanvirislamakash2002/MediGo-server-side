import { BloodGroup, Gender } from "../../../../generated/prisma/enums";

export interface IUpdateCustomerInfoPayload {
    name?: string;
    profilePhoto?: string;
    contactNumber?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
}

export interface IUpdateCustomerHealthDataPayload {
    gender?: Gender;
    dateOfBirth?: string;
    bloodGroup?: BloodGroup;
    hasAllergies?: boolean;
    allergies?: string;
    hasDiabetes?: boolean;
    height?: string;
    weight?: string;
    smokingStatus?: boolean;
    dietaryPreferences?: string;
    pregnancyStatus?: boolean;
    mentalHealthHistory?: string;
    immunizationStatus?: string;
    hasPastSurgeries?: boolean;
    recentAnxiety?: boolean;
    recentDepression?: boolean;
    maritalStatus?: string;
}

export interface IUpdateCustomerMedicalReportPayload {
    reportName?: string;
    reportLink?: string;
    shouldDelete?: boolean;
    reportId?: string;
}

export interface IUpdateCustomerProfilePayload {
    customerInfo?: IUpdateCustomerInfoPayload;
    customerHealthData?: IUpdateCustomerHealthDataPayload;
    medicalReports?: IUpdateCustomerMedicalReportPayload[];
}
