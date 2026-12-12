import { Dayjs } from 'dayjs';

/**
 * How long something lasts, to the minute: "45 min", "3 h", "2 h 30 min", "1 day 4 h".
 * Undefined unless both ends are valid and the end comes after the start.
 */
export const durationText = (start?: Dayjs | null, end?: Dayjs | null): string | undefined => {
    if (!start?.isValid() || !end?.isValid()) return undefined;
    const minutes = Math.round(end.diff(start, 'second') / 60);
    if (minutes <= 0) return undefined;
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const rest = minutes % 60;
    return [days && `${days} ${days === 1 ? 'day' : 'days'}`, hours && `${hours} h`, rest && `${rest} min`]
        .filter(Boolean)
        .join(' ');
};
