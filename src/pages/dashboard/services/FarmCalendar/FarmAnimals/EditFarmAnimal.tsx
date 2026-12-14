import { DeleteSection, DetailHeader, SaveBar } from '@components/shared/DetailPage/DetailPage';
import { deleteConsequence } from '@utils/deleteConsequences';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { FarmAnimalModel } from '@models/FarmAnimalModel';
import { FarmParcelModel } from '@models/FarmParcel';
import { Box, Button, Card, CardContent, FormControlLabel, Skeleton, Stack, Switch, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SaveIcon from '@mui/icons-material/Save';
import { DateTimePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import { failureMessage } from '@utils/formValidation';
import {
    AnimalField,
    AnimalStay,
    AnimalStayField,
    AnimalTextValues,
    EMPTY_ANIMAL_STAY,
    EMPTY_ANIMAL_TEXT,
    animalStayBody,
    animalStayFrom,
    animalStayProblems,
    animalTextFrom,
    farmAnimalBody,
    farmAnimalProblems,
    useAnimalIdsClearable,
} from './AddFarmAnimal/AddFarmAnimal.types';
import AnimalStayFields from './AnimalStayFields';
import SuggestField from '@components/shared/SuggestField/SuggestField';
import { breedSuggestions, groupSuggestions, speciesSuggestions, useYourAnimals } from './animalSuggestions';
import { catalogueSpecies } from '@data/animalCatalogue';

interface AnimalChoice {
    value: number;
    display_name: string;
}
interface AnimalOptionsResponse {
    actions?: { POST?: { sex?: { choices?: AnimalChoice[] }; status?: { choices?: AnimalChoice[] } } };
}

const EditFarmAnimalPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { id } = useParams();
    const animalId = id ?? '';

    const [formData, setFormData] = useState<AnimalTextValues | undefined>();
    const [isCastrated, setIsCastrated] = useState(false);
    const [birthdate, setBirthdate] = useState<Dayjs | null>(null);
    const [stay, setStay] = useState<AnimalStay>({ ...EMPTY_ANIMAL_STAY });
    const [selectedParcel, setSelectedParcel] = useState<string>('');
    const [sexStr, setSexStr] = useState<string>('0');
    const [statusStr, setStatusStr] = useState<string>('1');
    const [showErrors, setShowErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<FarmAnimalModel>(
        `proxy/farmcalendar/api/v1/FarmAnimals/${animalId}/?format=json`,
        { method: 'GET' },
    );

    const {
        fetchData: patchFetchData,
        response: patchResponse,
        error: patchError,
        loading: patchLoading,
    } = useFetch<FarmAnimalModel>(`proxy/farmcalendar/api/v1/FarmAnimals/${animalId}/`, { method: 'PATCH' });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<boolean>(`proxy/farmcalendar/api/v1/FarmAnimals/${animalId}/`, { method: 'DELETE' });

    const { showSnackbar } = useSnackbar();
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (error) showSnackbar('error', failureMessage("Couldn't load the animal.", error));
    }, [error]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the animal.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (response) {
            setFormData(animalTextFrom(response));
            setIsCastrated(!!response.isCastrated);
            setBirthdate(response.birthdate ? dayjs(response.birthdate) : null);
            setStay(animalStayFrom(response));
            setSexStr(String(response.sex ?? 0));
            setStatusStr(String(response.status ?? 1));
            const parcelId = response.hasAgriParcel?.['@id']?.split(':').pop() ?? '';
            setSelectedParcel(parcelId);
        }
    }, [response]);

    useEffect(() => {
        if (patchResponse) navigate('/farm-animals');
    }, [patchResponse]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the animal.", deleteError));
    }, [deleteError]);

    useEffect(() => {
        if (deleteResponse) navigate('/farm-animals');
    }, [deleteResponse]);

    const yourAnimals = useYourAnimals();
    const setField = (name: keyof AnimalTextValues) => (value: string) =>
        setFormData((prev) => (prev ? { ...prev, [name]: value } : undefined));
    const listedSpecies = catalogueSpecies(formData?.species ?? '');
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => (prev ? { ...prev, [name]: value } : undefined));
    };

    // Older Farm Calendar versions can't clear a stored national ID or group, only change it.
    const clearable = useAnimalIdsClearable();
    const saved = response ? animalTextFrom(response) : undefined;
    // Farm Calendar versions that keep the entry and leaving dates and previous owner send them, even when empty.
    const stayKept = Boolean(response && 'entryDate' in response);
    const stayProblems = stayKept ? animalStayProblems(stay) : {};
    const { missing, invalid, ok } = farmAnimalProblems(
        formData ?? EMPTY_ANIMAL_TEXT,
        birthdate,
        selectedParcel,
        saved,
        clearable,
    );
    // "Required." waits for the first save attempt; wrong values show as soon as they are typed.
    const problemFor = (k: AnimalField) => invalid[k] ?? (showErrors ? missing[k] : undefined);
    const fieldProps = (k: AnimalField) => ({ error: Boolean(problemFor(k)), helperText: problemFor(k) });

    const handleSave = () => {
        if (!formData) return;
        setShowErrors(true);
        if (!ok || !birthdate || Object.keys(stayProblems).length) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        patchFetchData({
            body: {
                ...farmAnimalBody(
                    formData,
                    { birthdate, parcel: selectedParcel, sex: sexStr, status: statusStr, isCastrated },
                    clearable,
                ),
                ...(stayKept ? animalStayBody(stay) : {}),
            },
        });
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && formData && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader title={formData.name || formData.nationalID || formData.species || 'Animal'} />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        slotProps={{ input: { readOnly: !canEdit } }}
                                        fullWidth
                                        margin="normal"
                                        label="Name"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        {...fieldProps('name')}
                                    />
                                    <TextField
                                        slotProps={{ input: { readOnly: !canEdit } }}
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
                                    canEdit={canEdit}
                                    label="Species"
                                    name="species"
                                    required
                                    value={formData.species}
                                    onChange={setField('species')}
                                    suggestions={speciesSuggestions(yourAnimals)}
                                    error={Boolean(problemFor('species'))}
                                    helperText={
                                        problemFor('species') ??
                                        (canEdit ? 'Search the list or type your own' : undefined)
                                    }
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <SuggestField
                                        canEdit={canEdit}
                                        label="Breed"
                                        name="breed"
                                        value={formData.breed}
                                        onChange={setField('breed')}
                                        suggestions={breedSuggestions(formData.species, yourAnimals)}
                                        error={Boolean(problemFor('breed'))}
                                        helperText={
                                            problemFor('breed') ??
                                            (canEdit && listedSpecies?.breeds.length
                                                ? `Common ${listedSpecies.name.toLowerCase()} breeds, or type your own`
                                                : undefined)
                                        }
                                    />
                                    <DateTimePicker
                                        readOnly={!canEdit}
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
                                        canEdit={canEdit}
                                        value={stay}
                                        onChange={setStay}
                                        problemFor={(k: AnimalStayField) => stayProblems[k]}
                                    />
                                )}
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
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <GenericSelect<AnimalChoice, AnimalOptionsResponse>
                                        canEdit={canEdit}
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
                                        canEdit={canEdit}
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
                                    control={
                                        <Switch
                                            checked={isCastrated}
                                            disabled={!canEdit}
                                            onChange={(e) => setIsCastrated(e.target.checked)}
                                        />
                                    }
                                    label="Castrated"
                                />
                                <SuggestField
                                    canEdit={canEdit}
                                    label="Animal group name"
                                    name="animalGroupName"
                                    value={formData.animalGroupName}
                                    onChange={setField('animalGroupName')}
                                    suggestions={groupSuggestions(yourAnimals)}
                                    error={Boolean(problemFor('animalGroupName'))}
                                    helperText={
                                        problemFor('animalGroupName') ??
                                        (canEdit && yourAnimals.groups.length
                                            ? "This farm's groups, or a new name"
                                            : undefined)
                                    }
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
                    <DeleteSection
                        thing="animal"
                        name={formData.name || formData.nationalID || formData.species || undefined}
                        consequence={deleteConsequence('animal')}
                        onConfirm={() => deleteFetchData()}
                        canDelete={canDelete && !patchLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
        </>
    );
};

export default EditFarmAnimalPage;
