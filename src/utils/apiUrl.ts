/**
 * The GateKeeper address every request goes to: the one set when the container starts (window.env, from the
 * nginx template), else the one built in (VITE_API_URL). An empty value counts as not set.
 */
export const getApiUrl = (): string =>
    window.env?.VITE_API_URL ? window.env.VITE_API_URL : import.meta.env.VITE_API_URL;
