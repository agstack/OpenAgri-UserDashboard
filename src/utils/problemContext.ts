/**
 * What "Report a problem" adds by itself: the page the person was on, the last error message the app showed, and
 * the app's build. Nothing about the person or the farm is kept here.
 */

const PAGE_KEY = 'openagri.reportProblem.lastPage';

let lastErrorMessage: string | undefined;

/** Remembers the page the person is on (called on every page change, except the report page itself). */
export const rememberPage = (path: string): void => {
    try {
        sessionStorage.setItem(PAGE_KEY, path);
    } catch {
        // Storage can be switched off; the report then says the page is not known.
    }
};

export const lastPage = (): string => {
    try {
        return sessionStorage.getItem(PAGE_KEY) ?? '';
    } catch {
        return '';
    }
};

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
