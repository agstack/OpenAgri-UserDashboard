import { Dayjs } from 'dayjs';
import { getApiUrl } from './apiUrl';
import { messageForStatus } from './httpError';
import { farmCalendarToDate, ReportSection } from './reportPrecheck';
import { fetchWithSession } from './sessionFetch';

/**
 * Reports as JSON: the Farm Calendar records a report is made from, as its API gives them (JSON-LD),
 * filtered as the reporting service filters them for the PDF: the parcel, the period, one operation
 * or one animal. The PDF's own figures (totals, unit conversions) are not here: the reporting service
 * works them out while it draws the page.
 */

export interface ParcelRef {
    '@id': string;
    identifier?: string;
}

export interface Period {
    from?: string;
    to?: string;
}

type Record_ = Record<string, unknown>;

const FARM_CALENDAR = 'proxy/farmcalendar/api/v1/';

/** The uuid at the end of a Farm Calendar id ("urn:farmcalendar:FarmParcel:<uuid>"). */
export const idOf = (ref: ParcelRef | string): string =>
    (typeof ref === 'string' ? ref : ref['@id']).split(':').pop() ?? '';

/** The period's filters as Farm Calendar takes them; To is the last moment of that day, as the PDF has it. */
export const periodParams = (from: Dayjs | null, to: Dayjs | null): Record<string, string | undefined> => ({
    fromDate: from?.isValid() ? from.format('YYYY-MM-DD') : undefined,
    toDate: to?.isValid() ? farmCalendarToDate(to) : undefined,
});

const periodOf = (from: Dayjs | null, to: Dayjs | null): Period => {
    const period: Period = {};
    if (from?.isValid()) period.from = from.format('YYYY-MM-DD');
    if (to?.isValid()) period.to = to.format('YYYY-MM-DD');
    return period;
};

/** One Farm Calendar record or list, as JSON; a plain message when it can't be read. */
const read = async (token: string, path: string, params: Record<string, string | undefined> = {}): Promise<unknown> => {
    const qs = new URLSearchParams({ format: 'json' });
    Object.entries(params).forEach(([key, value]) => {
        if (value) qs.set(key, value);
    });
    const res = await fetchWithSession(
        `${getApiUrl()}${FARM_CALENDAR}${path}/?${qs}`,
        { access: token },
        { cache: 'no-store' },
    );
    if (!res.ok) throw new Error(`Couldn't read ${path} from Farm Calendar. ${messageForStatus(res.status)}`);
    return res.json();
};

/** A Farm Calendar list, whether it comes bare or in a page ({results}). */
const list = async (
    token: string,
    path: string,
    params: Record<string, string | undefined> = {},
): Promise<Record_[]> => {
    const body = await read(token, path, params);
    if (Array.isArray(body)) return body as Record_[];
    const results = (body as { results?: unknown })?.results;
    return Array.isArray(results) ? (results as Record_[]) : [];
};

/** "field-notebook-north-field-2026-05-01-to-2026-09-30.json": the kind, the parcel, the period. */
export const jsonFileName = (kind: string, parcel: ParcelRef, from: Dayjs | null, to: Dayjs | null): string => {
    const name = (parcel.identifier || idOf(parcel) || 'parcel')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
    const period = [from?.isValid() && from.format('YYYY-MM-DD'), to?.isValid() && to.format('YYYY-MM-DD')]
        .filter(Boolean)
        .join('-to-');
    return [kind, name, period].filter(Boolean).join('-') + '.json';
};

/** Hands the data to the browser as a JSON file. */
export const downloadJson = (data: unknown, filename: string): void => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

/** The field notebook's records: one list per ticked section, for the parcel and period. */
export const fieldNotebookRecords = async (
    token: string,
    parcel: ParcelRef,
    sections: ReportSection[],
    from: Dayjs | null,
    to: Dayjs | null,
): Promise<Record_> => {
    const params = { parcel: idOf(parcel), ...periodParams(from, to) };
    const lists = await Promise.all(sections.map((section) => list(token, section.path, params)));
    return { parcel, period: periodOf(from, to), ...Object.fromEntries(sections.map((s, i) => [s.key, lists[i]])) };
};

/** The irrigation report's records: one operation, or the parcel's operations in the period. */
export const irrigationRecords = async (
    token: string,
    parcel: ParcelRef,
    from: Dayjs | null,
    to: Dayjs | null,
    operationId?: string,
): Promise<Record_> => {
    if (operationId) return { parcel, operation: await read(token, `IrrigationOperations/${operationId}`) };
    const irrigation = await list(token, 'IrrigationOperations', { parcel: idOf(parcel), ...periodParams(from, to) });
    return { parcel, period: periodOf(from, to), irrigation };
};

/** The compost report's records: the operation and what was recorded under it in the period. */
export const compostRecords = async (
    token: string,
    parcel: ParcelRef,
    operationId: string,
    from: Dayjs | null,
    to: Dayjs | null,
): Promise<Record_> => {
    const base = `CompostOperations/${operationId}`;
    const period = periodParams(from, to);
    const [operation, observations, materials, irrigations, turnings] = await Promise.all([
        read(token, base),
        list(token, `${base}/Observations`, period),
        list(token, `${base}/AddRawMaterialOperations`, period),
        list(token, `${base}/IrrigationOperations`, period),
        list(token, `${base}/CompostTurningOperations`, period),
    ]);
    return { parcel, period: periodOf(from, to), operation, observations, materials, irrigations, turnings };
};

/**
 * The animal report's records: the parcel's animals (or the one animal) with their activities and milk
 * recordings in the period, and the herd's own activities (recorded on the parcel, not on an animal).
 * A milk recording is also listed among the plain activities by Farm Calendar; it is kept once, with its
 * milk values, as the reporting service does.
 */
export const animalRecords = async (
    token: string,
    parcel: ParcelRef,
    from: Dayjs | null,
    to: Dayjs | null,
    animalId?: string,
): Promise<Record_> => {
    const period = periodParams(from, to);
    const animals = animalId
        ? [(await read(token, `FarmAnimals/${animalId}`)) as Record_]
        : await list(token, 'FarmAnimals', { parcel: idOf(parcel) });
    const activities: Record_[] = [];
    for (const animal of animals) {
        const id = idOf(String(animal['@id'] ?? ''));
        if (!id) continue;
        const byId = new Map<string, Record_>();
        for (const path of ['AnimalActivities', 'AnimalLactatingActivities']) {
            for (const item of await list(token, path, { animal: id, ...period })) {
                byId.set(idOf(String(item['@id'] ?? '')) || `${byId.size}`, item);
            }
        }
        activities.push(...byId.values());
    }
    const herd = animalId
        ? []
        : (await list(token, 'AnimalActivities', { parcel: idOf(parcel), ...period })).filter(
              (item) => !item.hasAnimal,
          );
    return { parcel, period: periodOf(from, to), animals, activities, herd_activities: herd };
};
