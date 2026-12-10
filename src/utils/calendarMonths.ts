import dayjs, { Dayjs } from 'dayjs';

export interface MonthRange {
    /** First day of the month, YYYY-MM-DD. */
    from: string;
    /** Last day of the month, YYYY-MM-DD. */
    to: string;
}

/** The whole calendar months that cover `from` to `to`, oldest first. */
export const monthRanges = (from: Dayjs, to: Dayjs): MonthRange[] => {
    const months: MonthRange[] = [];
    let cursor = dayjs(from).startOf('month');
    const end = dayjs(to).endOf('month');
    while (cursor.isBefore(end) || cursor.isSame(end, 'month')) {
        months.push({
            from: cursor.startOf('month').format('YYYY-MM-DD'),
            to: cursor.endOf('month').format('YYYY-MM-DD'),
        });
        cursor = cursor.add(1, 'month');
    }
    return months;
};

/**
 * One parcel's calendar records for one month. The calendar, the Today page and "Prepare for offline use"
 * all ask with exactly this address, so a month saved for offline use serves all three.
 */
export const parcelMonthURL = (parcelId: string, month: MonthRange): string =>
    `proxy/farmcalendar/api/v1/FarmCalendarActivities/?parcel=${parcelId}&format=json&fromDate=${month.from}&toDate=${month.to}`;
