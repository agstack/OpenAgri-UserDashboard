import { FarmAnimalModel } from '@models/FarmAnimalModel';
import { maxLengthProblem, problemsOf, requiredProblem } from '@utils/formValidation';
import dayjs, { Dayjs } from 'dayjs';
import useApiFields from '@hooks/useApiFields';
import { useParcelDetailsOptional } from '../../FarmLocations/parcelFields';

export interface AddFarmAnimalProps {
    onAction?: () => void;
}

/** The typed-in fields of the animal form. */
export interface AnimalTextValues {
    nationalID: string;
    name: string;
    description: string;
    species: string;
    breed: string;
    animalGroupName: string;
}

export type AnimalField = keyof AnimalTextValues | 'birthdate' | 'parcel';

export const EMPTY_ANIMAL_TEXT: AnimalTextValues = {
    nationalID: '',
    name: '',
    description: '',
    species: '',
    breed: '',
    animalGroupName: '',
};

export interface AnimalBody {
    /** Null clears a saved national ID (Farm Calendar versions that allow it). */
    nationalID?: string | null;
    name: string;
    description: string;
    species: string;
    breed: string;
    sex: number;
    isCastrated: boolean;
    status: number;
    birthdate: string;
    hasAgriParcel: { '@id': string; '@type': 'Parcel' };
    /** Null takes the animal out of its saved group (Farm Calendar versions that allow it). */
    isMemberOfAnimalGroup?: { '@type': 'AnimalGroup'; hasName: string } | null;
    /** When it came to and left the farm and from whom; null clears them. */
    entryDate?: string | null;
    leavingDate?: string | null;
    previousOwner?: string | null;
}

/** When the animal came to and left the farm, and the farm or person it came from; all optional. */
export interface AnimalStay {
    entryDate: Dayjs | null;
    leavingDate: Dayjs | null;
    previousOwner: string;
}

export type AnimalStayField = keyof AnimalStay;

export const EMPTY_ANIMAL_STAY: AnimalStay = { entryDate: null, leavingDate: null, previousOwner: '' };

/** Whether the Farm Calendar in use keeps the entry and leaving dates and the previous owner (asked once per form). */
export const useAnimalStayKept = (): boolean => 'entryDate' in (useApiFields('FarmAnimals') ?? {});

/** Mirrors Farm Calendar: valid dates, the leaving date not before the entry date, the owner at most 255 characters. */
export const animalStayProblems = (s: AnimalStay) =>
    problemsOf<AnimalStayField>({
        entryDate: s.entryDate && !s.entryDate.isValid() ? 'Enter a valid date.' : undefined,
        leavingDate:
            s.leavingDate && !s.leavingDate.isValid()
                ? 'Enter a valid date.'
                : s.leavingDate && s.entryDate?.isValid() && s.leavingDate.isBefore(s.entryDate, 'day')
                  ? "Can't be before the entry date."
                  : undefined,
        previousOwner: maxLengthProblem(s.previousOwner, 255),
    });

/** The stay as Farm Calendar takes it: dates as YYYY-MM-DD, empty values as null (which clears them). */
export const animalStayBody = (s: AnimalStay): Pick<AnimalBody, 'entryDate' | 'leavingDate' | 'previousOwner'> => ({
    entryDate: s.entryDate ? s.entryDate.format('YYYY-MM-DD') : null,
    leavingDate: s.leavingDate ? s.leavingDate.format('YYYY-MM-DD') : null,
    previousOwner: s.previousOwner.trim() || null,
});

export const animalStayFrom = (m: FarmAnimalModel): AnimalStay => ({
    entryDate: m.entryDate ? dayjs(m.entryDate) : null,
    leavingDate: m.leavingDate ? dayjs(m.leavingDate) : null,
    previousOwner: m.previousOwner ?? '',
});

/**
 * Whether the Farm Calendar in use lets a saved national ID and group be cleared. Its OPTIONS answer
 * doesn't say whether a field may be empty, so this follows the parcel's optional validity dates,
 * which came in the same Farm Calendar release.
 */
export const useAnimalIdsClearable = useParcelDetailsOptional;

const KEEP_ONCE_SAVED = "Can't be removed once saved, only changed.";

/**
 * Limits mirror Farm Calendar: name at most 100 characters; species, breed and group 255.
 * National ID and group may be left out. Older Farm Calendar versions reject them when sent empty or
 * null, so there, once saved, they can be changed but not cleared (`saved` holds the stored values;
 * `clearable` says the Farm Calendar in use allows clearing).
 */
export const farmAnimalProblems = (
    v: AnimalTextValues,
    birthdate: Dayjs | null,
    parcel: string,
    saved?: AnimalTextValues,
    clearable = false,
) => {
    const cleared = (k: 'nationalID' | 'animalGroupName') =>
        !clearable && saved?.[k].trim() && !v[k].trim() ? KEEP_ONCE_SAVED : undefined;
    const missing = problemsOf<AnimalField>({
        species: requiredProblem(v.species),
        parcel: requiredProblem(parcel),
        birthdate: birthdate ? undefined : requiredProblem(''),
    });
    const invalid = problemsOf<AnimalField>({
        name: maxLengthProblem(v.name, 100),
        nationalID: cleared('nationalID'),
        species: maxLengthProblem(v.species, 255),
        breed: maxLengthProblem(v.breed, 255),
        animalGroupName: maxLengthProblem(v.animalGroupName, 255) ?? cleared('animalGroupName'),
        birthdate: !birthdate
            ? undefined
            : !birthdate.isValid()
              ? 'Enter a valid date and time.'
              : birthdate.isAfter(dayjs())
                ? "Can't be in the future."
                : undefined,
    });
    return { missing, invalid, ok: !Object.keys(missing).length && !Object.keys(invalid).length };
};

/**
 * Call only when farmAnimalProblems reports no problems. Empty optional IDs are left out, not sent as '',
 * unless `clearEmpty` (editing, with a Farm Calendar that allows clearing): then they are sent as null.
 */
export const farmAnimalBody = (
    v: AnimalTextValues,
    other: { birthdate: Dayjs; parcel: string; sex: string; status: string; isCastrated: boolean },
    clearEmpty = false,
): AnimalBody => {
    const body: AnimalBody = {
        name: v.name.trim(),
        description: v.description.trim(),
        species: v.species.trim(),
        breed: v.breed.trim(),
        sex: parseInt(other.sex, 10),
        isCastrated: other.isCastrated,
        status: parseInt(other.status, 10),
        birthdate: other.birthdate.toISOString(),
        hasAgriParcel: { '@id': `urn:farmcalendar:Parcel:${other.parcel}`, '@type': 'Parcel' },
    };
    if (v.nationalID.trim()) body.nationalID = v.nationalID.trim();
    else if (clearEmpty) body.nationalID = null;
    if (v.animalGroupName.trim())
        body.isMemberOfAnimalGroup = { '@type': 'AnimalGroup', hasName: v.animalGroupName.trim() };
    else if (clearEmpty) body.isMemberOfAnimalGroup = null;
    return body;
};

export const animalTextFrom = (m: FarmAnimalModel): AnimalTextValues => ({
    nationalID: m.nationalID ?? '',
    name: m.name ?? '',
    description: m.description ?? '',
    species: m.species ?? '',
    breed: m.breed ?? '',
    animalGroupName: m.isMemberOfAnimalGroup?.hasName ?? '',
});
