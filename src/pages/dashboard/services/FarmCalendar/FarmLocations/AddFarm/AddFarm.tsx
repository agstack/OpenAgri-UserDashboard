import { useEffect, useState } from 'react';
import { AddFarmProps } from './AddFarm.types';
import { FarmModel } from '@models/Farm';
import { Box, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { failureMessage, requiredProblem } from '@utils/formValidation';
import { FarmFieldKey, farmFormatProblems, requiredFarmKeys, useFarmDetailsOptional, valueAt } from '../farmFields';
import FarmDetailsFields from '../FarmDetailsFields';

const emptyFarm = (): FarmModel => ({
    '@type': '',
    '@id': '',
    status: 0,
    deleted_at: null,
    created_at: '',
    updated_at: '',
    name: '',
    description: '',
    administrator: '',
    telephone: '',
    vatID: '',
    hasAgriParcel: [],
    contactPerson: {
        firstname: '',
        lastname: '',
        '@id': '',
        '@type': '',
    },
    address: {
        '@id': '',
        '@type': '',
        adminUnitL1: '',
        adminUnitL2: '',
        addressArea: '',
        municipality: '',
        community: '',
        locatorName: '',
    },
});

const AddFarm: React.FC<AddFarmProps> = ({ onAction }) => {
    const [formData, setFormData] = useState<FarmModel>(emptyFarm);
    // Only the name is required when Farm Calendar allows it; older versions need every field.
    const detailsOptional = useFarmDetailsOptional();
    const requiredKeys = requiredFarmKeys(detailsOptional);
    // "Required." shows only after the first save attempt; length and format problems show while typing.
    const [showErrors, setShowErrors] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const keys = name.split('.');

        setFormData((prev) => {
            const newState = JSON.parse(JSON.stringify(prev)) as FarmModel;
            let currentLevel = newState as unknown as Record<string, unknown>;
            for (let i = 0; i < keys.length - 1; i++) {
                currentLevel = currentLevel[keys[i]] as Record<string, unknown>;
            }
            currentLevel[keys[keys.length - 1]] = value;
            return newState;
        });
    };

    const { fetchData, response, error, loading } = useFetch<FarmModel>(`proxy/farmcalendar/api/v1/Farm/`, {
        method: 'POST',
    });

    const { showSnackbar } = useSnackbar();

    const problems = farmFormatProblems(formData);
    const missing = (key: FarmFieldKey) => requiredKeys.has(key) && Boolean(requiredProblem(valueAt(formData, key)));
    const hasProblems = Array.from(requiredKeys).some(missing) || Object.keys(problems).length > 0;

    const fieldProps = (key: FarmFieldKey) => {
        const problem = (showErrors && missing(key) ? 'Required.' : undefined) ?? problems[key];
        return {
            name: key,
            value: valueAt(formData, key),
            onChange: handleChange,
            required: requiredKeys.has(key),
            error: Boolean(problem),
            helperText: problem,
        };
    };

    const handlePost = () => {
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            setTimeout(
                () => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                50,
            );
            return;
        }
        // Status is not sent: Farm Calendar makes a new farm Active.
        fetchData({ body: { ...formData, status: undefined } });
    };

    useEffect(() => {
        if (response) {
            setFormData(emptyFarm());
            setShowErrors(false);
            onAction?.();
            showSnackbar('success', 'Farm added.');
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't add the farm.", error));
        }
    }, [error]);

    return (
        <>
            <Box
                component="form"
                noValidate
                autoComplete="off"
                sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}
            >
                <FarmDetailsFields fieldProps={fieldProps} detailsOptional={detailsOptional} />
            </Box>
            <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-start' }}>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    loading={loading}
                    loadingPosition="start"
                    onClick={handlePost}
                >
                    Add farm
                </Button>
            </Box>
        </>
    );
};

export default AddFarm;
