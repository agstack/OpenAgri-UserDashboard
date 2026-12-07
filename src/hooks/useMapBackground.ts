import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BaseLayer from 'ol/layer/Base';

import { BackgroundLayers, createBackgroundLayers, MapBackground, mapboxToken } from '@utils/mapBackground';
import { allowSatellite, satelliteAllowed } from '@utils/satelliteConsent';

// After this many satellite tiles fail in a row (no network, a wrong token, or the monthly
// allowance used up), the map goes back to the street map and says why.
const FAILURES_BEFORE_FALLBACK = 4;

const readSaved = (key: string): MapBackground | null => {
    try {
        const saved = localStorage.getItem(key);
        return saved === 'map' || saved === 'satellite' ? saved : null;
    } catch {
        return null;
    }
};

/**
 * The street map / satellite choice for one kind of map. `name` keeps the choice per kind
 * (e.g. 'draw', 'overview'); `preferred` is shown until the person picks one, except that satellite is never
 * shown before the person has chosen satellite pictures (Mapbox sees their internet address; see satelliteConsent).
 * Call `createLayers` once when building the OpenLayers map and put its layers first.
 */
const useMapBackground = (name: string, preferred: MapBackground) => {
    const token = useMemo(() => mapboxToken(), []);
    const storageKey = `oa:map-background:${name}`;
    const [shown, setShown] = useState<MapBackground>(() => {
        if (!token) return 'map';
        const saved = readSaved(storageKey);
        if (saved) return saved;
        return preferred === 'satellite' && !satelliteAllowed() ? 'map' : preferred;
    });
    const [notice, setNotice] = useState<string | null>(null);

    const layersRef = useRef<BackgroundLayers | null>(null);
    const shownRef = useRef(shown);
    shownRef.current = shown;
    const failuresRef = useRef(0);

    const createLayers = useCallback((): BaseLayer[] => {
        const layers = createBackgroundLayers(shownRef.current, token);
        layersRef.current = layers;
        const source = layers.satellite?.getSource();
        source?.on('tileloadend', () => {
            failuresRef.current = 0;
        });
        source?.on('tileloaderror', () => {
            failuresRef.current += 1;
            if (failuresRef.current >= FAILURES_BEFORE_FALLBACK && shownRef.current === 'satellite') {
                failuresRef.current = 0;
                setShown('map');
                setNotice(
                    "Satellite photos couldn't be loaded, so the street map is shown. Try Satellite again later.",
                );
            }
        });
        return layers.satellite ? [layers.map, layers.satellite] : [layers.map];
    }, [token]);

    useEffect(() => {
        const layers = layersRef.current;
        if (!layers) return;
        layers.satellite?.setVisible(shown === 'satellite');
        layers.map.setVisible(shown === 'map' || !layers.satellite);
    }, [shown]);

    const choose = useCallback(
        (next: MapBackground) => {
            failuresRef.current = 0;
            setNotice(null);
            if (next === 'satellite') allowSatellite();
            setShown(next);
            try {
                localStorage.setItem(storageKey, next);
            } catch {
                // Storage unavailable (e.g. private browsing): the choice just isn't remembered.
            }
        },
        [storageKey],
    );

    return { available: Boolean(token), shown, choose, notice, dismissNotice: () => setNotice(null), createLayers };
};

export default useMapBackground;
