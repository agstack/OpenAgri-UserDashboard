import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Box, IconButton, Skeleton, Stack, Tooltip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import DeleteWarning from '@components/shared/GenericDialog/DeleteWarning';
import { deleteConsequence, isDeletableThing } from '@utils/deleteConsequences';
import LoadError from '@components/shared/LoadError/LoadError';
import { AddPanel, ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import useParcelScope from '@hooks/useParcelScope';
import useFetch from '@hooks/useFetch';
import useDialog from '@hooks/useDialog';
import useSnackbar from '@hooks/useSnackbar';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { FarmParcelModel } from '@models/FarmParcel';
import { failureMessage } from '@utils/formValidation';

/** What every farm asset (crop, animal, machine) has in common. */
interface AssetModel {
    '@id': string;
    hasAgriParcel?: { '@id': string } | null;
}

export interface AssetRow {
    id: string;
    name: string;
    parcel: string;
    actions: string;
    [key: string]: string;
}

export interface FarmAssetListPageProps<M extends AssetModel> {
    /** Farm Calendar list endpoint, e.g. "FarmCrops". */
    endpoint: string;
    singular: string;
    plural: string;
    /** Route of the edit page, relative to this one, e.g. "../farm-crops". */
    detailPath: string;
    AddForm: React.ComponentType<{ onAction?: () => void }>;
    /** The row's own fields, besides id, parcel and actions. */
    toRow: (item: M) => { name: string } & Record<string, string>;
    /** Columns besides Parcel and Actions, in order; the first is the row's title on phones. */
    columns: HeadCell<AssetRow>[];
    searchPlaceholder: string;
    /** Offer a choice by one column's values, e.g. the machine type. */
    filterBy?: { column: string; label: string; allLabel: string };
}

/**
 * The list page template for farm assets: search, this parcel or all parcels (this parcel first),
 * an Add button that opens the form below, a table on desktop and cards on phones, and clear
 * loading, empty and error states.
 */
function FarmAssetListPage<M extends AssetModel>({
    endpoint,
    singular,
    plural,
    detailPath,
    AddForm,
    toRow,
    columns,
    searchPlaceholder,
    filterBy,
}: FarmAssetListPageProps<M>) {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');
    const navigate = useNavigate();

    const { scope, setScope, parcelName, filterParcelId } = useParcelScope();
    const [query, setQuery] = useState('');
    const [filterValue, setFilterValue] = useState('');
    const [adding, setAdding] = useState(false);
    const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);

    const listUrl = `proxy/farmcalendar/api/v1/${endpoint}/?format=json${filterParcelId ? `&parcel=${filterParcelId}` : ''}`;
    const { fetchData, loading, response, error } = useFetch<M[]>(listUrl, { method: 'GET' });
    const { fetchData: fetchParcels, response: parcelsResponse } = useFetch<FarmParcelModel[]>(
        'proxy/farmcalendar/api/v1/FarmParcels/?format=json',
        { method: 'GET' },
    );
    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
    } = useFetch<unknown>('', { method: 'DELETE' });
    const { showSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();

    useEffect(() => {
        fetchParcels();
    }, []);
    useEffect(() => {
        fetchData();
    }, [listUrl]);
    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage(`Couldn't delete the ${singular}.`, deleteError));
    }, [deleteError]);
    useEffect(() => {
        if (deleteResponse) {
            showSnackbar('success', `${singular.charAt(0).toUpperCase()}${singular.slice(1)} deleted.`);
            fetchData();
        }
    }, [deleteResponse]);

    const parcelLabelById = useMemo(() => {
        const map: Record<string, string> = {};
        for (const p of Array.isArray(parcelsResponse) ? parcelsResponse : []) {
            const uuid = p['@id'].split(':').pop();
            if (uuid) map[uuid] = p.identifier;
        }
        return map;
    }, [parcelsResponse]);

    const allRows: AssetRow[] = useMemo(
        () =>
            (Array.isArray(response) ? response : [])
                .map((item) => ({
                    ...toRow(item),
                    id: item['@id'].split(':').pop() ?? '',
                    parcel: parcelLabelById[item.hasAgriParcel?.['@id']?.split(':').pop() ?? ''] ?? '',
                    actions: '',
                }))
                // toRow too: a page's rows can depend on more than the list (e.g. the machine type labels).
                .filter((r) =>
                    matchesSearch(
                        query,
                        ...Object.entries(r)
                            .filter(([k]) => k !== 'id' && k !== 'actions')
                            .map(([, v]) => v),
                    ),
                ),
        [response, parcelLabelById, query, toRow],
    );

    // The choices are the values actually in the list, so none of them gives an empty list.
    const filterOptions = useMemo(
        () =>
            filterBy
                ? [...new Set(allRows.map((r) => r[filterBy.column]).filter(Boolean))].sort((a, b) =>
                      a.localeCompare(b),
                  )
                : [],
        [allRows, filterBy],
    );
    const rows = filterBy && filterValue ? allRows.filter((r) => r[filterBy.column] === filterValue) : allRows;

    const headCells: readonly HeadCell<AssetRow>[] = [
        ...columns,
        { id: 'parcel', numeric: false, label: 'Parcel' },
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
                                aria-label={`Edit ${row.name}`}
                                size="small"
                                disabled={!canEdit}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`${detailPath}/${row.id}`);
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
                                    setPendingDelete({ id: row.id, label: row.name });
                                    showDialog({
                                        title: `Delete ${singular} "${row.name}"?`,
                                        variant: 'yes-no',
                                        confirmLabel: `Delete ${singular}`,
                                        children: (
                                            <DeleteWarning
                                                consequence={
                                                    isDeletableThing(singular) ? deleteConsequence(singular) : undefined
                                                }
                                            />
                                        ),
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
        await deleteFetchData({ url: `proxy/farmcalendar/api/v1/${endpoint}/${pendingDelete.id}/` });
        setPendingDelete(null);
    };

    const where = scope === 'parcel' ? `on ${parcelName}` : 'on all parcels';
    const emptyMessage = query
        ? `No ${plural} match your search.`
        : filterValue
          ? `No ${plural} of this kind ${where}.`
          : scope === 'parcel'
            ? `No ${plural} on ${parcelName} yet.${canAdd ? ` Add the first one with "Add ${singular}".` : ''}`
            : `No ${plural} yet.`;

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <ListToolbar
                search={{ value: query, onChange: setQuery, placeholder: searchPlaceholder, label: `Search ${plural}` }}
                scope={{ value: scope, onChange: setScope, parcelName }}
                filter={
                    filterBy
                        ? {
                              label: filterBy.label,
                              allLabel: filterBy.allLabel,
                              value: filterValue,
                              options: filterOptions,
                              onChange: setFilterValue,
                          }
                        : undefined
                }
                add={
                    canAdd
                        ? { label: `Add ${singular}`, open: adding, onToggle: () => setAdding((v) => !v) }
                        : undefined
                }
            />
            <AddPanel open={adding} title={`Add ${singular}`}>
                <AddForm
                    onAction={() => {
                        setAdding(false);
                        fetchData();
                    }}
                />
            </AddPanel>

            {error && <LoadError what={`the ${plural}`} error={error} onRetry={() => fetchData()} />}
            {!error && !response && <Skeleton variant="rectangular" height={240} />}
            {!error && response && (
                <Box>
                    <ListCount
                        count={rows.length}
                        singular={singular}
                        plural={plural}
                        where={query ? `matching "${query}"` : filterValue ? `${where} · ${filterValue}` : where}
                        loading={loading}
                    />
                    <GenericSortableTable
                        data={rows}
                        headCells={headCells}
                        onRowClick={canEdit ? (row) => navigate(`${detailPath}/${row.id}`) : undefined}
                        emptyMessage={emptyMessage}
                    />
                </Box>
            )}
            <GenericDialog {...dialogProps} onYes={handleDelete} />
        </Box>
    );
}

export default FarmAssetListPage;
