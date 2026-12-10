import FileChooseButton from '@components/shared/FileChooseButton/FileChooseButton';
import useFetch from '@hooks/useFetch';
import { Alert, Box, Button, Card, CardContent, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';

import PublishIcon from '@mui/icons-material/Publish';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import useSnackbar from '@hooks/useSnackbar';
import useWKTPolygonValidator from '@hooks/useWKTPolygonValidator';
import { failureMessage, fileSizeProblem, fileTypeProblem } from '@utils/formValidation';

/** A polygon file is a few kilobytes; anything near this is not a single parcel outline. */
const MAX_FILE_MB = 1;

const WKTInputPage = () => {
    const { showSnackbar } = useSnackbar();

    /** File upload */
    const {
        severity: fileSeverity,
        polygonErrorMessage: filePolygonErrorMessage,
        wktContent: fileWktContent,
        handleWKTInput: fileHandleWKTInput,
        showProblem: fileShowProblem,
        reset: fileReset,
    } = useWKTPolygonValidator();

    const {
        fetchData: fileFetchData,
        loading: fileLoading,
        response: fileResponse,
        error: fileError,
    } = useFetch<unknown>('proxy/irrigation/api/v1/location/parcel-wkt/', { method: 'POST' });

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = ''; // Reset input value for re-upload
        if (!file) return;

        const fileProblem = fileTypeProblem(file, ['.wkt', '.txt']) ?? fileSizeProblem(file, MAX_FILE_MB);
        if (fileProblem) {
            fileShowProblem(fileProblem);
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const content = String(e.target?.result ?? '');
            if (!content.trim()) {
                fileShowProblem('The file is empty.');
                return;
            }
            fileHandleWKTInput(content);
        };
        reader.onerror = () => fileShowProblem("The file couldn't be read. Try choosing it again.");
        reader.readAsText(file);
    };

    const fileHandleSubmit = async () => {
        if (fileLoading) return;
        if (!fileWktContent) {
            showSnackbar('error', filePolygonErrorMessage ?? 'Choose a .wkt or .txt file first.');
            return;
        }
        await fileFetchData({ body: { coordinates: fileWktContent } });
    };

    useEffect(() => {
        if (fileResponse) {
            showSnackbar('success', 'Polygon added.');
            fileReset(); // so pressing Submit again can't add the same polygon twice
        }
    }, [fileResponse]);

    useEffect(() => {
        if (fileError) {
            showSnackbar('error', failureMessage("Couldn't add the polygon.", fileError));
        }
    }, [fileError]);
    /** End of file upload */

    /** Text input */
    const [text, setText] = useState('');
    const [textShowErrors, setTextShowErrors] = useState(false);
    const {
        polygonErrorMessage: textPolygonErrorMessage,
        wktContent: textWktContent,
        handleWKTInput: textHandleWKTInput,
        reset: textReset,
    } = useWKTPolygonValidator();

    // "Required." only after a first submit; mistakes in the polygon itself as soon as they are typed.
    const textProblem = text.trim() || textShowErrors ? textPolygonErrorMessage : null;

    const {
        fetchData: textFetchData,
        loading: textLoading,
        response: textResponse,
        error: textError,
    } = useFetch<unknown>('proxy/irrigation/api/v1/location/parcel-wkt/', { method: 'POST' });

    const handleTextChange = (value: string) => {
        setText(value);
        textHandleWKTInput(value);
    };

    const textHandleSubmit = async () => {
        if (textLoading) return;
        if (!textWktContent) {
            setTextShowErrors(true);
            textHandleWKTInput(text);
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        await textFetchData({ body: { coordinates: textWktContent } });
    };

    useEffect(() => {
        if (textResponse) {
            showSnackbar('success', 'Polygon added.');
            setText('');
            setTextShowErrors(false);
            textReset();
        }
    }, [textResponse]);

    useEffect(() => {
        if (textError) {
            showSnackbar('error', failureMessage("Couldn't add the polygon.", textError));
        }
    }, [textError]);
    /** End of text input */

    const WKTInfoText =
        `
        A WKT polygon file contains text-based representations of geometric shapes. ` +
        `The coordinates are enclosed in double parentheses, with the first and last points being the same to close the shape. 
        
        Each point is longitude then latitude, in degrees. Use at least 4 points.

        Example: POLYGON ((30 10, 40 40, 20 40, 10 20, 30 10))`;

    return (
        <>
            <Box display={'flex'} flexDirection={'column'} gap={3}>
                <Card variant="outlined">
                    <CardContent>
                        <Box display={'flex'} flexDirection={'column'} gap={2}>
                            <Typography variant="h6">File upload</Typography>
                            <Typography variant="body1">
                                Upload a file which contains a well-known text representation of a polygon.
                            </Typography>
                            <Typography variant="body1">
                                Accepted file extensions are <b>.wkt</b> and <b>.txt</b>, up to {MAX_FILE_MB} MB.
                            </Typography>
                            <Alert severity={fileSeverity}>
                                {fileSeverity === 'info' && (
                                    <div>
                                        Upload a file containing a WKT (well-known text) representation of a polygon.
                                    </div>
                                )}
                                {fileSeverity === 'error' && <div>{filePolygonErrorMessage}</div>}
                                {fileSeverity === 'success' && <div>Uploaded file is correctly formatted.</div>}
                                <div className="whitespace-pre-line">{WKTInfoText}</div>
                            </Alert>
                            <Box
                                display={'flex'}
                                flexDirection={{ xs: 'column', md: 'row' }}
                                gap={{ xs: 1, md: 0 }}
                                justifyContent={'space-between'}
                            >
                                <Box display={'flex'} flexDirection={{ xs: 'column', md: 'row' }} gap={1}>
                                    <Box>
                                        <FileChooseButton accept=".txt,.wkt" onChange={handleFileUpload} />
                                    </Box>
                                    <Box>
                                        <Button
                                            startIcon={<PublishIcon />}
                                            loading={fileLoading}
                                            loadingPosition="start"
                                            onClick={fileHandleSubmit}
                                            variant="contained"
                                        >
                                            Submit
                                        </Button>
                                    </Box>
                                </Box>
                                <Box>
                                    <Button
                                        component="a"
                                        href="/examples/irrigation/example.wkt"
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
                <Card variant="outlined">
                    <CardContent>
                        <Box display={'flex'} flexDirection={'column'} gap={2}>
                            <Typography variant="h6">Text input</Typography>
                            <Typography variant="body1">
                                Input a well-known text representation of a polygon in plain text format.
                            </Typography>
                            <Alert severity="info">
                                <div className="whitespace-pre-line">{WKTInfoText}</div>
                            </Alert>
                            <Box display={'flex'} flexDirection={'column'} gap={1}>
                                <Box>
                                    <TextField
                                        error={!!textProblem}
                                        id="standard-error-helper-text"
                                        value={text}
                                        onChange={(e) => handleTextChange(e.target.value)}
                                        label="WKT Polygon"
                                        required
                                        helperText={textProblem}
                                        variant="filled"
                                        multiline
                                        maxRows={4}
                                        fullWidth
                                    />
                                </Box>
                                <Box>
                                    <Button
                                        startIcon={<PublishIcon />}
                                        loading={textLoading}
                                        loadingPosition="start"
                                        onClick={textHandleSubmit}
                                        variant="contained"
                                    >
                                        Submit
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

export default WKTInputPage;
