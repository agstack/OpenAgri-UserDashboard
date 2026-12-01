import { Alert, Box, Button, Card, CardContent, Typography } from "@mui/material";
import FileChooseButton from "@components/shared/FileChooseButton/FileChooseButton";
import { useEffect, useState } from "react";

import PublishIcon from '@mui/icons-material/Publish';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import useFetch from "@hooks/useFetch";
import { DatasetRow } from "@models/SoilMoisture";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { failureMessage, fileSizeProblem, fileTypeProblem } from "@utils/formValidation";
import { MAX_CSV_MB, parseSoilMoistureCsv, summariseProblems } from "./UploadDataset.types";

const UploadDatasetPage = () => {
    const [jsonData, setJsonData] = useState<DatasetRow[]>([]);
    const [fileName, setFileName] = useState('');
    const [fileProblems, setFileProblems] = useState<string[]>([]);

    const { fetchData, loading, response, error } = useFetch<unknown>(
        "proxy/irrigation/api/v1/dataset/",
        { method: 'POST' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    useEffect(() => {
        if (response) {
            showSnackbar('success', `Soil moisture dataset added (${jsonData.length} rows).`);
            // Clear it, so pressing Submit again can't upload the same rows twice.
            setJsonData([]);
            setFileName('');
        }
    }, [response])

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't upload the dataset.", error));
        }
    }, [error])


    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        setJsonData([]);
        setFileName(file.name);
        const fileProblem = fileTypeProblem(file, ['.csv']) ?? fileSizeProblem(file, MAX_CSV_MB);
        if (fileProblem) {
            setFileProblems([fileProblem]);
            return;
        }

        const datasetId = file.name.split(".")[0]; // Extract file name without extension
        const reader = new FileReader();
        reader.onload = (e) => {
            const { rows, problems } = parseSoilMoistureCsv(String(e.target?.result ?? ''), datasetId);
            setFileProblems(problems);
            setJsonData(rows);
        };
        reader.onerror = () => setFileProblems(["The file couldn't be read. Try choosing it again."]);
        reader.readAsText(file);
    };


    const handleSubmit = async () => {
        if (loading) return;
        if (!jsonData.length) {
            showSnackbar('error', fileProblems.length ? 'Fix the problems in the file and choose it again.' : 'Choose a .csv file first.');
            return;
        }
        await fetchData({ body: jsonData });
    }

    return (
        <>
            <Box display={'flex'} flexDirection={'column'} gap={3}>
                <Card variant="outlined">
                    <CardContent>
                        <Box display={"flex"} flexDirection={"column"} gap={2}>
                            <Typography variant="body1">
                                Upload a CSV file with soil moisture readings, laid out like the example file:
                                a header row, then one row per reading with the date, soil moisture at 10 to 60 cm (%),
                                rain, temperature (°C) and humidity (%).
                            </Typography>
                            <Typography variant="body1">
                                The file needs to have <b>.csv</b> as its extension and be at most {MAX_CSV_MB} MB.
                            </Typography>
                            <Alert severity={fileProblems.length ? 'error' : jsonData.length ? 'success' : 'info'}>
                                {fileProblems.length ? (
                                    <>
                                        <Typography variant="body1">
                                            {fileName ? `${fileName} can't be uploaded:` : "The file can't be uploaded:"}
                                        </Typography>
                                        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                                            {summariseProblems(fileProblems).map((problem, i) => (
                                                <li key={i}><Typography variant="body2">{problem}</Typography></li>
                                            ))}
                                        </Box>
                                    </>
                                ) : jsonData.length ? (
                                    <Typography variant="body1">
                                        {fileName}: {jsonData.length} rows ready. Press Submit to upload them.
                                    </Typography>
                                ) : (
                                    <Typography variant="body1">
                                        Choose a file to upload.
                                    </Typography>
                                )}
                            </Alert>
                            <Box display={"flex"} flexDirection={{ xs: "column", md: "row" }} gap={{ xs: 1, md: 0 }} justifyContent={"space-between"}>
                                <Box display={"flex"} flexDirection={{ xs: "column", md: "row" }} gap={1}>
                                    <Box><FileChooseButton accept=".csv" onChange={handleFileUpload} /></Box>
                                    <Box><Button
                                        onClick={handleSubmit}
                                        startIcon={<PublishIcon />}
                                        loading={loading}
                                        loadingPosition="start"
                                        variant="contained">
                                        Submit
                                    </Button></Box>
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
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    )
}

export default UploadDatasetPage;