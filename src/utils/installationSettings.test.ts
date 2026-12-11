import { describe, expect, it } from 'vitest';
import { keyProblem, maskedKey } from './installationSettings';

describe('keyProblem', () => {
    it('accepts an OpenWeatherMap key', () => {
        expect(keyProblem('openweathermap_api_key', 'NotARealKeyOnlyForTheseTests0001')).toBeUndefined();
        expect(keyProblem('openweathermap_api_key', '  NotARealKeyOnlyForTheseTests0001 \n')).toBeUndefined();
    });

    it('refuses what is not one', () => {
        for (const value of ['', '   ', 'short', 'NotARealKey OnlyForTheseTests0001', 'pk.abc.def', 'x'.repeat(65)]) {
            expect(keyProblem('openweathermap_api_key', value)).toBeTruthy();
        }
    });

    it('accepts only a Mapbox public token', () => {
        expect(keyProblem('mapbox_token', 'pk.eyJ1IjoidGVzdCJ9.abc_DEF-123')).toBeUndefined();
        expect(keyProblem('mapbox_token', 'sk.eyJ1IjoidGVzdCJ9.abc')).toMatch(/secret/);
        expect(keyProblem('mapbox_token', 'pk.onlyonepart')).toBeTruthy();
        expect(keyProblem('mapbox_token', 'NotARealKeyOnlyForTheseTests0001')).toBeTruthy();
    });
});

describe('maskedKey', () => {
    it('shows only the last four characters', () => {
        expect(maskedKey({ saved: true, ends_with: '1a2b' })).toBe('••••••••1a2b');
        expect(maskedKey({ saved: true, ends_with: '' })).toBe('••••••••');
    });
});
