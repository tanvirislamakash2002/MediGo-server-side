const yyyyMmDdRegex = /^\d{4}-\d{2}-\d{2}$/;

export const convertToDateTime = (dateString?: string): Date | undefined => {
    if (!dateString) return undefined;

    if (yyyyMmDdRegex.test(dateString)) {
        const [yearStr, monthStr, dayStr] = dateString.split("-");
        const year = Number(yearStr);
        const month = Number(monthStr);
        const day = Number(dayStr);

        if (!year || !month || !day) return undefined;

        const utcDate = new Date(Date.UTC(year, month - 1, day));
        const isExactCalendarDate =
            utcDate.getUTCFullYear() === year &&
            utcDate.getUTCMonth() === month - 1 &&
            utcDate.getUTCDate() === day;

        return isExactCalendarDate ? utcDate : undefined;
    }

    const parsed = new Date(dateString);
    return isNaN(parsed.getTime()) ? undefined : parsed;
};
