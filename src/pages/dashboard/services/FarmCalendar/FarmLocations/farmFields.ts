import { FarmModel } from '@models/Farm';
import useApiFields from '@hooks/useApiFields';
import { maxLengthProblem, problemsOf } from '@utils/formValidation';

/** The farm form's fields, as paths into the Farm Calendar farm (shared by the add and edit pages). */
export type FarmFieldKey =
    | 'name'
    | 'description'
    | 'administrator'
    | 'contactPerson.firstname'
    | 'contactPerson.lastname'
    | 'telephone'
    | 'vatID'
    | 'address.adminUnitL1'
    | 'address.adminUnitL2'
    | 'address.addressArea'
    | 'address.municipality'
    | 'address.community'
    | 'address.locatorName';

const FARM_FIELD_KEYS: FarmFieldKey[] = [
    'name',
    'description',
    'administrator',
    'contactPerson.firstname',
    'contactPerson.lastname',
    'telephone',
    'vatID',
    'address.adminUnitL1',
    'address.adminUnitL2',
    'address.addressArea',
    'address.municipality',
    'address.community',
    'address.locatorName',
];

/**
 * Whether the Farm Calendar in use accepts a farm with only a name. Older versions require every
 * field, so the form asks for all of them there.
 */
export const useFarmDetailsOptional = (): boolean => useApiFields('Farm')?.description?.required === false;

/** The fields that must be filled in. */
export const requiredFarmKeys = (detailsOptional: boolean): Set<FarmFieldKey> =>
    new Set(detailsOptional ? ['name'] : FARM_FIELD_KEYS);

// Column sizes of the Farm model; the description has no limit.
const MAX_LENGTH: Partial<Record<FarmFieldKey, number>> = {
    name: 255,
    administrator: 255,
    'contactPerson.firstname': 255,
    'contactPerson.lastname': 255,
    telephone: 20,
    vatID: 50,
    'address.adminUnitL1': 255,
    'address.adminUnitL2': 255,
    'address.addressArea': 255,
    'address.municipality': 255,
    'address.community': 255,
    'address.locatorName': 255,
};

export const valueAt = (farm: FarmModel | undefined, key: FarmFieldKey): string => {
    let current: unknown = farm;
    for (const part of key.split('.')) current = (current as Record<string, unknown> | undefined)?.[part];
    return typeof current === 'string' ? current : '';
};

/** Digits, spaces, + ( ) - and dots, with 6 to 15 digits (the most a phone number can have). */
const telephoneProblem = (value: string): string | undefined => {
    const text = value.trim();
    if (!text) return undefined;
    if (!/^\+?[0-9 ().-]+$/.test(text))
        return 'Use only digits, spaces, brackets, dashes or dots, with an optional + at the start.';
    const digits = text.replace(/\D/g, '').length;
    if (digits < 6 || digits > 15) return 'Enter a phone number with 6 to 15 digits.';
    return undefined;
};

/** Letters and digits, with spaces, dots or dashes between them (e.g. "EL 123456789"). */
const vatIdProblem = (value: string): string | undefined => {
    const text = value.trim();
    return text && !/^[A-Za-z0-9 .-]+$/.test(text) ? 'Use only letters, digits, spaces, dots and dashes.' : undefined;
};

/**
 * Length and format problems. The phone and VAT ID formats are checked only when filled in, and
 * only for new or changed values, so a farm saved earlier can still be edited.
 */
export const farmFormatProblems = (farm: FarmModel | undefined, saved?: FarmModel) =>
    problemsOf<FarmFieldKey>({
        ...Object.fromEntries(
            FARM_FIELD_KEYS.map((key) => {
                const max = MAX_LENGTH[key];
                return [key, max ? maxLengthProblem(valueAt(farm, key), max) : undefined];
            }),
        ),
        telephone:
            maxLengthProblem(valueAt(farm, 'telephone'), 20) ??
            (valueAt(farm, 'telephone').trim() === valueAt(saved, 'telephone').trim()
                ? undefined
                : telephoneProblem(valueAt(farm, 'telephone'))),
        vatID:
            maxLengthProblem(valueAt(farm, 'vatID'), 50) ??
            (valueAt(farm, 'vatID').trim() === valueAt(saved, 'vatID').trim()
                ? undefined
                : vatIdProblem(valueAt(farm, 'vatID'))),
    });
