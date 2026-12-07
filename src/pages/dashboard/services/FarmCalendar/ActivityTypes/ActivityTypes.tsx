import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Box, Button, IconButton, Skeleton, Stack, Tooltip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import LoadError from '@components/shared/LoadError/LoadError';
import { ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { FarmCalendarActivityTypeModel } from '@models/FarmCalendarActivityType';
import { failureMessage } from '@utils/formValidation';

interface ActivityTypeRow {
    id: string;
    name: string;
    description: string;
    actions: string;
}

const ActivityTypesPage = () => {
    const navigate = useNavigate();
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { showSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();

    /** The last list loaded; null until the first load finishes, so a reload keeps the table on screen. */
    const [types, setTypes] = useState<FarmCalendarActivityTypeModel[] | null>(null);
    const [query, setQuery] = useState('');
    const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);

    const {
        fetchData: fetchList,
        response: listResponse,
        error: listError,
        loading: listLoading,
    } = useFetch<FarmCalendarActivityTypeModel[]>(`proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json`, {
        method: 'GET',
    });

    const {
        fetchData: doDelete,
        response: deleteResponse,
        error: deleteError,
    } = useFetch<boolean>('', { method: 'DELETE' });

    useEffect(() => {
        fetchList();
    }, []);

    useEffect(() => {
        if (Array.isArray(listResponse)) setTypes(listResponse);
    }, [listResponse]);

    useEffect(() => {
        if (deleteResponse) {
            showSnackbar('success', 'Activity type deleted.');
            fetchList();
        }
    }, [deleteResponse]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the activity type.", deleteError));
    }, [deleteError]);

    const rows: ActivityTypeRow[] = useMemo(
        () =>
            (types ?? [])
                .map((t) => ({
                    id: t['@id'].split(':').pop() ?? t['@id'],
                    name: t.name,
                    description: t.description ?? '',
                    actions: '',
                }))
                .filter((r) => matchesSearch(query, r.name, r.description)),
        [types, query],
    );

    const handleEdit = (id: string) => {
        navigate(`edit/${id}`);
    };

    const handleDelete = (row: ActivityTypeRow) => {
        setPendingDelete({ id: row.id, label: row.name });
        showDialog({
            title: `Delete activity type "${row.name}"?`,
            variant: 'yes-no',
            children: <></>,
        });
    };

    const confirmDelete = () => {
        if (pendingDelete) {
            doDelete({ url: `proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/${pendingDelete.id}/` });
        }
    };

    const headCells: readonly HeadCell<ActivityTypeRow>[] = [
        { id: 'name', label: 'Activity type', numeric: false },
        { id: 'description', label: 'Description', numeric: false },
        {
            id: 'actions',
            label: 'Actions',
            numeric: false,
            disableSort: true,
            renderCell: (row) => (
                <Stack direction="row" spacing={1}>
                    <Tooltip title="Edit">
                        <span>
                            <IconButton
                                aria-label={`Edit ${row.name}`}
                                size="small"
                                disabled={!canEdit}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleEdit(row.id);
                                }}
                            >
                                <EditIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <span>
                            <IconButton
                                aria-label={`Delete ${row.name}`}
                                size="small"
                                color="error"
                                disabled={!canDelete}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(row);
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

    return (
        <>
            <Box display="flex" flexDirection="column" gap={2}>
                {/* Adding happens on its own page, so the Add button opens it instead of a panel. */}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                    <Box sx={{ flex: 1 }}>
                        <ListToolbar
                            search={{
                                value: query,
                                onChange: setQuery,
                                placeholder: 'Search by name or description',
                                label: 'Search activity types',
                            }}
                        />
                    </Box>
                    {canAdd && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => navigate('add')}
                            sx={{ whiteSpace: 'nowrap' }}
                        >
                            Add activity type
                        </Button>
                    )}
                </Stack>

                {listError && <LoadError what="the activity types" error={listError} onRetry={() => fetchList()} />}
                {!listError && !types && <Skeleton variant="rectangular" height={240} />}
                {!listError && types && (
                    <Box>
                        <ListCount
                            count={rows.length}
                            singular="activity type"
                            plural="activity types"
                            where={query ? `matching "${query}"` : undefined}
                            loading={listLoading}
                        />
                        <GenericSortableTable
                            data={rows}
                            headCells={headCells}
                            onRowClick={canEdit ? (row) => handleEdit(row.id) : undefined}
                            emptyMessage={
                                query
                                    ? 'No activity types match your search.'
                                    : `No activity types yet.${canAdd ? ' Add the first one with "Add activity type".' : ''}`
                            }
                        />
                    </Box>
                )}
            </Box>
            <GenericDialog
                {...dialogProps}
                onClose={() => {
                    dialogProps.onClose();
                    setPendingDelete(null);
                }}
                onYes={confirmDelete}
            />
        </>
    );
};

export default ActivityTypesPage;
