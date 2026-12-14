import { maxLengthProblem, problemsOf, requiredProblem } from '@utils/formValidation';

/**
 * Where a Pest and Disease model comes from and how far it has been checked: who made it, where its values come
 * from, its version and licence, and its validation status. The service requires author and citation for every new
 * model; models added before that have them empty.
 */
export type ValidationStatus = 'unknown' | 'literature' | 'expert_reviewed' | 'field_validated';

export const VALIDATION_STATUSES: ValidationStatus[] = ['unknown', 'literature', 'expert_reviewed', 'field_validated'];

/** Plain words for each status, and what it means. */
export const VALIDATION_LABELS: Record<ValidationStatus, string> = {
    unknown: 'Not known',
    literature: 'From the literature',
    expert_reviewed: 'Reviewed by an expert',
    field_validated: 'Checked in the field',
};

/** The two that need a platform admin and a note saying who reviewed the model, or where and when it was checked. */
export const VERIFIED_STATUSES: ValidationStatus[] = ['expert_reviewed', 'field_validated'];

export const VERIFIED_NOTE_HINT = 'Required: who reviewed it, or where and when it was checked.';

export const VALIDATION_HINTS: Record<ValidationStatus, string> = {
    unknown: 'Nobody has said how the model was checked.',
    literature: 'Its values come from published sources, named in the citation; not checked in the field.',
    expert_reviewed: 'Reviewed by an agronomist or plant-protection expert.',
    field_validated: 'Compared with field observations; say where and when in the note.',
};

/** The source fields a stored model has (Pest and Disease versions from December 2026). */
export interface ModelSource {
    model_uuid?: string | null;
    version?: string | null;
    author?: string | null;
    citation?: string | null;
    license?: string | null;
    validation_status?: ValidationStatus | null;
    validation_note?: string | null;
    /** Who last set the status or note, and when (recorded by the service). */
    validation_set_by?: string | null;
    validation_set_at?: string | null;
}

/** What the source fields of a form hold. */
export interface ModelSourceForm {
    author: string;
    citation: string;
    version: string;
    license: string;
    validation_status: ValidationStatus;
    validation_note: string;
}

export type ModelSourceField = keyof ModelSourceForm;

export const EMPTY_MODEL_SOURCE: ModelSourceForm = {
    author: '',
    citation: '',
    version: '',
    license: '',
    validation_status: 'unknown',
    validation_note: '',
};

export const modelSourceFormFrom = (m: ModelSource): ModelSourceForm => ({
    author: m.author ?? '',
    citation: m.citation ?? '',
    version: m.version ?? '',
    license: m.license ?? '',
    validation_status: m.validation_status ?? 'unknown',
    validation_note: m.validation_note ?? '',
});

/** Mirrors the service: author and citation required; at most 200, 500, 30, 50 and 500 characters. */
export const modelSourceProblems = (v: ModelSourceForm, showRequired: boolean) =>
    problemsOf<ModelSourceField>({
        author: maxLengthProblem(v.author, 200) ?? (showRequired ? requiredProblem(v.author) : undefined),
        citation: maxLengthProblem(v.citation, 500) ?? (showRequired ? requiredProblem(v.citation) : undefined),
        version: maxLengthProblem(v.version, 30),
        license: maxLengthProblem(v.license, 50),
        validation_note:
            maxLengthProblem(v.validation_note, 500) ??
            (VERIFIED_STATUSES.includes(v.validation_status) && !v.validation_note.trim()
                ? VERIFIED_NOTE_HINT
                : undefined),
    });

/** The source as the service takes it: trimmed, with empty optional fields sent as null. */
export const modelSourceBody = (v: ModelSourceForm) => ({
    author: v.author.trim(),
    citation: v.citation.trim(),
    version: v.version.trim() || null,
    license: v.license.trim() || null,
    validation_status: v.validation_status,
    validation_note: v.validation_note.trim() || null,
});

/** The citation's first web address, to link it; undefined when it has none. */
export const citationLink = (citation?: string | null): string | undefined =>
    citation?.match(/https?:\/\/[^\s)]+[^\s).,;]/)?.[0];

/** One line about a model's source, e.g. "Agrobit srl, version 2.0 · not field-validated"; undefined without one. */
export const modelSourceSummary = (m: ModelSource): string | undefined => {
    if (!m.author) return undefined;
    const made = m.version ? `${m.author}, version ${m.version}` : m.author;
    const checked =
        m.validation_status === 'field_validated'
            ? 'checked in the field'
            : m.validation_status === 'expert_reviewed'
              ? 'reviewed by an expert, not field-validated'
              : 'not field-validated';
    return `${made} · ${checked}`;
};
