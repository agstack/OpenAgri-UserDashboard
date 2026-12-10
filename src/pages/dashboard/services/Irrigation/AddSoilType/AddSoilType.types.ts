import { maxLengthProblem, numberProblem, problemsOf, requiredProblem } from '@utils/formValidation';

export interface AddSoilTypeProps {
    onAction?: () => void;
    existingNames?: string[];
}

/** Longest soil type name the irrigation service stores. */
export const SOIL_NAME_MAX = 64;

export interface SoilTypeForm {
    soil_type: string;
    field_capacity: number;
    wilting_point: number;
}

export type SoilTypeField = keyof SoilTypeForm;

/** Empty number fields are held as NaN. */
const asText = (n: number) => (Number.isNaN(n) ? '' : n);
/** Both are shares of the soil volume, so strictly between 0 and 1. */
const shareProblem = (n: number) =>
    numberProblem(asText(n), { min: 0, max: 1, minExclusive: true, maxExclusive: true });

/**
 * What is wrong with a soil type form, per field. "Required." comes only when showRequired is set
 * (after a first save attempt); other problems show as soon as they are typed.
 * existingNames are the other soil types' names; the check ignores letter case and spaces around the name.
 */
/**
 * `saved` is the soil type as stored, when editing: values saved earlier that break the
 * wilting-point rule do not block other edits, until one of the two values is changed.
 */
export const soilTypeProblems = (
    form: SoilTypeForm,
    existingNames: string[],
    showRequired: boolean,
    saved?: Pick<SoilTypeForm, 'field_capacity' | 'wilting_point'>,
): Partial<Record<SoilTypeField, string>> => {
    const name = form.soil_type.trim();
    const taken = existingNames.some((existing) => existing.trim().toLowerCase() === name.toLowerCase());
    const required = (value: string | number) => (showRequired ? requiredProblem(value) : undefined);
    const fcProblem = shareProblem(form.field_capacity);
    const unchanged =
        saved !== undefined &&
        form.field_capacity === saved.field_capacity &&
        form.wilting_point === saved.wilting_point;

    return problemsOf<SoilTypeField>({
        soil_type:
            required(name) ??
            maxLengthProblem(name, SOIL_NAME_MAX) ??
            (name && taken ? 'A soil type with this name already exists.' : undefined),
        field_capacity: required(asText(form.field_capacity)) ?? fcProblem,
        wilting_point:
            required(asText(form.wilting_point)) ??
            shareProblem(form.wilting_point) ??
            // Wilting point is the water left when plants can no longer draw any, so always below field capacity.
            (!fcProblem && !unchanged && form.wilting_point >= form.field_capacity
                ? 'Must be lower than the field capacity.'
                : undefined),
    });
};
