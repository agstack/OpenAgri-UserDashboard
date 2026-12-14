import { Autocomplete, TextField } from '@mui/material';

/** Common units on a farm; any other unit can still be typed. */
export const COMMON_UNITS = [
    'kg',
    'kg/ha',
    'g',
    't',
    't/ha',
    'l',
    'l/ha',
    'ml',
    'm³',
    'm³/ha',
    'mm',
    'ha',
    'm²',
    '%',
    '°C',
    'pcs',
];

interface UnitFieldProps {
    name: string;
    label?: string;
    value: string;
    /** Called with a change event shaped like a text field's, so existing handlers keep working. */
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    required?: boolean;
    error?: boolean;
    /** Says what is wrong with the unit, e.g. that it is too long. */
    helperText?: string;
    readOnly?: boolean;
    options?: string[];
    /** Use "none" when the field sits in a row next to another field. */
    margin?: 'none' | 'dense' | 'normal';
    /** Take the free space of a flex row, as a full-width text field would. */
    grow?: boolean;
}

/** A unit box that suggests common units instead of making people type them. */
const UnitField = ({
    name,
    label = 'Unit',
    value,
    onChange,
    required,
    error,
    helperText,
    readOnly,
    options = COMMON_UNITS,
    margin = 'normal',
    grow = false,
}: UnitFieldProps) => {
    const emit = (unit: string) => onChange({ target: { name, value: unit } } as React.ChangeEvent<HTMLInputElement>);
    return (
        <Autocomplete
            freeSolo
            options={options}
            value={value ?? ''}
            inputValue={value ?? ''}
            readOnly={readOnly}
            onInputChange={(_, unit) => emit(unit)}
            onChange={(_, unit) => emit(unit ?? '')}
            sx={{ minWidth: 140, ...(grow ? { flex: 1 } : {}) }}
            renderInput={(params) => (
                <TextField
                    {...params}
                    name={name}
                    label={label}
                    required={required}
                    error={error}
                    helperText={helperText}
                    margin={margin}
                    fullWidth
                />
            )}
        />
    );
};

export default UnitField;
