import { Box, Button, Card, CardContent, Stack, TextField } from '@mui/material';
import { MuiColorInput } from 'mui-color-input';
import { FarmCalendarActivityTypeModel } from '@models/FarmCalendarActivityType';
import SaveIcon from '@mui/icons-material/Save';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { maxLengthProblem, problemsOf, requiredProblem } from '@utils/formValidation';
import { useEffect, useMemo, useState } from 'react';

export type ActivityTypeFormValues = Pick<
    FarmCalendarActivityTypeModel,
    'name' | 'description' | 'category' | 'background_color' | 'border_color' | 'text_color'
>;

interface CategoryChoice {
    value: string;
    display_name: string;
}

interface CategoryOptionsResponse {
    actions?: {
        POST?: {
            category?: {
                choices?: CategoryChoice[];
            };
        };
    };
}

interface ActivityTypeFormProps {
    values: ActivityTypeFormValues;
    setValues: React.Dispatch<React.SetStateAction<ActivityTypeFormValues>>;
    /** Called only when every field is valid, with the name trimmed. */
    onSubmit: (values: ActivityTypeFormValues) => void;
    loading: boolean;
    canEdit: boolean;
    submitLabel: string;
    /** Id of the activity type being edited, so its own name doesn't count as taken. */
    currentId?: string;
}

type FieldKey = 'name' | 'category' | 'background_color' | 'border_color' | 'text_color';

const REQUIRED_KEYS = new Set<FieldKey>(['name', 'category', 'background_color', 'border_color', 'text_color']);

const isReq = (key: FieldKey) => REQUIRED_KEYS.has(key);

// The server stores colours as "#" and six hex digits (farm_activities/models/base.py).
const colourProblem = (value: string): string | undefined =>
    value.trim() && !/^#[0-9A-Fa-f]{6}$/.test(value.trim()) ? 'Enter a colour like #1976d2.' : undefined;

const idOf = (type: FarmCalendarActivityTypeModel) => type['@id']?.split(':').pop() ?? '';

const ActivityTypeForm: React.FC<ActivityTypeFormProps> = ({
    values,
    setValues,
    onSubmit,
    loading,
    canEdit,
    submitLabel,
    currentId,
}) => {
    // "Required." shows only after the first save attempt; other problems show while typing.
    const [showErrors, setShowErrors] = useState(false);
    const { showSnackbar } = useSnackbar();

    // Names must be unique. The list is small, so load it to warn before saving.
    const { fetchData: fetchExisting, response: existing } = useFetch<FarmCalendarActivityTypeModel[]>(
        'proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json',
        { method: 'GET' },
    );

    useEffect(() => {
        fetchExisting();
    }, []);

    const takenNames = useMemo(
        () =>
            new Set(
                (Array.isArray(existing) ? existing : [])
                    .filter((type) => idOf(type) !== currentId)
                    .map((type) => (type.name ?? '').trim().toLowerCase()),
            ),
        [existing, currentId],
    );

    const name = values.name.trim();
    const problems = problemsOf<FieldKey>({
        name:
            maxLengthProblem(name, 100) ??
            (name && takenNames.has(name.toLowerCase())
                ? 'An activity type with this name already exists.'
                : undefined),
        background_color: colourProblem(values.background_color ?? ''),
        border_color: colourProblem(values.border_color ?? ''),
        text_color: colourProblem(values.text_color ?? ''),
    });

    const missing = (key: FieldKey) => isReq(key) && Boolean(requiredProblem(values[key]));
    const hasProblems = Array.from(REQUIRED_KEYS).some(missing) || Object.keys(problems).length > 0;

    const validation = (key: FieldKey) => {
        const problem = (showErrors && missing(key) ? 'Required.' : undefined) ?? problems[key];
        return { required: isReq(key), error: Boolean(problem), helperText: problem };
    };

    const handleSubmit = () => {
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        onSubmit({ ...values, name });
    };

    const handleText =
        (key: keyof ActivityTypeFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setValues((prev) => ({ ...prev, [key]: e.target.value }));
        };

    const handleColor = (key: keyof ActivityTypeFormValues) => (value: string) => {
        setValues((prev) => ({ ...prev, [key]: value }));
    };

    const setCategory: React.Dispatch<React.SetStateAction<string>> = (val) => {
        setValues((prev) => ({
            ...prev,
            category: typeof val === 'function' ? (val as (p: string) => string)(prev.category) : val,
        }));
    };

    return (
        <>
            <Card>
                <CardContent>
                    <Stack direction="column" spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth
                            margin="normal"
                            label="Name"
                            value={values.name}
                            onChange={handleText('name')}
                            {...validation('name')}
                        />
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth
                            margin="normal"
                            multiline
                            rows={3}
                            label="Description"
                            value={values.description}
                            onChange={handleText('description')}
                        />
                        <GenericSelect<CategoryChoice, CategoryOptionsResponse>
                            canEdit={canEdit}
                            endpoint="proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json"
                            method="OPTIONS"
                            label="Category"
                            selectedValue={values.category}
                            setSelectedValue={setCategory}
                            transformResponse={(r) => r.actions?.POST?.category?.choices ?? []}
                            getOptionLabel={(item) => item.display_name}
                            getOptionValue={(item) => item.value}
                            {...validation('category')}
                        />
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                            <MuiColorInput
                                fullWidth
                                label="Background colour"
                                format="hex"
                                isAlphaHidden
                                value={values.background_color ?? ''}
                                onChange={handleColor('background_color')}
                                disabled={!canEdit}
                                {...validation('background_color')}
                            />
                            <MuiColorInput
                                fullWidth
                                label="Border colour"
                                format="hex"
                                isAlphaHidden
                                value={values.border_color ?? ''}
                                onChange={handleColor('border_color')}
                                disabled={!canEdit}
                                {...validation('border_color')}
                            />
                            <MuiColorInput
                                fullWidth
                                label="Text colour"
                                format="hex"
                                isAlphaHidden
                                value={values.text_color ?? ''}
                                onChange={handleColor('text_color')}
                                disabled={!canEdit}
                                {...validation('text_color')}
                            />
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', gap: 2, marginTop: 2 }}>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<SaveIcon />}
                    loading={loading}
                    loadingPosition="start"
                    disabled={!canEdit}
                    onClick={handleSubmit}
                >
                    {submitLabel}
                </Button>
            </Box>
        </>
    );
};

export default ActivityTypeForm;
