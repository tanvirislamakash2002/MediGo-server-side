export interface IPrescriptionItemPayload {
    medicineId?: string;
    medicineName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
}

export interface ICreatePrescriptionPayload {
    appointmentId: string;
    diagnosis?: string;
    instructions: string;
    notes?: string;
    followUpDate?: string;
    items?: IPrescriptionItemPayload[];
}

export interface IUpdatePrescriptionPayload {
    diagnosis?: string;
    instructions?: string;
    notes?: string;
    followUpDate?: string;
    items?: IPrescriptionItemPayload[];
}

export interface PrescriptionData {
    doctorName: string;
    doctorEmail: string;
    customerName: string;
    customerEmail: string;
    diagnosis?: string | null;
    notes?: string | null;
    followUpDate?: Date | null;
    instructions: string;
    prescriptionId: string;
    appointmentDate: Date;
    createdAt: Date;
    items?: IPrescriptionItemPayload[];
}
