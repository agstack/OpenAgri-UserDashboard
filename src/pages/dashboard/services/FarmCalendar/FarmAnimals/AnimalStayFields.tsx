import { Stack, TextField } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { AnimalStay, AnimalStayField } from './AddFarmAnimal/AddFarmAnimal.types';

interface AnimalStayFieldsProps {
    value: AnimalStay;
    onChange: (value: AnimalStay) => void;
    problemFor: (field: AnimalStayField) => string | undefined;
    canEdit?: boolean;
}

/** When the animal came to and left the farm, and the farm or person it came from (all optional). */
const AnimalStayFields: React.FC<AnimalStayFieldsProps> = ({ value, onChange, problemFor, canEdit = true }) => {
    const set =
        <K extends AnimalStayField>(field: K) =>
        (fieldValue: AnimalStay[K]) =>
            onChange({ ...value, [field]: fieldValue });
    const dateSlot = (field: 'entryDate' | 'leavingDate', note: string) => ({
        textField: {
            fullWidth: true,
            margin: 'normal' as const,
            error: Boolean(problemFor(field)),
            helperText: problemFor(field) ?? (canEdit ? note : undefined),
        },
        field: { clearable: canEdit },
    });

    return (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <DatePicker
                readOnly={!canEdit}
                label="Came to the farm"
                value={value.entryDate}
                onChange={set('entryDate')}
                slotProps={dateSlot('entryDate', 'Optional. Leave empty if born here.')}
            />
            <DatePicker
                readOnly={!canEdit}
                label="Left the farm"
                value={value.leavingDate}
                onChange={set('leavingDate')}
                minDate={value.entryDate?.isValid() ? value.entryDate : undefined}
                slotProps={dateSlot('leavingDate', 'Optional. Sold, moved or died.')}
            />
            <TextField
                fullWidth
                margin="normal"
                label="Previous owner"
                name="previousOwner"
                value={value.previousOwner}
                onChange={(e) => set('previousOwner')(e.target.value)}
                slotProps={{ input: { readOnly: !canEdit } }}
                error={Boolean(problemFor('previousOwner'))}
                helperText={problemFor('previousOwner') ?? (canEdit ? 'Optional. Farm or holding number.' : undefined)}
            />
        </Stack>
    );
};

export default AnimalStayFields;
