import { Box, Button, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import AddIcon from '@mui/icons-material/Add';
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { FertilizerModel } from "@models/Fertilizer";
import { failureMessage } from "@utils/formValidation";
import { useNpkConcentration } from "@hooks/useApiFields";
import {
    AddFertilizerProps, EMPTY_FERTILIZER_FORM, FERTILIZER_REQUIRED_KEYS, FertilizerField, FertilizerFormValues,
    NPK_HINT, fertilizerBody, fertilizerProblems,
} from "./AddFertilizer.types";

const isReq = (k: FertilizerField) => FERTILIZER_REQUIRED_KEYS.has(k);

const AddFertilizer: React.FC<AddFertilizerProps> = ({ onAction }) => {
    const [formData, setFormData] = useState<FertilizerFormValues>({ ...EMPTY_FERTILIZER_FORM });
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<FertilizerModel>(
        'proxy/farmcalendar/api/v1/Fertilizers/',
        { method: 'POST' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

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
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Whether the Farm Calendar in use takes the concentration as text (an N-P-K ratio) or a number.
    const npkText = useNpkConcentration();
    const { missing, invalid, ok } = fertilizerProblems(formData, npkText);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: FertilizerField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: FertilizerField) => ({ required: isReq(k), error: Boolean(problemFor(k)), helperText: problemFor(k) });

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
                    <TextField fullWidth margin="normal" label="Commercial name" name="hasCommercialName"
                        value={formData.hasCommercialName} onChange={handleChange} {...fieldProps('hasCommercialName')} />
                    <TextField fullWidth margin="normal" label="Active substance" name="hasActiveSubstance"
                        value={formData.hasActiveSubstance} onChange={handleChange} {...fieldProps('hasActiveSubstance')} />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth margin="normal" label="Targeted towards" name="isTargetedTowards"
                        value={formData.isTargetedTowards} onChange={handleChange} {...fieldProps('isTargetedTowards')} />
                    <TextField fullWidth margin="normal" label="Nutrient concentration" name="hasNutrientConcentration"
                        slotProps={{ htmlInput: { inputMode: npkText ? 'text' : 'decimal' } }}
                        value={formData.hasNutrientConcentration} onChange={handleChange} {...fieldProps('hasNutrientConcentration')}
                        helperText={problemFor('hasNutrientConcentration') ?? (npkText ? NPK_HINT : undefined)} />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth margin="normal" label="Cost" name="hasCost"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        value={formData.hasCost} onChange={handleChange} {...fieldProps('hasCost')} />
                    <TextField fullWidth margin="normal" label="Price per (unit)" name="isPricePer"
                        value={formData.isPricePer} onChange={handleChange} {...fieldProps('isPricePer')} />
                </Stack>
                <TextField fullWidth margin="normal" multiline rows={3} label="Description" name="description"
                    value={formData.description} onChange={handleChange} />
            </Stack>
            <Box sx={{ display: 'flex', gap: 2 }}>
                <Button variant="contained" color="primary" startIcon={<AddIcon />}
                    loading={loading} loadingPosition="start" onClick={handlePost}>
                    Add fertiliser
                </Button>
            </Box>
            <GenericSnackbar type={snackbarState.type} message={snackbarState.message} open={snackbarState.open} onClose={closeSnackbar} />
        </Box>
    );
};

export default AddFertilizer;
