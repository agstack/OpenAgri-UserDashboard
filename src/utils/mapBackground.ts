import TileLayer from 'ol/layer/Tile';
import { readSavedSession } from '@utils/savedSession';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';

/** What is shown under a map's own drawings: the street map (OpenStreetMap) or satellite photos (Mapbox). */
export type MapBackground = 'map' | 'satellite';

// A Mapbox public token looks like pk.<payload>.<signature>. A secret token (sk.…) must never reach
// a browser, so anything else is ignored and the satellite view stays off.
const PUBLIC_TOKEN = /^pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

// The token a platform admin saved under Settings, Installation (from /api/me, kept in the session); null until
// read from the saved session.
let installationToken: string | undefined | null = null;

/** Takes the token from /api/me (or from saving it under Settings, Installation); undefined = none saved there. */
export const setInstallationMapboxToken = (token?: string | null): void => {
    installationToken = token || undefined;
};

const savedInstallationToken = (): string | undefined => {
    if (installationToken === null) installationToken = readSavedSession()?.installation?.mapbox_token || undefined;
    return installationToken;
};

/**
 * The Mapbox access token, when it is a usable public token: the one saved under Settings, Installation, else
 * the runtime settings (env-config.js) or the build. Without one, maps show the street map only, exactly as before.
 */
export const mapboxToken = (): string | undefined => {
    const raw = String(
        savedInstallationToken() || window.env?.VITE_MAPBOX_TOKEN || import.meta.env.VITE_MAPBOX_TOKEN || '',
    ).trim();
    if (!raw) return undefined;
    if (!PUBLIC_TOKEN.test(raw)) {
        console.warn('VITE_MAPBOX_TOKEN is not a Mapbox public token (pk.…), so the satellite view is off.');
        return undefined;
    }
    return raw;
};

const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

// Text attribution Mapbox requires with its satellite style (the logo is shown by MapBackgroundSwitch).
const MAPBOX_ATTRIBUTION = [
    link('https://www.mapbox.com/about/maps/', '© Mapbox'),
    link('https://www.openstreetmap.org/copyright', '© OpenStreetMap'),
    link('https://www.maxar.com/', '© Maxar'),
    link('https://apps.mapbox.com/feedback/', '<strong>Improve this map</strong>'),
];

export interface BackgroundLayers {
    map: TileLayer<OSM>;
    /** Absent when no Mapbox token is set. */
    satellite: TileLayer<XYZ> | null;
}

/** The background layers for a new map, with `shown` visible. Put them first in the map's layers. */
export const createBackgroundLayers = (shown: MapBackground, token: string | undefined): BackgroundLayers => {
    const satellite = token
        ? new TileLayer({
              visible: shown === 'satellite',
              source: new XYZ({
                  // Mapbox's Static Tiles API, which serves its styles as image tiles for libraries such as
                  // OpenLayers. 512-pixel tiles: one request covers what four 256-pixel tiles would, so a
                  // map view costs a handful of requests against the monthly free allowance.
                  url: `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/512/{z}/{x}/{y}?access_token=${encodeURIComponent(token)}`,
                  tileSize: 512,
                  maxZoom: 21,
                  attributions: MAPBOX_ATTRIBUTION,
                  attributionsCollapsible: false,
              }),
          })
        : null;
    const map = new TileLayer({ source: new OSM(), visible: shown === 'map' || !satellite });
    return { map, satellite };
};

/** For the box wrapping a map and its MapBackgroundSwitch: positions the switch and keeps the
 * attribution text clear of the Mapbox logo in the bottom-left corner. */
export const mapWithBackgroundSx = {
    position: 'relative',
    '& .ol-attribution': { maxWidth: 'calc(100% - 112px)' },
} as const;
