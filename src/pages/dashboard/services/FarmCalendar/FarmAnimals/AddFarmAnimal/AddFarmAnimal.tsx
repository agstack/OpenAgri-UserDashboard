import { Box, Button, FormControlLabel, Stack, Switch, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { DateTimePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { FarmParcelModel } from '@models/FarmParcel';
import { FarmAnimalModel } from '@models/FarmAnimalModel';
import { failureMessage } from '@utils/formValidation';
import {
    AddFarmAnimalProps,
    AnimalField,
    AnimalStay,
    AnimalStayField,
    AnimalTextValues,
    animalStayBody,
    animalStayProblems,
    EMPTY_ANIMAL_STAY,
    EMPTY_ANIMAL_TEXT,
    farmAnimalBody,
    farmAnimalProblems,
    useAnimalStayKept,
} from './AddFarmAnimal.types';
import AnimalStayFields from '../AnimalStayFields';
import { useSession } from '@contexts/SessionContext';
import SuggestField from '@components/shared/SuggestField/SuggestField';
import { breedSuggestions, groupSuggestions, speciesSuggestions, useYourAnimals } from '../animalSuggestions';
import { catalogueSpecies } from '@data/animalCatalogue';

interface AnimalChoice {
    value: number;
    display_name: string;
}
interface AnimalOptionsResponse {
    actions?: { POST?: { sex?: { choices?: AnimalChoice[] }; status?: { choices?: AnimalChoice[] } } };
}

const AddFarmAnimal: React.FC<AddFarmAnimalProps> = ({ onAction }) => {
    const { session } = useSession();
    const preselectedParcelId = session?.farm_parcel?.['@id'].split(':').pop() ?? '';

    const [formData, setFormData] = useState<AnimalTextValues>({ ...EMPTY_ANIMAL_TEXT });
    const [isCastrated, setIsCastrated] = useState(false);
    const [birthdate, setBirthdate] = useState<Dayjs | null>(dayjs());
    const [stay, setStay] = useState<AnimalStay>({ ...EMPTY_ANIMAL_STAY });
    const stayKept = useAnimalStayKept();
    const [selectedParcel, setSelectedParcel] = useState<string>(preselectedParcelId);
    const [sexStr, setSexStr] = useState<string>('0');
    const [statusStr, setStatusStr] = useState<string>('1');
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, response, error, loading } = useFetch<FarmAnimalModel>(
        'proxy/farmcalendar/api/v1/FarmAnimals/',
        { method: 'POST' },
    );

    const { showSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Animal added.');
            setFormData({ ...EMPTY_ANIMAL_TEXT });
            setIsCastrated(false);
            setBirthdate(dayjs());
            setStay({ ...EMPTY_ANIMAL_STAY });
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

    const yourAnimals = useYourAnimals();
    const setField = (name: keyof AnimalTextValues) => (value: string) =>
        setFormData((prev) => ({ ...prev, [name]: value }));
    const listedSpecies = catalogueSpecies(formData.species);
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const { missing, invalid, ok } = farmAnimalProblems(formData, birthdate, selectedParcel);
    const stayProblems = stayKept ? animalStayProblems(stay) : {};
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: AnimalField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: AnimalField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handlePost = () => {
        setShowErrors(true);
        if (!ok || !birthdate || Object.keys(stayProblems).length) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        fetchData({
            body: {
                ...farmAnimalBody(formData, {
                    birthdate,
                    parcel: selectedParcel,
                    sex: sexStr,
                    status: statusStr,
                    isCastrated,
                }),
                ...(stayKept ? animalStayBody(stay) : {}),
            },
        });
    };

    return (
        <Box display={'flex'} flexDirection={'column'} gap={2}>
            <Stack direction={'column'} spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        {...fieldProps('name')}
                    />
                    <TextField
                        fullWidth
                        margin="normal"
                        label="National ID"
                        name="nationalID"
                        value={formData.nationalID}
                        onChange={handleChange}
                        {...fieldProps('nationalID')}
                    />
                </Stack>
                <SuggestField
                    label="Species"
                    name="species"
                    required
                    value={formData.species}
                    onChange={setField('species')}
                    suggestions={speciesSuggestions(yourAnimals)}
                    error={Boolean(problemFor('species'))}
                    helperText={problemFor('species') ?? 'Search the list or type your own'}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <SuggestField
                        label="Breed"
                        name="breed"
                        value={formData.breed}
                        onChange={setField('breed')}
                        suggestions={breedSuggestions(formData.species, yourAnimals)}
                        error={Boolean(problemFor('breed'))}
                        helperText={
                            problemFor('breed') ??
                            (listedSpecies?.breeds.length
                                ? `Common ${listedSpecies.name.toLowerCase()} breeds, or type your own`
                                : undefined)
                        }
                    />
                    <DateTimePicker
                        label="Birthdate"
                        value={birthdate}
                        onChange={setBirthdate}
                        disableFuture
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                required: true,
                                margin: 'normal',
                                ...fieldProps('birthdate'),
                            },
                        }}
                    />
                </Stack>
                {stayKept && (
                    <AnimalStayFields
                        value={stay}
                        onChange={setStay}
                        problemFor={(k: AnimalStayField) => stayProblems[k]}
                    />
                )}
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
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <GenericSelect<AnimalChoice, AnimalOptionsResponse>
                        endpoint="proxy/farmcalendar/api/v1/FarmAnimals/?format=json"
                        method="OPTIONS"
                        label="Sex"
                        selectedValue={sexStr}
                        setSelectedValue={setSexStr}
                        transformResponse={(r) => r.actions?.POST?.sex?.choices ?? []}
                        getOptionLabel={(item) => item.display_name}
                        getOptionValue={(item) => String(item.value)}
                    />
                    <GenericSelect<AnimalChoice, AnimalOptionsResponse>
                        endpoint="proxy/farmcalendar/api/v1/FarmAnimals/?format=json"
                        method="OPTIONS"
                        label="Status"
                        selectedValue={statusStr}
                        setSelectedValue={setStatusStr}
                        transformResponse={(r) => r.actions?.POST?.status?.choices ?? []}
                        getOptionLabel={(item) => item.display_name}
                        getOptionValue={(item) => String(item.value)}
                    />
                </Stack>
                <FormControlLabel
                    control={<Switch checked={isCastrated} onChange={(e) => setIsCastrated(e.target.checked)} />}
                    label="Castrated"
                />
                <SuggestField
                    label="Animal group name"
                    name="animalGroupName"
                    value={formData.animalGroupName}
                    onChange={setField('animalGroupName')}
                    suggestions={groupSuggestions(yourAnimals)}
                    error={Boolean(problemFor('animalGroupName'))}
                    helperText={
                        problemFor('animalGroupName') ??
                        (yourAnimals.groups.length ? "This farm's groups, or a new name" : undefined)
                    }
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
                    Add animal
                </Button>
            </Box>
        </Box>
    );
};

export default AddFarmAnimal;
