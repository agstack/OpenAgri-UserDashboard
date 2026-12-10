import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { WeatherForecastModel } from '@models/WeatherForecast';
import { byDay, compassPoint, dayWord, forecastSlots, goodWindows, windowText } from './forecastSlots';
import { forecastDateAndTime, forecastLocalTime, windMsToKmh } from './weatherFormat';

const row = (timestamp: string, measurement_type: string, value: number) =>
    ({ timestamp, measurement_type, value }) as unknown as WeatherForecastModel;

describe('weather formatting', () => {
    it('reads forecast times as UTC, with or without a Z', () => {
        expect(forecastLocalTime('2026-12-07T09:00:00').toISOString()).toBe('2026-12-07T09:00:00.000Z');
        expect(forecastLocalTime('2026-12-07T09:00:00Z').toISOString()).toBe('2026-12-07T09:00:00.000Z');
        expect(forecastDateAndTime('2026-12-07T21:00:00')).toEqual({ date: '2026-12-07', time: '21:00' });
    });

    it('shows wind in km/h, or a dash when unknown', () => {
        expect(windMsToKmh(10)).toBe('36');
        expect(windMsToKmh(1.4)).toBe('5');
        expect(windMsToKmh(undefined)).toBe('–');
        expect(windMsToKmh(Number.NaN)).toBe('–');
    });
});

describe('forecastSlots', () => {
    it('joins one row per measurement into three-hour steps, oldest first', () => {
        const slots = forecastSlots([
            row('2026-12-07T12:00:00', 'ambient_temperature', 9.5),
            row('2026-12-07T09:00:00', 'ambient_temperature', 7),
            row('2026-12-07T09:00:00', 'ambient_humidity', 80),
            row('2026-12-07T09:00:00', 'wind_speed', 3.2),
            row('2026-12-07T09:00:00', 'wind_direction', 100),
            row('2026-12-07T09:00:00', 'precipitation', 0.4),
            row('2026-12-07T09:00:00', 'rainfall_3h', 1.2),
            row('2026-12-07T09:00:00', 'something_else', 1),
        ]);
        expect(slots.map((s) => s.time.format('HH:mm'))).toEqual(['09:00', '12:00']);
        expect(slots[0]).toMatchObject({
            temperature: 7,
            humidity: 80,
            windSpeed: 3.2,
            windDirection: 100,
            rainChance: 0.4,
            rainMm: 1.2,
        });
        expect(slots[1].humidity).toBeUndefined();
    });

    it('gives no steps for a missing answer', () => {
        expect(forecastSlots(undefined)).toEqual([]);
        expect(forecastSlots({} as unknown as WeatherForecastModel[])).toEqual([]);
    });
});

describe('days and directions', () => {
    it('groups steps by day, keeping their order', () => {
        const steps = ['2026-12-07T21:00', '2026-12-08T00:00', '2026-12-08T03:00'].map((t) => ({ time: dayjs(t) }));
        expect(byDay(steps).map(([day, items]) => [day, items.length])).toEqual([
            ['2026-12-07', 1],
            ['2026-12-08', 2],
        ]);
    });

    it('names the compass point the wind comes from', () => {
        expect([0, 44, 46, 100, 180, 225, 359, -90, 720].map(compassPoint)).toEqual([
            'N',
            'NE',
            'NE',
            'E',
            'S',
            'SW',
            'N',
            'W',
            'N',
        ]);
        expect(compassPoint(undefined)).toBeUndefined();
        expect(compassPoint(Number.NaN)).toBeUndefined();
    });

    it('says today, tomorrow or the weekday', () => {
        expect(dayWord(dayjs())).toBe('today');
        expect(dayWord(dayjs().add(1, 'day'))).toBe('tomorrow');
        expect(dayWord(dayjs().add(3, 'day'))).toBe(dayjs().add(3, 'day').format('dddd'));
    });
});

describe('goodWindows and windowText', () => {
    const at = (hour: number, good: boolean) => ({ time: dayjs('2026-12-07T00:00').add(hour, 'hour'), good });

    it('joins consecutive good steps and starts again after a bad one', () => {
        const windows = goodWindows([at(6, true), at(9, true), at(12, false), at(15, true)], (s) => s.good);
        expect(windows.map(windowText)).toEqual(['06:00–12:00', '15:00–18:00']);
    });

    it('does not join good steps with a gap between them', () => {
        expect(goodWindows([at(0, true), at(6, true)], (s) => s.good).length).toBe(2);
    });

    it('calls a window of a whole day "all day"', () => {
        const steps = Array.from({ length: 8 }, (_, i) => at(1 + i * 3, true));
        expect(goodWindows(steps, (s) => s.good).map(windowText)).toEqual(['all day']);
    });
});
