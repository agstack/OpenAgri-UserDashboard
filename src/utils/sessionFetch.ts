import { getApiUrl } from './apiUrl';
import { refreshSession, SESSION_ENDED_EVENT, SessionTokens } from './tokenRefresh';

type Init = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> };

/**
 * fetch with the session's token: the one rule for an expired sign-in, for every request of the app.
 *
 * On a 401 the session is renewed once, the shared way (one refresh for all requests and tabs, a rotated
 * refresh token kept), and the request is sent again with the new token. The renewed tokens reach the
 * stored session and, through App, the signed-in state. The response comes back as it is when the request
 * carried no token, when GateKeeper refuses the refresh token (the 401 stands: the session is over, and App
 * is told to sign the person out rather than leave a signed-in screen with a dead token) or when the second
 * try fails too. Rejects like fetch when no answer arrives, and with an HttpError when GateKeeper is busy,
 * failing or unreachable during the refresh (the session stays).
 */
export const fetchWithSession = async (
    url: string,
    tokens: SessionTokens | undefined,
    init: Init = {},
): Promise<Response> => {
    const send = (access?: string) =>
        fetch(url, {
            ...init,
            headers: access ? { ...init.headers, Authorization: `Bearer ${access}` } : init.headers,
        });
    const response = await send(tokens?.access);
    if (response.status !== 401 || !tokens?.access) return response;
    const renewed = await refreshSession(getApiUrl(), tokens);
    if (!renewed) {
        if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
        return response;
    }
    return send(renewed.access);
};
