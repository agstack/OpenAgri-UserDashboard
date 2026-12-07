import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import {
    FIELD_NOTEBOOK_SECTIONS,
    describeCounts,
    describeDays,
    describePeriod,
    eventDays,
    farmCalendarToDate,
    selectedDays,
} from './reportPrecheck';

const { irrigation, fertilization, observations } = FIELD_NOTEBOOK_SECTIONS;

describe('farmCalendarToDate', () => {
    it('sends the last moment of the day, so records on that day are included', () => {
        expect(farmCalendarToDate(dayjs('2026-11-24'))).toBe('2026-11-24T23:59:59.999999');
    });
});

describe('describeCounts', () => {
    it('lists the sections with records in a sentence', () => {
        expect(
            describeCounts([
                { section: irrigation, count: 3 },
                { section: fertilization, count: 1 },
                { section: observations, count: 5 },
            ]),
        ).toBe('3 irrigations, 1 fertilisation and 5 observations');
        expect(
            describeCounts([
                { section: irrigation, count: 2 },
                { section: observations, count: 1 },
            ]),
        ).toBe('2 irrigations and 1 observation');
    });

    it('leaves out sections with none', () => {
        expect(
            describeCounts([
                { section: irrigation, count: 0 },
                { section: observations, count: 1 },
            ]),
        ).toBe('1 observation');
        expect(describeCounts([{ section: irrigation, count: 0 }])).toBe('');
    });
});

describe('describePeriod and describeDays', () => {
    it('describes a report period', () => {
        expect(describePeriod(dayjs('2026-11-01'), dayjs('2026-11-24'))).toBe('between 1 Nov 2026 and 24 Nov 2026');
        expect(describePeriod(dayjs('2026-11-01'), null)).toBe('since 1 Nov 2026');
        expect(describePeriod(null, dayjs('2026-11-24'))).toBe('up to 24 Nov 2026');
        expect(describePeriod(null, dayjs('invalid'))).toBe('');
    });

    it('names the days of a calendar selection', () => {
        expect(describeDays(dayjs('2026-11-30'), dayjs('2026-12-04'))).toBe(
            'Monday 30 November 2026 to Friday 4 December 2026',
        );
        expect(describeDays(dayjs('2026-12-04T08:00'), dayjs('2026-12-04T18:00'))).toBe('Friday 4 December 2026');
    });
});

describe('selectedDays and eventDays', () => {
    it("ends a calendar selection the day before FullCalendar's exclusive end", () => {
        const { from, to } = selectedDays(new Date('2026-12-01T00:00'), new Date('2026-12-04T00:00'));
        expect([from.format('YYYY-MM-DD'), to.format('YYYY-MM-DD')]).toEqual(['2026-12-01', '2026-12-03']);
    });

    it('never ends a selection before it starts', () => {
        const { from, to } = selectedDays(new Date('2026-12-01T10:00'), new Date('2026-12-01T10:00'));
        expect(to.isSame(from)).toBe(true);
    });

    it("takes an event's own dates; an all-day end is exclusive, a missing end stays open", () => {
        const allDay = eventDays({
            start: new Date('2026-12-01T00:00'),
            end: new Date('2026-12-03T00:00'),
            allDay: true,
        });
        expect([allDay.from?.format('YYYY-MM-DD'), allDay.to?.format('YYYY-MM-DD')]).toEqual([
            '2026-12-01',
            '2026-12-02',
        ]);
        const timed = eventDays({
            start: new Date('2026-12-01T08:00'),
            end: new Date('2026-12-01T17:00'),
            allDay: false,
        });
        expect([timed.from?.format('YYYY-MM-DD'), timed.to?.format('YYYY-MM-DD')]).toEqual([
            '2026-12-01',
            '2026-12-01',
        ]);
        expect(eventDays({ start: new Date('2026-12-01T08:00'), end: null, allDay: false }).to).toBeNull();
        expect(eventDays({ start: null, end: null, allDay: true })).toEqual({ from: null, to: null });
    });
});
