export interface ICreateDoctorSchedulePayload {
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
    startTime: string; // HH:mm
    endTime: string;   // HH:mm
}

export interface IUpdateDoctorSchedulePayload {
    startDateTime: string;
    endDateTime: string;
}
