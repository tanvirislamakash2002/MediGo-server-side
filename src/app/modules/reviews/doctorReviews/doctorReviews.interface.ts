export interface ICreateDoctorReviewPayload {
    appointmentId: string;
    rating: number;
    comment?: string;
}

export interface IUpdateDoctorReviewPayload {
    rating?: number;
    comment?: string;
}
