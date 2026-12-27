
export const parseUtcDateParts = (dateStr: string): [number, number, number] => {
    const [yearStr, monthStr, dayStr] = dateStr.split("-");
    return [Number(yearStr), Number(monthStr), Number(dayStr)];
};

export const parseTimeParts = (timeStr: string): [number, number] => {
    const [hourStr, minuteStr] = timeStr.split(":");
    return [Number(hourStr), Number(minuteStr)];
};