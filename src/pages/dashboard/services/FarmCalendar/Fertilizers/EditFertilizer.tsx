import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { FertilizerModel } from '@models/Fertilizer';
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SaveIcon from '@mui/icons-material/Save';
import { DeleteSection, DetailHeader, SaveBar } from '@components/shared/DetailPage/DetailPage';
import { deleteConsequence } from '@utils/deleteConsequences';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { failureMessage } from '@utils/formValidation';
import useNpkConcentration from '@hooks/useNpkConcentration';
import SuggestField from '@components/shared/SuggestField/SuggestField';
import { FERTILISER_TARGETS, PRICE_UNITS } from '@data/treatmentLists';
import {
    ActiveSubstanceField,
    CommercialNameField,
    TargetedTowardsField,
} from '@pages/dashboard/services/FarmCalendar/Catalogue/CatalogueFields';
import { FERTILISER_CATALOGUE } from '@pages/dashboard/services/FarmCalendar/Catalogue/catalogueSuggestions';
import {
    EMPTY_FERTILIZER_FORM,
    fertilizerFieldRequired,
    FertilizerField,
    FertilizerFormValues,
    NPK_HINT,
    fertilizerBody,
    fertilizerFormFrom,
    fertilizerProblems,
    useNpkOptional,
} from './AddFertilizer/AddFertilizer.types';

const EditFertilizerPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { id } = useParams();

    const [fertilizer, setFertilizer] = useState<FertilizerFormValues>();
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<FertilizerModel>(
        `proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`,
        { method: 'GET' },
    );

    const {
        fetchData: patchFetchData,
        response: patchResponse,
        error: patchError,
        loading: patchLoading,
    } = useFetch<FertilizerModel>(`proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`, { method: 'PATCH' });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<boolean>(`proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`, { method: 'DELETE' });

    const { showSnackbar } = useSnackbar();
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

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
        setFertilizer((prev) => (prev ? { ...prev, [name]: value } : prev));
    };
    const setField = (k: FertilizerField) => (value: string) =>
        setFertilizer((prev) => (prev ? { ...prev, [k]: value } : prev));

    // Whether the Farm Calendar in use takes the concentration as text (an N-P-K ratio) or a number.
    const npkText = useNpkConcentration();
    // The N-P-K form and the price unit are checked only when changed, so older entries stay editable;
    // the catalogue is searched only for changed fields too.
    const saved = response ? fertilizerFormFrom(response) : undefined;
    const npkOptional = useNpkOptional();
    const { missing, invalid, ok } = fertilizerProblems(
        fertilizer ?? EMPTY_FERTILIZER_FORM,
        npkText,
        saved,
        npkOptional,
    );
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: FertilizerField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: FertilizerField) => ({
        required: fertilizerFieldRequired(k, npkOptional),
        error: Boolean(problemFor(k)),
        helperText: problemFor(k),
    });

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
                    <DetailHeader title={fertilizer.hasCommercialName || 'Fertiliser'} />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <CommercialNameField
                                        catalogue={FERTILISER_CATALOGUE}
                                        canEdit={canEdit}
                                        ownId={id}
                                        saved={saved?.hasCommercialName}
                                        value={fertilizer.hasCommercialName}
                                        onChange={setField('hasCommercialName')}
                                        {...fieldProps('hasCommercialName')}
                                    />
                                    <ActiveSubstanceField
                                        catalogue={FERTILISER_CATALOGUE}
                                        canEdit={canEdit}
                                        saved={saved?.hasActiveSubstance}
                                        value={fertilizer.hasActiveSubstance}
                                        onChange={setField('hasActiveSubstance')}
                                        {...fieldProps('hasActiveSubstance')}
                                    />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TargetedTowardsField
                                        catalogue={FERTILISER_CATALOGUE}
                                        fixed={FERTILISER_TARGETS}
                                        canEdit={canEdit}
                                        saved={saved?.isTargetedTowards}
                                        value={fertilizer.isTargetedTowards}
                                        onChange={setField('isTargetedTowards')}
                                        {...fieldProps('isTargetedTowards')}
                                    />
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { inputMode: npkText ? 'text' : 'decimal' },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Nutrient concentration"
                                        name="hasNutrientConcentration"
                                        value={fertilizer.hasNutrientConcentration}
                                        onChange={handleChange}
                                        {...fieldProps('hasNutrientConcentration')}
                                        helperText={
                                            problemFor('hasNutrientConcentration') ?? (npkText ? NPK_HINT : undefined)
                                        }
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
                                        value={fertilizer.hasCost}
                                        onChange={handleChange}
                                        {...fieldProps('hasCost')}
                                    />
                                    <SuggestField
                                        label="Price per (unit)"
                                        name="isPricePer"
                                        suggestions={PRICE_UNITS}
                                        canEdit={canEdit}
                                        value={fertilizer.isPricePer}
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
                                    value={fertilizer.description}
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
                        thing="fertiliser"
                        name={fertilizer.hasCommercialName || undefined}
                        consequence={deleteConsequence('fertiliser')}
                        onConfirm={handleDelete}
                        canDelete={canDelete && !patchLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
        </>
    );
};

export default EditFertilizerPage;
