import { useSession } from "@contexts/SessionContext";
import { HttpError, SESSION_EXPIRED_MESSAGE, messageForStatus, messageFromErrorBody } from "@utils/httpError";
import { refreshSession } from "@utils/tokenRefresh";
import { useState } from "react";

interface FetchOptions {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";
    headers?: Record<string, string>;
    body?: any;
    responseType?: 'json' | 'blob';
    url?: string;
    noCache?: boolean;
}

const useFetch = <FetchResponse = any>(
    url: string,
    { method = 'GET', headers = {}, body = null, responseType = 'json' }: FetchOptions = {}
) => {
    const [response, setResponse] = useState<FetchResponse | undefined>();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const { session, setSession } = useSession();
    const apiUrl = window.env?.VITE_API_URL ? window.env?.VITE_API_URL : import.meta.env.VITE_API_URL;

    const fetchData = async (dynamicOptions: Partial<FetchOptions> = {}) => {
        setLoading(true);
        setResponse(undefined);
        setError(null);

        const currentOptions = { method, headers, body, responseType, ...dynamicOptions };

        try {
            const getFetchOptions = (token: string | undefined) => {
                let finalBody: BodyInit | null = null;

                if (currentOptions.body && currentOptions.method !== "GET" && currentOptions.method !== "DELETE") {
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
                    finalHeaders["Content-Type"] = "application/json";
                }

                if (token) {
                    finalHeaders["Authorization"] = `Bearer ${token}`;
                }

                const opts: RequestInit = {
                    method: currentOptions.method,
                    headers: finalHeaders,
                    body: finalBody,
                };
                if (currentOptions.noCache) opts.cache = 'no-store';
                return opts;
            };

            const initialToken = session?.user?.token;
            let fetchOptions = getFetchOptions(initialToken);
            const send = async (options: RequestInit) => {
                try {
                    return await fetch(apiUrl + (currentOptions.url ?? url), options);
                } catch {
                    // fetch only rejects when no response arrived (offline, DNS, CORS, server down).
                    throw new HttpError(messageForStatus(0), 0);
                }
            };
            let response = await send(fetchOptions);

            // Only a request that carried a token can have an expired session. Without one
            // (e.g. sign-in with a wrong password) the server's own message is shown below.
            if (response.status === 401 && initialToken) {
                // One shared refresh for all requests and tabs; keeps a rotated refresh token.
                const tokens = await refreshSession(apiUrl, { access: initialToken, refresh: session?.user?.refresh_token });
                if (!tokens) {
                    throw new HttpError(SESSION_EXPIRED_MESSAGE, 401);
                }

                setSession(prevSession => prevSession
                    ? { ...prevSession, user: { ...prevSession.user, token: tokens.access, refresh_token: tokens.refresh } }
                    : null);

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
                const message = response.status === 401 && initialToken
                    ? SESSION_EXPIRED_MESSAGE
                    : serverMessage ?? messageForStatus(response.status);
                throw new HttpError(message, response.status);
            }
            if (response.status === 202) {
                setResponse('202' as FetchResponse);

            } else if (response.status === 204) {
                setResponse(true as FetchResponse);
            }
            else if (currentOptions.responseType === 'blob') {
                const blobResult = await response.blob();
                setResponse(blobResult as FetchResponse);
            } else {
                const jsonResult: FetchResponse = await response.json();
                setResponse(jsonResult);
            }
            setError(null);
        } catch (err) {
            setResponse(undefined);
            setError(err as Error);
        } finally {
            setLoading(false);
        }
    };

    return { fetchData, response, loading, error };
};

export default useFetch;