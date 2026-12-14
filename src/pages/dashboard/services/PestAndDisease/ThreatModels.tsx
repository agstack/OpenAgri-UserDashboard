import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import FileChooseButton from '@components/shared/FileChooseButton/FileChooseButton';
import { useOutletContext } from 'react-router-dom';
import { Alert, Box, Button, Divider, Link, Skeleton, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import PublishIcon from '@mui/icons-material/Publish';
import ThreatModelCRUDActions from '@components/dashboard/services/ThreatModelCRUDActions/ThreatModelCRUDActions';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import LoadError from '@components/shared/LoadError/LoadError';
import { AddPanel, ListCount, ListToolbar, matchesSearch } from '@components/shared/ListPage/ListPage';
import { useSession } from '@contexts/SessionContext';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { ServiceContextType } from '@layouts/services/PestAndDiseaseLayout';
import { Crop } from '@models/Crop';
import { ThreatModel } from '@models/ThreatModel';
import { MAX_UPLOAD_MB, fileSizeProblem, fileTypeProblem } from '@utils/formValidation';
import { SESSION_EXPIRED_MESSAGE, messageForStatus, messageFromErrorBody } from '@utils/httpError';
import { refreshSession } from '@utils/tokenRefresh';
import { getApiUrl } from '@utils/apiUrl';
import {
    EMPTY_MODEL_SOURCE,
    ModelSourceForm,
    VALIDATION_LABELS,
    modelSourceBody,
    modelSourceProblems,
} from '@utils/modelSource';
import ModelSourceFields from '@components/shared/ModelSource/ModelSourceFields';

/** Upload limit, shared with GateKeeper (see MAX_UPLOAD_MB). */
const MAX_EXCEL_MB = MAX_UPLOAD_MB;

/** A problem the service found in an imported file; while there are any, it imports nothing. */
interface ImportProblem {
    row?: number;
    column?: string | null;
    message: string;
}

interface ImportFailure {
    message: string;
    problems: ImportProblem[];
}

/** The service refuses a file with {detail: {message, errors: [{row, column, message}]}}; other failures are plain. */
const importFailure = (status: number, body: unknown): ImportFailure => {
    if (status === 401) return { message: SESSION_EXPIRED_MESSAGE, problems: [] };
    const detail = (body as { detail?: unknown } | undefined)?.detail;
    if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
        const { message, errors } = detail as { message?: unknown; errors?: unknown };
        if (typeof message === 'string') {
            return { message, problems: Array.isArray(errors) ? (errors as ImportProblem[]) : [] };
        }
    }
    return { message: messageFromErrorBody(body) ?? messageForStatus(status), problems: [] };
};

/** "Row 3, Humidity (%): Can't read '>abc'. …" */
const problemLine = ({ row, column, message }: ImportProblem) => {
    const where = [row ? `Row ${row}` : '', column ?? ''].filter(Boolean).join(', ');
    return where ? `${where}: ${message}` : message;
};

interface ThreatModelRow {
    id: string;
    commonName: string;
    scientificName: string;
    crop: string;
    label: string;
    madeBy: string;
    validation: string;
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
    const [uploadLoading, setUploadLoading] = useState(false);
    const [importError, setImportError] = useState<ImportFailure | null>(null);
    // Who made the models in the file and where their values come from: sent with the file, given to every model.
    const [importSource, setImportSource] = useState<ModelSourceForm>({ ...EMPTY_MODEL_SOURCE });
    const [importShowErrors, setImportShowErrors] = useState(false);

    const { session, setSession } = useSession();

