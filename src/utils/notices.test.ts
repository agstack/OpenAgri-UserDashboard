import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Outside a component, React's external-store hook simply reads the store's current snapshot.
vi.mock('react', async (original) => ({
    ...(await original<typeof import('react')>()),
    useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}));

const memoryStorage = () => {
    const data = new Map<string, string>();
    return {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
            data.set(key, value);
        },
        removeItem: (key: string) => {
            data.delete(key);
        },
    };
};

// The notices live in the module, so each test loads a fresh copy of it.
const load = async () => {
    vi.resetModules();
    return import('./notices');
};

beforeEach(() => {
    vi.stubGlobal('sessionStorage', memoryStorage());
    vi.stubGlobal('navigator', { onLine: true });
});

afterEach(() => vi.unstubAllGlobals());

describe('serviceOfUrl', () => {
    it('finds the service in a proxy address, else GateKeeper', async () => {
        const { serviceOfUrl } = await load();
        expect(serviceOfUrl('proxy/farmcalendar/api/v1/Farm/')).toBe('farmcalendar');
        expect(serviceOfUrl('https://gk.example/api/proxy/weather_data/api/x/')).toBe('weather_data');
        expect(serviceOfUrl('api/me/')).toBe('gatekeeper');
    });
});

describe('the notices store', () => {
    it('keeps one notice per id: newest first, unread again only when its words change', async () => {
        const n = await load();
        n.publishNotice({ id: 'a', kind: 'info', title: 'A', at: 1 });
        n.publishNotice({ id: 'b', kind: 'info', title: 'B', at: 2 });
        n.markAllRead();
        n.publishNotice({ id: 'a', kind: 'info', title: 'A', at: 3 });
        n.publishNotice({ id: 'b', kind: 'info', title: 'B, changed', at: 4 });
        expect(n.useNotices().map((x) => [x.id, x.title, x.read, x.at])).toEqual([
            ['b', 'B, changed', false, 4],
            ['a', 'A', true, 3],
        ]);
    });

    it('reports a service problem once per service, and removes it when the service answers', async () => {
        const n = await load();
        n.reportServiceProblem('proxy/pdm/api/v1/disease/', 502);
        n.reportServiceProblem('proxy/pdm/api/v1/crop/', 503, 'Database down');
        expect(n.useNotices()).toHaveLength(1);
        expect(n.useNotices()[0]).toMatchObject({
            id: 'problem:pdm',
            kind: 'problem',
            title: "Pest and disease service isn't available",
            text: "Pest risk and degree days aren't available right now.",
            detail: 'Database down',
        });
        n.reportServiceOk('proxy/pdm/api/v1/disease/');
        expect(n.useNotices()).toEqual([]);
    });

    it('says the server could not be reached, unless the browser is offline anyway', async () => {
        const n = await load();
        n.reportServiceProblem('api/me/', 0);
        expect(n.useNotices()[0]).toMatchObject({
            id: 'problem:gatekeeper',
            title: "GateKeeper isn't available",
            detail: 'No answer from the server.',
        });
        vi.stubGlobal('navigator', { onLine: false });
        n.reportServiceProblem('proxy/irrigation/api/v1/x/', 0);
        expect(n.useNotices().map((x) => x.id)).toEqual(['problem:gatekeeper']);
    });

    it('keeps a dismissed hint away for the session, but lets a problem come back', async () => {
        const n = await load();
        n.publishSetupHint('mapbox', 'Satellite view is off', 'Set VITE_MAPBOX_TOKEN.');
        n.dismissNotice('hint:mapbox');
        n.publishSetupHint('mapbox', 'Satellite view is off', 'Set VITE_MAPBOX_TOKEN.');
        expect(n.useNotices()).toEqual([]);
        n.reportServiceProblem('proxy/pdm/x/', 500);
        n.dismissNotice('problem:pdm');
        expect(n.useNotices()).toEqual([]);
        n.reportServiceProblem('proxy/pdm/x/', 500);
        expect(n.useNotices().map((x) => x.id)).toEqual(['problem:pdm']);
    });

    it('lets a dismissed notice come back once its matter ended and started again', async () => {
        const n = await load();
        n.publishNotice({ id: 'update', kind: 'update', title: 'New version' });
        n.dismissNotice('update');
        n.removeNotice('update');
        n.publishNotice({ id: 'update', kind: 'update', title: 'New version' });
        expect(n.useNotices().map((x) => x.id)).toEqual(['update']);
    });

    it('remembers dismissed notices across page loads, but never dismissed problems', async () => {
        sessionStorage.setItem('oa:notices-dismissed', JSON.stringify(['hint:old', 'problem:pdm']));
        const n = await load();
        n.publishNotice({ id: 'hint:old', kind: 'hint', title: 'Old' });
        n.reportServiceProblem('proxy/pdm/x/', 500);
        expect(n.useNotices().map((x) => x.id)).toEqual(['problem:pdm']);
    });
});
