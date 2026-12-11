import { describe, expect, it } from 'vitest';
import {
    changesUrl,
    ComponentVersion,
    InstallationVersions,
    listOfNames,
    shortCommit,
    updateNotice,
    versionsRequest,
} from './versions';

const part = (over: Partial<ComponentVersion>): ComponentVersion => ({
    key: 'weather',
    name: 'Weather',
    repository: 'https://github.com/openagri-eu/OpenAgri-WeatherService',
    running: 'a'.repeat(40),
    latest: 'b'.repeat(40),
    latest_date: null,
    state: 'up_to_date',
    commits_behind: 0,
    reason: '',
    ...over,
});

const versions = (components: ComponentVersion[]): InstallationVersions => ({
    check_enabled: true,
    source: 'openagri-eu',
    update_available: components.some((c) => c.state === 'update_available'),
    components,
});

describe('versionsRequest', () => {
    it("sends this app's own commit", () => {
        expect(versionsRequest('abc1234')).toBe('installation-versions/?dashboard=abc1234');
        expect(versionsRequest('')).toBe('installation-versions/');
    });
});

describe('updateNotice', () => {
    it('is there only when something newer is available', () => {
        expect(updateNotice(versions([part({}), part({ key: 'pdm', state: 'unknown' })]))).toBeUndefined();
    });

    it('names the parts and the commands to run on the server', () => {
        const notice = updateNotice(
            versions([
                part({ state: 'update_available', commits_behind: 3 }),
                part({ key: 'reporting', name: 'Reporting', state: 'update_available', latest: 'c'.repeat(40) }),
                part({ key: 'gatekeeper', name: 'GateKeeper' }),
            ]),
        )!;
        expect(notice.title).toBe('Newer versions are available');
        expect(notice.text).toContain('Weather and Reporting.');
        expect(notice.text).toContain('git pull, then python3 openagri.py update');
        expect(notice.id).toBe('updates:weather@bbbbbbb,reporting@ccccccc');
    });

    it('comes back after a dismissal when something newer still appears', () => {
        const first = updateNotice(versions([part({ state: 'update_available' })]))!;
        const later = updateNotice(versions([part({ state: 'update_available', latest: 'd'.repeat(40) })]))!;
        expect(first.title).toBe('A newer version is available');
        expect(later.id).not.toBe(first.id);
    });
});

describe('helpers', () => {
    it('links the changes and shortens commits', () => {
        expect(changesUrl(part({}))).toBe(
            `https://github.com/openagri-eu/OpenAgri-WeatherService/compare/${'a'.repeat(40)}...${'b'.repeat(40)}`,
        );
        expect(changesUrl(part({ running: '' }))).toBe('https://github.com/openagri-eu/OpenAgri-WeatherService');
        expect(shortCommit('0123456789')).toBe('0123456');
        expect(shortCommit(null)).toBe('');
    });

    it('lists names in plain words', () => {
        expect(listOfNames(['Weather'])).toBe('Weather');
        expect(listOfNames(['Weather', 'Irrigation', 'Reporting'])).toBe('Weather, Irrigation and Reporting');
    });
});
