import { ComponentType, useEffect, useMemo, useState } from 'react';
import {
    Box,
    Button,
    Card,
    CardContent,
    Collapse,
    IconButton,
    InputAdornment,
    LinearProgress,
    Skeleton,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate, useOutletContext } from 'react-router-dom';
import useFetch from '@hooks/useFetch';
import useDialog from '@hooks/useDialog';
import { useNotify } from '@contexts/NotificationContext';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import DeleteWarning from '@components/shared/GenericDialog/DeleteWarning';
import { deleteConsequence, isDeletableThing } from '@utils/deleteConsequences';
import LoadError from '@components/shared/LoadError/LoadError';

export interface CatalogueItem {
    '@id': string;
    hasCommercialName: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
    hasCost: string;
    isPricePer: string;
}

interface Row {
    id: string;
    hasCommercialName: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
    extra: string | number;
    hasCost: string;
    isPricePer: string;
    actions: string;
}

interface Page<M> {
    count: number;
    results: M[];
}

const isPage = <M,>(value: unknown): value is Page<M> =>
    !!value && typeof value === 'object' && Array.isArray((value as Page<M>).results);

interface CatalogueListPageProps<M extends CatalogueItem> {
    /** Collection endpoint, e.g. "proxy/farmcalendar/api/v1/Fertilizers/". */
    endpoint: string;
    /** Page of one item, e.g. "/fertilizers" (the id is appended). */
    detailPath: string;
    singular: string;
    plural: string;
    /** The one column that differs per catalogue (nutrient concentration, preharvest interval). */
    extraColumn: { label: string; numeric: boolean; value: (item: M) => string | number };
    AddForm: ComponentType<{ onAction?: () => void }>;
}

const DEBOUNCE_MS = 300;

/**
 * List page for a large catalogue (fertilisers, pesticides).
 *
 * If the Farm Calendar supports paging and search, the page asks for one page of rows at a
 * time and searches on the server. Otherwise it downloads the full list once and pages and
 * searches it in the browser, as before.
 */
