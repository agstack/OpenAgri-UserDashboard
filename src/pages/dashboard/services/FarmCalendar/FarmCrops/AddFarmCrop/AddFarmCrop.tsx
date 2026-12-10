import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { FarmParcelModel } from '@models/FarmParcel';
import { FarmCropModel } from '@models/FarmCrop';
import { failureMessage } from '@utils/formValidation';
import {
    AddFarmCropProps,
    CropField,
    CropFormValues,
    EMPTY_CROP_FORM,
    KC_OPTIONAL_NOTE,
    anyKcEmpty,
    cropBody,
    cropProblems,
} from './AddFarmCrop.types';
import { useSession } from '@contexts/SessionContext';
import { CropNameField, GrowthStageField, KcNote, VarietyField } from '../CropFields';
import { useCropKc, useYourCrops } from '../cropPicks';

interface CropChoice {
    value: number;
    display_name: string;
}
interface CropOptionsResponse {
    actions?: { POST?: { status?: { choices?: CropChoice[] } } };
}

const AddFarmCrop: React.FC<AddFarmCropProps> = ({ onAction }) => {
    const { session } = useSession();
    const preselectedParcelId = session?.farm_parcel?.['@id'].split(':').pop() ?? '';

    const [formData, setFormData] = useState<CropFormValues>({ ...EMPTY_CROP_FORM });
    const [selectedParcel, setSelectedParcel] = useState<string>(preselectedParcelId);
    const [statusStr, setStatusStr] = useState<string>('1');
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<FarmCropModel>('proxy/farmcalendar/api/v1/FarmCrops/', {
        method: 'POST',
    });

    const { showSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Crop added.');
            setFormData({ ...EMPTY_CROP_FORM });
            setSelectedParcel(preselectedParcelId);
            setStatusStr('1');
            setShowErrors(false);
            onAction?.();
        }
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the crop.", error));
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };
    const setField = (name: keyof CropFormValues) => (value: string) =>
        setFormData((prev) => ({ ...prev, [name]: value }));
    const yourCrops = useYourCrops();
    const { setName, takeValues } = useCropKc((f) => setFormData(f), yourCrops);

    const { missing, invalid, ok } = cropProblems(formData, selectedParcel);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: CropField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: CropField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handlePost = () => {
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({ body: cropBody(formData, { parcel: selectedParcel, status: statusStr }) });
    };

    return (
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Stack direction={'column'} spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <CropNameField
                        value={formData.name}
                        onChange={setName}
                        yourCrops={yourCrops}
                        {...fieldProps('name')}
                    />
                    <VarietyField
                        value={formData.variety}
                        onChange={setField('variety')}
                        cropName={formData.name}
                        yourCrops={yourCrops}
                        {...fieldProps('variety')}
                    />
                </Stack>
                <GenericSelect<FarmParcelModel>
                    endpoint="proxy/farmcalendar/api/v1/FarmParcels/?format=json"
                    label="Parcel"
                    selectedValue={selectedParcel}
                    setSelectedValue={setSelectedParcel}
                    getOptionLabel={(item) => `${item.identifier} (${item.category})`}
                    getOptionValue={(item) => item['@id'].split(':')[3]}
                    required
                    {...fieldProps('parcel')}
                />
                <GrowthStageField
                    value={formData.growth_stage}
                    onChange={setField('growth_stage')}
                    error={Boolean(problemFor('growth_stage'))}
                    helperText={problemFor('growth_stage')}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Kc init (0 < x < 2)"
                        name="kc_init"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        value={formData.kc_init}
                        onChange={handleChange}
                        {...fieldProps('kc_init')}
                    />
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Kc mid (0 < x < 2)"
                        name="kc_mid"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        value={formData.kc_mid}
                        onChange={handleChange}
                        {...fieldProps('kc_mid')}
                    />
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Kc end (0 < x < 2)"
                        name="kc_end"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                        value={formData.kc_end}
                        onChange={handleChange}
                        {...fieldProps('kc_end')}
                    />
                </Stack>
                <KcNote
                    cropName={formData.name}
                    values={[formData.kc_init, formData.kc_mid, formData.kc_end]}
                    onUse={takeValues}
                    yourCrops={yourCrops}
                />
                {anyKcEmpty(formData) && (
                    <Typography variant="body2" color="text.secondary">
                        {KC_OPTIONAL_NOTE}
                    </Typography>
                )}
                <GenericSelect<CropChoice, CropOptionsResponse>
                    endpoint="proxy/farmcalendar/api/v1/FarmCrops/?format=json"
                    method="OPTIONS"
                    label="Status"
                    selectedValue={statusStr}
                    setSelectedValue={setStatusStr}
                    transformResponse={(r) => r.actions?.POST?.status?.choices ?? []}
                    getOptionLabel={(item) => item.display_name}
                    getOptionValue={(item) => String(item.value)}
                />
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
                    Add crop
                </Button>
            </Box>
        </Box>
    );
};

export default AddFarmCrop;
