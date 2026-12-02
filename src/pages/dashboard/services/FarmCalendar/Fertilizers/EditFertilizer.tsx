import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import { FertilizerModel } from "@models/Fertilizer";
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import SaveIcon from '@mui/icons-material/Save';
import GenericDialog from "@components/shared/GenericDialog/GenericDialog";
import { DetailHeader, SaveBar } from "@components/shared/DetailPage/DetailPage";
import useDialog from "@hooks/useDialog";
import { ServiceContextType } from "@layouts/services/FarmCalendarLayout";
import { failureMessage } from "@utils/formValidation";
import { useNpkConcentration } from "@hooks/useApiFields";
import {
    EMPTY_FERTILIZER_FORM, FERTILIZER_REQUIRED_KEYS, FertilizerField, FertilizerFormValues,
    NPK_HINT, fertilizerBody, fertilizerFormFrom, fertilizerProblems,
} from "./AddFertilizer/AddFertilizer.types";

const isReq = (k: FertilizerField) => FERTILIZER_REQUIRED_KEYS.has(k);

const EditFertilizerPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { id } = useParams();

    const [fertilizer, setFertilizer] = useState<FertilizerFormValues>();
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<FertilizerModel>(
        `proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`,
        { method: 'GET' }
    );

    const { fetchData: patchFetchData, response: patchResponse, error: patchError, loading: patchLoading } = useFetch<FertilizerModel>(
        `proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`,
        { method: 'PATCH' }
    );

    const { fetchData: deleteFetchData, response: deleteResponse, error: deleteError, loading: deleteLoading } = useFetch<boolean>(
        `proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`,
        { method: 'DELETE' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();
    const navigate = useNavigate();

    useEffect(() => { fetchData(); }, []);

    useEffect(() => {
        if (response) setFertilizer(fertilizerFormFrom(response));
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't load the fertiliser.", error));
    }, [error]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the fertiliser.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the fertiliser.", deleteError));
    }, [deleteError]);

    useEffect(() => {
        if (patchResponse) navigate('/fertilizers');
    }, [patchResponse]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFertilizer(prev => prev ? ({ ...prev, [name]: value }) : prev);
    };

    // Whether the Farm Calendar in use takes the concentration as text (an N-P-K ratio) or a number.
    const npkText = useNpkConcentration();
    const { missing, invalid, ok } = fertilizerProblems(fertilizer ?? EMPTY_FERTILIZER_FORM, npkText);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: FertilizerField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: FertilizerField) => ({ required: isReq(k), error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handleSave = () => {
        if (!fertilizer) return;
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        patchFetchData({ body: fertilizerBody(fertilizer, npkText) });
    };

    // Leave the page only once the server confirms the delete; on failure the error message shows.
    useEffect(() => {
        if (deleteResponse) navigate('/fertilizers');
    }, [deleteResponse]);

    const handleDelete = () => {
        deleteFetchData();
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && fertilizer && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader
                        title={fertilizer.hasCommercialName || 'Fertiliser'}
                        thing="fertiliser"
                        canDelete={canDelete}
                        busy={deleteLoading || patchLoading}
                        onDelete={() => showDialog({ title: `Delete fertiliser "${fertilizer.hasCommercialName}"?`, variant: 'yes-no', children: <></> })}
                    />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Commercial name" name="hasCommercialName"
                                        value={fertilizer.hasCommercialName} onChange={handleChange} {...fieldProps('hasCommercialName')} />
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Active substance" name="hasActiveSubstance"
                                        value={fertilizer.hasActiveSubstance} onChange={handleChange} {...fieldProps('hasActiveSubstance')} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Targeted towards" name="isTargetedTowards"
                                        value={fertilizer.isTargetedTowards} onChange={handleChange} {...fieldProps('isTargetedTowards')} />
                                    <TextField slotProps={{ input: { readOnly: !canEdit }, htmlInput: { inputMode: npkText ? 'text' : 'decimal' } }} fullWidth margin="normal" label="Nutrient concentration" name="hasNutrientConcentration"
                                        value={fertilizer.hasNutrientConcentration} onChange={handleChange} {...fieldProps('hasNutrientConcentration')}
                                        helperText={problemFor('hasNutrientConcentration') ?? (npkText ? NPK_HINT : undefined)} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField slotProps={{ input: { readOnly: !canEdit }, htmlInput: { inputMode: 'decimal' } }} fullWidth margin="normal" label="Cost" name="hasCost"
                                        value={fertilizer.hasCost} onChange={handleChange} {...fieldProps('hasCost')} />
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Price per (unit)" name="isPricePer"
                                        value={fertilizer.isPricePer} onChange={handleChange} {...fieldProps('isPricePer')} />
                                </Stack>
                                <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" multiline rows={3}
                                    label="Description" name="description"
                                    value={fertilizer.description} onChange={handleChange} />
                            </Stack>
                        </CardContent>
                    </Card>
                    <SaveBar>
                        <Button variant="contained" color="primary" startIcon={<SaveIcon />}
                            loading={patchLoading} loadingPosition="start"
                            disabled={!canEdit} onClick={handleSave}>
                            Save changes
                        </Button>
                    </SaveBar>
                </Box>
            )}
            <GenericDialog {...dialogProps} onYes={handleDelete} />
            <GenericSnackbar type={snackbarState.type} message={snackbarState.message} open={snackbarState.open} onClose={closeSnackbar} />
        </>
    );
};

export default EditFertilizerPage;
