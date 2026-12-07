import { useEffect, useRef, useState } from 'react';
import { DatePicker } from '@mui/x-date-pickers';
import { Box, FormHelperText } from '@mui/material';
import { DateRangeIncomplete, DateRangeSelectProps } from './DateRangeSelect.types';
import { dateRangeProblems } from '@utils/dateRangeValidation';

/**
 * From and To dates side by side. Each field says what is wrong with it (invalid, in the future,
 * To before From); "Choose a date" for empty required fields appears once showErrors is set.
 * The calendars also grey out days that would make the range invalid.
 */
const DateRangeSelect: React.FC<DateRangeSelectProps> = ({
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    maxDate,
    required,
    disableFuture,
    showErrors = false,
    helperText,
    onIncompleteChange,
}) => {
    // The picker reports a half-typed date as empty; its hidden input still holds the typed text.
    const fromInput = useRef<HTMLInputElement>(null);
    const toInput = useRef<HTMLInputElement>(null);
    const [incomplete, setIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });
    const checkIncomplete = () => {
        const next = {
            from: !fromDate && Boolean(fromInput.current?.value),
            to: !toDate && Boolean(toInput.current?.value),
        };
        if (next.from !== incomplete.from || next.to !== incomplete.to) {
            setIncomplete(next);
            onIncompleteChange?.(next);
        }
    };
    useEffect(checkIncomplete, [fromDate, toDate]);

    const problems = dateRangeProblems(fromDate, toDate, { required, disableFuture, maxDate }, incomplete);
    const visible = (message?: string) => (message === 'Choose a date.' && !showErrors ? undefined : message);
    const fromError = visible(problems.from);
    const toError = visible(problems.to);
    const validFrom = fromDate?.isValid() ? fromDate : undefined;
    const validTo = toDate?.isValid() ? toDate : undefined;

    return (
        <Box>
            <Box display={'flex'} flexDirection={{ xs: 'column', sm: 'row' }} gap={2}>
                <Box flex={1}>
                    <DatePicker
                        sx={{ width: '100%' }}
                        label="From"
                        value={fromDate}
                        onChange={setFromDate}
                        disableFuture={disableFuture}
                        maxDate={validTo ?? maxDate}
                        slotProps={{
                            textField: {
                                error: Boolean(fromError),
                                helperText: fromError,
                                required,
                                inputRef: fromInput,
                                onBlur: checkIncomplete,
                            },
                        }}
                    />
                </Box>
                <Box flex={1}>
                    <DatePicker
                        sx={{ width: '100%' }}
                        label="To"
                        value={toDate}
                        onChange={setToDate}
                        disableFuture={disableFuture}
                        minDate={validFrom}
                        maxDate={maxDate}
                        slotProps={{
                            textField: {
                                error: Boolean(toError),
                                helperText: toError,
                                required,
                                inputRef: toInput,
                                onBlur: checkIncomplete,
                            },
                        }}
                    />
                </Box>
            </Box>
            {helperText && <FormHelperText sx={{ mx: 1.75 }}>{helperText}</FormHelperText>}
        </Box>
    );
};

export default DateRangeSelect;
