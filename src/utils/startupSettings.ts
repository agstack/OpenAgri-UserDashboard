/**
 * Before the app starts it needs the GateKeeper address from its settings (window.env, written by the dashboard's
 * own server into /env-config.js, or VITE_API_URL built in). While that server restarts, for example during a
 * deploy, /env-config.js can fail to load: then there is no address and every request would go to a broken URL.
 * Instead of starting, the page says so and loads itself again after a pause that grows with each try.
 */

type Env = { VITE_API_URL?: string } | undefined;

export type StartupState = 'ready' | 'waiting' | 'misconfigured';

/**
 * ready: an address is known. waiting: the settings file didn't load (try again). misconfigured: it loaded but
 * names no address, which another load won't change.
 */
export const startupState = (env: Env, builtIn: string | undefined): StartupState => {
    if (env?.VITE_API_URL || builtIn) return 'ready';
    return env === undefined ? 'waiting' : 'misconfigured';
};

const TRIES_KEY = 'openagri.startupTries';

/** Seconds before the next try: 5, 10, 20, 40, then every 60. */
export const retryDelaySeconds = (tries: number): number => Math.min(60, 5 * 2 ** Math.max(0, Math.floor(tries)));

type TriesStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Counts this try for the browser tab and returns the pause before the next one. */
export const nextRetry = (storage: TriesStorage): number => {
    const tries = Number(storage.getItem(TRIES_KEY)) || 0;
    storage.setItem(TRIES_KEY, String(tries + 1));
    return retryDelaySeconds(tries);
};

/** Forgets the tries once the app could start. */
export const clearRetries = (storage: TriesStorage): void => storage.removeItem(TRIES_KEY);

/**
 * Shows a short notice in place of the app (plain elements: the app's theme isn't loaded). When waiting, it counts
 * down and reloads the page; "Try now" reloads at once.
 */
export const showStartupNotice = (
    container: HTMLElement,
    state: Exclude<StartupState, 'ready'>,
    seconds: number,
    reload: () => void = () => window.location.reload(),
): void => {
    const box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText =
        'max-width:32rem;margin:20vh auto 0;padding:1.5rem;font-family:system-ui,sans-serif;line-height:1.5;text-align:center';
    const title = document.createElement('p');
    title.style.cssText = 'font-size:1.25rem;font-weight:600;margin:0 0 .5rem';
    const text = document.createElement('p');
    text.style.margin = '0 0 1rem';
    box.append(title, text);
    if (state === 'misconfigured') {
        title.textContent = 'The dashboard is not set up';
        text.textContent =
            'Its settings name no GateKeeper address (VITE_API_URL). Please tell the people who run this installation.';
    } else {
        title.textContent = 'Connecting to OpenAgri';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Try now';
        button.style.cssText = 'font:inherit;padding:.4rem 1rem;cursor:pointer';
        button.addEventListener('click', reload);
        box.append(button);
        let left = seconds;
        const tick = () => {
            text.textContent = `The dashboard couldn't load its settings; the server may be restarting. Trying again in ${left} second${left === 1 ? '' : 's'}.`;
            if (left <= 0) {
                reload();
                return;
            }
            left -= 1;
            window.setTimeout(tick, 1000);
        };
        tick();
    }
    container.replaceChildren(box);
};
