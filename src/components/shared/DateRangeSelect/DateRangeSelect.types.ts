import { Dayjs } from 'dayjs';

export interface DateRangeRules {
    /** Both dates must be chosen. */
    required?: boolean;
    /** Neither date may be later than today. */
    disableFuture?: boolean;
    /** Latest date allowed in either field. */
    maxDate?: Dayjs;
}

/** Fields where something was typed but not a whole date (the picker reports those as empty). */
export interface DateRangeIncomplete {
    from: boolean;
    to: boolean;
}

export interface DateRangeSelectProps extends DateRangeRules {
    fromDate: Dayjs | null;
    setFromDate: React.Dispatch<React.SetStateAction<Dayjs | null>>;
    toDate: Dayjs | null;
    setToDate: React.Dispatch<React.SetStateAction<Dayjs | null>>;
    /** Also show "Choose a date" on empty required fields; set after a first submit attempt. */
    showErrors?: boolean;
    /** Hint under the two fields, e.g. what leaving them empty means. */
    helperText?: string;
    /** Told when a field holds a half-typed date, so the page can refuse to go on. */
    onIncompleteChange?: (incomplete: DateRangeIncomplete) => void;
}
