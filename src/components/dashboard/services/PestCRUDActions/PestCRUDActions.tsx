import {
    Box,
    Button,
    Card,
    CardContent,
    IconButton,
    TextField,
    Typography,
    Stack,
    Divider,
    useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { useState, useEffect } from 'react';
import { PestCRUDActionsProps } from './PestCRUDActions.types';
import { PestModel } from '@models/Pest';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import useDialog from '@hooks/useDialog';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import { failureMessage, numberProblem, problemsOf, requiredProblem } from '@utils/formValidation';
import {
    EMPTY_MODEL_SOURCE,
    ModelSourceForm,
    modelSourceBody,
    modelSourceFormFrom,
    modelSourceProblems,
} from '@utils/modelSource';
import ModelSourceFields from '@components/shared/ModelSource/ModelSourceFields';
import { useSession } from '@contexts/SessionContext';

/** EPPO codes are 5 or 6 capital letters or digits, e.g. VENTIN for apple scab. */
const EPPO_CODE = /^[A-Z0-9]{5,6}$/;
/** Base temperature (°C) below which the pest doesn't develop; the service stores whole degrees. */
const BASE_TEMP_RULES = { min: -10, max: 40, decimals: 0 };
/** GDD thresholds are whole numbers from 0 to 100000 on the service (its MAX_GDD). */
const GDD_RULES = { min: 0, max: 100000, decimals: 0 };

/** Empty number fields are held as NaN. */
const asText = (n: number) => (Number.isNaN(n) ? '' : n);

type PestField = 'name' | 'description' | 'eppo_code' | 'base_gdd';
type GddField = 'start' | 'end' | 'descriptor';

/** What is wrong with the form. "Required." only when showRequired is set; other problems right away. */
const pestProblems = (form: PestModel, showRequired: boolean, savedEppo = '') => {
    const required = (value: string | number) => (showRequired ? requiredProblem(value) : undefined);
    const eppo = form.eppo_code?.trim() ?? '';
    const fields = problemsOf<PestField>({
        name: required(form.name ?? ''),
        description: required(form.description ?? ''),
        // The service checks a changed code only, so a pest saved earlier with another code can still be edited.
        eppo_code:
            required(eppo) ??
            (eppo && eppo !== savedEppo && !EPPO_CODE.test(eppo)
                ? 'Use the 5- or 6-character EPPO code, e.g. VENTIN.'
                : undefined),
        base_gdd: required(asText(form.base_gdd)) ?? numberProblem(asText(form.base_gdd), BASE_TEMP_RULES),
    });
    const points = form.gdd_points.map((p) =>
        problemsOf<GddField>({
            start: required(asText(p.start)) ?? numberProblem(asText(p.start), GDD_RULES),
            end:
                required(asText(p.end)) ??
                numberProblem(asText(p.end), GDD_RULES) ??
                (!Number.isNaN(p.start) && !Number.isNaN(p.end) && p.end <= p.start
                    ? 'Must be more than the start.'
                    : undefined),
            descriptor: required(p.descriptor ?? ''),
        }),
    );
    const any = Object.keys(fields).length > 0 || points.some((p) => Object.keys(p).length > 0);
    return { fields, points, any };
};

/** The form as it is sent: text without spaces around it, as the service stores it (it refuses text of only spaces). */
const toPayload = (form: PestModel): PestModel => ({
    ...form,
    name: (form.name ?? '').trim(),
    description: (form.description ?? '').trim(),
    eppo_code: (form.eppo_code ?? '').trim(),
    gdd_points: form.gdd_points.map((p) => ({ ...p, descriptor: (p.descriptor ?? '').trim() })),
});

const createEmptyPest = () => ({
    id: '',
    name: '',
    description: '',
    eppo_code: '',
    base_gdd: NaN,
    gdd_points: [
        {
            id: 0,
            start: NaN,
            end: NaN,
            descriptor: '',
        },
    ],
});

const PestCRUDActions: React.FC<PestCRUDActionsProps> = ({ pest, onAction, canEdit, canDelete }) => {
    const theme = useTheme();
    const { session } = useSession();

    const [formData, setFormData] = useState<PestModel | undefined>();
    // Who made the pest's model and where its values come from; required by the service for a new pest.
    const [source, setSource] = useState<ModelSourceForm>({ ...EMPTY_MODEL_SOURCE });
    const [showErrors, setShowErrors] = useState(false);

    useEffect(() => {
        setFormData(pest || createEmptyPest());
        setSource(pest ? modelSourceFormFrom(pest) : { ...EMPTY_MODEL_SOURCE });
        setShowErrors(false);
    }, [pest]);

    const handleAddGddPoint = () => {
        if (!formData?.gdd_points) return;
        const lastPoint = formData.gdd_points[formData.gdd_points.length - 1];
        if (isNaN(lastPoint.end)) return;

        const newPoint: PestModel['gdd_points'][0] = {
            id: Date.now(),
            start: lastPoint.end,
            end: NaN,
            descriptor: '',
        };

        setFormData({ ...formData, gdd_points: [...formData.gdd_points, newPoint] });
    };

    const { dialogProps, showDialog } = useDialog();

    const handleCloseDialog = () => {
        dialogProps.onClose();
    };

    const { showSnackbar } = useSnackbar();

    const { fetchData, response, error, loading } = useFetch<PestModel>(`proxy/pdm/api/v1/disease/`, {
        method: 'POST',
    });

    const {
        fetchData: patchFetchData,
        response: patchResponse,
        error: patchError,
        loading: patchLoading,
    } = useFetch<unknown>(`proxy/pdm/api/v1/disease/${pest?.id}/`, { method: 'PATCH' });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<unknown>(`proxy/pdm/api/v1/disease/${pest?.id}/`, {
        method: 'DELETE',
        body: formData,
    });

    useEffect(() => {
        if (response) {
            // Start the next pest from an empty form.
            setFormData(createEmptyPest());
            setSource({ ...EMPTY_MODEL_SOURCE });
            setShowErrors(false);
            onAction?.();
            showSnackbar('success', 'Pest added.');
        }
    }, [response]);

    useEffect(() => {
        if (patchResponse) {
            onAction?.();
            showSnackbar('success', 'Pest saved.');
        }
    }, [patchResponse]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the pest.", error));
    }, [error]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the pest.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (deleteResponse) {
            onAction?.();
            showSnackbar('success', 'Pest deleted.');
        }
    }, [deleteResponse]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the pest.", deleteError));
    }, [deleteError]);

    const handleRemoveGddPoint = () => {
        if (!formData?.gdd_points || formData.gdd_points.length <= 1) return;
        const updatedGddPoints = formData.gdd_points.slice(0, -1);
        setFormData({ ...formData, gdd_points: updatedGddPoints });
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const isNumericField = name === 'base_gdd';
        // EPPO codes are written in capitals.
        const finalValue = isNumericField ? parseFloat(value) : name === 'eppo_code' ? value.toUpperCase() : value;
        setFormData((prev) => (prev ? { ...prev, [name]: finalValue } : undefined));
    };

    const handleGddPointChange = (index: number, e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (!formData) return;

        const { name, value } = e.target;
        const isNumericField = name === 'start' || name === 'end';
        const finalValue = isNumericField ? parseFloat(value) : value;

        const updatedGddPoints = formData.gdd_points.map((point, i) =>
            i === index ? { ...point, [name]: finalValue } : point,
        );

        if (name === 'end' && index < updatedGddPoints.length - 1) {
            updatedGddPoints[index + 1].start = finalValue as number;
        }

        setFormData({ ...formData, gdd_points: updatedGddPoints });
    };

    /** Shows what is wrong instead of a disabled button with no explanation. */
    const readyToSave = () => {
        if (!formData) return false;
        const sourceOk = Object.keys(modelSourceProblems(source, true)).length === 0;
        if (sourceOk && !pestProblems(formData, true, pest?.eppo_code?.trim()).any) return true;
        setShowErrors(true);
        showSnackbar('error', 'Check the highlighted fields.');
        return false;
    };

    const handlePost = () => {
        if (loading || !readyToSave() || !formData) return;
        fetchData({ body: { ...toPayload(formData), ...modelSourceBody(source) } });
    };

    const handlePatch = () => {
        if (patchLoading || !readyToSave() || !formData) return;
        patchFetchData({ body: { ...toPayload(formData), ...modelSourceBody(source) } });
    };

    const handleDelete = () => {
        if (deleteLoading) return;
        deleteFetchData();
    };

    if (!formData) {
        return null;
    }

    const lastGddPoint = formData.gdd_points[formData.gdd_points.length - 1];
    const isAddDisabled = !lastGddPoint || isNaN(lastGddPoint.end);

    const problems = pestProblems(formData, showErrors, pest?.eppo_code?.trim());

    return (
        <>
            <Box
                component="form"
                noValidate
                autoComplete="off"
                sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}
            >
                <Stack direction={'column'} spacing={2}>
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth
                        margin="normal"
                        label="Pest name"
                        name="name"
                        value={formData.name ?? ''}
                        onChange={handleChange}
                        required
                        error={!!problems.fields.name}
                        helperText={problems.fields.name}
                    />
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth
                        margin="normal"
                        label="Pest description"
                        name="description"
                        value={formData.description ?? ''}
                        onChange={handleChange}
                        required
                        error={!!problems.fields.description}
                        helperText={problems.fields.description}
                    />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth
                            margin="normal"
                            label="EPPO code"
                            name="eppo_code"
                            value={formData.eppo_code ?? ''}
                            onChange={handleChange}
                            required
                            error={!!problems.fields.eppo_code}
                            helperText={problems.fields.eppo_code}
                        />
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth
                            margin="normal"
                            label="Base temperature (°C)"
                            name="base_gdd"
                            type="number"
                            value={isNaN(formData.base_gdd) ? '' : formData.base_gdd}
                            onChange={handleChange}
                            required
                            error={!!problems.fields.base_gdd}
                            helperText={problems.fields.base_gdd}
                        />
                    </Stack>
                </Stack>

                <ModelSourceFields
                    value={source}
                    onChange={setSource}
                    problems={modelSourceProblems(source, showErrors)}
                    canEdit={canEdit}
                    of="the pest's degree-day model"
                    canVerify={!!session?.profile?.is_platform_admin}
                    setBy={pest?.validation_set_by}
                    setAt={pest?.validation_set_at}
                />

                <Typography variant="h6">GDD points</Typography>

                {formData.gdd_points.map((gddp, index) => {
                    const isLastPoint = index === formData.gdd_points.length - 1;
                    const shouldShowRemoveButton = isLastPoint && formData.gdd_points.length > 1;
                    const pointProblems = problems.points[index] ?? {};

                    return (
                        <Card key={gddp.id} sx={{ backgroundColor: theme.palette.background.default }}>
                            <CardContent>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <Box sx={{ display: 'flex', gap: 2 }}>
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEdit } }}
                                            label="From (degree days)"
                                            name="start"
                                            type="number"
                                            value={isNaN(gddp.start) ? '' : gddp.start}
                                            onChange={(e) => handleGddPointChange(index, e)}
                                            disabled={index > 0 || formData.gdd_points.length > 1}
                                            required
                                            error={!!pointProblems.start}
                                            helperText={pointProblems.start}
                                        />
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEdit } }}
                                            label="To (degree days)"
                                            name="end"
                                            type="number"
                                            value={isNaN(gddp.end) ? '' : gddp.end}
                                            onChange={(e) => handleGddPointChange(index, e)}
                                            disabled={!isLastPoint}
                                            required
                                            error={!!pointProblems.end}
                                            helperText={pointProblems.end}
                                        />
                                    </Box>
                                    <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ width: '100%' }}>
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEdit } }}
                                            fullWidth
                                            label="Descriptor"
                                            name="descriptor"
                                            value={gddp.descriptor ?? ''}
                                            onChange={(e) => handleGddPointChange(index, e)}
                                            sx={{ flexGrow: 1 }}
                                            required
                                            error={!!pointProblems.descriptor}
                                            helperText={pointProblems.descriptor}
                                        />
                                        {shouldShowRemoveButton && (
                                            <IconButton
                                                sx={{ mt: 1 }}
                                                disabled={!canEdit}
                                                aria-label="remove"
                                                onClick={handleRemoveGddPoint}
                                            >
                                                <RemoveCircleOutlineIcon />
                                            </IconButton>
                                        )}
                                    </Stack>
                                </Stack>
                            </CardContent>
                        </Card>
                    );
                })}
                {canEdit && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                        <Button
                            variant="outlined"
                            startIcon={<AddIcon />}
                            onClick={handleAddGddPoint}
                            disabled={isAddDisabled}
                        >
                            Add GDD Point
                        </Button>
                    </Box>
                )}
                <Divider />
                {pest && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                        <Button
                            variant="contained"
                            color="error"
                            startIcon={<DeleteIcon />}
                            loading={deleteLoading}
                            loadingPosition="start"
                            disabled={!canDelete}
                            onClick={() => {
                                showDialog({
                                    title: `Are you sure you want to delete this pest?`,
                                    variant: 'yes-no',
                                    children: <></>,
                                });
                            }}
                        >
                            Delete
                        </Button>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<SaveIcon />}
                            loading={patchLoading}
                            loadingPosition="start"
                            disabled={!canEdit}
                            onClick={handlePatch}
                        >
                            Save Changes
                        </Button>
                    </Box>
                )}
                {!pest && (
                    <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-start' }}>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<AddIcon />}
                            loading={loading}
                            loadingPosition="start"
                            onClick={handlePost}
                        >
                            Add pest
                        </Button>
                    </Box>
                )}
            </Box>
            <GenericDialog {...dialogProps} onClose={handleCloseDialog} onYes={handleDelete} />
        </>
    );
};

export default PestCRUDActions;