const CatalogueListPage = <M extends CatalogueItem>({
    endpoint,
    detailPath,
    singular,
    plural,
    extraColumn,
    AddForm,
}: CatalogueListPageProps<M>) => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');
    const navigate = useNavigate();
    const notify = useNotify();
    const { dialogProps, showDialog } = useDialog();

    const [mode, setMode] = useState<'unknown' | 'server' | 'local'>('unknown');
    const [items, setItems] = useState<M[] | null>(null);
    const [count, setCount] = useState(0);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [input, setInput] = useState('');
    const [query, setQuery] = useState('');
    const [adding, setAdding] = useState(false);
    const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);

    const capitalised = singular.charAt(0).toUpperCase() + singular.slice(1);

    const listUrl = () =>
        mode === 'local'
            ? `${endpoint}?format=json`
            : `${endpoint}?format=json&page=${page + 1}&page_size=${rowsPerPage}${query ? `&search=${encodeURIComponent(query)}` : ''}`;

    const { fetchData, loading, response, error } = useFetch<M[] | Page<M>>(`${endpoint}?format=json`, {
        method: 'GET',
    });
    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
    } = useFetch<unknown>('', { method: 'DELETE' });

    const load = () => fetchData({ url: listUrl() });

    // Wait for typing to pause before searching.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            setQuery(input.trim());
            setPage(0);
        }, DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [input]);

    // Server mode (and the first request): fetch whenever the page, size or search changes.
    // Learning the mode from the first answer must not trigger a second identical request.
    useEffect(() => {
        if (mode === 'local') return;
        load();
    }, [page, rowsPerPage, query]);

    useEffect(() => {
        if (isPage<M>(response)) {
            setMode('server');
            setItems(response.results);
            setCount(response.count);
        } else if (Array.isArray(response)) {
            setMode('local'); // older Farm Calendar: the whole list, searched here
            setItems(response);
        }
    }, [response]);

    useEffect(() => {
        if (deleteError) notify('error', `Couldn't delete the ${singular}. ${deleteError.message}`);
    }, [deleteError]);

    useEffect(() => {
        if (!deleteResponse) return;
        notify('success', `${capitalised} deleted.`);
        if (mode === 'server' && items?.length === 1 && page > 0) setPage(page - 1);
        else load();
    }, [deleteResponse]);

    const visibleItems = useMemo(() => {
        if (!items) return [];
        if (mode !== 'local' || !query) return items;
        const words = query.toLowerCase().split(/\s+/);
        return items.filter((item) => {
            const text = `${item.hasCommercialName} ${item.hasActiveSubstance} ${item.isTargetedTowards}`.toLowerCase();
            return words.every((w) => text.includes(w));
        });
    }, [items, mode, query]);

    const rows: Row[] = visibleItems.map((item) => ({
        id: item['@id'].split(':').pop() ?? '',
        hasCommercialName: item.hasCommercialName,
        hasActiveSubstance: item.hasActiveSubstance,
        isTargetedTowards: item.isTargetedTowards,
        extra: extraColumn.value(item),
        hasCost: item.hasCost,
        isPricePer: item.isPricePer,
        actions: '',
    }));

    const total = mode === 'server' ? count : rows.length;

    const headCells: readonly HeadCell<Row>[] = [
        { id: 'hasCommercialName', numeric: false, label: 'Commercial name' },
        { id: 'hasActiveSubstance', numeric: false, label: 'Active substance' },
        { id: 'isTargetedTowards', numeric: false, label: 'Target' },
        { id: 'extra', numeric: extraColumn.numeric, label: extraColumn.label },
        { id: 'hasCost', numeric: true, label: 'Cost' },
        { id: 'isPricePer', numeric: false, label: 'Per' },
        {
            id: 'actions',
            numeric: false,
            label: 'Actions',
            disableSort: true,
            renderCell: (row) => (
                <Stack direction="row" spacing={0.5}>
                    <Tooltip title="Edit">
                        <span>
                            <IconButton
                                aria-label={`Edit ${row.hasCommercialName}`}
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
                                aria-label={`Delete ${row.hasCommercialName}`}
                                color="error"
                                disabled={!canDelete}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPendingDelete({ id: row.id, label: row.hasCommercialName });
                                    showDialog({
                                        title: `Delete ${singular} "${row.hasCommercialName}"?`,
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

    const handleDelete = () => {
        if (!pendingDelete) return;
        deleteFetchData({ url: `${endpoint}${pendingDelete.id}/` });
        setPendingDelete(null);
    };

    const onAdded = () => {
        setAdding(false);
        if (page !== 0)
            setPage(0); // newest first: the new entry is on the first page
        else load();
    };

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                <TextField
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Search by name, active substance or target"
                    inputProps={{ 'aria-label': `Search ${plural}` }}
                    sx={{ flex: 1, maxWidth: { sm: 520 } }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                    }}
                />
                {canAdd && (
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAdding((v) => !v)}>
                        Add {singular}
                    </Button>
                )}
            </Stack>

            <Collapse in={adding} unmountOnExit>
                <Card>
                    <CardContent>
                        <Typography variant="h6" component="h2" gutterBottom>
                            Add {singular}
                        </Typography>
                        <AddForm onAction={onAdded} />
                    </CardContent>
                </Card>
            </Collapse>

            {error && <LoadError what={`the ${plural}`} error={error} onRetry={load} />}

            {!error && items === null && <Skeleton variant="rectangular" height={240} />}

            {!error && items !== null && (
                <Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {total.toLocaleString('en-GB')} {total === 1 ? singular : plural}
                        {query ? ` matching "${query}"` : ''}
                    </Typography>
                    <Box sx={{ height: 4 }}>{loading && <LinearProgress />}</Box>
                    <GenericSortableTable
                        data={rows}
                        headCells={headCells}
                        onRowClick={(row) => navigate(`${detailPath}/${row.id}`)}
                        emptyMessage={query ? `No ${plural} match "${query}".` : `No ${plural} yet.`}
                        serverPagination={
                            mode === 'server'
                                ? {
                                      count,
                                      page,
                                      rowsPerPage,
                                      onPageChange: setPage,
                                      onRowsPerPageChange: (n) => {
                                          setRowsPerPage(n);
                                          setPage(0);
                                      },
                                  }
                                : undefined
                        }
                    />
                </Box>
            )}
            <GenericDialog {...dialogProps} onYes={handleDelete} />
        </Box>
    );
};

export default CatalogueListPage;
