import type { Suggestion } from '@components/shared/SuggestField/SuggestField';

/** The fields the pesticide and fertiliser catalogues share. */
export interface CatalogueEntry {
    '@id': string;
    hasCommercialName: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
}

/** A catalogue's collection endpoint and the page of one of its entries (the id is appended). */
export interface CatalogueRef {
    endpoint: string;
    detailPath: string;
}

export const PESTICIDE_CATALOGUE: CatalogueRef = {
    endpoint: 'proxy/farmcalendar/api/v1/Pesticides/',
    detailPath: '/pesticides',
};
export const FERTILISER_CATALOGUE: CatalogueRef = {
    endpoint: 'proxy/farmcalendar/api/v1/Fertilizers/',
    detailPath: '/fertilizers',
};

/**
 * What the Farm Calendar in use can do with a catalogue:
 * - 'search': search and paging, so each search answers one small page;
 * - 'name-only': an older Farm Calendar, which ignores search and paging (it would send the whole
 *   catalogue, many megabytes) but can still look up an exact name;
 * - 'none': it ignores the name too, so it is not asked again.
 */
export type CatalogueSupport = 'search' | 'name-only' | 'none';

interface CataloguePage<M> {
    count: number;
    results: M[];
}

/** The answer to one search, kept with the words searched for. */
export interface CatalogueFound<M> {
    term: string;
    entries: M[];
    /** All matches, of which `entries` is the first page. */
    count: number;
}

/** Matches asked for per search; the suggestion list shows them all. */
export const SEARCH_PAGE_SIZE = 50;

const isCataloguePage = <M>(answer: unknown): answer is CataloguePage<M> =>
    !!answer && typeof answer === 'object' && Array.isArray((answer as CataloguePage<M>).results);

export const entriesOf = <M>(answer: unknown): M[] =>
    isCataloguePage<M>(answer) ? answer.results : Array.isArray(answer) ? (answer as M[]) : [];

export const countOf = (answer: unknown): number =>
    isCataloguePage(answer) ? answer.count : Array.isArray(answer) ? answer.length : 0;

/** Searches name, active substance, target and description; Farm Calendar answers the newest matches first. */
export const searchUrl = (endpoint: string, term: string) =>
    `${endpoint}?format=json&search=${encodeURIComponent(term)}&page_size=${SEARCH_PAGE_SIZE}`;

/** Entries with exactly this name (Farm Calendar compares with case); small on every Farm Calendar version. */
export const nameLookupUrl = (endpoint: string, name: string) =>
    `${endpoint}?format=json&name=${encodeURIComponent(name)}&page_size=1`;

/**
 * What the answer to the first name lookup says about the Farm Calendar. One with search and paging
 * answers a page ({count, results}); an older one ignores the page size and answers a plain list,
 * which holds only that name if it filters by name, and the whole catalogue if it doesn't.
 */
export const supportFrom = (answer: unknown, name: string): CatalogueSupport | undefined => {
    if (isCataloguePage(answer)) return 'search';
    if (!Array.isArray(answer)) return undefined;
    return answer.every((entry) => (entry as Partial<CatalogueEntry>)?.hasCommercialName === name)
        ? 'name-only'
        : 'none';
};

export const normaliseText = (text: string | null | undefined) =>
    (text ?? '').split(/\s+/).filter(Boolean).join(' ').toLowerCase();

/** Equal apart from case and extra spaces. */
export const sameText = (a: string | null | undefined, b: string | null | undefined) =>
    normaliseText(a) === normaliseText(b);

/** The id used in the entry's page address, from its "@id" (e.g. "urn:farmcalendar:Pesticide:<id>"). */
export const entryId = (entry: CatalogueEntry) => entry['@id']?.split(':').pop() ?? '';

/** The first entry named `name` (apart from case and extra spaces), leaving out the entry being edited. */
export const findSameName = <M extends CatalogueEntry>(entries: M[], name: string, ownId?: string): M | undefined => {
    if (!normaliseText(name)) return undefined;
    return entries.find((entry) => sameText(entry.hasCommercialName, name) && entryId(entry) !== ownId);
};

/**
 * Whether to look the name up exactly, after a search: always on an older Farm Calendar (no search),
 * and after a search whose first page has more matches waiting but not this exact name.
 */
export const needsNameLookup = <M extends CatalogueEntry>(
    support: CatalogueSupport,
    found: CatalogueFound<M> | null,
    term: string,
): boolean => {
    if (support === 'name-only') return true;
    if (support !== 'search' || !found || found.term !== term) return false;
    return (
        found.count > found.entries.length && !found.entries.some((entry) => sameText(entry.hasCommercialName, term))
    );
};

const byLabel = (a: Suggestion, b: Suggestion) => a.label.localeCompare(b.label);

/** Product names, once each (apart from case and extra spaces), with their active substances as a second line. */
export const nameSuggestions = (entries: CatalogueEntry[]): Suggestion[] => {
    const byName = new Map<string, { label: string; substances: string[] }>();
    for (const entry of entries) {
        const label = entry.hasCommercialName?.trim();
        if (!label) continue;
        const key = normaliseText(label);
        const item = byName.get(key) ?? { label, substances: [] };
        const substance = entry.hasActiveSubstance?.trim();
        if (substance && !item.substances.some((s) => sameText(s, substance))) item.substances.push(substance);
        byName.set(key, item);
    }
    return [...byName.values()]
        .map(({ label, substances }): Suggestion =>
            substances.length ? { label, detail: substances.join(' · ') } : { label },
        )
        .sort(byLabel);
};

/**
 * Values found in the catalogue (active substances, targets), once each, leaving out blanks and the
 * values already offered (`exclude`), alphabetically.
 */
export const valueSuggestions = (
    values: (string | null | undefined)[],
    group?: string,
    exclude: string[] = [],
): Suggestion[] => {
    const seen = new Set(exclude.map(normaliseText));
    const found: Suggestion[] = [];
    for (const value of values) {
        const label = value?.trim();
        const key = normaliseText(label);
        if (!label || seen.has(key)) continue;
        seen.add(key);
        found.push(group ? { label, group } : { label });
    }
    return found.sort(byLabel);
};
