import { Dayjs } from "dayjs";
import { getApiUrl } from "./generateReport";

/**
 * Checks before a report is generated, so nobody downloads an empty PDF.
 * The counts use the same Farm Calendar lists and filters as the reporting service
 * (parcel, fromDate, toDate on the activity start time), so they match what the report will contain.
 */

export interface ReportSection {
    key: string;
    /** Farm Calendar list endpoint, as the reporting service uses it. */
    path: string;
    /** Plural noun for "3 irrigations". */
    plural: string;
    singular: string;
}

export const FIELD_NOTEBOOK_SECTIONS: Record<'irrigation' | 'fertilization' | 'pesticides' | 'observations', ReportSection> = {
    irrigation: { key: 'irrigation', path: 'IrrigationOperations', singular: 'irrigation', plural: 'irrigations' },
    fertilization: { key: 'fertilization', path: 'FertilizationOperations', singular: 'fertilisation', plural: 'fertilisations' },
    pesticides: { key: 'pesticides', path: 'CropProtectionOperations', singular: 'pesticide application', plural: 'pesticide applications' },
    observations: { key: 'observations', path: 'Observations', singular: 'observation', plural: 'observations' },
};

const dateParam = (d: Dayjs | null) => (d && d.isValid() ? d.format('YYYY-MM-DD') : undefined);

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
    const toDate = dateParam(to);
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);
    try {
        const res = await fetch(`${getApiUrl()}proxy/farmcalendar/api/v1/${section.path}/?${qs}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
        });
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
    const parts = counts.filter((c) => c.count > 0).map((c) => `${c.count} ${c.count === 1 ? c.section.singular : c.section.plural}`);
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

/** Farm Calendar compares "To" with the start of that day, so that day's own activities are not in the report. */
export const TO_DATE_NOTE = "Activities on the To date itself are not included; choose the next day to include them.";
