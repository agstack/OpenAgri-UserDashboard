import dayjs, { Dayjs } from 'dayjs';
import { DateRangeIncomplete, DateRangeRules } from '@components/shared/DateRangeSelect/DateRangeSelect.types';

export const INCOMPLETE_DATE = 'Finish this date (DD/MM/YYYY) or clear it.';

export interface DateRangeProblems {
    from?: string;
    to?: string;
}

const fieldProblem = (value: Dayjs | null, rules: DateRangeRules): string | undefined => {
    if (!value) return rules.required ? 'Choose a date.' : undefined;
    if (!value.isValid()) return 'Enter a valid date (DD/MM/YYYY).';
    if (rules.disableFuture && value.isAfter(dayjs(), 'day')) return "Can't be later than today.";
    if (rules.maxDate && value.isAfter(rules.maxDate, 'day'))
        return `Can't be later than ${rules.maxDate.format('D MMM YYYY')}.`;
    return undefined;
};

/** What is wrong with a From/To pair, per field; empty when the range can be used. */
export const dateRangeProblems = (
    from: Dayjs | null,
    to: Dayjs | null,
    rules: DateRangeRules = {},
    incomplete?: DateRangeIncomplete,
): DateRangeProblems => {
    const problems: DateRangeProblems = {
        from: incomplete?.from ? INCOMPLETE_DATE : fieldProblem(from, rules),
        to: incomplete?.to ? INCOMPLETE_DATE : fieldProblem(to, rules),
    };
    if (!problems.from && !problems.to && from && to && to.isBefore(from, 'day')) {
        problems.to = 'Must be on or after the From date.';
    }
    return problems;
};

/** One sentence for the first problem with a From/To pair, or null when there is none. */
export const dateRangeProblem = (
    from: Dayjs | null,
    to: Dayjs | null,
    rules: DateRangeRules = {},
    incomplete?: DateRangeIncomplete,
): string | null => {
    const { from: f, to: t } = dateRangeProblems(from, to, rules, incomplete);
    if (f) return `From: ${f}`;
    if (t) return `To: ${t}`;
    return null;
};
