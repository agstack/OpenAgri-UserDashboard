/**
 * Settings, Installation (platform admins): keys for outside services, kept by the GateKeeper
 * (api/installation-settings/). The GateKeeper never sends a saved key back, only whether one is saved and its
 * last four characters, so the page can't show it either. The weather service fetches the OpenWeatherMap key
 * from the GateKeeper itself (encrypted there); the Mapbox token reaches every signed-in browser with api/me/,
 * as maps need it.
 */

export interface SavedKey {
    saved: boolean;
    /** The last four characters, or '' for a value too short to hide the rest. */
    ends_with: string;
    /** Saved, but the GateKeeper can no longer read it (its secret key changed): it needs saving again. */
    unreadable?: boolean;
}

export interface InstallationSettingsStatus {
    openweathermap_api_key: SavedKey;
    mapbox_token: SavedKey;
    updated_at: string | null;
    updated_by: string | null;
}

export type InstallationKey = 'openweathermap_api_key' | 'mapbox_token';

export const INSTALLATION_SETTINGS_PATH = 'installation-settings/';

/** The same rules as the GateKeeper's, so most mistakes are caught before sending. */
export const keyProblem = (name: InstallationKey, value: string): string | undefined => {
    const v = value.trim();
    if (!v) return 'Paste the key first.';
    if (name === 'openweathermap_api_key') {
        return /^[A-Za-z0-9]{16,64}$/.test(v)
            ? undefined
            : 'An OpenWeatherMap API key is 16 to 64 letters and digits (usually 32), without spaces.';
    }
    if (v.startsWith('sk.')) return 'This is a secret Mapbox token (sk.…). Use a public one: it starts with pk.';
    return /^pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v)
        ? undefined
        : 'A Mapbox public token starts with pk. and has two more parts separated by dots.';
};

/** How a saved key is shown: dots and its last four characters, never more. */
export const maskedKey = (key: SavedKey): string => (key.ends_with ? `••••••••${key.ends_with}` : '••••••••');
