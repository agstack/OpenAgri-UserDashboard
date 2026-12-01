import { Box, Button, FormControlLabel, Stack, Switch, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import AddIcon from '@mui/icons-material/Add';
import { DateTimePicker } from "@mui/x-date-pickers";
import dayjs, { Dayjs } from "dayjs";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import GenericSelect from "@components/shared/GenericSelect/GenericSelect";
import { FarmParcelModel } from "@models/FarmParcel";
import { FarmAnimalModel } from "@models/FarmAnimalModel";
import { failureMessage } from "@utils/formValidation";
import { AddFarmAnimalProps, AnimalField, AnimalTextValues, EMPTY_ANIMAL_TEXT, farmAnimalBody, farmAnimalProblems } from "./AddFarmAnimal.types";
import { useSession } from "@contexts/SessionContext";

interface AnimalChoice { value: number; display_name: string }
interface AnimalOptionsResponse {
    actions?: { POST?: { sex?: { choices?: AnimalChoice[] }; status?: { choices?: AnimalChoice[] } } };
}

const AddFarmAnimal: React.FC<AddFarmAnimalProps> = ({ onAction }) => {
    const { session } = useSession();
    const preselectedParcelId = session?.farm_parcel?.["@id"].split(':').pop() ?? '';

    const [formData, setFormData] = useState<AnimalTextValues>({ ...EMPTY_ANIMAL_TEXT });
    const [isCastrated, setIsCastrated] = useState(false);
    const [birthdate, setBirthdate] = useState<Dayjs | null>(dayjs());
    const [selectedParcel, setSelectedParcel] = useState<string>(preselectedParcelId);
    const [sexStr, setSexStr] = useState<string>('0');
    const [statusStr, setStatusStr] = useState<string>('1');
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<FarmAnimalModel>(
        'proxy/farmcalendar/api/v1/FarmAnimals/',
        { method: 'POST' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Animal added.');
            setFormData({ ...EMPTY_ANIMAL_TEXT });
            setIsCastrated(false);
            setBirthdate(dayjs());
            setSelectedParcel(preselectedParcelId);
            setSexStr('0');
            setStatusStr('1');
            setShowErrors(false);
            onAction?.();
        }
    }, [response]);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't add the animal.", error));
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const { missing, invalid, ok } = farmAnimalProblems(formData, birthdate, selectedParcel);
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: AnimalField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: AnimalField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handlePost = () => {
        setShowErrors(true);
        if (!ok || !birthdate) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({
            body: farmAnimalBody(formData, { birthdate, parcel: selectedParcel, sex: sexStr, status: statusStr, isCastrated }),
        });
    };

    return (
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Stack direction={'column'} spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth margin="normal" label="Name" name="name" value={formData.name} onChange={handleChange} {...fieldProps('name')} />
                    <TextField fullWidth margin="normal" label="National ID" name="nationalID" value={formData.nationalID} onChange={handleChange} {...fieldProps('nationalID')} />
                </Stack>
                <TextField
                    fullWidth margin="normal" label="Species" name="species" required
                    value={formData.species} onChange={handleChange}
                    {...fieldProps('species')}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth margin="normal" label="Breed" name="breed" value={formData.breed} onChange={handleChange} {...fieldProps('breed')} />
                    <DateTimePicker
                        label="Birthdate"
                        value={birthdate}
                        onChange={setBirthdate}
                        disableFuture
                        slotProps={{ textField: { fullWidth: true, required: true, margin: 'normal', ...fieldProps('birthdate') } }}
                    />
                </Stack>
                <GenericSelect<FarmParcelModel>
                    endpoint='proxy/farmcalendar/api/v1/FarmParcels/?format=json'
                    label='Parcel'
                    selectedValue={selectedParcel}
                    setSelectedValue={setSelectedParcel}
                    getOptionLabel={item => `${item.identifier} (${item.category})`}
                    getOptionValue={item => item["@id"].split(':')[3]}
                    required
                    {...fieldProps('parcel')}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <GenericSelect<AnimalChoice, AnimalOptionsResponse>
                        endpoint='proxy/farmcalendar/api/v1/FarmAnimals/?format=json'
                        method="OPTIONS"
                        label='Sex'
                        selectedValue={sexStr}
                        setSelectedValue={setSexStr}
                        transformResponse={r => r.actions?.POST?.sex?.choices ?? []}
                        getOptionLabel={item => item.display_name}
                        getOptionValue={item => String(item.value)}
                    />
                    <GenericSelect<AnimalChoice, AnimalOptionsResponse>
                        endpoint='proxy/farmcalendar/api/v1/FarmAnimals/?format=json'
                        method="OPTIONS"
                        label='Status'
                        selectedValue={statusStr}
                        setSelectedValue={setStatusStr}
                        transformResponse={r => r.actions?.POST?.status?.choices ?? []}
                        getOptionLabel={item => item.display_name}
                        getOptionValue={item => String(item.value)}
                    />
                </Stack>
                <FormControlLabel
                    control={
                        <Switch
                            checked={isCastrated}
                            onChange={(e) => setIsCastrated(e.target.checked)}
                        />
                    }
                    label="Castrated"
                />
                <TextField fullWidth margin="normal" label="Animal group name" name="animalGroupName" value={formData.animalGroupName} onChange={handleChange} {...fieldProps('animalGroupName')} />
                <TextField
                    fullWidth margin="normal" multiline rows={3}
                    label="Description" name="description"
                    value={formData.description} onChange={handleChange}
                />
            </Stack>
            <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                    variant="contained" color="primary"
                    startIcon={<AddIcon />}
                    loading={loading}
                    loadingPosition="start"
                    onClick={handlePost}
                >
                    Add animal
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

export default AddFarmAnimal;
