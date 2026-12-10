import { useMemo } from 'react';
import { ListItemText, ListSubheader, MenuItem, TextField } from '@mui/material';
import type { ApiChoice } from '@hooks/useApiFields';
import { groupMachineTypes, machineTypeExamples, machineTypeLabel } from '@utils/machineTypes';

interface MachineTypeFieldProps {
    /** A type code, or '' when none is chosen yet. */
    value: string;
    onChange: (code: string) => void;
    /** The types Farm Calendar accepts. */
    choices: ApiChoice[];
    readOnly?: boolean;
    error?: boolean;
    /** A validation problem; otherwise the chosen type's examples are shown. */
    helperText?: string;
}

/** What kind of machine it is, grouped under headings, with examples under each type. */
const MachineTypeField = ({ value, onChange, choices, readOnly = false, error, helperText }: MachineTypeFieldProps) => {
    const groups = useMemo(() => groupMachineTypes(choices), [choices]);
    const farmCalendarLabel = (code: string) => choices.find((c) => String(c.value) === code)?.display_name;

    return (
        <TextField
            select
            fullWidth
            margin="normal"
            label="Type"
            required
            value={value}
            onChange={(event) => onChange(event.target.value)}
            error={error}
            helperText={helperText ?? (value ? machineTypeExamples(value) : 'What kind of machine is this?')}
            slotProps={{
                input: { readOnly },
                select: {
                    renderValue: (code) => machineTypeLabel(String(code), farmCalendarLabel(String(code))),
                    MenuProps: { slotProps: { paper: { sx: { maxHeight: 440 } } } },
                },
            }}
        >
            {/* Select needs its options as direct children, so headings and options form one list. */}
            {groups.flatMap((group) => [
                <ListSubheader key={`heading:${group.heading}`} sx={{ lineHeight: 2.5, fontWeight: 600 }}>
                    {group.heading}
                </ListSubheader>,
                ...group.options.map((option) => (
                    <MenuItem key={option.value} value={option.value} sx={{ pl: 3 }}>
                        <ListItemText
                            primary={option.label}
                            secondary={option.examples}
                            slotProps={{ secondary: { sx: { whiteSpace: 'normal' } } }}
                        />
                    </MenuItem>
                )),
            ])}
        </TextField>
    );
};

export default MachineTypeField;
