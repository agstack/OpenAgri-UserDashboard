import { describe, expect, it } from 'vitest';
import { clearRetries, nextRetry, retryDelaySeconds, startupState } from './startupSettings';

const memoryStorage = () => {
    const data = new Map<string, string>();
    return {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
    };
};

describe('startupState', () => {
    it('is ready with an address from the settings file or built in', () => {
        expect(startupState({ VITE_API_URL: 'https://gk.example.org/api/' }, undefined)).toBe('ready');
        expect(startupState({ VITE_API_URL: '/api/' }, undefined)).toBe('ready');
        expect(startupState(undefined, 'https://gk.example.org/api/')).toBe('ready');
        expect(startupState({ VITE_API_URL: '' }, 'https://gk.example.org/api/')).toBe('ready');
    });

    it('waits when the settings file did not load (a restart)', () => {
        expect(startupState(undefined, undefined)).toBe('waiting');
        expect(startupState(undefined, '')).toBe('waiting');
    });

    it('reports a settings file without an address instead of retrying', () => {
        expect(startupState({ VITE_API_URL: '' }, undefined)).toBe('misconfigured');
        expect(startupState({}, '')).toBe('misconfigured');
    });
});

describe('retry pauses', () => {
    it('grow from 5 seconds and stop at a minute', () => {
        expect([0, 1, 2, 3, 4, 5, 20].map(retryDelaySeconds)).toEqual([5, 10, 20, 40, 60, 60, 60]);
        expect(retryDelaySeconds(-1)).toBe(5);
    });

    it('are counted per tab and forgotten once the app starts', () => {
        const storage = memoryStorage();
        expect([nextRetry(storage), nextRetry(storage), nextRetry(storage)]).toEqual([5, 10, 20]);
        clearRetries(storage);
        expect(nextRetry(storage)).toBe(5);
    });

    it('treat an unreadable count as the first try', () => {
        const storage = memoryStorage();
        storage.setItem('openagri.startupTries', 'not a number');
        expect(nextRetry(storage)).toBe(5);
    });
});
