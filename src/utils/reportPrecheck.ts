import dayjs, { Dayjs } from 'dayjs';
import { getApiUrl } from './apiUrl';
import { fetchWithSession } from './sessionFetch';

/**
 * Checks before a report is generated, so nobody downloads an empty PDF.
 * The counts use the same Farm Calendar lists and filters as the reporting service
 * (parcel, fromDate, toDate on the activity start time), so they match what the report will contain.
 * A report's From and To dates are both included.
 */

export interface ReportSection {
    key: string;
    /** Farm Calendar list endpoint, as the reporting service uses it. */
    path: string;
    /** Plural noun for "3 irrigations". */
    plural: string;
    singular: string;
}

export const FIELD_NOTEBOOK_SECTIONS: Record<
    'irrigation' | 'fertilization' | 'pesticides' | 'observations',
    ReportSection
> = {
    irrigation: { key: 'irrigation', path: 'IrrigationOperations', singular: 'irrigation', plural: 'irrigations' },
    fertilization: {
        key: 'fertilization',
        path: 'FertilizationOperations',
        singular: 'fertilisation',
        plural: 'fertilisations',
    },
    pesticides: {
        key: 'pesticides',
        path: 'CropProtectionOperations',
        singular: 'pesticide application',
        plural: 'pesticide applications',
    },
    observations: { key: 'observations', path: 'Observations', singular: 'observation', plural: 'observations' },
};

const dateParam = (d: Dayjs | null) => (d && d.isValid() ? d.format('YYYY-MM-DD') : undefined);

/**
 * Farm Calendar's toDate for a period up to and including `to`. Farm Calendar keeps records that start
 * on or before toDate and reads a bare date as midnight at the start of that day, so the last moment of
 * the day is sent, as the reporting service does with a report's to_date.
 */
export const farmCalendarToDate = (to: Dayjs): string => `${to.format('YYYY-MM-DD')}T23:59:59.999999`;

/** Number of records the report would read for one section, or null if the count could not be made. */
export const countRecords = async (
    token: string,
    section: ReportSection,
    parcelId: string,
    from: Dayjs | null,
    to: Dayjs | null,
): Promise<number | null> => {
    const qs = new URLSearchParams({ format: 'json', parcel: parcelId });
    const fromDate = dateParam(from);
    if (fromDate) qs.set('fromDate', fromDate);
    if (to && to.isValid()) qs.set('toDate', farmCalendarToDate(to));
    try {
        const res = await fetchWithSession(
            `${getApiUrl()}proxy/farmcalendar/api/v1/${section.path}/?${qs}`,
            { access: token },
            { cache: 'no-store' },
        );
        if (!res.ok) return null;
        const body = await res.json();
        if (Array.isArray(body)) return body.length;
        if (body && typeof body.count === 'number') return body.count;
        return null;
    } catch {
        return null;
    }
};

/** "3 irrigations, 1 fertilisation and 5 observations" (sections with none are left out). */
export const describeCounts = (counts: { section: ReportSection; count: number }[]): string => {
    const parts = counts
        .filter((c) => c.count > 0)
        .map((c) => `${c.count} ${c.count === 1 ? c.section.singular : c.section.plural}`);
    if (parts.length <= 1) return parts.join('');
    return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
};

/** "between 1 Nov 2026 and 24 Nov 2026", "since …", "up to …" or "" for no dates. */
export const describePeriod = (from: Dayjs | null, to: Dayjs | null): string => {
    const f = from?.isValid() ? from.format('D MMM YYYY') : undefined;
    const t = to?.isValid() ? to.format('D MMM YYYY') : undefined;
    if (f && t) return `between ${f} and ${t}`;
    if (f) return `since ${f}`;
    if (t) return `up to ${t}`;
    return '';
};

/** "Monday 30 November 2026 to Friday 4 December 2026" (both included), or the one day. */
export const describeDays = (from: Dayjs, to: Dayjs): string => {
    const format = 'dddd D MMMM YYYY';
    return from.isSame(to, 'day') ? from.format(format) : `${from.format(format)} to ${to.format(format)}`;
};

/** Hint under report date fields: the reporting service includes both days. */
export const TO_DATE_NOTE = 'Records on the From and To dates are included.';

/**
 * From and To for days selected in the calendar. FullCalendar's selection end is exclusive
 * (midnight after the last selected day), so To is the day before it, and never before From.
 */
export const selectedDays = (start: Date, end: Date): { from: Dayjs; to: Dayjs } => {
    const from = dayjs(start).startOf('day');
    const last = dayjs(end).subtract(1, 'millisecond').startOf('day');
    return { from, to: last.isBefore(from) ? from : last };
};

/**
 * From and To for a calendar event's own dates. An event without an end leaves To empty (open-ended,
 * e.g. an operation that is still running); an all-day event's end is exclusive, like a selection's.
 */
export const eventDays = (event: {
    start: Date | null;
    end: Date | null;
    allDay: boolean;
}): { from: Dayjs | null; to: Dayjs | null } => {
    const from = event.start ? dayjs(event.start).startOf('day') : null;
    if (!event.end) return { from, to: null };
    const to = dayjs(event.end)
        .subtract(event.allDay ? 1 : 0, 'millisecond')
        .startOf('day');
    return { from, to: from && to.isBefore(from) ? from : to };
};
