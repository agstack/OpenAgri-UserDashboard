import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { DeleteSection, DetailHeader, SaveBar } from "@components/shared/DetailPage/DetailPage";
import { deleteConsequence } from "@utils/deleteConsequences";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import { AgriculturalMachine } from "@models/AgriculturalMachine";
import { FarmParcelModel } from "@models/FarmParcel";
import { Box, Button, Card, CardContent, Skeleton, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import SaveIcon from '@mui/icons-material/Save';
import { DatePicker } from "@mui/x-date-pickers";
import dayjs, { Dayjs } from "dayjs";
import GenericSelect from "@components/shared/GenericSelect/GenericSelect";
import { ServiceContextType } from "@layouts/services/FarmCalendarLayout";
import { failureMessage } from "@utils/formValidation";
import useApiFields from "@hooks/useApiFields";
import MachineTypeField from "@components/shared/MachineTypeField/MachineTypeField";
import { UNSPECIFIED_TYPE } from "@utils/machineTypes";
import {
    EMPTY_MACHINE_TEXT, MachineField, MachineTextValues, machineBody, machineProblems, machineTextFrom,
} from "./AddAgriculturalMachine/AddAgriculturalMachine.types";

interface MachineChoice { value: number; display_name: string }
interface MachineOptionsResponse {
    actions?: { POST?: { status?: { choices?: MachineChoice[] } } };
}

const EditAgriculturalMachinePage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { id } = useParams();
    const machineId = id ?? '';

    const [formData, setFormData] = useState<MachineTextValues | undefined>();
    const [purchaseDate, setPurchaseDate] = useState<Dayjs | null>(null);
    const [selectedParcel, setSelectedParcel] = useState<string>('');
    const [statusStr, setStatusStr] = useState<string>('1');
    const [machineType, setMachineType] = useState('');
    const [showErrors, setShowErrors] = useState(false);

    // The type is asked only once the Farm Calendar in use has machine types.
    const typeChoices = useApiFields('AgriculturalMachines')?.machine_type?.choices ?? [];
    const hasTypes = typeChoices.length > 0;

    const { fetchData, loading, response, error } = useFetch<AgriculturalMachine>(
        `proxy/farmcalendar/api/v1/AgriculturalMachines/${machineId}/?format=json`,
        { method: 'GET' }
    );

    const { fetchData: patchFetchData, response: patchResponse, error: patchError, loading: patchLoading } = useFetch<AgriculturalMachine>(
        `proxy/farmcalendar/api/v1/AgriculturalMachines/${machineId}/`,
        { method: 'PATCH' }
    );

    const { fetchData: deleteFetchData, response: deleteResponse, error: deleteError, loading: deleteLoading } = useFetch<boolean>(
        `proxy/farmcalendar/api/v1/AgriculturalMachines/${machineId}/`,
        { method: 'DELETE' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();
    const navigate = useNavigate();

    useEffect(() => { fetchData(); }, []);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't load the machine.", error));
    }, [error]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the machine.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (response) {
            setFormData(machineTextFrom(response));
            setPurchaseDate(response.purchase_date ? dayjs(response.purchase_date) : null);
            setStatusStr(String(response.status ?? 1));
            // A machine saved before there were types has none yet: the form asks for one.
            setMachineType(response.machine_type && response.machine_type !== UNSPECIFIED_TYPE ? response.machine_type : '');
            const parcelId = response.hasAgriParcel?.["@id"]?.split(':').pop() ?? '';
            setSelectedParcel(parcelId);
        }
    }, [response]);

    useEffect(() => {
        if (patchResponse) navigate('/agricultural-machines');
    }, [patchResponse]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the machine.", deleteError));
    }, [deleteError]);

    useEffect(() => {
        if (deleteResponse) navigate('/agricultural-machines');
    }, [deleteResponse]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => prev ? { ...prev, [name]: value } : undefined);
    };

    const { missing, invalid, ok } = machineProblems(formData ?? EMPTY_MACHINE_TEXT, purchaseDate, selectedParcel, hasTypes ? machineType : undefined);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: MachineField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: MachineField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handleSave = () => {
        if (!formData) return;
        setShowErrors(true);
        if (!ok || !purchaseDate) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        patchFetchData({ body: machineBody(formData, { purchaseDate, parcel: selectedParcel, status: statusStr, machineType: hasTypes ? machineType : undefined }) });
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && formData && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader title={(formData.name) || 'Machine'} />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                {hasTypes && (
                                    <MachineTypeField value={machineType} onChange={setMachineType} choices={typeChoices} readOnly={!canEdit} {...fieldProps('machineType')} />
                                )}
                                <TextField
                                    slotProps={{ input: { readOnly: !canEdit } }}
                                    fullWidth margin="normal" label="Name" name="name" required
                                    value={formData.name} onChange={handleChange}
                                    {...fieldProps('name')}
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        slotProps={{ input: { readOnly: !canEdit } }}
                                        fullWidth margin="normal" label="Manufacturer" name="manufacturer" required
                                        value={formData.manufacturer} onChange={handleChange}
                                        {...fieldProps('manufacturer')}
                                    />
                                    <TextField
                                        slotProps={{ input: { readOnly: !canEdit } }}
                                        fullWidth margin="normal" label="Model" name="model" required
                                        value={formData.model} onChange={handleChange}
                                        {...fieldProps('model')}
                                    />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        slotProps={{ input: { readOnly: !canEdit } }}
                                        fullWidth margin="normal" label="Serial number" name="seria_number" required
                                        value={formData.seria_number} onChange={handleChange}
                                        {...fieldProps('seria_number')}
                                    />
                                    <DatePicker
                                        readOnly={!canEdit}
                                        label="Purchase date"
                                        value={purchaseDate}
                                        onChange={setPurchaseDate}
                                        disableFuture
                                        slotProps={{ textField: { fullWidth: true, required: true, margin: 'normal', ...fieldProps('purchaseDate') } }}
                                    />
                                </Stack>
                                <GenericSelect<FarmParcelModel>
                                    canEdit={canEdit}
                                    endpoint='proxy/farmcalendar/api/v1/FarmParcels/?format=json'
                                    label='Parcel'
                                    selectedValue={selectedParcel}
                                    setSelectedValue={setSelectedParcel}
                                    getOptionLabel={item => `${item.identifier} (${item.category})`}
                                    getOptionValue={item => item["@id"].split(':')[3]}
                                    required
                                    {...fieldProps('parcel')}
                                />
                                <GenericSelect<MachineChoice, MachineOptionsResponse>
                                    canEdit={canEdit}
                                    endpoint='proxy/farmcalendar/api/v1/AgriculturalMachines/?format=json'
                                    method="OPTIONS"
                                    label='Status'
                                    selectedValue={statusStr}
                                    setSelectedValue={setStatusStr}
                                    transformResponse={r => r.actions?.POST?.status?.choices ?? []}
                                    getOptionLabel={item => item.display_name}
                                    getOptionValue={item => String(item.value)}
                                />
                                <TextField
                                    slotProps={{ input: { readOnly: !canEdit } }}
                                    fullWidth margin="normal" multiline rows={3}
                                    label="Description" name="description"
                                    value={formData.description} onChange={handleChange}
                                />
                            </Stack>
                        </CardContent>
                    </Card>
                    <SaveBar>
                        <Button
                            variant="contained" color="primary"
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
                        thing="machine"
                        name={formData.name || undefined}
                        consequence={deleteConsequence('machine')}
                        onConfirm={() => deleteFetchData()}
                        canDelete={canDelete && !patchLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    );
};

export default EditAgriculturalMachinePage;
