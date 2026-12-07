import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Checkbox,
    FormControlLabel,
    TextField,
    Typography,
} from '@mui/material';
import FileChooseButton from '@components/shared/FileChooseButton/FileChooseButton';
import { useEffect, useState } from 'react';

import PublishIcon from '@mui/icons-material/Publish';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import useFetch from '@hooks/useFetch';
import { DatasetRow } from '@models/SoilMoisture';
import useSnackbar from '@hooks/useSnackbar';
import { failureMessage, fileSizeProblem, fileTypeProblem } from '@utils/formValidation';
import {
    DATASET_NAME_MAX,
    datasetNameFromFile,
    datasetNameProblem,
    MAX_CSV_MB,
    parseSoilMoistureCsv,
    summariseProblems,
} from './UploadDataset.types';

const DATASETS_URL = 'proxy/irrigation/api/v1/dataset/';

const UploadDatasetPage = () => {
    const [jsonData, setJsonData] = useState<DatasetRow[]>([]);
    const [fileName, setFileName] = useState('');
    const [fileProblems, setFileProblems] = useState<string[]>([]);
    const [datasetName, setDatasetName] = useState('');
    /** Typed by the user, so choosing another file doesn't replace it with a name from the file. */
    const [nameTyped, setNameTyped] = useState(false);
    /** Add the rows to the dataset that already has this name, instead of refusing the name. */
    const [addToExisting, setAddToExisting] = useState(false);
    const [showNameErrors, setShowNameErrors] = useState(false);

    const { fetchData, loading, response, error } = useFetch<unknown>(DATASETS_URL, { method: 'POST' });

    // Names already in use, so a clash is shown before sending (the service refuses it too).
    // Fetched when a file is chosen, and again after each upload.
    const { fetchData: namesFetchData, response: namesResponse } = useFetch<string[]>(DATASETS_URL, {
        method: 'GET',
        noCache: true,
    });

    const { showSnackbar } = useSnackbar();

    const name = datasetName.trim();
    const nameExists = !!name && (namesResponse ?? []).includes(name);
    const nameProblem =
        datasetNameProblem(datasetName, showNameErrors) ??
        (nameExists && !addToExisting
            ? 'A dataset with this name already exists. Choose another name, or tick the box below to add these readings to it.'
            : undefined);

    useEffect(() => {
        if (response) {
            showSnackbar(
                'success',
                nameExists && addToExisting
                    ? `${jsonData.length} readings added to the dataset "${name}".`
                    : `Soil moisture dataset "${name}" added (${jsonData.length} rows).`,
            );
            // Clear it, so pressing Submit again can't upload the same rows twice.
            setJsonData([]);
            setFileName('');
            setDatasetName('');
            setNameTyped(false);
            setAddToExisting(false);
            setShowNameErrors(false);
            namesFetchData();
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't upload the dataset.", error));
            namesFetchData(); // e.g. the name was taken meanwhile: show it under the field
        }
    }, [error]);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        setJsonData([]);
        setFileName(file.name);
        namesFetchData();
        const fileProblem = fileTypeProblem(file, ['.csv']) ?? fileSizeProblem(file, MAX_CSV_MB);
        if (fileProblem) {
            setFileProblems([fileProblem]);
            return;
        }

        if (!nameTyped || !datasetName.trim()) {
            setDatasetName(datasetNameFromFile(file.name));
            setAddToExisting(false);
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const { rows, problems } = parseSoilMoistureCsv(String(e.target?.result ?? ''));
            setFileProblems(problems);
            setJsonData(rows);
        };
        reader.onerror = () => setFileProblems(["The file couldn't be read. Try choosing it again."]);
        reader.readAsText(file);
    };

    const handleNameChange = (value: string) => {
        setDatasetName(value);
        setNameTyped(true);
        setAddToExisting(false);
    };

    const handleSubmit = async () => {
        if (loading) return;
        if (!jsonData.length) {
            showSnackbar(
                'error',
                fileProblems.length ? 'Fix the problems in the file and choose it again.' : 'Choose a .csv file first.',
            );
            return;
        }
        if (datasetNameProblem(datasetName, true) || (nameExists && !addToExisting)) {
            setShowNameErrors(true);
            showSnackbar('error', 'Check the dataset name.');
            return;
        }
        await fetchData({
            body: jsonData.map((row) => ({ ...row, dataset_id: name })),
            // Without append the service refuses a name that is taken, e.g. by a retry of an upload that did arrive.
            url: nameExists && addToExisting ? `${DATASETS_URL}?append=true` : DATASETS_URL,
        });
    };

    return (
        <>
            <Box display={'flex'} flexDirection={'column'} gap={3}>
                <Card variant="outlined">
                    <CardContent>
                        <Box display={'flex'} flexDirection={'column'} gap={2}>
                            <Typography variant="body1">
                                Upload a CSV file with soil moisture readings, laid out like the example file: a header
                                row, then one row per reading with the date and time (e.g. 2024-09-20 03:00:00), soil
                                moisture at 10 to 60 cm (%), rain, temperature (°C) and humidity (%). Include every
                                reading, for example one per hour; each one is kept.
                            </Typography>
                            <Typography variant="body1">
                                The file needs to have <b>.csv</b> as its extension and be at most {MAX_CSV_MB} MB.
                            </Typography>
                            <Alert severity={fileProblems.length ? 'error' : jsonData.length ? 'success' : 'info'}>
                                {fileProblems.length ? (
                                    <>
                                        <Typography variant="body1">
                                            {fileName
                                                ? `${fileName} can't be uploaded:`
                                                : "The file can't be uploaded:"}
                                        </Typography>
                                        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                                            {summariseProblems(fileProblems).map((problem, i) => (
                                                <li key={i}>
                                                    <Typography variant="body2">{problem}</Typography>
                                                </li>
                                            ))}
                                        </Box>
                                    </>
                                ) : jsonData.length ? (
                                    <Typography variant="body1">
                                        {fileName}: {jsonData.length} rows ready. Press Submit to upload them.
                                    </Typography>
                                ) : (
                                    <Typography variant="body1">Choose a file to upload.</Typography>
                                )}
                            </Alert>
                            <Box>
                                <TextField
                                    fullWidth
                                    label="Dataset name"
                                    value={datasetName}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    required
                                    error={!!nameProblem}
                                    helperText={
                                        nameProblem ??
                                        (nameExists
                                            ? 'The readings will be added to this existing dataset.'
                                            : `Suggested from the file name. Letters, digits, spaces, _ and -, up to ${DATASET_NAME_MAX} characters.`)
                                    }
                                />
                                {nameExists && (
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                checked={addToExisting}
                                                onChange={(e) => setAddToExisting(e.target.checked)}
                                            />
                                        }
                                        label={`Add these readings to the existing dataset "${name}"`}
                                    />
                                )}
                            </Box>
                            <Box
                                display={'flex'}
                                flexDirection={{ xs: 'column', md: 'row' }}
                                gap={{ xs: 1, md: 0 }}
                                justifyContent={'space-between'}
                            >
                                <Box display={'flex'} flexDirection={{ xs: 'column', md: 'row' }} gap={1}>
                                    <Box>
                                        <FileChooseButton accept=".csv" onChange={handleFileUpload} />
                                    </Box>
                                    <Box>
                                        <Button
                                            onClick={handleSubmit}
                                            startIcon={<PublishIcon />}
                                            loading={loading}
                                            loadingPosition="start"
                                            variant="contained"
                                        >
                                            Submit
                                        </Button>
                                    </Box>
                                </Box>
                                <Box>
                                    <Button
                                        component="a"
                                        href="/examples/irrigation/example.csv"
                                        download
                                        variant="contained"
                                        color="primary"
                                        startIcon={<FileDownloadIcon />}
                                    >
                                        Download example file
                                    </Button>
                                </Box>
                            </Box>
                        </Box>
                    </CardContent>
                </Card>
            </Box>
        </>
    );
};

export default UploadDatasetPage;
