import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { monthRanges, parcelMonthURL } from './calendarMonths';
import { INCOMPLETE_DATE, dateRangeProblem, dateRangeProblems } from './dateRangeValidation';

describe('monthRanges', () => {
    it('covers whole months from the first to the last, oldest first', () => {
        expect(monthRanges(dayjs('2026-11-15'), dayjs('2027-01-03'))).toEqual([
            { from: '2026-11-01', to: '2026-11-30' },
            { from: '2026-12-01', to: '2026-12-31' },
            { from: '2027-01-01', to: '2027-01-31' },
        ]);
    });

    it('gives one month for dates in the same month, February included', () => {
        expect(monthRanges(dayjs('2028-02-10'), dayjs('2028-02-11'))).toEqual([
            { from: '2028-02-01', to: '2028-02-29' },
        ]);
    });

    it('builds the one address the calendar, Today and offline preparation share', () => {
        expect(parcelMonthURL('abc', { from: '2026-12-01', to: '2026-12-31' })).toBe(
            'proxy/farmcalendar/api/v1/FarmCalendarActivities/?parcel=abc&format=json&fromDate=2026-12-01&toDate=2026-12-31',
        );
    });
});

describe('dateRangeProblems', () => {
    const from = dayjs('2026-11-01');
    const to = dayjs('2026-11-24');

    it('accepts a range in order, and open ends when not required', () => {
        expect(dateRangeProblems(from, to)).toEqual({ from: undefined, to: undefined });
        expect(dateRangeProblems(null, to)).toEqual({ from: undefined, to: undefined });
        expect(dateRangeProblem(from, to)).toBeNull();
    });

    it('asks for both dates when required', () => {
        expect(dateRangeProblems(null, null, { required: true })).toEqual({
            from: 'Choose a date.',
            to: 'Choose a date.',
        });
    });

    it('flags an end before the start, on the To field', () => {
        expect(dateRangeProblems(to, from).to).toBe('Must be on or after the From date.');
        expect(dateRangeProblem(to, from)).toBe('To: Must be on or after the From date.');
    });

    it('flags dates that cannot be read, half-typed dates and dates too late', () => {
        expect(dateRangeProblems(dayjs('not a date'), to).from).toBe('Enter a valid date (DD/MM/YYYY).');
        expect(dateRangeProblems(from, to, {}, { from: true, to: false }).from).toBe(INCOMPLETE_DATE);
        expect(dateRangeProblems(from, dayjs().add(2, 'day'), { disableFuture: true }).to).toBe(
            "Can't be later than today.",
        );
        expect(dateRangeProblems(from, to, { maxDate: dayjs('2026-11-20') }).to).toBe(
            "Can't be later than 20 Nov 2026.",
        );
        expect(dateRangeProblem(dayjs('not a date'), dayjs('not a date'))).toBe(
            'From: Enter a valid date (DD/MM/YYYY).',
        );
    });
});
