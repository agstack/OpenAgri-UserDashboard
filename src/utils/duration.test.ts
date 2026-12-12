import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { durationText } from './duration';

describe('durationText', () => {
    const start = dayjs('2026-07-12T06:30:00Z');

    it('gives hours and minutes', () => {
        expect(durationText(start, start.add(45, 'minute'))).toBe('45 min');
        expect(durationText(start, start.add(3, 'hour'))).toBe('3 h');
        expect(durationText(start, start.add(150, 'minute'))).toBe('2 h 30 min');
    });

    it('gives days for long activities', () => {
        expect(durationText(start, start.add(28, 'hour'))).toBe('1 day 4 h');
        expect(durationText(start, start.add(3, 'day'))).toBe('3 days');
    });

    it('says nothing without both ends or when the end is not after the start', () => {
        expect(durationText(start, null)).toBeUndefined();
        expect(durationText(null, start)).toBeUndefined();
        expect(durationText(start, start)).toBeUndefined();
        expect(durationText(start, start.subtract(1, 'hour'))).toBeUndefined();
        expect(durationText(start, dayjs('not a date'))).toBeUndefined();
    });
});
