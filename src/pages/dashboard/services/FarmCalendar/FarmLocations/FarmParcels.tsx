import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Box, Chip, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import LoadError from '@components/shared/LoadError/LoadError';
import { AddPanel, ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import ParcelsMap, { MapParcel } from '@components/shared/ParcelsMap/ParcelsMap';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { FarmModel } from '@models/Farm';
import { FarmCropModel } from '@models/FarmCrop';
import { FarmParcelModel } from '@models/FarmParcel';
import { areaMismatch, boundaryAreaM2, formatArea } from '@utils/parcelArea';
import { capitalise } from '@utils/text';
import AddFarmParcel from './AddFarmParcel/AddFarmParcel';

interface ParcelRow {
    id: string;
    name: string;
    place: string;
    farm: string;
    /** Square metres, as a number so the column sorts by size. */
    area: number | null;
    /** Why the area is marked, when it is far from what the boundary measures. */
    areaNote: string;
    crops: string;
    /** Every crop type and variety on the parcel, for search. */
    cropSearch: string;
    category: string;
}

// Up to this many crop types are named in the list; more show as "+2".
const CROPS_SHOWN = 2;

const uuidOf = (urn?: string) => urn?.split(':').pop() ?? '';

/**
 * The Crops cell: the crop types on the parcel ("Potato", "Tomato, Pepper +1"). Until the crops have
 * loaded (or if they can't be), the number of crops instead.
 */
const cropColumn = (
    parcel: FarmParcelModel,
    crops: { types: string[]; search: string[] } | undefined,
    cropsLoaded: boolean,
) => {
    const count = Array.isArray(parcel.hasAgriCrop) ? parcel.hasAgriCrop.length : 0;
    if (!cropsLoaded || !crops?.types.length) {
        return {
            crops: count ? `${count} ${count === 1 ? 'crop' : 'crops'}` : '',
            cropSearch: crops?.search.join(' ') ?? '',
        };
    }
    const extra = crops.types.length - CROPS_SHOWN;
    return {
        crops: crops.types.slice(0, CROPS_SHOWN).join(', ') + (extra > 0 ? ` +${extra}` : ''),
        cropSearch: crops.search.join(' '),
    };
};

/** A note for an area far from what the parcel's boundary measures, or '' when it's fine. */
const areaNoteOf = (parcel: FarmParcelModel): string => {
    const saved = parcel.area != null && parcel.area !== '' ? Number(parcel.area) : null;
    const measured = boundaryAreaM2(parcel.hasGeometry?.asWKT);
    const mismatch = areaMismatch(saved !== null && Number.isFinite(saved) ? saved : null, measured);
    if (!mismatch || measured === null) return '';
    const boundary = `The boundary measures ${formatArea(measured, 'm2')}`;
    return mismatch.kind === 'unit'
        ? `${boundary}. This figure may have been meant in ${mismatch.unit === 'ha' ? 'hectares' : mismatch.unit === 'acre' ? 'acres' : 'stremma'}.`
        : `${boundary}. Open the parcel to check.`;
};

/** All parcels on a map and in a list; click either to open a parcel. */
const FarmParcelsPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const navigate = useNavigate();
    const { session } = useSession();
    const chosenId = uuidOf(session?.farm_parcel?.['@id']);

    const [query, setQuery] = useState('');
    const [adding, setAdding] = useState(false);

    const { fetchData, loading, response, error } = useFetch<FarmParcelModel[]>(
        'proxy/farmcalendar/api/v1/FarmParcels/?format=json',
        { method: 'GET' },
    );
    const { fetchData: farmsFetchData, response: farmsResponse } = useFetch<FarmModel[]>(
        'proxy/farmcalendar/api/v1/Farm/?format=json',
        { method: 'GET' },
    );

    // Parcels only list their crops by reference; the crops themselves carry the crop type.
    const { fetchData: cropsFetchData, response: cropsResponse } = useFetch<FarmCropModel[]>(
        'proxy/farmcalendar/api/v1/FarmCrops/?format=json',
        { method: 'GET' },
    );

    useEffect(() => {
        fetchData();
        farmsFetchData();
        cropsFetchData();
    }, []);

    const cropsByParcel = useMemo(() => {
        const byParcel: Record<string, { types: string[]; search: string[] }> = {};
        for (const crop of Array.isArray(cropsResponse) ? cropsResponse : []) {
            const parcelId = uuidOf(crop.hasAgriParcel?.['@id']);
            if (!parcelId) continue;
            const type = (crop.cropSpecies?.name || crop.name || '').trim();
            const entry = (byParcel[parcelId] ??= { types: [], search: [] });
            if (type && !entry.types.some((t) => t.toLowerCase() === type.toLowerCase()))
                entry.types.push(capitalise(type));
            entry.search.push(type, crop.cropSpecies?.variety ?? '', crop.name ?? '');
        }
        return byParcel;
    }, [cropsResponse]);

    const farmName = useMemo(() => {
        const names: Record<string, string> = {};
        for (const f of Array.isArray(farmsResponse) ? farmsResponse : []) names[f['@id']] = f.name;
        return names;
    }, [farmsResponse]);

    const parcels = Array.isArray(response) ? response : [];

    const rows: ParcelRow[] = useMemo(
        () =>
            parcels
                .map((p) => ({
                    id: uuidOf(p['@id']),
                    name: p.identifier,
                    place: p.hasToponym ?? '',
                    farm: farmName[p.farm?.['@id']] ?? '',
                    area: p.area != null && p.area !== '' && Number.isFinite(Number(p.area)) ? Number(p.area) : null,
                    areaNote: areaNoteOf(p),
                    ...cropColumn(p, cropsByParcel[uuidOf(p['@id'])], Boolean(cropsResponse)),
                    category: p.category ?? '',
                }))
                .filter((r) => matchesSearch(query, r.name, r.place, r.farm, r.category, r.cropSearch)),
        [response, farmName, query, cropsByParcel, cropsResponse],
    );

    const mapParcels: MapParcel[] = useMemo(
        () =>
            parcels
                .filter((p) => rows.some((r) => r.id === uuidOf(p['@id'])))
                .map((p) => ({
                    id: uuidOf(p['@id']),
                    name: p.identifier,
                    wkt: p.hasGeometry?.asWKT,
                    lat: p.location?.lat,
                    long: p.location?.long,
                })),
        [response, rows],
    );

    const headCells: readonly HeadCell<ParcelRow>[] = [
        {
            id: 'name',
            numeric: false,
            label: 'Parcel',
            renderCell: (row) => (
                <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
                    <span>{row.name}</span>
                    {row.id === chosenId && <Chip size="small" color="primary" variant="outlined" label="Chosen" />}
                </Stack>
            ),
        },
        { id: 'place', numeric: false, label: 'Place' },
        { id: 'farm', numeric: false, label: 'Farm' },
        {
            id: 'area',
            numeric: true,
            label: 'Area (m²)',
            renderCell: (row) =>
                row.area === null ? (
                    ''
                ) : (
                    <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end" component="span">
                        {row.areaNote && (
                            <Tooltip title={row.areaNote}>
                                <WarningAmberIcon fontSize="small" color="warning" titleAccess={row.areaNote} />
                            </Tooltip>
                        )}
                        <span>{row.area.toLocaleString('en-GB')}</span>
                    </Stack>
                ),
        },
        { id: 'crops', numeric: false, label: 'Crops' },
        { id: 'category', numeric: false, label: 'Category', hideOnPhone: true },
    ];

    const open = (id: string) => navigate(`../farm-parcel/${id}`);
    const withoutLocation = mapParcels.filter((p) => !p.wkt && (p.lat == null || p.long == null)).length;

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <ListToolbar
                search={{
                    value: query,
                    onChange: setQuery,
                    placeholder: 'Search by parcel, place, farm, crop or category',
                    label: 'Search parcels',
                }}
                add={canAdd ? { label: 'Add parcel', open: adding, onToggle: () => setAdding((v) => !v) } : undefined}
            />
            <AddPanel open={adding} title="Add parcel">
                <AddFarmParcel
                    onAction={() => {
                        setAdding(false);
                        fetchData();
                    }}
                />
            </AddPanel>

            {error && <LoadError what="the parcels" error={error} onRetry={() => fetchData()} />}
            {!error && !response && <Skeleton variant="rectangular" height={380} />}
            {!error && response && (
                <>
                    {parcels.length > 0 && (
                        <Box>
                            <ParcelsMap parcels={mapParcels} selectedId={chosenId} onOpen={open} />
                            {withoutLocation > 0 && !query && (
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                    {withoutLocation} {withoutLocation === 1 ? 'parcel has' : 'parcels have'} no
                                    boundary or location yet, so {withoutLocation === 1 ? 'it is' : 'they are'} only in
                                    the list.
                                </Typography>
                            )}
                        </Box>
                    )}
                    <Box>
                        <ListCount
                            count={rows.length}
                            singular="parcel"
                            plural="parcels"
                            where={query ? `matching "${query}"` : undefined}
                            loading={loading}
                        />
                        <GenericSortableTable
                            data={rows}
                            headCells={headCells}
                            onRowClick={(row) => open(row.id)}
                            emptyMessage={
                                query
                                    ? 'No parcels match your search.'
                                    : `No parcels yet.${canAdd ? ' Add your first one with "Add parcel" and draw it on the map.' : ''}`
                            }
                        />
                    </Box>
                </>
            )}
        </Box>
    );
};

export default FarmParcelsPage;
