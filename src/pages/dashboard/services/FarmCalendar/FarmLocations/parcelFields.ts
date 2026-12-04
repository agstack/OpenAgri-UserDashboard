import useApiFields from "@hooks/useApiFields";

/** The parcel form's fields (shared by the add and edit pages). */
export type ParcelFieldKey =
    | 'farm' | 'identifier' | 'category' | 'validFrom' | 'validTo' | 'inRegion' | 'hasToponym'
    | 'area' | 'depiction' | 'hasIrrigationFlow' | 'location.lat' | 'location.long' | 'hasGeometry.asWKT';

/** Optional where Farm Calendar allows it: many parcels have no end date, region or toponym. */
const DETAIL_KEYS: ParcelFieldKey[] = ['validFrom', 'validTo', 'inRegion', 'hasToponym'];

const ALWAYS_REQUIRED: ParcelFieldKey[] = [
    'identifier', 'category', 'farm', 'hasGeometry.asWKT', 'location.lat', 'location.long', 'area',
];

/**
 * Whether the Farm Calendar in use accepts a parcel without validity dates, region and toponym.
 * Older versions require them, so the form asks for them there.
 */
export const useParcelDetailsOptional = (): boolean => useApiFields('FarmParcels')?.validFrom?.required === false;

/** The fields that must be filled in. */
export const requiredParcelKeys = (detailsOptional: boolean): Set<ParcelFieldKey> =>
    new Set(detailsOptional ? ALWAYS_REQUIRED : [...ALWAYS_REQUIRED, ...DETAIL_KEYS]);

/** Shown under "Valid to" when it may be left empty. */
export const OPEN_ENDED_HINT = 'Leave empty if there is no end date.';
