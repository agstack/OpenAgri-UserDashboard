import { ChangeEvent, useEffect, useMemo, useState } from "react";
import FileChooseButton from "@components/shared/FileChooseButton/FileChooseButton";
import { useOutletContext } from "react-router-dom";
import { Alert, Box, Button, Divider, Skeleton, Typography } from "@mui/material";
import PublishIcon from '@mui/icons-material/Publish';
import ThreatModelCRUDActions from "@components/dashboard/services/ThreatModelCRUDActions/ThreatModelCRUDActions";
import GenericDialog from "@components/shared/GenericDialog/GenericDialog";
import GenericSortableTable from "@components/shared/GenericSortableTable/GenericSortableTable";
import { HeadCell } from "@components/shared/GenericSortableTable/GenericSortableTable.types";
import LoadError from "@components/shared/LoadError/LoadError";
import { AddPanel, ListCount, ListToolbar, matchesSearch } from "@components/shared/ListPage/ListPage";
import useDialog from "@hooks/useDialog";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import { ServiceContextType } from "@layouts/services/PestAndDiseaseLayout";
import { Crop } from "@models/Crop";
import { ThreatModel } from "@models/ThreatModel";
import { MAX_UPLOAD_MB, failureMessage, fileSizeProblem, fileTypeProblem } from "@utils/formValidation";

/** Upload limit, shared with GateKeeper (see MAX_UPLOAD_MB). */
const MAX_EXCEL_MB = MAX_UPLOAD_MB;

interface ThreatModelRow {
    id: string;
    commonName: string;
    scientificName: string;
    crop: string;
    label: string;
}

const ThreatModelsPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    /** The last list loaded; null until the first load finishes, so a reload keeps the table on screen. */
    const [threatModels, setThreatModels] = useState<ThreatModel[] | null>(null);
    const [crops, setCrops] = useState<Crop[]>([]);
    const [selectedThreatModel, setSelectedThreatModel] = useState<ThreatModel | undefined>(undefined);
    const [query, setQuery] = useState('');
    const [adding, setAdding] = useState(false);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [fileProblem, setFileProblem] = useState<string | null>(null);

    const { showSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();

    const { fetchData: getFetchData, response: getResponse, error: getError, loading: getLoading } = useFetch<ThreatModel[]>(
        `proxy/pdm/api/v1/threat-model/`,
        { method: 'GET' }
    );

    const { fetchData: getCropsFetch, response: cropsResponse } = useFetch<Crop[]>(
        `proxy/pdm/api/v1/crop/`,
        { method: 'GET' }
    );

    const { fetchData: uploadFetchData, response: uploadResponse, error: uploadError, loading: uploadLoading } = useFetch<unknown>(
        `proxy/pdm/api/v1/threat-model/import-excel/`,
        { method: 'POST' }
    );

    useEffect(() => {
        getFetchData();
        getCropsFetch();
    }, []);

    useEffect(() => {
        if (Array.isArray(getResponse)) setThreatModels(getResponse);
    }, [getResponse]);

    useEffect(() => {
        if (Array.isArray(cropsResponse)) setCrops(cropsResponse);
    }, [cropsResponse]);

    useEffect(() => {
        if (uploadResponse) {
            getFetchData();
            showSnackbar('success', 'Risk models imported.');
            setAdding(false);
            setSelectedFile(null);
        }
    }, [uploadResponse]);

    useEffect(() => {
        if (uploadError) {
            showSnackbar('error', failureMessage("Couldn't import the risk models.", uploadError));
        }
    }, [uploadError]);

    const cropNameById = useMemo(() => {
        const map = new Map<string, string>();
        crops.forEach(c => map.set(c.id, c.name));
        return map;
    }, [crops]);

    const rows: ThreatModelRow[] = useMemo(() => (threatModels ?? [])
        .map(tm => ({
            id: tm.id,
            commonName: tm.common_name,
            scientificName: tm.scientific_name,
            crop: cropNameById.get(tm.crop_id) ?? '',
            label: tm.label ?? '',
        }))
        .filter(r => matchesSearch(query, r.commonName, r.scientificName, r.crop, r.label)), [threatModels, cropNameById, query]);

    const headCells: readonly HeadCell<ThreatModelRow>[] = [
        { id: 'commonName', numeric: false, label: 'Common name' },
        { id: 'scientificName', numeric: false, label: 'Scientific name' },
        { id: 'crop', numeric: false, label: 'Crop' },
        { id: 'label', numeric: false, label: 'Label' },
    ];

    const handleRowClick = (row: ThreatModelRow) => {
        const tm = threatModels?.find(t => t.id === row.id);
        if (!tm) return;
        setSelectedThreatModel(tm);
        showDialog({
            title: `Details for ${tm.common_name || tm.scientific_name}`,
            variant: 'empty',
            children: <></>,
        });
    };

    const handleCloseDialog = () => {
        dialogProps.onClose();
        setSelectedThreatModel(undefined);
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = ''; // so choosing the same file again (after fixing it) is noticed
        if (!file) return;
        const problem = fileTypeProblem(file, ['.xlsx'])
            ?? fileSizeProblem(file, MAX_EXCEL_MB)
            ?? (file.size === 0 ? 'The file is empty.' : undefined);
        setFileProblem(problem ? `${file.name}: ${problem}` : null);
        setSelectedFile(problem ? null : file);
    };

    const handleSubmit = async () => {
        if (uploadLoading) return;
        if (!selectedFile) {
            showSnackbar('error', fileProblem ?? 'Choose an .xlsx file first.');
            return;
        }
        const formData = new FormData();
        formData.append('file', selectedFile);
        await uploadFetchData({ body: formData });
    };

    const onAfterEdit = () => {
        getFetchData();
        handleCloseDialog();
    };

    return (
        <>
            <Box display="flex" flexDirection="column" gap={2}>
                <ListToolbar
                    search={{ value: query, onChange: setQuery, placeholder: 'Search by name, crop or label', label: 'Search risk models' }}
                    add={canAdd ? { label: 'Add risk model', open: adding, onToggle: () => setAdding((v) => !v) } : undefined}
                />
                <AddPanel open={adding} title="Add risk model">
                    <Box display="flex" flexDirection="column" gap={3}>
                        <Box>
                            <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }} gutterBottom>Bulk import from Excel</Typography>
                            <Typography variant="body1">
                                Upload an Excel file containing risk model definitions.
                            </Typography>
                            <Typography variant="body1" gutterBottom>
                                The file needs to have <b>.xlsx</b> as its extension and be at most {MAX_EXCEL_MB} MB.
                            </Typography>
                            <Alert severity={fileProblem ? 'error' : selectedFile ? 'success' : 'info'} sx={{ my: 1 }}>
                                {fileProblem ?? (selectedFile ? `${selectedFile.name} selected. Press Submit to import it.` : 'Choose a file to import.')}
                            </Alert>
                            <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={1}>
                                <Box>
                                    <FileChooseButton accept=".xlsx" onChange={handleFileChange} />
                                </Box>
                                <Box>
                                    <Button
                                        onClick={handleSubmit}
                                        startIcon={<PublishIcon />}
                                        loading={uploadLoading}
                                        loadingPosition="start"
                                        variant="contained"
                                    >
                                        Submit
                                    </Button>
                                </Box>
                            </Box>
                        </Box>
                        <Divider />
                        <Box>
                            <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }} gutterBottom>Create a single risk model</Typography>
                            <ThreatModelCRUDActions
                                crops={crops}
                                onAction={() => {
                                    setAdding(false);
                                    getFetchData();
                                }}
                                canEdit={canAdd}
                                canDelete={canDelete}
                            />
                        </Box>
                    </Box>
                </AddPanel>

                {getError && <LoadError what="the risk models" error={getError} onRetry={() => getFetchData()} />}
                {!getError && !threatModels && <Skeleton variant="rectangular" height={240} />}
                {!getError && threatModels && (
                    <Box>
                        <ListCount count={rows.length} singular="risk model" plural="risk models" where={query ? `matching "${query}"` : undefined} loading={getLoading} />
                        <GenericSortableTable
                            data={rows}
                            headCells={headCells}
                            onRowClick={handleRowClick}
                            emptyMessage={query ? 'No risk models match your search.' : `No risk models yet.${canAdd ? ' Add the first one with "Add risk model".' : ''}`}
                        />
                    </Box>
                )}
            </Box>
            <GenericDialog {...dialogProps} onClose={handleCloseDialog}>
                <ThreatModelCRUDActions
                    threatModel={selectedThreatModel}
                    crops={crops}
                    onAction={onAfterEdit}
                    canEdit={canEdit}
                    canDelete={canDelete}
                />
            </GenericDialog>
        </>
    );
};

export default ThreatModelsPage;
