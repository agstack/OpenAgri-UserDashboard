import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const refreshSession = vi.fn();
vi.mock('./tokenRefresh', () => ({
    refreshSession: (...args: unknown[]) => refreshSession(...args),
    SESSION_ENDED_EVENT: 'openagri-session-ended',
}));
vi.mock('./apiUrl', () => ({ getApiUrl: () => 'https://gk.example/api/' }));

import { fetchWithSession } from './sessionFetch';

const answer = (status: number) => new Response(null, { status });
const fetchMock = vi.fn<typeof fetch>();
const sentHeaders = (call: number) => (fetchMock.mock.calls[call][1] as RequestInit).headers as Record<string, string>;

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    refreshSession.mockReset();
});

describe('fetchWithSession', () => {
    it('sends the token and keeps the other headers', async () => {
        fetchMock.mockResolvedValueOnce(answer(200));
        const res = await fetchWithSession(
            'https://gk.example/api/me/',
            { access: 'old' },
            { headers: { Accept: 'application/json' } },
        );
        expect(res.status).toBe(200);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(sentHeaders(0)).toEqual({ Accept: 'application/json', Authorization: 'Bearer old' });
        expect(refreshSession).not.toHaveBeenCalled();
    });

    it('renews the session once on a 401 and sends the request again with the new token', async () => {
        fetchMock.mockResolvedValueOnce(answer(401)).mockResolvedValueOnce(answer(200));
        refreshSession.mockResolvedValueOnce({ access: 'new', refresh: 'r2' });
        const res = await fetchWithSession(
            'https://gk.example/api/me/',
            { access: 'old', refresh: 'r1' },
            { method: 'POST' },
        );
        expect(res.status).toBe(200);
        expect(refreshSession).toHaveBeenCalledWith('https://gk.example/api/', { access: 'old', refresh: 'r1' });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(sentHeaders(1)).toEqual({ Authorization: 'Bearer new' });
        expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('POST');
    });

    it('hands back the 401 when GateKeeper refuses the refresh token, and says the session is over', async () => {
        const dispatchEvent = vi.fn();
        vi.stubGlobal('window', { dispatchEvent });
        fetchMock.mockResolvedValueOnce(answer(401));
        refreshSession.mockResolvedValueOnce(null);
        const res = await fetchWithSession('https://gk.example/api/me/', { access: 'old' });
        expect(res.status).toBe(401);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(dispatchEvent).toHaveBeenCalledTimes(1);
        expect((dispatchEvent.mock.calls[0][0] as Event).type).toBe('openagri-session-ended');
    });

    it('never renews without a token: a 401 at sign-in is a wrong password', async () => {
        fetchMock.mockResolvedValueOnce(answer(401));
        const res = await fetchWithSession('https://gk.example/api/login/', undefined, { method: 'POST' });
        expect(res.status).toBe(401);
        expect(refreshSession).not.toHaveBeenCalled();
        expect(sentHeaders(0)).toBeUndefined();
    });

    it('leaves other failures alone', async () => {
        fetchMock.mockResolvedValueOnce(answer(503));
        const res = await fetchWithSession('https://gk.example/api/me/', { access: 'old' });
        expect(res.status).toBe(503);
        expect(refreshSession).not.toHaveBeenCalled();
    });

    it('passes a failing refresh on, as the callers show its message', async () => {
        fetchMock.mockResolvedValueOnce(answer(401));
        refreshSession.mockRejectedValueOnce(new Error('GateKeeper is busy'));
        await expect(fetchWithSession('https://gk.example/api/me/', { access: 'old' })).rejects.toThrow(
            'GateKeeper is busy',
        );
    });
});
