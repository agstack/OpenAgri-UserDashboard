import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import { PesticideModel } from "@models/Pesticide";
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import SaveIcon from '@mui/icons-material/Save';
import GenericDialog from "@components/shared/GenericDialog/GenericDialog";
import { DetailHeader, SaveBar } from "@components/shared/DetailPage/DetailPage";
import useDialog from "@hooks/useDialog";
import { ServiceContextType } from "@layouts/services/FarmCalendarLayout";
import { failureMessage } from "@utils/formValidation";
import {
    EMPTY_PESTICIDE_FORM, PESTICIDE_REQUIRED_KEYS, PesticideField, PesticideFormValues,
    pesticideBody, pesticideFormFrom, pesticideProblems,
} from "./AddPesticide/AddPesticide.types";

const isReq = (k: PesticideField) => PESTICIDE_REQUIRED_KEYS.has(k);

const EditPesticidePage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { id } = useParams();

    const [pesticide, setPesticide] = useState<PesticideFormValues>();
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<PesticideModel>(
        `proxy/farmcalendar/api/v1/Pesticides/${id}/?format=json`,
        { method: 'GET' }
    );

    const { fetchData: patchFetchData, response: patchResponse, error: patchError, loading: patchLoading } = useFetch<PesticideModel>(
        `proxy/farmcalendar/api/v1/Pesticides/${id}/?format=json`,
        { method: 'PATCH' }
    );

    const { fetchData: deleteFetchData, response: deleteResponse, error: deleteError, loading: deleteLoading } = useFetch<boolean>(
        `proxy/farmcalendar/api/v1/Pesticides/${id}/?format=json`,
        { method: 'DELETE' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();
    const { dialogProps, showDialog } = useDialog();
    const navigate = useNavigate();

    useEffect(() => { fetchData(); }, []);

    useEffect(() => {
        if (response) setPesticide(pesticideFormFrom(response));
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't load the pesticide.", error));
    }, [error]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the pesticide.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the pesticide.", deleteError));
    }, [deleteError]);

    useEffect(() => {
        if (patchResponse) navigate('/pesticides');
    }, [patchResponse]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setPesticide(prev => prev ? ({ ...prev, [name]: value }) : prev);
    };

    const { missing, invalid, ok } = pesticideProblems(pesticide ?? EMPTY_PESTICIDE_FORM);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: PesticideField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: PesticideField) => ({ required: isReq(k), error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handleSave = () => {
        if (!pesticide) return;
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        patchFetchData({ body: pesticideBody(pesticide) });
    };

    // Leave the page only once the server confirms the delete; on failure the error message shows.
    useEffect(() => {
        if (deleteResponse) navigate('/pesticides');
    }, [deleteResponse]);

    const handleDelete = () => {
        deleteFetchData();
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && pesticide && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader
                        title={pesticide.hasCommercialName || 'Pesticide'}
                        thing="pesticide"
                        canDelete={canDelete}
                        busy={deleteLoading || patchLoading}
                        onDelete={() => showDialog({ title: `Delete pesticide "${pesticide.hasCommercialName}"?`, variant: 'yes-no', children: <></> })}
                    />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Commercial name" name="hasCommercialName"
                                        value={pesticide.hasCommercialName} onChange={handleChange} {...fieldProps('hasCommercialName')} />
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Active substance" name="hasActiveSubstance"
                                        value={pesticide.hasActiveSubstance} onChange={handleChange} {...fieldProps('hasActiveSubstance')} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Targeted towards" name="isTargetedTowards"
                                        value={pesticide.isTargetedTowards} onChange={handleChange} {...fieldProps('isTargetedTowards')} />
                                    <TextField slotProps={{ input: { readOnly: !canEdit }, htmlInput: { inputMode: 'numeric' } }} fullWidth margin="normal" label="Preharvest interval (days)" name="hasPreharvestInterval"
                                        value={pesticide.hasPreharvestInterval} onChange={handleChange} {...fieldProps('hasPreharvestInterval')} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField slotProps={{ input: { readOnly: !canEdit }, htmlInput: { inputMode: 'decimal' } }} fullWidth margin="normal" label="Cost" name="hasCost"
                                        value={pesticide.hasCost} onChange={handleChange} {...fieldProps('hasCost')} />
                                    <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" label="Price per (unit)" name="isPricePer"
                                        value={pesticide.isPricePer} onChange={handleChange} {...fieldProps('isPricePer')} />
                                </Stack>
                                <TextField slotProps={{ input: { readOnly: !canEdit } }} fullWidth margin="normal" multiline rows={3}
                                    label="Description" name="description"
                                    value={pesticide.description} onChange={handleChange} />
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

export default EditPesticidePage;