    const { showSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();

    const {
        fetchData: getFetchData,
        response: getResponse,
        error: getError,
        loading: getLoading,
    } = useFetch<ThreatModel[]>(`proxy/pdm/api/v1/threat-model/`, { method: 'GET' });

    const { fetchData: getCropsFetch, response: cropsResponse } = useFetch<Crop[]>(`proxy/pdm/api/v1/crop/`, {
        method: 'GET',
    });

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

    const cropNameById = useMemo(() => {
        const map = new Map<string, string>();
        crops.forEach((c) => map.set(c.id, c.name));
        return map;
    }, [crops]);

    const rows: ThreatModelRow[] = useMemo(
        () =>
            (threatModels ?? [])
                .map((tm) => ({
                    id: tm.id,
                    commonName: tm.common_name,
                    scientificName: tm.scientific_name,
                    crop: cropNameById.get(tm.crop_id) ?? '',
                    label: tm.label ?? '',
                    madeBy: tm.author ? (tm.version ? `${tm.author} ${tm.version}` : tm.author) : '—',
                    validation: VALIDATION_LABELS[tm.validation_status ?? 'unknown'],
                }))
                .filter((r) => matchesSearch(query, r.commonName, r.scientificName, r.crop, r.label, r.madeBy)),
        [threatModels, cropNameById, query],
    );

    const headCells: readonly HeadCell<ThreatModelRow>[] = [
        { id: 'commonName', numeric: false, label: 'Common name' },
        { id: 'scientificName', numeric: false, label: 'Scientific name' },
        { id: 'crop', numeric: false, label: 'Crop' },
        { id: 'label', numeric: false, label: 'Label' },
        { id: 'madeBy', numeric: false, label: 'Made by' },
        { id: 'validation', numeric: false, label: 'Validation' },
    ];

    const handleRowClick = (row: ThreatModelRow) => {
        const tm = threatModels?.find((t) => t.id === row.id);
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
        const problem =
            fileTypeProblem(file, ['.xlsx']) ??
            fileSizeProblem(file, MAX_EXCEL_MB) ??
            (file.size === 0 ? 'The file is empty.' : undefined);
        setFileProblem(problem ? `${file.name}: ${problem}` : null);
        setSelectedFile(problem ? null : file);
        setImportError(null);
    };

    /**
     * Sends the file with fetch rather than useFetch, which keeps only one flattened message,
     * so the problems listed in a refusal can be shown. Renews the session once on a 401, like useFetch.
     */
    const uploadExcel = async (file: File) => {
        const apiUrl = getApiUrl();
        const send = (token?: string) => {
            const body = new FormData();
            body.append('file', file);
            Object.entries(modelSourceBody(importSource)).forEach(([key, value]) => {
                if (value) body.append(key, value);
            });
            return fetch(`${apiUrl}proxy/pdm/api/v1/threat-model/import-excel/`, {
                method: 'POST',
                body,
                headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            });
        };
        const token = session?.user?.token;
        let res = await send(token);
        if (res.status === 401 && token) {
            const tokens = await refreshSession(apiUrl, { access: token, refresh: session?.user?.refresh_token });
            if (tokens) {
                setSession((prev) =>
                    prev
                        ? { ...prev, user: { ...prev.user, token: tokens.access, refresh_token: tokens.refresh } }
                        : null,
                );
                res = await send(tokens.access);
            }
        }
        return res;
    };

    const handleSubmit = async () => {
        if (uploadLoading) return;
        if (!selectedFile) {
            showSnackbar('error', fileProblem ?? 'Choose an .xlsx file first.');
            return;
        }
        if (Object.keys(modelSourceProblems(importSource, true)).length) {
            setImportShowErrors(true);
            showSnackbar('error', 'Say who made the models and where their values come from.');
            return;
        }
        setUploadLoading(true);
        setImportError(null);
        try {
            const res = await uploadExcel(selectedFile);
            if (res.ok) {
                getFetchData();
                showSnackbar('success', 'Risk models imported.');
                setAdding(false);
                setSelectedFile(null);
                setImportSource({ ...EMPTY_MODEL_SOURCE });
                setImportShowErrors(false);
                return;
            }
            const failure = importFailure(res.status, await res.json().catch(() => undefined));
            setImportError(failure);
            showSnackbar('error', `Couldn't import the risk models. ${failure.message}`);
        } catch {
            // No answer at all (offline, server down).
            showSnackbar('error', `Couldn't import the risk models. ${messageForStatus(0)}`);
        } finally {
            setUploadLoading(false);
        }
    };

    const onAfterEdit = () => {
        getFetchData();
        handleCloseDialog();
    };

    return (
        <>
            <Box display="flex" flexDirection="column" gap={2}>
                <Typography color="text.secondary">
                    Each risk model describes the weather one disease or pest likes on one crop. Disease and pest risk
                    compares the forecast with its rules to score each day; open a model to see what every field means,
                    or read{' '}
                    <Link component={RouterLink} to="/help#crop-protection">
                        Help › Crop protection
                    </Link>
                    .
                </Typography>
                <ListToolbar
                    search={{
                        value: query,
                        onChange: setQuery,
                        placeholder: 'Search by name, crop or label',
                        label: 'Search risk models',
                    }}
                    add={
                        canAdd
                            ? { label: 'Add risk model', open: adding, onToggle: () => setAdding((v) => !v) }
                            : undefined
                    }
                />
                <AddPanel open={adding} title="Add risk model">
                    <Box display="flex" flexDirection="column" gap={3}>
                        <Box>
                            <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }} gutterBottom>
                                Bulk import from Excel
                            </Typography>
                            <Typography variant="body1">
                                Upload an Excel file containing risk model definitions.
                            </Typography>
                            <Typography variant="body1" gutterBottom>
                                The file needs to have <b>.xlsx</b> as its extension and be at most {MAX_EXCEL_MB} MB.
                            </Typography>
                            <Box sx={{ my: 2 }}>
                                <ModelSourceFields
                                    value={importSource}
                                    onChange={setImportSource}
                                    problems={modelSourceProblems(importSource, importShowErrors)}
                                    of="the models in the file"
                                    cannotVerifyReason="The models of a file can be marked at most 'From the literature'; a platform admin can raise them one by one afterwards."
                                />
                            </Box>
                            <Alert severity={fileProblem ? 'error' : selectedFile ? 'success' : 'info'} sx={{ my: 1 }}>
                                {fileProblem ??
                                    (selectedFile
                                        ? `${selectedFile.name} selected. Press Submit to import it.`
                                        : 'Choose a file to import.')}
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
                            {importError && (
                                <Alert severity="error" sx={{ mt: 1 }}>
                                    {importError.message}
                                    {importError.problems.length > 0 && (
                                        <Box
                                            component="ul"
                                            sx={{ m: 0, mt: 1, pl: 2.5, maxHeight: 240, overflowY: 'auto' }}
                                        >
                                            {importError.problems.map((problem, i) => (
                                                <li key={i}>{problemLine(problem)}</li>
                                            ))}
                                        </Box>
                                    )}
                                </Alert>
                            )}
                        </Box>
                        <Divider />
                        <Box>
                            <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }} gutterBottom>
                                Create a single risk model
                            </Typography>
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
                        <ListCount
                            count={rows.length}
                            singular="risk model"
                            plural="risk models"
                            where={query ? `matching "${query}"` : undefined}
                            loading={getLoading}
                        />
                        <GenericSortableTable
                            data={rows}
                            headCells={headCells}
                            onRowClick={handleRowClick}
                            emptyMessage={
                                query
                                    ? 'No risk models match your search.'
                                    : `No risk models yet.${canAdd ? ' Add the first one with "Add risk model".' : ''}`
                            }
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
