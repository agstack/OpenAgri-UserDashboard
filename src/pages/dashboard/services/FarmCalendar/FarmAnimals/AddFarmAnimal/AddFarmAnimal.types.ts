import { FarmAnimalModel } from "@models/FarmAnimalModel";
import { maxLengthProblem, problemsOf, requiredProblem } from "@utils/formValidation";
import dayjs, { Dayjs } from "dayjs";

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
    nationalID?: string;
    name: string;
    description: string;
    species: string;
    breed: string;
    sex: number;
    isCastrated: boolean;
    status: number;
    birthdate: string;
    hasAgriParcel: { '@id': string; '@type': 'Parcel' };
    isMemberOfAnimalGroup?: { '@type': 'AnimalGroup'; hasName: string };
}

const KEEP_ONCE_SAVED = "Can't be removed once saved, only changed.";

/**
 * Limits mirror Farm Calendar: name at most 100 characters; species, breed and group 255.
 * National ID and group may be left out but are rejected when sent empty or null,
 * so once saved they can be changed but not cleared (`saved` holds the stored values).
 */
export const farmAnimalProblems = (v: AnimalTextValues, birthdate: Dayjs | null, parcel: string, saved?: AnimalTextValues) => {
    const cleared = (k: 'nationalID' | 'animalGroupName') =>
        saved?.[k].trim() && !v[k].trim() ? KEEP_ONCE_SAVED : undefined;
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
        birthdate: !birthdate ? undefined
            : !birthdate.isValid() ? 'Enter a valid date and time.'
                : birthdate.isAfter(dayjs()) ? "Can't be in the future." : undefined,
    });
    return { missing, invalid, ok: !Object.keys(missing).length && !Object.keys(invalid).length };
};

/** Call only when farmAnimalProblems reports no problems. Empty optional IDs are left out, not sent as ''. */
export const farmAnimalBody = (
    v: AnimalTextValues,
    other: { birthdate: Dayjs; parcel: string; sex: string; status: string; isCastrated: boolean },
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
    if (v.animalGroupName.trim()) body.isMemberOfAnimalGroup = { '@type': 'AnimalGroup', hasName: v.animalGroupName.trim() };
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
