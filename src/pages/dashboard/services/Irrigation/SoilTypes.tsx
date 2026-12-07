import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Box, IconButton, Skeleton, Stack, Tooltip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import LoadError from '@components/shared/LoadError/LoadError';
import { AddPanel, ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { ServiceContextType } from '@layouts/services/IrrigationManagementLayout';
import { SoilTypeModel } from '@models/SoilType';
import { failureMessage } from '@utils/formValidation';
import AddSoilType from './AddSoilType/AddSoilType';

interface SoilRow {
    id: string;
    soil_type: string;
    field_capacity: number;
    wilting_point: number;
    actions: string;
}

const SoilTypesPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');
    const navigate = useNavigate();

    /** The last list loaded; null until the first load finishes, so a reload keeps the table on screen. */
    const [soilTypes, setSoilTypes] = useState<SoilTypeModel[] | null>(null);
    const [query, setQuery] = useState('');
    const [adding, setAdding] = useState(false);
    const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);

    const { fetchData, loading, response, error } = useFetch<SoilTypeModel[]>(
        'proxy/irrigation/api/v1/dataset/soil-types/',
        { method: 'GET' },
    );
    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
    } = useFetch<unknown>('', { method: 'DELETE' });
    const { showSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();

    // Bypass the browser cache, so a soil type just added or deleted shows up straight away.
    const reload = () => fetchData({ noCache: true });

    useEffect(() => {
        reload();
    }, []);

    useEffect(() => {
        if (Array.isArray(response)) setSoilTypes(response);
    }, [response]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the soil type.", deleteError));
    }, [deleteError]);

    useEffect(() => {
        if (deleteResponse) {
            showSnackbar('success', 'Soil type deleted.');
            reload();
        }
    }, [deleteResponse]);

    /** Every name, not only the ones matching the search, so the add form can warn about duplicates. */
    const existingNames = useMemo(() => (soilTypes ?? []).map((s) => s.soil_type), [soilTypes]);

    const rows: SoilRow[] = useMemo(
        () =>
            (soilTypes ?? [])
                .filter((s) => matchesSearch(query, s.soil_type))
                .map((s) => ({
                    id: s.id,
                    soil_type: s.soil_type,
                    field_capacity: s.field_capacity,
                    wilting_point: s.wilting_point,
                    actions: '',
                })),
        [soilTypes, query],
    );

    const editPath = (id: string) => `../soil-types/${id}`;

    const headCells: readonly HeadCell<SoilRow>[] = [
        { id: 'soil_type', numeric: false, label: 'Soil type' },
        { id: 'field_capacity', numeric: true, label: 'Field capacity' },
        { id: 'wilting_point', numeric: true, label: 'Wilting point' },
        {
            id: 'actions',
            numeric: false,
            label: 'Actions',
            disableSort: true,
            renderCell: (row) => (
                <Stack direction="row" spacing={1}>
                    <Tooltip title="Edit">
                        <span>
                            <IconButton
                                aria-label={`Edit ${row.soil_type}`}
                                size="small"
                                disabled={!canEdit}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(editPath(row.id));
                                }}
                            >
                                <EditIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <span>
                            <IconButton
                                aria-label={`Delete ${row.soil_type}`}
                                size="small"
                                color="error"
                                disabled={!canDelete}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPendingDelete({ id: row.id, label: row.soil_type });
                                    showDialog({
                                        title: `Delete soil type "${row.soil_type}"?`,
                                        variant: 'yes-no',
                                        children: <></>,
                                    });
                                }}
                            >
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                </Stack>
            ),
        },
    ];

    const handleDelete = async () => {
        if (!pendingDelete) return;
        await deleteFetchData({ url: `proxy/irrigation/api/v1/dataset/soil-types/${pendingDelete.id}/` });
        setPendingDelete(null);
    };

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <ListToolbar
                search={{
                    value: query,
                    onChange: setQuery,
                    placeholder: 'Search by soil type',
                    label: 'Search soil types',
                }}
                add={
                    canAdd ? { label: 'Add soil type', open: adding, onToggle: () => setAdding((v) => !v) } : undefined
                }
            />
            <AddPanel open={adding} title="Add soil type">
                <AddSoilType
                    onAction={() => {
                        setAdding(false);
                        reload();
                    }}
                    existingNames={existingNames}
                />
            </AddPanel>

            {error && <LoadError what="the soil types" error={error} onRetry={reload} />}
            {!error && !soilTypes && <Skeleton variant="rectangular" height={240} />}
            {!error && soilTypes && (
                <Box>
                    <ListCount
                        count={rows.length}
                        singular="soil type"
                        plural="soil types"
                        where={query ? `matching "${query}"` : undefined}
                        loading={loading}
                    />
                    <GenericSortableTable
                        data={rows}
                        headCells={headCells}
                        onRowClick={canEdit ? (row) => navigate(editPath(row.id)) : undefined}
                        emptyMessage={
                            query
                                ? 'No soil types match your search.'
                                : `No soil types yet.${canAdd ? ' Add the first one with "Add soil type".' : ''}`
                        }
                    />
                </Box>
            )}
            <GenericDialog {...dialogProps} onYes={handleDelete} />
        </Box>
    );
};

export default SoilTypesPage;
