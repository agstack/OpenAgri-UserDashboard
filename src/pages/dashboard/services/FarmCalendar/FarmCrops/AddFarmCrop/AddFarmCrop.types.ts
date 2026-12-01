import { FarmCropModel } from "@models/FarmCrop";
import { maxLengthProblem, normaliseNumber, numberProblem, NumberRules, problemsOf, requiredProblem } from "@utils/formValidation";

export interface AddFarmCropProps {
    onAction?: () => void;
}

/** What the crop form holds. The crop coefficients stay as the typed text until they are sent. */
export interface CropFormValues {
    name: string;
    variety: string;
    description: string;
    growth_stage: string;
    kc_init: string;
    kc_mid: string;
    kc_end: string;
}

export type CropField = keyof CropFormValues | 'parcel';

export const EMPTY_CROP_FORM: CropFormValues = {
    name: '',
    variety: '',
    description: '',
    growth_stage: '',
    kc_init: '',
    kc_mid: '',
    kc_end: '',
};

export interface CropBody {
    name: string;
    description: string;
    growth_stage: string;
    status: number;
    cropSpecies: { name: string; variety: string };
    hasAgriParcel: { '@id': string; '@type': 'Parcel' };
    kc_init: string;
    kc_mid: string;
    kc_end: string;
}

/** Crop coefficients lie between 0 and 2; Farm Calendar keeps two decimal places. */
const KC_RULES: NumberRules = { min: 0, minExclusive: true, max: 2, maxExclusive: true, decimals: 2 };

/** Limits mirror Farm Calendar: name at most 100 characters; variety and growth stage 255. */
export const cropProblems = (v: CropFormValues, parcel: string) => {
    const missing = problemsOf<CropField>({
        name: requiredProblem(v.name),
        variety: requiredProblem(v.variety),
        kc_init: requiredProblem(v.kc_init),
        kc_mid: requiredProblem(v.kc_mid),
        kc_end: requiredProblem(v.kc_end),
        parcel: requiredProblem(parcel),
    });
    const invalid = problemsOf<CropField>({
        name: maxLengthProblem(v.name, 100),
        variety: maxLengthProblem(v.variety, 255),
        growth_stage: maxLengthProblem(v.growth_stage, 255),
        kc_init: numberProblem(v.kc_init, KC_RULES),
        kc_mid: numberProblem(v.kc_mid, KC_RULES),
        kc_end: numberProblem(v.kc_end, KC_RULES),
    });
    return { missing, invalid, ok: !Object.keys(missing).length && !Object.keys(invalid).length };
};

/** Call only when cropProblems reports no problems. */
export const cropBody = (v: CropFormValues, other: { parcel: string; status: string }): CropBody => ({
    name: v.name.trim(),
    description: v.description.trim(),
    growth_stage: v.growth_stage.trim(),
    status: parseInt(other.status, 10),
    cropSpecies: { name: v.name.trim(), variety: v.variety.trim() },
    hasAgriParcel: { '@id': `urn:farmcalendar:Parcel:${other.parcel}`, '@type': 'Parcel' },
    kc_init: normaliseNumber(v.kc_init),
    kc_mid: normaliseNumber(v.kc_mid),
    kc_end: normaliseNumber(v.kc_end),
});

export const cropFormFrom = (m: FarmCropModel): CropFormValues => ({
    name: m.name ?? '',
    variety: m.cropSpecies?.variety ?? '',
    description: m.description ?? '',
    growth_stage: m.growth_stage ?? '',
    kc_init: m.kc_init ?? '',
    kc_mid: m.kc_mid ?? '',
    kc_end: m.kc_end ?? '',
});
