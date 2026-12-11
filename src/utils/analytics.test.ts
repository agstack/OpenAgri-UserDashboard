import { describe, expect, it } from 'vitest';
import {
    ANALYTICS_ENABLED,
    analyticsCookieNames,
    analyticsLocation,
    CHOICE_DAYS,
    choiceRecord,
    measurementId,
    parseChoice,
    referrerOrigin,
} from './analytics';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 11, 12, 0, 0);

describe('measurementId', () => {
    it('accepts a Google Analytics 4 measurement ID', () => {
        expect(measurementId('G-AB12CD34EF')).toBe('G-AB12CD34EF');
        expect(measurementId('  g-ab12cd34ef ')).toBe('G-AB12CD34EF');
    });

    it('turns analytics off for anything else', () => {
        for (const value of [
            undefined,
            null,
            '',
            'false',
            'GTM-ABCD123',
            'UA-12345-1',
            'G-',
            'G-ABC',
            'G-ABCDEF"};alert(1)//',
            'G-ABCDEF&x=1',
            'G-ABCDEFGHIJKLMNOPQRSTU',
        ]) {
            expect(measurementId(value)).toBe('');
        }
    });

    it('is off in tests, where no installation sets it', () => {
        expect(ANALYTICS_ENABLED).toBe(false);
    });
});

describe('parseChoice', () => {
    it('reads a stored accept or reject', () => {
        expect(parseChoice(choiceRecord('yes', NOW), NOW)).toBe('yes');
        expect(parseChoice(choiceRecord('no', NOW - DAY), NOW)).toBe('no');
    });

    it('asks again after 6 months', () => {
        expect(parseChoice(choiceRecord('yes', NOW - (CHOICE_DAYS - 1) * DAY), NOW)).toBe('yes');
        expect(parseChoice(choiceRecord('yes', NOW - (CHOICE_DAYS + 1) * DAY), NOW)).toBeUndefined();
        expect(parseChoice(choiceRecord('no', NOW - (CHOICE_DAYS + 1) * DAY), NOW)).toBeUndefined();
    });

    it('ignores anything else as no answer yet', () => {
        for (const stored of [
            null,
            '',
            'yes',
            '{',
            '{"choice":"maybe","at":1}',
            '{"choice":"yes"}',
            '{"choice":"yes","at":"1"}',
            choiceRecord('yes', NOW + DAY), // from the future: a wrong clock
        ]) {
            expect(parseChoice(stored, NOW)).toBeUndefined();
        }
    });
});

describe('analyticsLocation', () => {
    const origin = 'https://fmis.horizon-openagri.eu';

    it('sends the page without record IDs, query or fragment', () => {
        expect(analyticsLocation(origin, '/farm-locations/farm-parcel/3f1c2a9e-5b7d-4e1a-9c3b-1d2e3f4a5b6c')).toBe(
            'https://fmis.horizon-openagri.eu/farm-locations/farm-parcel/:id',
        );
        expect(analyticsLocation(origin, '/farm-animals/42')).toBe('https://fmis.horizon-openagri.eu/farm-animals/:id');
        expect(analyticsLocation(origin, '/risk-forecast?parcel=abc#top')).toBe(
            'https://fmis.horizon-openagri.eu/risk-forecast',
        );
        expect(analyticsLocation(origin, '/sign-in?callbackURL=%2Ffarm-animals%2F42')).toBe(
            'https://fmis.horizon-openagri.eu/sign-in',
        );
        expect(analyticsLocation(origin, '/')).toBe('https://fmis.horizon-openagri.eu/');
    });
});

describe('referrerOrigin', () => {
    it('keeps only the referring site', () => {
        expect(referrerOrigin('https://horizon-openagri.eu/news/fmis?utm=x')).toBe('https://horizon-openagri.eu');
        expect(referrerOrigin('https://gk.fmis.horizon-openagri.eu/login/?next=/secret')).toBe(
            'https://gk.fmis.horizon-openagri.eu',
        );
        expect(referrerOrigin('')).toBe('');
        expect(referrerOrigin('not a url')).toBe('');
    });
});

describe('analyticsCookieNames', () => {
    it("finds only Google Analytics' cookies", () => {
        expect(analyticsCookieNames('_ga=GA1.1.1.2; theme=dark; _ga_AB12CD34EF=GS1.1; _gat=1; x_ga=1')).toEqual([
            '_ga',
            '_ga_AB12CD34EF',
        ]);
        expect(analyticsCookieNames('')).toEqual([]);
    });
});
