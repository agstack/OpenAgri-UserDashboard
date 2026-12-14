import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Box, Skeleton } from '@mui/material';
import PestCRUDActions from '@components/dashboard/services/PestCRUDActions/PestCRUDActions';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import LoadError from '@components/shared/LoadError/LoadError';
import { AddPanel, ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import { ServiceContextType } from '@layouts/services/PestAndDiseaseLayout';
import { PestModel, PestsResponseModel } from '@models/Pest';
import { VALIDATION_LABELS } from '@utils/modelSource';

interface PestRow {
    id: string;
    name: string;
    eppoCode: string;
    /** Temperature (°C) below which the pest doesn't develop; the base of its growing degree days. */
    baseTemperature: number;
    madeBy: string;
    validation: string;
}

const PestsPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    /** The last list loaded; null until the first load finishes, so a reload keeps the table on screen. */
    const [pests, setPests] = useState<PestModel[] | null>(null);
    const [selectedPest, setSelectedPest] = useState<PestModel | undefined>(undefined);
    const [query, setQuery] = useState('');
    const [adding, setAdding] = useState(false);

    const {
        fetchData: getFetchData,
        response: getResponse,
        error: getError,
        loading: getLoading,
    } = useFetch<PestsResponseModel>(`proxy/pdm/api/v1/disease/`, { method: 'GET' });

    const { dialogProps, showDialog } = useDialog();

    useEffect(() => {
        getFetchData();
    }, []);

    useEffect(() => {
        if (Array.isArray(getResponse?.diseases)) setPests(getResponse.diseases);
    }, [getResponse]);

    const rows: PestRow[] = useMemo(
        () =>
            (pests ?? [])
                .filter((p) => matchesSearch(query, p.name, p.eppo_code, p.author ?? ''))
                .map((p) => ({
                    id: p.id,
                    name: p.name,
                    eppoCode: p.eppo_code,
                    baseTemperature: p.base_gdd,
                    madeBy: p.author ? (p.version ? `${p.author} ${p.version}` : p.author) : '—',
                    validation: VALIDATION_LABELS[p.validation_status ?? 'unknown'],
                })),
        [pests, query],
    );

    const headCells: readonly HeadCell<PestRow>[] = [
        { id: 'name', numeric: false, label: 'Pest' },
        { id: 'eppoCode', numeric: false, label: 'EPPO code' },
        { id: 'baseTemperature', numeric: true, label: 'Base temperature (°C)' },
        { id: 'madeBy', numeric: false, label: 'Made by' },
        { id: 'validation', numeric: false, label: 'Validation' },
    ];

    const handleRowClick = (row: PestRow) => {
        const pest = pests?.find((p) => p.id === row.id);
        if (!pest) return;
        setSelectedPest(pest);
        showDialog({
            title: `Details for ${pest.name}`,
            variant: 'empty',
            children: <></>,
        });
    };

    const handleCloseDialog = () => {
        dialogProps.onClose();
        setSelectedPest(undefined);
    };

    const onAddNewPest = () => {
        setAdding(false);
        getFetchData();
    };

    const onEditPest = () => {
        getFetchData();
        handleCloseDialog();
    };

    return (
        <>
            <Box display="flex" flexDirection="column" gap={2}>
                <ListToolbar
                    search={{
                        value: query,
                        onChange: setQuery,
                        placeholder: 'Search by pest or EPPO code',
                        label: 'Search pests',
                    }}
                    add={canAdd ? { label: 'Add pest', open: adding, onToggle: () => setAdding((v) => !v) } : undefined}
                />
                <AddPanel open={adding} title="Add pest">
                    <PestCRUDActions onAction={onAddNewPest} canEdit={canAdd} canDelete={canDelete} />
                </AddPanel>

                {getError && <LoadError what="the pest list" error={getError} onRetry={() => getFetchData()} />}
                {!getError && !pests && <Skeleton variant="rectangular" height={240} />}
                {!getError && pests && (
                    <Box>
                        <ListCount
                            count={rows.length}
                            singular="pest"
                            plural="pests"
                            where={query ? `matching "${query}"` : undefined}
                            loading={getLoading}
                        />
                        <GenericSortableTable
                            data={rows}
                            headCells={headCells}
                            onRowClick={handleRowClick}
                            emptyMessage={
                                query
                                    ? 'No pests match your search.'
                                    : `No pests yet.${canAdd ? ' Add the first one with "Add pest".' : ''}`
                            }
                        />
                    </Box>
                )}
            </Box>
            <GenericDialog {...dialogProps} onClose={handleCloseDialog}>
                <PestCRUDActions pest={selectedPest} onAction={onEditPest} canEdit={canEdit} canDelete={canDelete} />
            </GenericDialog>
        </>
    );
};

export default PestsPage;
