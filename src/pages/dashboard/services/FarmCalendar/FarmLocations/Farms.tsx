import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Box, Skeleton } from '@mui/material';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import LoadError from '@components/shared/LoadError/LoadError';
import { AddPanel, ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import useFetch from '@hooks/useFetch';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { FarmModel } from '@models/Farm';
import AddFarm from './AddFarm/AddFarm';

interface FarmRow {
    id: string;
    name: string;
    region: string;
    contact: string;
    parcels: string;
    vatId: string;
}

const joined = (...parts: (string | null | undefined)[]) => parts.filter((p) => p && p.trim()).join(', ');

const FarmsPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [adding, setAdding] = useState(false);

    const { fetchData, loading, response, error } = useFetch<FarmModel[]>(
        'proxy/farmcalendar/api/v1/Farm/?format=json',
        { method: 'GET' },
    );

    useEffect(() => {
        fetchData();
    }, []);

    const rows: FarmRow[] = useMemo(
        () =>
            (Array.isArray(response) ? response : [])
                .map((f) => ({
                    id: f['@id'].split(':').pop() ?? '',
                    name: f.name,
                    region: joined(f.address?.municipality, f.address?.adminUnitL2, f.address?.adminUnitL1),
                    contact: joined(
                        [f.contactPerson?.firstname, f.contactPerson?.lastname].filter(Boolean).join(' '),
                        f.telephone,
                    ),
                    parcels: Array.isArray(f.hasAgriParcel) ? String(f.hasAgriParcel.length) : '',
                    vatId: f.vatID ?? '',
                }))
                .filter((r) => matchesSearch(query, r.name, r.region, r.contact, r.vatId)),
        [response, query],
    );

    const headCells: readonly HeadCell<FarmRow>[] = [
        { id: 'name', numeric: false, label: 'Farm' },
        { id: 'region', numeric: false, label: 'Where' },
        { id: 'contact', numeric: false, label: 'Contact' },
        { id: 'parcels', numeric: true, label: 'Parcels' },
        { id: 'vatId', numeric: false, label: 'VAT ID', hideOnPhone: true },
    ];

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <ListToolbar
                search={{
                    value: query,
                    onChange: setQuery,
                    placeholder: 'Search by farm, place, contact or VAT ID',
                    label: 'Search farms',
                }}
                add={canAdd ? { label: 'Add farm', open: adding, onToggle: () => setAdding((v) => !v) } : undefined}
            />
            <AddPanel open={adding} title="Add farm">
                <AddFarm
                    onAction={() => {
                        setAdding(false);
                        fetchData();
                    }}
                />
            </AddPanel>

            {error && <LoadError what="the farms" error={error} onRetry={() => fetchData()} />}
            {!error && !response && <Skeleton variant="rectangular" height={240} />}
            {!error && response && (
                <Box>
                    <ListCount
                        count={rows.length}
                        singular="farm"
                        plural="farms"
                        where={query ? `matching "${query}"` : undefined}
                        loading={loading}
                    />
                    <GenericSortableTable
                        data={rows}
                        headCells={headCells}
                        onRowClick={(row) => navigate(`../farm/${row.id}`)}
                        emptyMessage={
                            query
                                ? 'No farms match your search.'
                                : `No farms yet.${canAdd ? ' Add your first one with "Add farm".' : ''}`
                        }
                    />
                </Box>
            )}
        </Box>
    );
};

export default FarmsPage;
