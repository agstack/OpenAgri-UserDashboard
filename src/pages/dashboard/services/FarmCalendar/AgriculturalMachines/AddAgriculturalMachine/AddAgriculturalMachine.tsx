import { Box, Button, Stack, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { DatePicker } from '@mui/x-date-pickers';
import { Dayjs } from 'dayjs';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { FarmParcelModel } from '@models/FarmParcel';
import { AgriculturalMachine } from '@models/AgriculturalMachine';
import { failureMessage } from '@utils/formValidation';
import {
    AddAgriculturalMachineProps,
    EMPTY_MACHINE_TEXT,
    MachineField,
    MachineTextValues,
    machineBody,
    machineProblems,
} from './AddAgriculturalMachine.types';
import { useSession } from '@contexts/SessionContext';
import useApiFields from '@hooks/useApiFields';
import MachineTypeField from '@components/shared/MachineTypeField/MachineTypeField';
import MachineMakerModel from '../MachineMakerModel';

interface MachineChoice {
    value: number;
    display_name: string;
}
interface MachineOptionsResponse {
    actions?: { POST?: { status?: { choices?: MachineChoice[] } } };
}

const AddAgriculturalMachine: React.FC<AddAgriculturalMachineProps> = ({ onAction }) => {
    const { session } = useSession();
    const preselectedParcelId = session?.farm_parcel?.['@id'].split(':').pop() ?? '';

    const [formData, setFormData] = useState<MachineTextValues>({ ...EMPTY_MACHINE_TEXT });
    // Empty until chosen: a second-hand machine's purchase date is often unknown.
    const [purchaseDate, setPurchaseDate] = useState<Dayjs | null>(null);
    const [selectedParcel, setSelectedParcel] = useState<string>(preselectedParcelId);
    const [statusStr, setStatusStr] = useState<string>('1');
    const [machineType, setMachineType] = useState('');
    const [showErrors, setShowErrors] = useState(false);

    // The type is asked only once the Farm Calendar in use has machine types.
    const apiFields = useApiFields('AgriculturalMachines');
    const typeChoices = apiFields?.machine_type?.choices ?? [];
    // Newer Farm Calendar versions accept a machine without manufacturer, model, serial number and purchase date.
    const detailsOptional = apiFields?.manufacturer?.required === false;
    const hasTypes = typeChoices.length > 0;

    const { fetchData, response, error, loading } = useFetch<AgriculturalMachine>(
        'proxy/farmcalendar/api/v1/AgriculturalMachines/',
        { method: 'POST' },
    );

    const { showSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Machine added.');
            setFormData({ ...EMPTY_MACHINE_TEXT });
            setPurchaseDate(null);
            setSelectedParcel(preselectedParcelId);
            setStatusStr('1');
            setMachineType('');
            setShowErrors(false);
            onAction?.();
        }
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the machine.", error));
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const { missing, invalid, ok } = machineProblems(
        formData,
        purchaseDate,
        selectedParcel,
        hasTypes ? machineType : undefined,
        detailsOptional,
    );
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: MachineField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: MachineField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handlePost = () => {
        setShowErrors(true);
        if (!ok) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({
            body: machineBody(formData, {
                purchaseDate,
                parcel: selectedParcel,
                status: statusStr,
                machineType: hasTypes ? machineType : undefined,
            }),
        });
    };

    return (
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Stack direction={'column'} spacing={2}>
                {hasTypes && (
                    <MachineTypeField
                        value={machineType}
                        onChange={setMachineType}
                        choices={typeChoices}
                        {...fieldProps('machineType')}
                    />
                )}
                <TextField
                    fullWidth
                    margin="normal"
                    label="Name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    {...fieldProps('name')}
                />
                <MachineMakerModel
                    manufacturer={formData.manufacturer}
                    model={formData.model}
                    onChange={(field, value) => setFormData((prev) => ({ ...prev, [field]: value }))}
                    machineType={machineType}
                    optional={detailsOptional}
                    problemFor={problemFor}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Serial number"
                        name="seria_number"
                        required={!detailsOptional}
                        value={formData.seria_number}
                        onChange={handleChange}
                        error={Boolean(problemFor('seria_number'))}
                        helperText={problemFor('seria_number') ?? (detailsOptional ? 'If it has one' : undefined)}
                    />
                    <DatePicker
                        label="Purchase date"
                        value={purchaseDate}
                        onChange={setPurchaseDate}
                        disableFuture
                        slotProps={{
                            field: { clearable: true },
                            textField: {
                                fullWidth: true,
                                required: !detailsOptional,
                                margin: 'normal',
                                error: Boolean(problemFor('purchaseDate')),
                                helperText:
                                    problemFor('purchaseDate') ??
                                    (detailsOptional ? 'Leave empty if unknown' : undefined),
                            },
                        }}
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
                <GenericSelect<MachineChoice, MachineOptionsResponse>
                    endpoint="proxy/farmcalendar/api/v1/AgriculturalMachines/?format=json"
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
                    Add machine
                </Button>
            </Box>
        </Box>
    );
};

export default AddAgriculturalMachine;
