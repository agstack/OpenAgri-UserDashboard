import { Dayjs } from 'dayjs';
import useApiFields from '@hooks/useApiFields';
import { boundaryProblem } from '@hooks/useWKTPolygonValidator';
import { FarmParcelModel } from '@models/FarmParcel';
import {
    endBeforeStartProblem,
    latitudeProblem,
    longitudeProblem,
    maxLengthProblem,
    numberProblem,
    problemsOf,
    urlProblem,
} from '@utils/formValidation';

/** The parcel form's fields (shared by the add and edit pages). */
export type ParcelFieldKey =
    | 'farm'
    | 'identifier'
    | 'category'
    | 'validFrom'
    | 'validTo'
    | 'inRegion'
    | 'hasToponym'
    | 'area'
    | 'depiction'
    | 'hasIrrigationFlow'
    | 'location.lat'
    | 'location.long'
    | 'hasGeometry.asWKT';

/** Optional where Farm Calendar allows it: many parcels have no end date, region or toponym. */
const DETAIL_KEYS: ParcelFieldKey[] = ['validFrom', 'validTo', 'inRegion', 'hasToponym'];

const ALWAYS_REQUIRED: ParcelFieldKey[] = [
    'identifier',
    'category',
    'farm',
    'hasGeometry.asWKT',
    'location.lat',
    'location.long',
    'area',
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

// Area and irrigation flow are DecimalField(max_digits=15, decimal_places=2) on the server.
const AMOUNT_RULES = { min: 0, decimals: 2, maxDigits: 15 };
// Latitude and longitude are DecimalField(max_digits=17, decimal_places=14).
const COORDINATE_RULES = { decimals: 14, maxDigits: 17 };

/** Map coordinates carry 15 or more decimals, which the server refuses; 8 decimals is about 1 mm. */
export const coordinateText = (n: number) => n.toFixed(8).replace(/\.?0+$/, '');

/** The parcel's validity dates as the form holds them. */
export interface ParcelDates {
    validFrom: Dayjs | null;
    validTo: Dayjs | null;
}

/** Latitude and longitude as typed, so a half-typed number is kept. */
export interface Coordinates {
    lat: string;
    long: string;
}

const dateProblem = (date: Dayjs | null) => (date && !date.isValid() ? 'Enter a full date and time.' : undefined);

/**
 * Length, number, date, address and boundary problems of the parcel form (shared by the add and edit pages).
 * A boundary the map could draw, or one saved earlier, can still be invalid (open ring, longitude beyond 180,
 * pasted WKT, ...): it can't be saved.
 */
export const parcelProblems = (
    parcel: FarmParcelModel | undefined,
    { validFrom, validTo }: ParcelDates,
    coords: Coordinates,
) =>
    problemsOf<ParcelFieldKey>({
        identifier: maxLengthProblem(parcel?.identifier, 255),
        category: maxLengthProblem(parcel?.category, 50),
        inRegion: maxLengthProblem(parcel?.inRegion, 255),
        hasToponym: maxLengthProblem(parcel?.hasToponym, 255),
        validFrom: dateProblem(validFrom),
        validTo:
            dateProblem(validTo) ??
            (validFrom?.isValid() && validTo?.isValid()
                ? endBeforeStartProblem(validFrom.toDate(), validTo.toDate())
                : undefined),
        area: numberProblem(parcel?.area, AMOUNT_RULES),
        hasIrrigationFlow: numberProblem(parcel?.hasIrrigationFlow, AMOUNT_RULES),
        depiction: maxLengthProblem(parcel?.depiction, 500) ?? urlProblem(parcel?.depiction),
        'location.lat': latitudeProblem(coords.lat) ?? numberProblem(coords.lat, COORDINATE_RULES),
        'location.long': longitudeProblem(coords.long) ?? numberProblem(coords.long, COORDINATE_RULES),
        'hasGeometry.asWKT': boundaryProblem(parcel?.hasGeometry?.asWKT),
    });
