import { DeleteSection, DetailHeader, SaveBar } from '@components/shared/DetailPage/DetailPage';
import { deleteConsequence } from '@utils/deleteConsequences';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { FarmCropModel } from '@models/FarmCrop';
import { FarmParcelModel } from '@models/FarmParcel';
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SaveIcon from '@mui/icons-material/Save';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { failureMessage } from '@utils/formValidation';
import { capitalise } from '@utils/text';
import CropCultivation from './CropCultivation';
import { CropNameField, GrowthStageField, KcNote, VarietyField } from './CropFields';
import { useCropKc, useYourCrops } from './cropPicks';
import {
    CropField,
    CropFormValues,
    EMPTY_CROP_FORM,
    KC_OPTIONAL_NOTE,
    anyKcEmpty,
    cropBody,
    cropFormFrom,
    cropProblems,
} from './AddFarmCrop/AddFarmCrop.types';

interface CropChoice {
    value: number;
    display_name: string;
}
interface CropOptionsResponse {
    actions?: { POST?: { status?: { choices?: CropChoice[] } } };
}

const EditFarmCropPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { id } = useParams();
    const cropId = id ?? '';

    const [formData, setFormData] = useState<CropFormValues | undefined>();
    const [selectedParcel, setSelectedParcel] = useState<string>('');
    const [statusStr, setStatusStr] = useState<string>('1');
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<FarmCropModel>(
        `proxy/farmcalendar/api/v1/FarmCrops/${cropId}/?format=json`,
        { method: 'GET' },
    );

    const {
        fetchData: patchFetchData,
        response: patchResponse,
        error: patchError,
        loading: patchLoading,
    } = useFetch<FarmCropModel>(`proxy/farmcalendar/api/v1/FarmCrops/${cropId}/`, { method: 'PATCH' });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<boolean>(`proxy/farmcalendar/api/v1/FarmCrops/${cropId}/`, { method: 'DELETE' });

    const { showSnackbar } = useSnackbar();
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't load the crop.", error));
    }, [error]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the crop.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (response) {
            setFormData(cropFormFrom(response));
            setStatusStr(String(response.status ?? 1));
            setSelectedParcel(response.hasAgriParcel?.['@id']?.split(':').pop() ?? '');
        }
    }, [response]);

    useEffect(() => {
        if (patchResponse) navigate('/farm-crops');
    }, [patchResponse]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the crop.", deleteError));
    }, [deleteError]);

    useEffect(() => {
        if (deleteResponse) navigate('/farm-crops');
    }, [deleteResponse]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => (prev ? { ...prev, [name]: value } : undefined));
    };
    const setField = (name: keyof CropFormValues) => (value: string) =>
        setFormData((prev) => (prev ? { ...prev, [name]: value } : undefined));
    const yourCrops = useYourCrops();
    const { setName, takeValues } = useCropKc((f) => setFormData((prev) => (prev ? f(prev) : prev)), yourCrops);

    const { missing, invalid, ok } = cropProblems(formData ?? EMPTY_CROP_FORM, selectedParcel);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: CropField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: CropField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handleSave = () => {
        if (!formData) return;
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        patchFetchData({ body: cropBody(formData, { parcel: selectedParcel, status: statusStr }) });
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && formData && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader title={capitalise(formData.name) || 'Crop'} />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <CropNameField
                                        canEdit={canEdit}
                                        value={formData.name}
                                        onChange={setName}
                                        yourCrops={yourCrops}
                                        {...fieldProps('name')}
                                    />
                                    <VarietyField
                                        canEdit={canEdit}
                                        value={formData.variety}
                                        onChange={setField('variety')}
                                        cropName={formData.name}
                                        yourCrops={yourCrops}
                                        {...fieldProps('variety')}
                                    />
                                </Stack>
                                <GenericSelect<FarmParcelModel>
                                    canEdit={canEdit}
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
                                    canEdit={canEdit}
                                    value={formData.growth_stage}
                                    onChange={setField('growth_stage')}
                                    error={Boolean(problemFor('growth_stage'))}
                                    helperText={problemFor('growth_stage')}
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { inputMode: 'decimal' },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Kc init (0 < x < 2)"
                                        name="kc_init"
                                        value={formData.kc_init}
                                        onChange={handleChange}
                                        {...fieldProps('kc_init')}
                                    />
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { inputMode: 'decimal' },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Kc mid (0 < x < 2)"
                                        name="kc_mid"
                                        value={formData.kc_mid}
                                        onChange={handleChange}
                                        {...fieldProps('kc_mid')}
                                    />
                                    <TextField
                                        slotProps={{
                                            input: { readOnly: !canEdit },
                                            htmlInput: { inputMode: 'decimal' },
                                        }}
                                        fullWidth
                                        margin="normal"
                                        label="Kc end (0 < x < 2)"
                                        name="kc_end"
                                        value={formData.kc_end}
                                        onChange={handleChange}
                                        {...fieldProps('kc_end')}
                                    />
                                </Stack>
                                <KcNote
                                    canEdit={canEdit}
                                    cropName={formData.name}
                                    values={[formData.kc_init, formData.kc_mid, formData.kc_end]}
                                    onUse={takeValues}
                                    yourCrops={yourCrops}
                                />
                                {canEdit && anyKcEmpty(formData) && (
                                    <Typography variant="body2" color="text.secondary">
                                        {KC_OPTIONAL_NOTE}
                                    </Typography>
                                )}
                                <GenericSelect<CropChoice, CropOptionsResponse>
                                    canEdit={canEdit}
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
                                    slotProps={{ input: { readOnly: !canEdit } }}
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
                    <CropCultivation cropId={cropId} parcelId={selectedParcel} canAdd={actions.includes('add')} />
                    <DeleteSection
                        thing="crop"
                        name={capitalise(formData.name) || undefined}
                        consequence={deleteConsequence('crop')}
                        onConfirm={() => deleteFetchData()}
                        canDelete={canDelete && !patchLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
        </>
    );
};

export default EditFarmCropPage;
