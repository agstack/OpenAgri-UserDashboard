import {
    alpha,
    Box,
    IconButton,
    InputAdornment,
    Link,
    TextField,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LaunchIcon from '@mui/icons-material/Launch';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { VariableSizeList, ListChildComponentProps } from 'react-window';
import { FarmParcelModel } from '@models/FarmParcel';
import { ParcelSelectionListProps } from './ParcelSelectionList.types';
import { formatArea, savedAreaUnit } from '@utils/parcelArea';
import { SATELLITE_CREDIT, satelliteThumbnailUrl } from '@utils/satelliteThumbnail';
import { allowSatellite, useSatelliteAllowed, withdrawSatellite } from '@utils/satelliteConsent';
import { mapboxToken } from '@utils/mapBackground';

import ParcelThumbnail from '@components/shared/ParcelThumbnail/ParcelThumbnail';

interface FarmHeaderItem {
    type: 'farm-header';
    farmId: string;
    farmName: string;
    farmPlace: string;
    parcelCount: number;
    collapsed: boolean;
}

interface ParcelRowItem {
    type: 'parcel';
    parcel: FarmParcelModel;
    first: boolean;
    last: boolean;
}

type Item = FarmHeaderItem | ParcelRowItem;

const ROW_HEIGHT_DESKTOP = 84;
const ROW_HEIGHT_MOBILE = 72;
const THUMB_DESKTOP = 60;
const THUMB_MOBILE = 52;
const HEADER_HEIGHT = 52;
const LIST_HEIGHT_DESKTOP = 480;
const LIST_HEIGHT_MOBILE = 360;

const UNKNOWN_FARM = '__unknown__';

const parcelKey = (p: FarmParcelModel) => p['@id'].split(':').pop() ?? '';

const matchesSearch = (p: FarmParcelModel, q: string, farmName: string, crops: string[]): boolean => {
    if (!q) return true;
    const hay = [p.identifier, p.category, p.inRegion, p.hasToponym, p.description, farmName, ...crops]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
    return hay.includes(q.toLowerCase());
};

/**
 * The parcels, grouped by farm. Each parcel shows a satellite picture of the field with its boundary,
 * what grows there and how big it is; the chosen parcel is marked.
 */
const ParcelSelectionList: React.FC<ParcelSelectionListProps> = ({
    parcels,
    selectedParcelId,
    f,
    farmNamesById = {},
    farmPlacesById = {},
    cropNamesByParcel = {},
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const ROW_HEIGHT = isMobile ? ROW_HEIGHT_MOBILE : ROW_HEIGHT_DESKTOP;
    // On a phone the chooser fills the screen, so the list takes the height left under the search box.
    const LIST_HEIGHT = isMobile ? Math.max(LIST_HEIGHT_MOBILE, window.innerHeight - 300) : LIST_HEIGHT_DESKTOP;
    const thumbSize = isMobile ? THUMB_MOBILE : THUMB_DESKTOP;
    const [search, setSearch] = useState<string>('');
    const [collapsedFarms, setCollapsedFarms] = useState<Set<string>>(new Set());
    const listRef = useRef<VariableSizeList>(null);
    const navigate = useNavigate();
    const location = useLocation();
    const areaUnit = useMemo(() => savedAreaUnit('ha'), []);

    const toggleFarm = (id: string) => {
        setCollapsedFarms((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const farmNameOf = (fid: string) =>
        fid === UNKNOWN_FARM ? 'Parcels without a farm' : (farmNamesById[fid] ?? 'Unknown farm');

    const items = useMemo<Item[]>(() => {
        const grouped = new Map<string, FarmParcelModel[]>();
        for (const p of parcels) {
            const fid = p.farm?.['@id'] ?? UNKNOWN_FARM;
            if (!matchesSearch(p, search, farmNameOf(fid), cropNamesByParcel[parcelKey(p)] ?? [])) continue;
            if (!grouped.has(fid)) grouped.set(fid, []);
            grouped.get(fid)!.push(p);
        }

        const sortedFarmIds = Array.from(grouped.keys()).sort((a, b) => {
            const na = a === UNKNOWN_FARM ? '￿' : (farmNamesById[a] ?? a);
            const nb = b === UNKNOWN_FARM ? '￿' : (farmNamesById[b] ?? b);
            return na.localeCompare(nb);
        });

        const out: Item[] = [];
        const isSearching = !!search.trim();
        for (const fid of sortedFarmIds) {
            const collapsed = !isSearching && collapsedFarms.has(fid);
            const farmParcels = grouped
                .get(fid)!
                .sort((a, b) => (a.identifier ?? '').localeCompare(b.identifier ?? ''));
            out.push({
                type: 'farm-header',
                farmId: fid,
                farmName: farmNameOf(fid),
                farmPlace: farmPlacesById[fid] ?? '',
                parcelCount: farmParcels.length,
                collapsed,
            });
            if (!collapsed) {
                farmParcels.forEach((p, i) =>
                    out.push({ type: 'parcel', parcel: p, first: i === 0, last: i === farmParcels.length - 1 }),
                );
            }
        }
        return out;
    }, [parcels, search, collapsedFarms, farmNamesById, farmPlacesById, cropNamesByParcel]);

    const getItemSize = (index: number) => {
        const item = items[index];
        if (item.type === 'farm-header') return HEADER_HEIGHT;
        return ROW_HEIGHT + (item.last ? 8 : 0);
    };

    useEffect(() => {
        listRef.current?.resetAfterIndex(0);
    }, [items, ROW_HEIGHT]);

    const satelliteAllowed = useSatelliteAllowed();
    const showsSatellite = useMemo(
        () =>
            parcels.some(
                (p) =>
                    !(p.depiction || '').trim() &&
                    satelliteThumbnailUrl(p.hasGeometry?.asWKT, thumbSize, satelliteAllowed),
            ),
        [parcels, thumbSize, satelliteAllowed],
    );
    // Satellite pictures could be shown, but the person hasn't chosen them yet: offer them.
    const canOfferSatellite =
        !satelliteAllowed &&
        Boolean(mapboxToken()) &&
        parcels.some((p) => !(p.depiction || '').trim() && (p.hasGeometry?.asWKT || '').trim());

    const Row = ({ index, style }: ListChildComponentProps) => {
        const item = items[index];
        if (item.type === 'farm-header') {
            return (
                <Box
                    style={style}
                    onClick={() => toggleFarm(item.farmId)}
                    role="button"
                    aria-expanded={!item.collapsed}
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        px: 0.5,
                        pt: 1.5,
                        pb: 0.75,
                        cursor: 'pointer',
                        boxSizing: 'border-box',
                        width: '100%',
                        overflow: 'hidden',
                        '&:hover .farm-name': { color: theme.palette.primary.main },
                    }}
                >
                    {item.collapsed ? (
                        <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                    ) : (
                        <ExpandMoreIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                    )}
                    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 1 }}>
                        <Typography
                            className="farm-name"
                            variant="subtitle1"
                            sx={{ fontWeight: 700, flexShrink: 0 }}
                            noWrap
                        >
                            {item.farmName}
                        </Typography>
                        {item.farmPlace && (
                            <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0 }}>
                                {item.farmPlace}
                            </Typography>
                        )}
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                        {item.parcelCount} parcel{item.parcelCount === 1 ? '' : 's'}
                    </Typography>
                </Box>
            );
        }

        const p = item.parcel;
        const isSelected = p['@id'] === selectedParcelId;
        const crops = cropNamesByParcel[parcelKey(p)] ?? [];
        const area = Number(p.area) > 0 ? formatArea(Number(p.area), areaUnit) : '';
        const main = [crops.join(', ') || p.category, area].filter(Boolean).join(' · ');
        const extra = crops.length ? p.category : '';
        const border = `1px solid ${theme.palette.divider}`;
        return (
            <Box style={style} sx={{ boxSizing: 'border-box', width: '100%', pb: item.last ? 1 : 0 }}>
                <Box
                    onClick={() => f(p)}
                    role="option"
                    aria-selected={isSelected}
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: { xs: 1.25, sm: 2 },
                        px: { xs: 1, sm: 1.5 },
                        height: ROW_HEIGHT,
                        boxSizing: 'border-box',
                        cursor: 'pointer',
                        overflow: 'hidden',
                        borderLeft: border,
                        borderRight: border,
                        borderTop: item.first ? border : 'none',
                        borderBottom: border,
                        borderTopLeftRadius: item.first ? 12 : 0,
                        borderTopRightRadius: item.first ? 12 : 0,
                        borderBottomLeftRadius: item.last ? 12 : 0,
                        borderBottomRightRadius: item.last ? 12 : 0,
                        backgroundColor: isSelected
                            ? alpha(theme.palette.primary.main, 0.07)
                            : theme.palette.background.paper,
                        boxShadow: isSelected ? `inset 3px 0 0 ${theme.palette.primary.main}` : 'none',
                        transition: 'background-color 150ms ease',
                        '&:hover': {
                            backgroundColor: isSelected
                                ? alpha(theme.palette.primary.main, 0.12)
                                : alpha(theme.palette.primary.main, 0.04),
                        },
                    }}
                >
                    <ParcelThumbnail
                        depictionUrl={(p.depiction || '').trim()}
                        wkt={p.hasGeometry?.asWKT || ''}
                        identifier={p.identifier}
                        size={thumbSize}
                    />
                    <Box sx={{ overflow: 'hidden', minWidth: 0, flex: 1 }}>
                        <Typography
                            variant="body1"
                            sx={{ fontWeight: 600, color: isSelected ? 'primary.dark' : 'text.primary' }}
                            noWrap
                        >
                            {p.identifier}
                        </Typography>
                        {main && (
                            <Typography variant="body2" color="text.secondary" noWrap>
                                {main}
                            </Typography>
                        )}
                        {extra && !isMobile && (
                            <Typography variant="caption" color="text.secondary" noWrap component="div">
                                {extra}
                            </Typography>
                        )}
                    </Box>
                    {isSelected && (
                        <Tooltip title="Chosen parcel">
                            <CheckCircleIcon
                                color="primary"
                                fontSize="small"
                                sx={{ flexShrink: 0 }}
                                aria-label="Chosen parcel"
                            />
                        </Tooltip>
                    )}
                    <Tooltip title="Open parcel details">
                        <IconButton
                            size="small"
                            aria-label="Open parcel details"
                            onClick={(e) => {
                                e.stopPropagation();
                                const parcelId = p['@id'].split(':')[3];
                                if (parcelId)
                                    navigate(`/farm-locations/farm-parcel/${parcelId}`, {
                                        state: { from: location.pathname + location.search },
                                    });
                            }}
                            sx={{ flexShrink: 0, color: 'text.secondary' }}
                        >
                            <LaunchIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            </Box>
        );
    };

    if (parcels.length === 0) {
        return <Typography color="text.secondary">No parcels available.</Typography>;
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, width: '100%', minWidth: 0, overflow: 'hidden' }}>
            <TextField
                size="small"
                placeholder="Search parcels, crops or farms"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                    input: {
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        ),
                        endAdornment: search ? (
                            <InputAdornment position="end">
                                <IconButton size="small" onClick={() => setSearch('')} aria-label="clear">
                                    <ClearIcon fontSize="small" />
                                </IconButton>
                            </InputAdornment>
                        ) : undefined,
                    },
                }}
            />
            {items.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                    No matching parcels.
                </Typography>
            ) : (
                <VariableSizeList
                    ref={listRef}
                    height={Math.min(
                        LIST_HEIGHT,
                        items.reduce((acc, _, i) => acc + getItemSize(i), 0),
                    )}
                    itemCount={items.length}
                    itemSize={getItemSize}
                    width="100%"
                    style={{ overflowX: 'hidden' }}
                >
                    {Row}
                </VariableSizeList>
            )}
            {showsSatellite && (
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'flex-end' }}>
                    {SATELLITE_CREDIT} ·{' '}
                    <Link component="button" type="button" variant="caption" onClick={withdrawSatellite}>
                        Stop satellite pictures
                    </Link>
                </Typography>
            )}
            {canOfferSatellite && (
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'flex-end' }}>
                    <Link component="button" type="button" variant="caption" onClick={allowSatellite}>
                        Show satellite pictures
                    </Link>{' '}
                    (loaded from Mapbox)
                </Typography>
            )}
        </Box>
    );
};

export default ParcelSelectionList;
