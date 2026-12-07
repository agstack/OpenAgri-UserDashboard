/**
 * Where to go after signing in, taken from the address bar (`?callbackURL=`), limited to
 * this app's own pages. Anything else (another site, "//host", "/\host", "javascript:", …)
 * falls back to the start page, so a crafted sign-in link cannot send people elsewhere.
 */
export const safeRedirectPath = (value: string | null | undefined, fallback = '/'): string => {
    if (!value) return fallback;
    const path = value.trim();
    // One leading slash, then not a second slash or backslash (which browsers treat as "//").
    if (!/^\/(?![/\\])/.test(path)) return fallback;
    // No backslashes or control characters anywhere.
    if (path.includes('\\') || [...path].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127))
        return fallback;
    return path;
};
