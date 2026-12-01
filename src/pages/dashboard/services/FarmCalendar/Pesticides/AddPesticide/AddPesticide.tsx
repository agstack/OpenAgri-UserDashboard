import { Box, Button, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import AddIcon from '@mui/icons-material/Add';
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { PesticideModel } from "@models/Pesticide";
import { failureMessage } from "@utils/formValidation";
import {
    AddPesticideProps, EMPTY_PESTICIDE_FORM, PESTICIDE_REQUIRED_KEYS, PesticideField, PesticideFormValues,
    pesticideBody, pesticideProblems,
} from "./AddPesticide.types";

const isReq = (k: PesticideField) => PESTICIDE_REQUIRED_KEYS.has(k);

const AddPesticide: React.FC<AddPesticideProps> = ({ onAction }) => {
    const [formData, setFormData] = useState<PesticideFormValues>({ ...EMPTY_PESTICIDE_FORM });
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<PesticideModel>(
        'proxy/farmcalendar/api/v1/Pesticides/',
        { method: 'POST' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Pesticide added.');
            setFormData({ ...EMPTY_PESTICIDE_FORM });
            setShowErrors(false);
            onAction?.();
        }
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the pesticide.", error));
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const { missing, invalid, ok } = pesticideProblems(formData);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: PesticideField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: PesticideField) => ({ required: isReq(k), error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handlePost = () => {
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({ body: pesticideBody(formData) });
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
                    <TextField fullWidth margin="normal" label="Preharvest interval (days)" name="hasPreharvestInterval"
                        slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                        value={formData.hasPreharvestInterval} onChange={handleChange} {...fieldProps('hasPreharvestInterval')} />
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
                    Add pesticide
                </Button>
            </Box>
            <GenericSnackbar type={snackbarState.type} message={snackbarState.message} open={snackbarState.open} onClose={closeSnackbar} />
        </Box>
    );
};

export default AddPesticide;
