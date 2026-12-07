import 'ol/ol.css';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, alpha, Box, Button, Palette, Stack, TextField, Typography, useTheme } from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import CenterFocusStrongIcon from '@mui/icons-material/CenterFocusStrong';
import UndoIcon from '@mui/icons-material/Undo';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';

import Map from 'ol/Map';
import View from 'ol/View';
import Feature from 'ol/Feature';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Draw, Modify, Snap } from 'ol/interaction';
import { singleClick } from 'ol/events/condition';
import { unByKey } from 'ol/Observable';
import { EventsKey } from 'ol/events';
import WKT from 'ol/format/WKT';
import { fromLonLat } from 'ol/proj';
import { HALF_SIZE } from 'ol/proj/epsg3857';
import Polygon from 'ol/geom/Polygon';
import MultiPolygon from 'ol/geom/MultiPolygon';
import GeometryCollection from 'ol/geom/GeometryCollection';
import Geometry from 'ol/geom/Geometry';
import { createEmpty, extend, isEmpty, Extent } from 'ol/extent';
import { Circle as CircleStyle, Fill, Stroke, Style } from 'ol/style';

import { WKTPolygonMapProps } from './WKTPolygonMap.types';
import MapBackgroundSwitch from '@components/shared/MapBackground/MapBackgroundSwitch';
import { mapWithBackgroundSx } from '@utils/mapBackground';
import useMapBackground from '@hooks/useMapBackground';
import { checkWKTPolygon } from '@hooks/useWKTPolygonValidator';

const wktFormat = new WKT();
const DATA_PROJ = 'EPSG:4326';
const FEATURE_PROJ = 'EPSG:3857';
const DEFAULT_CENTER: [number, number] = [15, 45];
const DEFAULT_ZOOM = 5;
// The map repeats the world sideways, so a boundary can be drawn on a repeat, where its longitudes
// would pass 180. It is moved back onto the world itself before it is written as WKT.
const WORLD_WIDTH = 2 * HALF_SIZE;

// The boundary must stand out on the street map and on satellite photos: blue with a white edge on
// the map, yellow with a dark edge on photos. While drawing, the line is dashed and corners are dots.
const boundaryStyle = (color: string, edge: string, fill: string, drawing: boolean): Style[] => [
    new Style({ stroke: new Stroke({ color: edge, width: 5 }) }),
    new Style({
        stroke: new Stroke({ color, width: 2.5, lineDash: drawing ? [8, 6] : undefined }),
        fill: new Fill({ color: fill }),
        image: drawing
            ? new CircleStyle({ radius: 5, fill: new Fill({ color }), stroke: new Stroke({ color: edge, width: 2 }) })
            : undefined,
    }),
];
const boundaryStyles = ({ primary, common }: Palette) => ({
    map: {
        done: boundaryStyle(primary.main, common.white, alpha(primary.main, 0.15), false),
        drawing: boundaryStyle(primary.main, common.white, alpha(primary.main, 0.1), true),
    },
    satellite: {
        done: boundaryStyle('#FFE14D', alpha(common.black, 0.65), 'rgba(255, 225, 77, 0.12)', false),
        drawing: boundaryStyle('#FFE14D', alpha(common.black, 0.65), 'rgba(255, 225, 77, 0.08)', true),
    },
});

const geometryToPolygons = (geom: Geometry): Polygon[] => {
    const type = geom.getType();
    if (type === 'Polygon') return [geom as Polygon];
    if (type === 'MultiPolygon') return (geom as MultiPolygon).getPolygons();
    if (type === 'GeometryCollection') {
        const out: Polygon[] = [];
        for (const inner of (geom as GeometryCollection).getGeometries()) {
            out.push(...geometryToPolygons(inner));
        }
        return out;
    }
    return [];
};

// Returns polygon features. Handles POLYGON, MULTIPOLYGON, and GEOMETRYCOLLECTION-wrapped variants.
const readPolygonFeatures = (wkt: string): Feature[] => {
    if (!wkt?.trim()) return [];
    try {
        const feature = wktFormat.readFeature(wkt, {
            dataProjection: DATA_PROJ,
            featureProjection: FEATURE_PROJ,
        }) as Feature;
        const geom = feature.getGeometry();
        if (!geom) return [];
        const polygons = geometryToPolygons(geom);
        return polygons.map((p) => new Feature({ geometry: p }));
    } catch {
        // A boundary that can't be read yet (often while it is being typed) shows as no boundary; the
        // form's own boundary check says what is wrong, so nothing is logged on every keystroke.
        return [];
    }
};

