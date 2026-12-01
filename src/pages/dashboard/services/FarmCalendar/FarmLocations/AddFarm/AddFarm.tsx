import { useEffect, useState } from "react";
import { AddFarmProps } from "./AddFarm.types";
import { FarmModel } from "@models/Farm";
import { Box, Button, Stack, TextField } from "@mui/material";
import AddIcon from '@mui/icons-material/Add';
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { failureMessage, maxLengthProblem, problemsOf, requiredProblem } from "@utils/formValidation";

type FarmFieldKey =
    | 'name' | 'description' | 'administrator'
    | 'contactPerson.firstname' | 'contactPerson.lastname'
    | 'telephone' | 'vatID'
    | 'address.adminUnitL1' | 'address.adminUnitL2' | 'address.addressArea'
    | 'address.municipality' | 'address.community' | 'address.locatorName';

// The Farm Calendar API requires every field (apis/serializers/farm_parcels.py, FarmSerializer).
const REQUIRED_KEYS = new Set<FarmFieldKey>([
    'name', 'description', 'administrator',
    'contactPerson.firstname', 'contactPerson.lastname',
    'telephone', 'vatID',
    'address.adminUnitL1', 'address.adminUnitL2', 'address.addressArea',
    'address.municipality', 'address.community', 'address.locatorName',
]);

const isReq = (key: FarmFieldKey) => REQUIRED_KEYS.has(key);

// Column sizes of the Farm model; longer text makes the server fail. The description has no limit.
const MAX_LENGTH: Partial<Record<FarmFieldKey, number>> = {
    name: 255, administrator: 255,
    'contactPerson.firstname': 255, 'contactPerson.lastname': 255,
    telephone: 20, vatID: 50,
    'address.adminUnitL1': 255, 'address.adminUnitL2': 255, 'address.addressArea': 255,
    'address.municipality': 255, 'address.community': 255, 'address.locatorName': 255,
};

const valueAt = (farm: FarmModel | undefined, key: FarmFieldKey): string => {
    let current: unknown = farm;
    for (const part of key.split('.')) current = (current as Record<string, unknown> | undefined)?.[part];
    return typeof current === 'string' ? current : '';
};

/** Digits, spaces, + ( ) - and dots, with 6 to 15 digits (the most a phone number can have). */
const telephoneProblem = (value: string): string | undefined => {
    const text = value.trim();
    if (!text) return undefined;
    if (!/^\+?[0-9 ().-]+$/.test(text)) return 'Use only digits, spaces, brackets, dashes or dots, with an optional + at the start.';
    const digits = text.replace(/\D/g, '').length;
    if (digits < 6 || digits > 15) return 'Enter a phone number with 6 to 15 digits.';
    return undefined;
};

/** Letters and digits, with spaces, dots or dashes between them (e.g. "EL 123456789"). */
const vatIdProblem = (value: string): string | undefined => {
    const text = value.trim();
    return text && !/^[A-Za-z0-9 .-]+$/.test(text) ? 'Use only letters, digits, spaces, dots and dashes.' : undefined;
};

const formatProblems = (farm: FarmModel | undefined) => problemsOf<FarmFieldKey>({
    ...Object.fromEntries(Array.from(REQUIRED_KEYS).map(key => {
        const max = MAX_LENGTH[key];
        return [key, max ? maxLengthProblem(valueAt(farm, key), max) : undefined];
    })),
    telephone: maxLengthProblem(valueAt(farm, 'telephone'), 20) ?? telephoneProblem(valueAt(farm, 'telephone')),
    vatID: maxLengthProblem(valueAt(farm, 'vatID'), 50) ?? vatIdProblem(valueAt(farm, 'vatID')),
});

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
    }
});

const AddFarm: React.FC<AddFarmProps> = ({ onAction }) => {
    const [formData, setFormData] = useState<FarmModel>(emptyFarm);
    // "Required." shows only after the first save attempt; length and format problems show while typing.
    const [showErrors, setShowErrors] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const keys = name.split('.');

        setFormData(prev => {
            const newState = JSON.parse(JSON.stringify(prev)) as FarmModel;
            let currentLevel = newState as unknown as Record<string, unknown>;
            for (let i = 0; i < keys.length - 1; i++) {
                currentLevel = currentLevel[keys[i]] as Record<string, unknown>;
            }
            currentLevel[keys[keys.length - 1]] = value;
            return newState;
        });
    };

    const { fetchData, response, error, loading } = useFetch<FarmModel>(
        `proxy/farmcalendar/api/v1/Farm/`,
        { method: 'POST' }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    const problems = formatProblems(formData);
    const missing = (key: FarmFieldKey) => isReq(key) && Boolean(requiredProblem(valueAt(formData, key)));
    const hasProblems = Array.from(REQUIRED_KEYS).some(missing) || Object.keys(problems).length > 0;

    const fieldProps = (key: FarmFieldKey) => {
        const problem = (showErrors && missing(key) ? 'Required.' : undefined) ?? problems[key];
        return {
            name: key,
            value: valueAt(formData, key),
            onChange: handleChange,
            required: isReq(key),
            error: Boolean(problem),
            helperText: problem,
        };
    };

    const handlePost = () => {
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            setTimeout(() => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
            return;
        }
        fetchData({ body: formData });
    };

    useEffect(() => {
        if (response) {
            setFormData(emptyFarm());
            setShowErrors(false);
            onAction?.();
            showSnackbar('success', "Farm added.");
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't add the farm.", error));
        }
    }, [error]);

    return (
        <>
            <Box component="form" noValidate autoComplete="off" sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                <Stack direction={'column'} spacing={2} >
                    <TextField fullWidth margin="normal" label="Farm name" {...fieldProps('name')} />
                    <TextField fullWidth margin="normal" multiline rows={4} label="Description" {...fieldProps('description')} />
                    <TextField fullWidth margin="normal" label="Farm administrator" {...fieldProps('administrator')} />
                    <TextField fullWidth margin="normal" label="Contact person first name" {...fieldProps('contactPerson.firstname')} />
                    <TextField fullWidth margin="normal" label="Contact person last name" {...fieldProps('contactPerson.lastname')} />
                    <TextField fullWidth margin="normal" label="Contact telephone" type="tel" {...fieldProps('telephone')} />
                    <TextField fullWidth margin="normal" label="VAT ID" {...fieldProps('vatID')} />
                    <TextField fullWidth margin="normal" label="Admin unit line 1" {...fieldProps('address.adminUnitL1')} />
                    <TextField fullWidth margin="normal" label="Admin unit line 2" {...fieldProps('address.adminUnitL2')} />
                    <TextField fullWidth margin="normal" label="Address area" {...fieldProps('address.addressArea')} />
                    <TextField fullWidth margin="normal" label="Municipality" {...fieldProps('address.municipality')} />
                    <TextField fullWidth margin="normal" label="Community" {...fieldProps('address.community')} />
                    <TextField fullWidth margin="normal" label="Locator name" {...fieldProps('address.locatorName')} />
                </Stack>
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
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    )
}

export default AddFarm;
