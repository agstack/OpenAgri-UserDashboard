import { useEffect, useRef } from 'react';
import { Alert, alpha, Box, Theme, useTheme } from '@mui/material';
import 'ol/ol.css';
import Map from 'ol/Map';
import View from 'ol/View';
import Feature, { FeatureLike } from 'ol/Feature';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import WKT from 'ol/format/WKT';
import Point from 'ol/geom/Point';
import { fromLonLat } from 'ol/proj';
import { getCenter, getHeight, getWidth } from 'ol/extent';
import { Circle, Fill, Stroke, Style, Text } from 'ol/style';

import MapBackgroundSwitch from '@components/shared/MapBackground/MapBackgroundSwitch';
import { mapWithBackgroundSx } from '@utils/mapBackground';
import useMapBackground from '@hooks/useMapBackground';

export interface MapParcel {
    id: string;
    name: string;
    /** Boundary as WKT (EPSG:4326, "lon lat"), if drawn. */
    wkt?: string | null;
    lat?: number | null;
    long?: number | null;
}

interface ParcelsMapProps {
    parcels: MapParcel[];
    /** The parcel chosen in the header, drawn stronger. */
    selectedId?: string;
    onOpen?: (id: string) => void;
    height?: number | { xs: number; sm: number };
}

const wktFormat = new WKT();
// On satellite photos the boundaries are yellow with a dark edge, as blue disappears on fields.
const PHOTO_LINE = '#FFE14D';
// Labels appear once zoomed in enough for them not to pile up.
const LABEL_MAX_RESOLUTION = 40;

// A boundary smaller than this on screen is drawn as a dot, so far-apart parcels stay visible.
const MIN_SHAPE_PX = 8;

const styleFor = (theme: Theme, feature: FeatureLike, resolution: number, selectedId?: string, onPhoto = false) => {
    const { primary, text: textColor, common } = theme.palette;
    const selected = feature.get('parcelId') === selectedId;
    const geometry = feature.getGeometry();
    const extent = geometry?.getExtent();
    const tooSmall =
        extent &&
        geometry?.getType() !== 'Point' &&
        Math.max(getWidth(extent), getHeight(extent)) / resolution < MIN_SHAPE_PX;
    const isPoint = geometry?.getType() === 'Point' || Boolean(tooSmall);
    const text =
        resolution < LABEL_MAX_RESOLUTION || selected
            ? new Text({
                  text: feature.get('name') ?? '',
                  font: `600 12px ${theme.typography.fontFamily}`,
                  fill: new Fill({ color: textColor.primary }),
                  stroke: new Stroke({ color: common.white, width: 3 }),
                  offsetY: isPoint ? -14 : 0,
                  overflow: true,
              })
            : undefined;
    if (isPoint) {
        return new Style({
            geometry: tooSmall && extent ? new Point(getCenter(extent)) : undefined,
            image: new Circle({
                radius: selected ? 8 : 6,
                fill: new Fill({ color: selected ? primary.dark : primary.main }),
                stroke: new Stroke({ color: common.white, width: 2 }),
            }),
            text,
        });
    }
    if (onPhoto) {
        return [
            new Style({ stroke: new Stroke({ color: alpha(common.black, 0.65), width: selected ? 6 : 5 }) }),
            new Style({
                stroke: new Stroke({ color: PHOTO_LINE, width: selected ? 3.5 : 2.5 }),
                fill: new Fill({ color: selected ? 'rgba(255, 225, 77, 0.25)' : 'rgba(255, 225, 77, 0.10)' }),
                text,
            }),
        ];
    }
    return new Style({
        stroke: new Stroke({ color: selected ? primary.dark : primary.main, width: selected ? 3 : 2 }),
        fill: new Fill({ color: selected ? alpha(primary.dark, 0.3) : alpha(primary.main, 0.15) }),
        text,
    });
};

const toFeatures = (parcels: MapParcel[]): Feature[] =>
    parcels.flatMap((p) => {
        if (p.wkt) {
            try {
                const feature = wktFormat.readFeature(p.wkt, {
                    dataProjection: 'EPSG:4326',
                    featureProjection: 'EPSG:3857',
                });
                if (feature) {
                    feature.setProperties({ parcelId: p.id, name: p.name });
                    return [feature];
                }
            } catch {
                // An unreadable boundary falls back to the location point below.
            }
        }
        if (p.lat != null && p.long != null && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.long))) {
            return [
                new Feature({
                    geometry: new Point(fromLonLat([Number(p.long), Number(p.lat)])),
                    parcelId: p.id,
                    name: p.name,
                }),
            ];
        }
        return [];
    });

/** All parcels on one map; click one to open it. The list next to it offers the same, for keyboards and screen readers. */
const ParcelsMap = ({ parcels, selectedId, onOpen, height = { xs: 260, sm: 380 } }: ParcelsMapProps) => {
    const theme = useTheme();
    const targetRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<Map | null>(null);
    const sourceRef = useRef<VectorSource | null>(null);
    const layerRef = useRef<VectorLayer | null>(null);
    const onOpenRef = useRef(onOpen);
    onOpenRef.current = onOpen;
    const background = useMapBackground('overview', 'map');
    const { createLayers } = background;

    useEffect(() => {
        if (!targetRef.current) return;
        const source = new VectorSource();
        const layer = new VectorLayer({ source });
        const map = new Map({
            target: targetRef.current,
            layers: [...createLayers(), layer],
            view: new View({ center: fromLonLat([15, 45]), zoom: 4 }),
        });
        map.on('singleclick', (event) => {
            const feature = map.forEachFeatureAtPixel(event.pixel, (f) => f);
            const id = feature?.get('parcelId');
            if (id) onOpenRef.current?.(id);
        });
        map.on('pointermove', (event) => {
            const target = map.getTargetElement();
            if (target) target.style.cursor = map.hasFeatureAtPixel(event.pixel) ? 'pointer' : '';
        });
        mapRef.current = map;
        sourceRef.current = source;
        layerRef.current = layer;
        return () => {
            map.setTarget(undefined);
            mapRef.current = null;
            sourceRef.current = null;
            layerRef.current = null;
        };
    }, [createLayers]);

    useEffect(() => {
        const onPhoto = background.shown === 'satellite';
        layerRef.current?.setStyle((feature, resolution) => styleFor(theme, feature, resolution, selectedId, onPhoto));
    }, [theme, selectedId, background.shown]);

    useEffect(() => {
        const source = sourceRef.current;
        const map = mapRef.current;
        if (!source || !map) return;
        source.clear();
        source.addFeatures(toFeatures(parcels));
        const extent = source.getFeatures().length ? source.getExtent() : null;
        if (extent) map.getView().fit(extent, { padding: [40, 40, 40, 40], maxZoom: 17, duration: 0 });
    }, [parcels]);

    return (
        <Box>
            <Box sx={mapWithBackgroundSx}>
                <Box
                    ref={targetRef}
                    role="img"
                    aria-label="Map of your parcels. Click a parcel to open it; the same parcels are listed below."
                    sx={{
                        height,
                        width: '100%',
                        borderRadius: 2,
                        overflow: 'hidden',
                        border: 1,
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                    }}
                />
                {background.available && <MapBackgroundSwitch shown={background.shown} onChange={background.choose} />}
            </Box>
            {background.notice && (
                <Alert severity="info" onClose={background.dismissNotice} sx={{ mt: 1 }}>
                    {background.notice}
                </Alert>
            )}
        </Box>
    );
};

export default ParcelsMap;
