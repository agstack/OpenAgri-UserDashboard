import { useMemo } from 'react';
import { Autocomplete, TextField, createFilterOptions } from '@mui/material';
import { FarmCalendarActivityTypeModel } from '@models/FarmCalendarActivityType';
import { PickableActivityType, pickableActivityTypes } from '@utils/activityTypeGroups';

interface ActivityTypePickerProps {
    types: FarmCalendarActivityTypeModel[];
    /** The chosen type's "@id", or '' for none. */
    value: string;
    onChange: (typeId: string) => void;
}

// Search finds a type by our label, by Farm Calendar's own name (e.g. "Fertilization") or by its group.
const filterOptions = createFilterOptions<PickableActivityType>({
    stringify: (option) => `${option.label} ${option.type.name ?? ''} ${option.group}`,
});

/** "What did you do?": activity types under group headings, with search. */
const ActivityTypePicker = ({ types, value, onChange }: ActivityTypePickerProps) => {
    const options = useMemo(() => pickableActivityTypes(types), [types]);
    const selected = options.find((option) => option.type['@id'] === value) ?? null;

    return (
        <Autocomplete
            options={options}
            groupBy={(option) => option.group}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, chosen) => option.type['@id'] === chosen.type['@id']}
            filterOptions={filterOptions}
            value={selected}
            onChange={(_, option) => onChange(option ? option.type['@id'] : '')}
            autoHighlight
            noOptionsText="No activity type matches"
            renderInput={(params) => <TextField {...params} label="What did you do?" placeholder="Search or choose" />}
        />
    );
};

export default ActivityTypePicker;
