import { Box, Button, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import AddIcon from '@mui/icons-material/Add';
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { SoilTypeModel } from "@models/SoilType";
import { failureMessage } from "@utils/formValidation";
import { AddSoilTypeProps, SoilTypeForm, soilTypeProblems } from "./AddSoilType.types";

const emptyForm: SoilTypeForm = {
    soil_type: '',
    field_capacity: NaN,
    wilting_point: NaN,
};

const AddSoilType: React.FC<AddSoilTypeProps> = ({ onAction, existingNames = [] }) => {
    const [formData, setFormData] = useState<SoilTypeForm>({ ...emptyForm });
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<SoilTypeModel>(
        'proxy/irrigation/api/v1/dataset/soil-types/',
        { method: 'POST' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Soil type added.');
            setFormData({ ...emptyForm });
            setShowErrors(false);
            onAction?.();
        }
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the soil type.", error));
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'soil_type' ? value : (value === '' ? NaN : parseFloat(value)),
        }));
    };

    const problems = soilTypeProblems(formData, existingNames, showErrors);

    const handlePost = () => {
        if (loading) return;
        if (Object.keys(soilTypeProblems(formData, existingNames, true)).length) {
            setShowErrors(true);
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({ body: { ...formData, soil_type: formData.soil_type.trim() } });
    };

    return (
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Stack direction={'column'} spacing={2}>
                <TextField
                    fullWidth margin="normal" label="Soil type" name="soil_type"
                    value={formData.soil_type} onChange={handleChange}
                    required
                    error={!!problems.soil_type}
                    helperText={problems.soil_type}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                    <TextField
                        fullWidth margin="normal" label="Field capacity (0 < x < 1)" name="field_capacity" type="number"
                        slotProps={{ htmlInput: { step: 0.01, min: 0, max: 1 } }}
                        value={Number.isNaN(formData.field_capacity) ? '' : formData.field_capacity}
                        onChange={handleChange}
                        required
                        error={!!problems.field_capacity}
                        helperText={problems.field_capacity}
                    />
                    <TextField
                        fullWidth margin="normal" label="Wilting point (0 < x < 1)" name="wilting_point" type="number"
                        slotProps={{ htmlInput: { step: 0.01, min: 0, max: 1 } }}
                        value={Number.isNaN(formData.wilting_point) ? '' : formData.wilting_point}
                        onChange={handleChange}
                        required
                        error={!!problems.wilting_point}
                        helperText={problems.wilting_point}
                    />
                </Stack>
            </Stack>
            <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                    variant="contained" color="primary"
                    startIcon={<AddIcon />}
                    loading={loading}
                    loadingPosition="start"
                    onClick={handlePost}
                >
                    Add soil type
                </Button>
            </Box>
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </Box>
    );
};

export default AddSoilType;
