import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { PesticideModel } from '@models/Pesticide';
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SaveIcon from '@mui/icons-material/Save';
import { DeleteSection, DetailHeader, SaveBar } from '@components/shared/DetailPage/DetailPage';
import { deleteConsequence } from '@utils/deleteConsequences';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { failureMessage } from '@utils/formValidation';
import SuggestField from '@components/shared/SuggestField/SuggestField';
import { PESTICIDE_TARGETS, PRICE_UNITS } from '@data/treatmentLists';
import {
    ActiveSubstanceField,
    CommercialNameField,
    TargetedTowardsField,
} from '@pages/dashboard/services/FarmCalendar/Catalogue/CatalogueFields';
import { PESTICIDE_CATALOGUE } from '@pages/dashboard/services/FarmCalendar/Catalogue/catalogueSuggestions';
import {
    EMPTY_PESTICIDE_FORM,
    PESTICIDE_REQUIRED_KEYS,
    PesticideField,
    PesticideFormValues,
    pesticideBody,
    pesticideFormFrom,
    pesticideProblems,
} from './AddPesticide/AddPesticide.types';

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
        { method: 'GET' },
    );

    const {
        fetchData: patchFetchData,
        response: patchResponse,
        error: patchError,
        loading: patchLoading,
    } = useFetch<PesticideModel>(`proxy/farmcalendar/api/v1/Pesticides/${id}/?format=json`, { method: 'PATCH' });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<boolean>(`proxy/farmcalendar/api/v1/Pesticides/${id}/?format=json`, { method: 'DELETE' });

    const { showSnackbar } = useSnackbar();
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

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
        setPesticide((prev) => (prev ? { ...prev, [name]: value } : prev));
    };
    const setField = (k: PesticideField) => (value: string) =>
        setPesticide((prev) => (prev ? { ...prev, [k]: value } : prev));

    // Rules for new values (the price unit) apply only to changed fields, so older entries stay editable;
    // the catalogue is searched only for changed fields too.
    const saved = response ? pesticideFormFrom(response) : undefined;
    const { missing, invalid, ok } = pesticideProblems(pesticide ?? EMPTY_PESTICIDE_FORM, saved);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: PesticideField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: PesticideField) => ({
        required: isReq(k),
        error: Boolean(problemFor(k)),
        helperText: problemFor(k),
    });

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
                    <DetailHeader title={pesticide.hasCommercialName || 'Pesticide'} />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <CommercialNameField
                                        catalogue={PESTICIDE_CATALOGUE}
                                        canEdit={canEdit}
                                        ownId={id}
                                        saved={saved?.hasCommercialName}
                                        value={pesticide.hasCommercialName}
                                        onChange={setField('hasCommercialName')}
                                        {...fieldProps('hasCommercialName')}
                                    />
                                    <ActiveSubstanceField
                                        catalogue={PESTICIDE_CATALOGUE}
                                        canEdit={canEdit}
                                        saved={saved?.hasActiveSubstance}
                                        value={pesticide.hasActiveSubstance}
                                        onChange={setField('hasActiveSubstance')}
                                        {...fieldProps('hasActiveSubstance')}
                                    />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TargetedTowardsField
                                        catalogue={PESTICIDE_CATALOGUE}
                                        fixed={PESTICIDE_TARGETS}
                                        canEdit={canEdit}
                                        saved={saved?.isTargetedTowards}
                                        value={pesticide.isTargetedTowards}
                                        onChange={setField('isTargetedTowards')}
                                        {...fieldProps('isTargetedTowards')}
                                    />
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { inputMode: 'numeric' },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Preharvest interval (days)"
                                        name="hasPreharvestInterval"
                                        value={pesticide.hasPreharvestInterval}
                                        onChange={handleChange}
                                        {...fieldProps('hasPreharvestInterval')}
                                    />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { inputMode: 'decimal' },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Cost"
                                        name="hasCost"
                                        value={pesticide.hasCost}
                                        onChange={handleChange}
                                        {...fieldProps('hasCost')}
                                    />
                                    <SuggestField
                                        label="Price per (unit)"
                                        name="isPricePer"
                                        suggestions={PRICE_UNITS}
                                        canEdit={canEdit}
                                        value={pesticide.isPricePer}
                                        onChange={setField('isPricePer')}
                                        {...fieldProps('isPricePer')}
                                    />
                                </Stack>
                                <TextField
                                    slotProps={{ input: { readOnly: !canEdit } }}
                                    fullWidth
                                    margin="normal"
                                    multiline
                                    rows={3}
                                    label="Description"
                                    name="description"
                                    value={pesticide.description}
                                    onChange={handleChange}
                                />
                            </Stack>
                        </CardContent>
                    </Card>
                    <SaveBar>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<SaveIcon />}
                            loading={patchLoading}
                            loadingPosition="start"
                            disabled={!canEdit}
                            onClick={handleSave}
                        >
                            Save changes
                        </Button>
                    </SaveBar>
                    <DeleteSection
                        thing="pesticide"
                        name={pesticide.hasCommercialName || undefined}
                        consequence={deleteConsequence('pesticide')}
                        onConfirm={handleDelete}
                        canDelete={canDelete && !patchLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
        </>
    );
};

export default EditPesticidePage;
