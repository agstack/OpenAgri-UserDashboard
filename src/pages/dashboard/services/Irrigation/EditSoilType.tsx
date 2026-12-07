import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { SoilTypeModel } from '@models/SoilType';
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SaveIcon from '@mui/icons-material/Save';
import { ServiceContextType } from '@layouts/services/IrrigationManagementLayout';
import { failureMessage } from '@utils/formValidation';
import { soilTypeProblems } from './AddSoilType/AddSoilType.types';

const EditSoilTypePage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');

    const { id } = useParams();
    const soilId = id ?? '';

    const [formData, setFormData] = useState<SoilTypeModel | undefined>();
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<SoilTypeModel>(
        `proxy/irrigation/api/v1/dataset/soil-types/${encodeURIComponent(soilId)}/`,
        { method: 'GET', noCache: true },
    );

    // The other soil types, so a rename can't clash with one of them.
    const { fetchData: listFetchData, response: listResponse } = useFetch<SoilTypeModel[]>(
        'proxy/irrigation/api/v1/dataset/soil-types/',
        { method: 'GET', noCache: true },
    );

    const {
        fetchData: putFetchData,
        response: putResponse,
        error: putError,
        loading: putLoading,
    } = useFetch<SoilTypeModel>(`proxy/irrigation/api/v1/dataset/soil-types/${encodeURIComponent(soilId)}/`, {
        method: 'PUT',
    });

    const { showSnackbar } = useSnackbar();
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
        listFetchData();
    }, []);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't load the soil type.", error));
    }, [error]);

    useEffect(() => {
        if (putError) showSnackbar('error', failureMessage("Couldn't save the soil type.", putError));
    }, [putError]);

    useEffect(() => {
        if (response) setFormData(response);
    }, [response]);

    useEffect(() => {
        if (putResponse) {
            showSnackbar('success', 'Soil type saved.');
            navigate('/soil-types');
        }
    }, [putResponse]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            if (!prev) return undefined;
            return {
                ...prev,
                [name]: name === 'soil_type' ? value : value === '' ? NaN : parseFloat(value),
            };
        });
    };

    const otherNames = (listResponse ?? []).filter((s) => s.id !== soilId).map((s) => s.soil_type);
    const problems = formData ? soilTypeProblems(formData, otherNames, showErrors, response ?? undefined) : {};

    const handleSave = () => {
        if (!formData || putLoading) return;
        if (Object.keys(soilTypeProblems(formData, otherNames, true, response ?? undefined)).length) {
            setShowErrors(true);
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        const body: Partial<SoilTypeModel> = { ...formData, soil_type: formData.soil_type.trim() };
        delete body.id;
        putFetchData({ body });
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && formData && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <Typography variant={'h4'}>{formData.soil_type}</Typography>
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <TextField
                                    slotProps={{ input: { readOnly: !canEdit } }}
                                    fullWidth
                                    margin="normal"
                                    label="Soil type"
                                    name="soil_type"
                                    value={formData.soil_type}
                                    onChange={handleChange}
                                    required
                                    error={!!problems.soil_type}
                                    helperText={problems.soil_type}
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { step: 0.01, min: 0, max: 1 },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Field capacity (0 < x < 1)"
                                        name="field_capacity"
                                        type="number"
                                        value={Number.isNaN(formData.field_capacity) ? '' : formData.field_capacity}
                                        onChange={handleChange}
                                        required
                                        error={!!problems.field_capacity}
                                        helperText={problems.field_capacity}
                                    />
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { step: 0.01, min: 0, max: 1 },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Wilting point (0 < x < 1)"
                                        name="wilting_point"
                                        type="number"
                                        value={Number.isNaN(formData.wilting_point) ? '' : formData.wilting_point}
                                        onChange={handleChange}
                                        required
                                        error={!!problems.wilting_point}
                                        helperText={problems.wilting_point}
                                    />
                                </Stack>
                            </Stack>
                        </CardContent>
                    </Card>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<SaveIcon />}
                            loading={putLoading}
                            loadingPosition="start"
                            disabled={!canEdit}
                            onClick={handleSave}
                        >
                            Save changes
                        </Button>
                    </Box>
                </Box>
            )}
        </>
    );
};

export default EditSoilTypePage;
