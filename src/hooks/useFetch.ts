import { useSession } from '@contexts/SessionContext';
import {
    HttpError,
    SESSION_EXPIRED_MESSAGE,
    messageForFailure,
    messageForStatus,
    messageFromErrorBody,
} from '@utils/httpError';
import { refreshSession } from '@utils/tokenRefresh';
import { reportServiceOk, reportServiceProblem } from '@utils/notices';
import { useRef, useState } from 'react';
import { getApiUrl } from '@utils/apiUrl';

interface FetchOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS';
    headers?: Record<string, string>;
    body?: any;
    responseType?: 'json' | 'blob';
    url?: string;
    noCache?: boolean;
    /**
     * Send without the session's token and never renew the session, e.g. for sign-in: there a 401
     * means wrong credentials, and a token left from an earlier visit must not turn it into
     * "Your session has expired".
     */
    noAuth?: boolean;
}

const useFetch = <FetchResponse = any>(
    url: string,
    { method = 'GET', headers = {}, body = null, responseType = 'json', noAuth = false }: FetchOptions = {},
) => {
    const [response, setResponse] = useState<FetchResponse | undefined>();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const { session, setSession } = useSession();
    const apiUrl = getApiUrl();
    // Each call gets a number; only the latest call may change the state. Without it a slow answer for the
    // parcel chosen before overwrote the answer for the parcel on screen.
    const latestCall = useRef(0);

    const fetchData = async (dynamicOptions: Partial<FetchOptions> = {}) => {
        const thisCall = ++latestCall.current;
        const isLatest = () => thisCall === latestCall.current;
        setLoading(true);
        setResponse(undefined);
        setError(null);

        const currentOptions = { method, headers, body, responseType, noAuth, ...dynamicOptions };

        try {
            const getFetchOptions = (token: string | undefined) => {
                let finalBody: BodyInit | null = null;

                if (currentOptions.body && currentOptions.method !== 'GET' && currentOptions.method !== 'DELETE') {
                    if (currentOptions.body instanceof FormData) {
                        finalBody = currentOptions.body;
                    } else if (currentOptions.body instanceof URLSearchParams) {
                        finalBody = currentOptions.body.toString();
                    } else {
                        finalBody = JSON.stringify(currentOptions.body);
                    }
                }

                const finalHeaders: Record<string, string> = { ...currentOptions.headers };

                if (currentOptions.responseType === 'json' && !(currentOptions.body instanceof FormData)) {
                    finalHeaders['Content-Type'] = 'application/json';
                }

                if (token) {
                    finalHeaders['Authorization'] = `Bearer ${token}`;
                }

                const opts: RequestInit = {
                    method: currentOptions.method,
                    headers: finalHeaders,
                    body: finalBody,
                };
                if (currentOptions.noCache) opts.cache = 'no-store';
                return opts;
            };

            const initialToken = currentOptions.noAuth ? undefined : session?.user?.token;
            let fetchOptions = getFetchOptions(initialToken);
            const send = async (options: RequestInit) => {
                try {
                    return await fetch(apiUrl + (currentOptions.url ?? url), options);
                } catch {
                    // fetch only rejects when no response arrived (offline, DNS, CORS, server down).
                    reportServiceProblem(currentOptions.url ?? url, 0);
                    throw new HttpError(messageForStatus(0), 0);
                }
            };
            let response = await send(fetchOptions);

            // Only a request that carried a token can have an expired session. Without one
            // (e.g. sign-in with a wrong password) the server's own message is shown below.
            if (response.status === 401 && initialToken) {
                // One shared refresh for all requests and tabs; keeps a rotated refresh token.
                // A busy or failing GateKeeper rejects with an HttpError (429, 5xx, 0): the session stays.
                const tokens = await refreshSession(apiUrl, {
                    access: initialToken,
                    refresh: session?.user?.refresh_token,
                });
                if (!tokens) {
                    throw new HttpError(SESSION_EXPIRED_MESSAGE, 401);
                }

                setSession((prevSession) =>
                    prevSession
                        ? {
                              ...prevSession,
                              user: { ...prevSession.user, token: tokens.access, refresh_token: tokens.refresh },
                          }
                        : null,
                );

                fetchOptions = getFetchOptions(tokens.access);
                response = await send(fetchOptions);
            }

            if (!response.ok) {
                // Read the body once as text: error bodies may be JSON, plain text or an HTML error page.
                const rawBody = await response.text().catch(() => '');
                let parsedBody: unknown = undefined;
                try {
                    parsedBody = rawBody ? JSON.parse(rawBody) : undefined;
                } catch {
                    parsedBody = undefined; // HTML or other non-JSON body: don't show it to the user.
                }
                const serverMessage = messageFromErrorBody(parsedBody);
                // A 401 that still fails after a token refresh means the session is gone.
                const message =
                    response.status === 401 && initialToken
                        ? SESSION_EXPIRED_MESSAGE
                        : messageForFailure(response.status, serverMessage, response);
                // A server error is the service's problem, not this request's: it goes into the notices.
                if (response.status >= 500)
                    reportServiceProblem(currentOptions.url ?? url, response.status, serverMessage);
                throw new HttpError(message, response.status);
            }
            reportServiceOk(currentOptions.url ?? url);
            let result: FetchResponse;
            if (response.status === 202) {
                result = '202' as FetchResponse;
            } else if (response.status === 204) {
                result = true as FetchResponse;
            } else if (currentOptions.responseType === 'blob') {
                result = (await response.blob()) as FetchResponse;
            } else {
                result = (await response.json()) as FetchResponse;
            }
            if (!isLatest()) return;
            setResponse(result);
            setError(null);
        } catch (err) {
            if (!isLatest()) return;
            setResponse(undefined);
            setError(err as Error);
        } finally {
            if (isLatest()) setLoading(false);
        }
    };

    return { fetchData, response, loading, error };
};

export default useFetch;
