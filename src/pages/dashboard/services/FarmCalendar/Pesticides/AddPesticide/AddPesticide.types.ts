import { PesticideModel } from '@models/Pesticide';
import { priceUnitProblem } from '@data/treatmentLists';
import { maxLengthProblem, normaliseNumber, numberProblem, problemsOf, requiredProblem } from '@utils/formValidation';

export interface AddPesticideProps {
    onAction?: () => void;
}

/** What the pesticide form holds. Numbers stay as the typed text until they are sent. */
export interface PesticideFormValues {
    hasCommercialName: string;
    description: string;
    hasCost: string;
    isPricePer: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
    hasPreharvestInterval: string;
}

export type PesticideField = keyof PesticideFormValues;

export interface PesticideBody {
    hasCommercialName: string;
    description: string | null;
    hasCost: string;
    isPricePer: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
    hasPreharvestInterval: number;
}

export const EMPTY_PESTICIDE_FORM: PesticideFormValues = {
    hasCommercialName: '',
    description: '',
    hasCost: '',
    isPricePer: '',
    hasActiveSubstance: '',
    isTargetedTowards: '',
    hasPreharvestInterval: '',
};

export const PESTICIDE_REQUIRED_KEYS = new Set<PesticideField>([
    'hasCommercialName',
    'hasActiveSubstance',
    'isTargetedTowards',
    'hasPreharvestInterval',
    'hasCost',
    'isPricePer',
]);

/** Largest value the database's whole-number column can hold. */
const MAX_WHOLE_NUMBER = 2147483647;

/**
 * Limits mirror Farm Calendar: name at most 100 characters, other texts 255, cost DecimalField(10, 2),
 * preharvest interval a whole number of days (IntegerField). "Price per" must name a unit, not a price;
 * that is checked only for a new or changed value (`saved` holds the stored values), so a pesticide
 * saved earlier with e.g. "1.58" there can still be edited.
 */
export const pesticideProblems = (v: PesticideFormValues, saved?: PesticideFormValues) => {
    const unitChanged = v.isPricePer.trim() !== saved?.isPricePer.trim();
    const missing = problemsOf<PesticideField>(
        Object.fromEntries([...PESTICIDE_REQUIRED_KEYS].map((k) => [k, requiredProblem(v[k])])),
    );
    const invalid = problemsOf<PesticideField>({
        hasCommercialName: maxLengthProblem(v.hasCommercialName, 100),
        hasActiveSubstance: maxLengthProblem(v.hasActiveSubstance, 255),
        isTargetedTowards: maxLengthProblem(v.isTargetedTowards, 255),
        isPricePer: maxLengthProblem(v.isPricePer, 255) ?? (unitChanged ? priceUnitProblem(v.isPricePer) : undefined),
        hasCost: numberProblem(v.hasCost, { min: 0, decimals: 2, maxDigits: 10 }),
        hasPreharvestInterval: numberProblem(v.hasPreharvestInterval, { min: 0, max: MAX_WHOLE_NUMBER, decimals: 0 }),
    });
    return { missing, invalid, ok: !Object.keys(missing).length && !Object.keys(invalid).length };
};

export const pesticideBody = (v: PesticideFormValues): PesticideBody => ({
    hasCommercialName: v.hasCommercialName.trim(),
    description: v.description.trim() || null,
    hasCost: normaliseNumber(v.hasCost),
    isPricePer: v.isPricePer.trim(),
    hasActiveSubstance: v.hasActiveSubstance.trim(),
    isTargetedTowards: v.isTargetedTowards.trim(),
    hasPreharvestInterval: Number(normaliseNumber(v.hasPreharvestInterval)),
});

export const pesticideFormFrom = (m: PesticideModel): PesticideFormValues => ({
    hasCommercialName: m.hasCommercialName ?? '',
    description: m.description ?? '',
    hasCost: m.hasCost != null ? String(m.hasCost) : '',
    isPricePer: m.isPricePer ?? '',
    hasActiveSubstance: m.hasActiveSubstance ?? '',
    isTargetedTowards: m.isTargetedTowards ?? '',
    hasPreharvestInterval: m.hasPreharvestInterval != null ? String(m.hasPreharvestInterval) : '',
});
