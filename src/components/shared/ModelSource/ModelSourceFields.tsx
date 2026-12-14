import { FormControl, FormHelperText, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';
import {
    ModelSourceField,
    ModelSourceForm,
    VALIDATION_HINTS,
    VALIDATION_LABELS,
    VALIDATION_STATUSES,
    ValidationStatus,
} from '@utils/modelSource';

interface ModelSourceFieldsProps {
    value: ModelSourceForm;
    onChange: (value: ModelSourceForm) => void;
    problems: Partial<Record<ModelSourceField, string>>;
    canEdit?: boolean;
    /** What the source is of, e.g. "the risk model" or "the models in the file". */
    of?: string;
}

/** Who made a model, where its values come from, and how far it has been checked (author and citation required). */
const ModelSourceFields: React.FC<ModelSourceFieldsProps> = ({
    value,
    onChange,
    problems,
    canEdit = true,
    of = 'the model',
}) => {
    const set = (field: ModelSourceField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange({ ...value, [field]: e.target.value });
    const text = (field: ModelSourceField, label: string, hint?: string, required = false) => ({
        fullWidth: true,
        label,
        required,
        value: value[field],
        onChange: set(field),
        error: Boolean(problems[field]),
        helperText: problems[field] ?? (canEdit ? hint : undefined),
        slotProps: { input: { readOnly: !canEdit } },
    });

    return (
        <Stack spacing={2}>
            <div>
                <Typography variant="subtitle1">Source</Typography>
                {canEdit && (
                    <Typography variant="body2" color="text.secondary">
                        Who made {of} and where its values come from, so others can check them.
                    </Typography>
                )}
            </div>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField {...text('author', 'Made by', 'Company, institute or person.', true)} />
                <TextField {...text('version', 'Version', 'Optional, e.g. 3.0.')} />
                <TextField {...text('license', 'Licence', 'Optional, e.g. Apache-2.0.')} />
            </Stack>
            <TextField
                {...text('citation', 'Citation', 'A paper (with DOI), a report or a web page.', true)}
                multiline
                minRows={2}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <FormControl fullWidth>
                    <InputLabel id="validation-status-label">Validation</InputLabel>
                    <Select
                        labelId="validation-status-label"
                        label="Validation"
                        value={value.validation_status}
                        readOnly={!canEdit}
                        onChange={(e) => onChange({ ...value, validation_status: e.target.value as ValidationStatus })}
                    >
                        {VALIDATION_STATUSES.map((s) => (
                            <MenuItem key={s} value={s}>
                                {VALIDATION_LABELS[s]}
                            </MenuItem>
                        ))}
                    </Select>
                    <FormHelperText>{VALIDATION_HINTS[value.validation_status]}</FormHelperText>
                </FormControl>
                <TextField
                    {...text('validation_note', 'Validation note', 'Optional: what was checked, where and when.')}
                />
            </Stack>
        </Stack>
    );
};

export default ModelSourceFields;
