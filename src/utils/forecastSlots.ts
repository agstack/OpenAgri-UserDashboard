import dayjs, { Dayjs } from 'dayjs';
import { WeatherForecastModel } from '@models/WeatherForecast';
import { forecastLocalTime } from './weatherFormat';

/** One three-hour forecast step for a parcel, in local time. */
export interface ForecastSlot {
    time: Dayjs;
    temperature?: number; // °C
    humidity?: number; // %
    windSpeed?: number; // m/s, as the weather service sends it
    windDirection?: number; // degrees the wind comes from
    rainChance?: number; // 0..1
    rainMm?: number; // expected rain in the three hours
}

/** Turns the weather service's one-measurement-per-row list into forecast steps, oldest first. */
export const forecastSlots = (items: WeatherForecastModel[] | undefined): ForecastSlot[] => {
    const byTime = new Map<string, ForecastSlot>();
    for (const item of Array.isArray(items) ? items : []) {
        const slot = byTime.get(item.timestamp) ?? { time: forecastLocalTime(item.timestamp) };
        switch (item.measurement_type) {
            case 'ambient_temperature':
                slot.temperature = item.value;
                break;
            case 'ambient_humidity':
                slot.humidity = item.value;
                break;
            case 'wind_speed':
                slot.windSpeed = item.value;
                break;
            case 'wind_direction':
                slot.windDirection = item.value;
                break;
            case 'precipitation':
                slot.rainChance = item.value;
                break;
            case 'rainfall_3h':
                slot.rainMm = item.value;
                break;
        }
        byTime.set(item.timestamp, slot);
    }
    return [...byTime.values()].sort((a, b) => a.time.valueOf() - b.time.valueOf());
};

/** Groups time-ordered items by local calendar day ("YYYY-MM-DD"), keeping order. */
export const byDay = <T extends { time: Dayjs }>(items: T[]): [string, T[]][] => {
    const days = new Map<string, T[]>();
    for (const item of items) {
        const key = item.time.format('YYYY-MM-DD');
        days.set(key, [...(days.get(key) ?? []), item]);
    }
    return [...days.entries()];
};

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Compass point the wind comes from, e.g. 100° → "E". */
export const compassPoint = (degrees?: number): string | undefined =>
    degrees === undefined || Number.isNaN(degrees)
        ? undefined
        : COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];

/** "today", "tomorrow" or the weekday, for plain sentences. */
export const dayWord = (time: Dayjs): string => {
    if (time.isSame(dayjs(), 'day')) return 'today';
    if (time.isSame(dayjs().add(1, 'day'), 'day')) return 'tomorrow';
    return time.format('dddd');
};

export interface TimeWindow {
    start: Dayjs;
    end: Dayjs;
}

/**
 * Joins consecutive good steps (of `stepHours` each) into windows.
 * Used for spraying and drone flights, where the services rate each three-hour step.
 */
export const goodWindows = <T extends { time: Dayjs }>(
    steps: T[],
    isGood: (step: T) => boolean,
    stepHours = 3,
): TimeWindow[] => {
    const windows: TimeWindow[] = [];
    let current: TimeWindow | undefined;
    for (const step of steps) {
        const end = step.time.add(stepHours, 'hour');
        if (isGood(step) && current && !step.time.isAfter(current.end)) {
            current.end = end;
        } else if (isGood(step)) {
            current = { start: step.time, end };
            windows.push(current);
        } else {
            current = undefined;
        }
    }
    return windows;
};

/**
 * A window on a day card: "13:00–19:00", or "all day" when it covers a whole day
 * (eight good three-hour steps run from 01:00 to 01:00, which read as no time at all).
 */
export const windowText = (window: TimeWindow): string =>
    window.end.diff(window.start, 'hour') >= 24
        ? 'all day'
        : `${window.start.format('HH:mm')}–${window.end.format('HH:mm')}`;
