import dayjs, { Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

/**
 * Forecast timestamps from the weather service are in UTC (OpenWeatherMap).
 * Parse them as UTC and convert to the viewer's local time, so dates and hours
 * match the clock on the farm. Works with or without a trailing "Z".
 */
export const forecastLocalTime = (timestamp: string): Dayjs => dayjs.utc(timestamp).local();

/** Local calendar date ("YYYY-MM-DD") and time ("HH:mm") used to group forecast rows. */
export const forecastDateAndTime = (timestamp: string): { date: string; time: string } => {
    const local = forecastLocalTime(timestamp);
    return { date: local.format('YYYY-MM-DD'), time: local.format('HH:mm') };
};

/**
 * The forecast and drone-flight endpoints return wind speed in m/s
 * (OpenWeatherMap with units=metric); the dashboard shows km/h.
 * The spray endpoint already converts, so don't use this there.
 */
export const windMsToKmh = (metresPerSecond?: number): string =>
    metresPerSecond === undefined || metresPerSecond === null || Number.isNaN(Number(metresPerSecond))
        ? '–'
        : Math.round(Number(metresPerSecond) * 3.6).toString();