/**
 * The boundary as WKT. A boundary drawn on one of the map's sideways repeats is moved back onto the
 * world itself (`onWorld`); typed or pasted WKT is written as it is, so wrong coordinates reach the
 * form's check instead of being moved somewhere valid.
 */
const writeWKTFromFeature = (feature: Feature, onWorldOnly = true): string => {
    const geometry = feature.getGeometry();
    const [minX, , maxX] = geometry?.getExtent() ?? [];
    // How many worlds to the east (or west, below 0) the boundary's middle lies.
    const worlds = Math.round((minX + maxX) / 2 / WORLD_WIDTH);
    let onWorld = feature;
    if (onWorldOnly && geometry && Number.isFinite(worlds) && worlds !== 0) {
        const moved = geometry.clone();
        moved.translate(-worlds * WORLD_WIDTH, 0);
        onWorld = new Feature({ geometry: moved });
    }
    return wktFormat.writeFeature(onWorld, {
        dataProjection: DATA_PROJ,
        featureProjection: FEATURE_PROJ,
        decimals: 8,
    });
};

const WKTPolygonMap: React.FC<WKTPolygonMapProps> = ({
    value,
    onChange,
    readOnly = false,
    center,
    height = 400,
    error,
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<Map | null>(null);
    const sourceRef = useRef<VectorSource | null>(null);
    const vectorLayerRef = useRef<VectorLayer | null>(null);
    // Drawing a boundary is easiest on satellite photos, so they are shown first when available.
    const background = useMapBackground('draw', 'satellite');
    const { createLayers } = background;
    const backgroundRef = useRef(background.shown);
    backgroundRef.current = background.shown;
    const theme = useTheme();
    const styles = useMemo(() => boundaryStyles(theme.palette), [theme]);
    const stylesRef = useRef(styles);
    stylesRef.current = styles;
    const lastSourceWKTRef = useRef<string>('');
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    const [inputValue, setInputValue] = useState<string>(value ?? '');
    const [inputError, setInputError] = useState<boolean>(false);
    const inputFocusedRef = useRef<boolean>(false);

    // With no boundary the map draws a new one; with a boundary it edits that one, so a stray click
    // can't throw the boundary away and start over.
    const hasBoundary = useMemo(() => readPolygonFeatures(value).length > 0, [value]);
    const mode: 'view' | 'draw' | 'edit' = readOnly ? 'view' : hasBoundary ? 'edit' : 'draw';
    const drawRef = useRef<Draw | null>(null);
    // Corners placed in the boundary being drawn; null when not drawing.
    const [placed, setPlaced] = useState<number | null>(null);

    // Earlier boundaries, for Undo. Changes made here are marked so they don't clear the history the
    // way a newly loaded parcel does.
    const historyRef = useRef<string[]>([]);
    const [canUndo, setCanUndo] = useState(false);
    const ownChangeRef = useRef<'edit' | 'undo' | null>(null);

    const remember = useCallback(() => {
        historyRef.current = [...historyRef.current.slice(-19), lastSourceWKTRef.current];
        setCanUndo(true);
    }, []);

    /** A boundary changed on the map: remember the previous one and pass the new one up. */
    const commit = useCallback(
        (wkt: string) => {
            if (wkt === lastSourceWKTRef.current) return;
            remember();
            lastSourceWKTRef.current = wkt;
            onChangeRef.current(wkt);
        },
        [remember],
    );

    useEffect(() => {
        if (inputFocusedRef.current) return;
        const next = value ?? '';
        setInputValue(next);
        setInputError(!!next.trim() && readPolygonFeatures(next).length === 0);
    }, [value]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const next = e.target.value;
        setInputValue(next);
        if (!next.trim()) {
            setInputError(false);
            if (lastSourceWKTRef.current) {
                remember();
                ownChangeRef.current = 'edit';
            }
            onChange('');
            return;
        }
        const features = readPolygonFeatures(next);
        if (features.length !== 1) {
            setInputError(true);
            return;
        }
        setInputError(false);
        const canonical = writeWKTFromFeature(features[0], false);
        if (canonical !== lastSourceWKTRef.current) {
            remember();
            ownChangeRef.current = 'edit';
        }
        onChange(canonical);
    };

    useEffect(() => {
        if (!containerRef.current) return;

        const source = new VectorSource();
        sourceRef.current = source;

        const hasCenter = center && center.lat != null && center.long != null;
        const view = new View({
            center: fromLonLat(hasCenter ? [center!.long as number, center!.lat as number] : DEFAULT_CENTER),
            zoom: hasCenter ? 14 : DEFAULT_ZOOM,
        });

        const vectorLayer = new VectorLayer({ source, style: () => stylesRef.current[backgroundRef.current].done });
        const map = new Map({
            target: containerRef.current,
            layers: [...createLayers(), vectorLayer],
            view,
        });
        mapRef.current = map;
        vectorLayerRef.current = vectorLayer;

        const ro = new ResizeObserver(() => map.updateSize());
        ro.observe(containerRef.current);

        return () => {
            ro.disconnect();
            map.setTarget(undefined);
            mapRef.current = null;
            sourceRef.current = null;
            vectorLayerRef.current = null;
        };
    }, [createLayers]);

    // Restyle the boundary for the background now shown.
    useEffect(() => {
        vectorLayerRef.current?.changed();
    }, [background.shown, styles]);

    const fitToSource = () => {
        const source = sourceRef.current;
        const map = mapRef.current;
        if (!source || !map) return;
        const features = source.getFeatures();
        if (!features.length) return;
        const combined: Extent = createEmpty();
        for (const f of features) {
            const ext = f.getGeometry()?.getExtent();
            if (ext) extend(combined, ext);
        }
        if (isEmpty(combined)) return;
        map.getView().fit(combined, { padding: [40, 40, 40, 40], maxZoom: 18 });
    };

    useEffect(() => {
        const source = sourceRef.current;
        if (!source) return;
        if (value === lastSourceWKTRef.current) return;

        drawRef.current?.abortDrawing();
        source.clear();
        const features = readPolygonFeatures(value);
        for (const f of features) source.addFeature(f);
        const change = ownChangeRef.current;
        ownChangeRef.current = null;
        if (features.length && change !== 'undo') fitToSource();
        lastSourceWKTRef.current = value ?? '';
        if (!change) {
            // A different parcel (or an emptied form): its history starts afresh.
            historyRef.current = [];
            setCanUndo(false);
        }
    }, [value]);

    useEffect(() => {
        const map = mapRef.current;
        const source = sourceRef.current;
        if (!map || !source || mode === 'view') return;

        // Snap is added last, as OpenLayers requires.
        const snap = new Snap({ source });

        if (mode === 'edit') {
            // Drag a corner to move it, drag a point on an edge to add a corner, click a corner to remove it.
            const modify = new Modify({ source, deleteCondition: (event) => singleClick(event) });
            modify.on('modifyend', () => {
                const [feature] = source.getFeatures();
                if (feature) commit(writeWKTFromFeature(feature));
            });
            map.addInteraction(modify);
            map.addInteraction(snap);
            return () => {
                map.removeInteraction(modify);
                map.removeInteraction(snap);
            };
        }

        const draw = new Draw({
            source,
            type: 'Polygon',
            style: () => stylesRef.current[backgroundRef.current].drawing,
        });
        drawRef.current = draw;
        // Counts corners while drawing. The finished shape keeps the same geometry, so the listener
        // is removed when drawing ends, or later edits would look like drawing again.
        let counting: EventsKey | null = null;
        const stopCounting = () => {
            if (counting) unByKey(counting);
            counting = null;
            setPlaced(null);
        };
        draw.on('drawstart', (event) => {
            source.clear();
            const geometry = event.feature.getGeometry() as Polygon;
            // The ring holds the placed corners, the pointer's position and the closing point.
            const count = () => setPlaced(Math.max(0, (geometry.getCoordinates()[0]?.length ?? 2) - 2));
            count();
            counting = geometry.on('change', count);
        });
        draw.on('drawend', (event) => {
            stopCounting();
            commit(writeWKTFromFeature(event.feature as Feature));
        });
        draw.on('drawabort', stopCounting);
        map.addInteraction(draw);
        map.addInteraction(snap);
        return () => {
            draw.abortDrawing();
            stopCounting();
            drawRef.current = null;
            map.removeInteraction(draw);
            map.removeInteraction(snap);
        };
    }, [mode, commit]);

    // While drawing: Backspace takes back the last corner, Enter finishes, Escape cancels.
    useEffect(() => {
        if (placed === null) return;
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
                return;
            if (event.key === 'Escape') drawRef.current?.abortDrawing();
            else if (event.key === 'Backspace') drawRef.current?.removeLastPoint();
            else if (event.key === 'Enter' && placed >= 3) drawRef.current?.finishDrawing();
            else return;
            event.preventDefault();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [placed]);

    const handleClear = () => {
        drawRef.current?.abortDrawing();
        if (lastSourceWKTRef.current) remember();
        sourceRef.current?.clear();
        lastSourceWKTRef.current = '';
        onChange('');
    };

    const handleUndo = () => {
        const previous = historyRef.current.pop();
        setCanUndo(historyRef.current.length > 0);
        if (previous === undefined) return;
        ownChangeRef.current = 'undo';
        onChange(previous);
    };

    // Text the map can't read as one polygon: say what is wrong with it where possible.
    const inputProblem = inputError ? (checkWKTPolygon(inputValue).problem ?? 'Invalid WKT polygon') : undefined;

    const drawing = mode === 'draw' && placed !== null;
    const hint =
        mode === 'view'
            ? null
            : mode === 'edit'
              ? 'Drag a corner to move it, drag a point on an edge to add a corner, or click a corner to remove it. To start again, use Clear boundary.'
              : drawing
                ? `${placed} ${placed === 1 ? 'corner' : 'corners'} placed. Click to add more; finish by clicking the first corner, double-clicking or pressing Finish.`
                : 'Click on the map to place the first corner of the boundary.';

    return (
        <Stack spacing={1}>
            <Box sx={mapWithBackgroundSx}>
                <Box
                    ref={containerRef}
                    sx={{
                        width: '100%',
                        height,
                        borderRadius: 1,
                        overflow: 'hidden',
                        border: '1px solid',
                        borderColor: 'divider',
                    }}
                />
                {background.available && <MapBackgroundSwitch shown={background.shown} onChange={background.choose} />}
            </Box>
            {background.notice && (
                <Alert severity="info" onClose={background.dismissNotice}>
                    {background.notice}
                </Alert>
            )}
            {hint && (
                <Typography variant="body2" color="text.secondary">
                    {hint}
                </Typography>
            )}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {drawing ? (
                    <>
                        <Button
                            size="small"
                            startIcon={<UndoIcon />}
                            onClick={() => drawRef.current?.removeLastPoint()}
                            disabled={!placed}
                        >
                            Undo last corner
                        </Button>
                        <Button
                            size="small"
                            variant="contained"
                            startIcon={<CheckIcon />}
                            onClick={() => drawRef.current?.finishDrawing()}
                            disabled={(placed ?? 0) < 3}
                        >
                            Finish
                        </Button>
                        <Button size="small" startIcon={<CloseIcon />} onClick={() => drawRef.current?.abortDrawing()}>
                            Cancel
                        </Button>
                    </>
                ) : (
                    <>
                        <Button
                            size="small"
                            startIcon={<CenterFocusStrongIcon />}
                            onClick={fitToSource}
                            disabled={!value}
                        >
                            Zoom to boundary
                        </Button>
                        {!readOnly && (
                            <>
                                <Button size="small" startIcon={<UndoIcon />} onClick={handleUndo} disabled={!canUndo}>
                                    Undo
                                </Button>
                                <Button size="small" startIcon={<ClearIcon />} onClick={handleClear} disabled={!value}>
                                    Clear boundary
                                </Button>
                            </>
                        )}
                    </>
                )}
            </Stack>
            <TextField
                label="WKT"
                value={inputValue}
                onChange={handleInputChange}
                onFocus={() => {
                    inputFocusedRef.current = true;
                }}
                onBlur={() => {
                    inputFocusedRef.current = false;
                    if (inputError || !inputValue.trim()) {
                        setInputValue(value ?? '');
                        setInputError(false);
                    }
                }}
                fullWidth
                multiline
                minRows={2}
                maxRows={4}
                slotProps={{ input: { readOnly: readOnly } }}
                placeholder="Draw the boundary on the map, or paste WKT here"
                size="small"
                error={inputError || Boolean(error)}
                helperText={inputProblem ?? error ?? ' '}
            />
        </Stack>
    );
};

export default WKTPolygonMap;
