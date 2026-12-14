import { Box, Button, Stack, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { FertilizerModel } from '@models/Fertilizer';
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
    AddFertilizerProps,
    EMPTY_FERTILIZER_FORM,
    fertilizerFieldRequired,
    FertilizerField,
    FertilizerFormValues,
    NPK_HINT,
    fertilizerBody,
    fertilizerProblems,
    useNpkOptional,
} from './AddFertilizer.types';

const AddFertilizer: React.FC<AddFertilizerProps> = ({ onAction }) => {
    const [formData, setFormData] = useState<FertilizerFormValues>({ ...EMPTY_FERTILIZER_FORM });
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<FertilizerModel>(
        'proxy/farmcalendar/api/v1/Fertilizers/',
        { method: 'POST' },
    );

    const { showSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Fertiliser added.');
            setFormData({ ...EMPTY_FERTILIZER_FORM });
            setShowErrors(false);
            onAction?.();
        }
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the fertiliser.", error));
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };
    const setField = (k: FertilizerField) => (value: string) => setFormData((prev) => ({ ...prev, [k]: value }));

    // Whether the Farm Calendar in use takes the concentration as text (an N-P-K ratio) or a number.
    const npkText = useNpkConcentration();
    const npkOptional = useNpkOptional();
    const { missing, invalid, ok } = fertilizerProblems(formData, npkText, undefined, npkOptional);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: FertilizerField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: FertilizerField) => ({
        required: fertilizerFieldRequired(k, npkOptional),
        error: Boolean(problemFor(k)),
        helperText: problemFor(k),
    });

    const handlePost = () => {
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({ body: fertilizerBody(formData, npkText) });
    };

    return (
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Stack direction={'column'} spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <CommercialNameField
                        catalogue={FERTILISER_CATALOGUE}
                        value={formData.hasCommercialName}
                        onChange={setField('hasCommercialName')}
                        {...fieldProps('hasCommercialName')}
                    />
                    <ActiveSubstanceField
                        catalogue={FERTILISER_CATALOGUE}
                        value={formData.hasActiveSubstance}
                        onChange={setField('hasActiveSubstance')}
                        {...fieldProps('hasActiveSubstance')}
                    />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TargetedTowardsField
                        catalogue={FERTILISER_CATALOGUE}
                        fixed={FERTILISER_TARGETS}
                        value={formData.isTargetedTowards}
                        onChange={setField('isTargetedTowards')}
                        {...fieldProps('isTargetedTowards')}
                    />
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Nutrient concentration"
                        name="hasNutrientConcentration"
                        slotProps={{ htmlInput: { inputMode: npkText ? 'text' : 'decimal' } }}
                        value={formData.hasNutrientConcentration}
                        onChange={handleChange}
                        {...fieldProps('hasNutrientConcentration')}
                        helperText={problemFor('hasNutrientConcentration') ?? (npkText ? NPK_HINT : undefined)}
                    />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Cost"
                        name="hasCost"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        value={formData.hasCost}
                        onChange={handleChange}
                        {...fieldProps('hasCost')}
                    />
                    <SuggestField
                        label="Price per (unit)"
                        name="isPricePer"
                        suggestions={PRICE_UNITS}
                        value={formData.isPricePer}
                        onChange={setField('isPricePer')}
                        {...fieldProps('isPricePer')}
                    />
                </Stack>
                <TextField
                    fullWidth
                    margin="normal"
                    multiline
                    rows={3}
                    label="Description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                />
            </Stack>
            <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    loading={loading}
                    loadingPosition="start"
                    onClick={handlePost}
                >
                    Add fertiliser
                </Button>
            </Box>
        </Box>
    );
};

export default AddFertilizer;
