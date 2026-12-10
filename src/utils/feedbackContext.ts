/**
 * What "Feedback" adds by itself: the page the person was on, the last error message the app showed, and the app's
 * build. Kept in memory only, so reloading the Feedback page doesn't show a page from before. Nothing about the
 * person or the farm is kept here.
 */

let lastPagePath = '';
let lastErrorMessage: string | undefined;

/** Remembers the page the person is on (called on every page change, except the Feedback page itself). */
export const rememberPage = (path: string): void => {
    lastPagePath = path;
};

export const lastPage = (): string => lastPagePath;

/** Remembers the last error message the app showed (called by the message area). */
export const rememberError = (message: string): void => {
    lastErrorMessage = message;
};

export const lastError = (): string | undefined => lastErrorMessage;

/** The app's build: the name of its main script file, which changes with every new version. */
export const appBuild = (): string => {
    const script = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]');
    return script?.src.split('/').pop() ?? 'development';
};
