import {
    Alert,
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Box,
    Button,
    Card,
    CardContent,
    Divider,
    FormControl,
    FormHelperText,
    IconButton,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    TextField,
    Typography,
    useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useState, useEffect } from 'react';
import { ThreatModelCRUDActionsProps } from './ThreatModelCRUDActions.types';
import {
    BioParams,
    FuzzyRule,
    RISK_LEVEL_LABELS,
    RISK_LEVELS,
    RiskLevel,
    ThreatModel,
    ThreatModelCreate,
    ThreatModelUpdate,
} from '@models/ThreatModel';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import useDialog from '@hooks/useDialog';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import { failureMessage, NumberRules, numberProblem, problemsOf, requiredProblem } from '@utils/formValidation';
import {
    EMPTY_MODEL_SOURCE,
    ModelSourceForm,
    modelSourceBody,
    modelSourceFormFrom,
    modelSourceProblems,
} from '@utils/modelSource';
import ModelSourceFields from '@components/shared/ModelSource/ModelSourceFields';
import { useSession } from '@contexts/SessionContext';

interface FormState {
    scientific_name: string;
    common_name: string;
    label: string;
    note: string;
    crop_id: string;
    bio_params: BioParams;
    fuzzy_rules: FuzzyRule[];
    source: ModelSourceForm;
}

/** The bio parameters, each with a plain explanation shown under the field (checked against the risk engine). */
const BIO_PARAM_FIELDS: { key: keyof BioParams; label: string; hint: string }[] = [
    {
        key: 't_base',
        label: 'T base',
        hint: 'Base temperature (°C) for the degree days that decide the season window.',
    },
    {
        key: 't_lethal_min',
        label: 'T lethal min',
        hint: 'Below this temperature (°C) the threat stops; the risk is then 0.',
    },
    {
        key: 't_lethal_max',
        label: 'T lethal max',
        hint: 'Above this temperature (°C) the threat stops; the risk is then 0.',
    },
    {
        key: 't_optimal_min',
        label: 'T optimal min',
        hint: 'Lowest preferred temperature (°C); for reference, not used in the score.',
    },
    {
        key: 't_optimal_max',
        label: 'T optimal max',
        hint: 'Highest preferred temperature (°C); for reference, not used in the score.',
    },
    {
        key: 'min_streak',
        label: 'Min streak',
        hint: 'Days in a row the right humid weather must last; shorter spells score lower.',
    },
    {
        key: 'pheno_frac_lo',
        label: 'Pheno frac lo',
        hint: "Start of the active season, as a share (0–1) of a year's degree days.",
    },
    {
        key: 'pheno_frac_hi',
        label: 'Pheno frac hi',
        hint: "End of the active season, as a share (0–1) of a year's degree days.",
    },
    {
        key: 'pheno_frac_ref_gdd5',
        label: 'Pheno frac ref GDD5',
        hint: "A typical year's degree days above 5 °C; for reference: the score uses last year's recorded total.",
    },
    { key: 'pheno_lo', label: 'Pheno lo', hint: 'Start of the active season in degree days (instead of a share).' },
    { key: 'pheno_hi', label: 'Pheno hi', hint: 'End of the active season in degree days (instead of a share).' },
    {
        key: 'min_wetness_hours_critical',
        label: 'Min wetness hours critical',
        hint: 'Hours of wet leaves needed before the risk can be Critical.',
    },
    {
        key: 'min_wetness_hours_high',
        label: 'Min wetness hours high',
        hint: 'Hours of wet leaves needed before the risk can be High.',
    },
];

/**
 * Limits for bio parameters that can't be crossed in nature: hours, streaks and growing degree-days can't be negative,
 * and a streak is counted in whole days. Temperatures may be any number.
 */
const BIO_PARAM_RULES: Partial<Record<keyof BioParams, NumberRules>> = {
    min_streak: { min: 0, decimals: 0 },
    pheno_frac_lo: { min: 0 },
    pheno_frac_hi: { min: 0 },
    pheno_frac_ref_gdd5: { min: 0 },
    pheno_lo: { min: 0 },
    pheno_hi: { min: 0 },
    min_wetness_hours_critical: { min: 0 },
    min_wetness_hours_high: { min: 0 },
};

/** Pairs where the second value can't be below the first, e.g. the optimal range lies inside the survival range. */
const BIO_PARAM_ORDER: [keyof BioParams, keyof BioParams][] = [
    ['t_lethal_min', 't_optimal_min'],
    ['t_optimal_min', 't_optimal_max'],
    ['t_optimal_max', 't_lethal_max'],
    ['t_lethal_min', 't_lethal_max'],
    ['pheno_frac_lo', 'pheno_frac_hi'],
    ['pheno_lo', 'pheno_hi'],
];

type RuleNumberKey = 'hum_lo' | 'hum_hi' | 'temp_lo' | 'temp_hi' | 'rain_min';

const RULE_NUMBER_RULES: Record<RuleNumberKey, NumberRules> = {
    hum_lo: { min: 0, max: 100 },
    hum_hi: { min: 0, max: 100 },
    temp_lo: {},
    temp_hi: {},
    rain_min: { min: 0 },
};

const labelOf = (key: keyof BioParams) => BIO_PARAM_FIELDS.find((f) => f.key === key)?.label ?? key;
const asText = (v: number | null | undefined) => (v === undefined || v === null || Number.isNaN(v) ? '' : v);
const isSet = (v: number | null | undefined): v is number => v !== undefined && v !== null && !Number.isNaN(v);

type TextKey = 'scientific_name' | 'common_name' | 'crop_id';

/** What is wrong with the form. "Required." only when showRequired is set; other problems right away. */
const threatModelProblems = (form: FormState, showRequired: boolean) => {
    const required = (value: string | number) => (showRequired ? requiredProblem(value) : undefined);

    const fields = problemsOf<TextKey>({
        scientific_name: required(form.scientific_name),
        common_name: required(form.common_name),
        crop_id: showRequired && !form.crop_id ? 'Choose a crop.' : undefined,
    });

    const bio: Partial<Record<keyof BioParams, string>> = {};
    BIO_PARAM_FIELDS.forEach(({ key }) => {
        const problem = numberProblem(asText(form.bio_params[key]), BIO_PARAM_RULES[key] ?? {});
        if (problem) bio[key] = problem;
    });
    BIO_PARAM_ORDER.forEach(([low, high]) => {
        const [lo, hi] = [form.bio_params[low], form.bio_params[high]];
        if (!bio[low] && !bio[high] && isSet(lo) && isSet(hi) && hi < lo) {
            bio[high] = `Must be at least ${labelOf(low)} (${lo}).`;
        }
    });

    const rules = form.fuzzy_rules.map((rule) => {
        const out = problemsOf<RuleNumberKey>({
            hum_lo: required(asText(rule.hum_lo)) ?? numberProblem(asText(rule.hum_lo), RULE_NUMBER_RULES.hum_lo),
            hum_hi: required(asText(rule.hum_hi)) ?? numberProblem(asText(rule.hum_hi), RULE_NUMBER_RULES.hum_hi),
            temp_lo: required(asText(rule.temp_lo)) ?? numberProblem(asText(rule.temp_lo), RULE_NUMBER_RULES.temp_lo),
            temp_hi: required(asText(rule.temp_hi)) ?? numberProblem(asText(rule.temp_hi), RULE_NUMBER_RULES.temp_hi),
            rain_min:
                required(asText(rule.rain_min)) ?? numberProblem(asText(rule.rain_min), RULE_NUMBER_RULES.rain_min),
        });
        if (!out.hum_lo && !out.hum_hi && isSet(rule.hum_lo) && isSet(rule.hum_hi) && rule.hum_hi < rule.hum_lo) {
            out.hum_hi = 'Must be at least Hum lo.';
        }
        if (!out.temp_lo && !out.temp_hi && isSet(rule.temp_lo) && isSet(rule.temp_hi) && rule.temp_hi < rule.temp_lo) {
            out.temp_hi = 'Must be at least Temp lo.';
        }
        return out;
    });

    const source = modelSourceProblems(form.source, showRequired);

    const any =
        Object.keys(source).length > 0 ||
        Object.keys(fields).length > 0 ||
        Object.keys(bio).length > 0 ||
        form.fuzzy_rules.length < 1 ||
        form.fuzzy_rules.some((r) => !RISK_LEVELS.includes(r.risk_level)) ||
        rules.some((r) => Object.keys(r).length > 0);
    return { fields, bio, rules, source, any };
};

const createEmptyRule = (): FuzzyRule => ({
    hum_lo: 0,
    hum_hi: 100,
    temp_lo: -999,
    temp_hi: 999,
    rain_min: 0,
    risk_level: 'low',
    type: '',
});

const createEmptyForm = (): FormState => ({
    scientific_name: '',
    common_name: '',
    label: '',
    note: '',
    crop_id: '',
    bio_params: {},
    fuzzy_rules: [createEmptyRule()],
    source: { ...EMPTY_MODEL_SOURCE },
});

const fromThreatModel = (tm: ThreatModel): FormState => ({
    scientific_name: tm.scientific_name ?? '',
    common_name: tm.common_name ?? '',
    label: tm.label ?? '',
    note: tm.note ?? '',
    crop_id: tm.crop_id ?? '',
    bio_params: { ...(tm.definition?.bio_params ?? {}) },
    fuzzy_rules:
        Array.isArray(tm.definition?.fuzzy_rules) && tm.definition.fuzzy_rules.length > 0
            ? tm.definition.fuzzy_rules.map((r) => ({ ...r }))
            : [createEmptyRule()],
    source: modelSourceFormFrom(tm),
});

const parseOptionalNumber = (raw: string): number | null => {
    if (raw === '' || raw === '-') return null;
    const v = Number(raw);
    return Number.isNaN(v) ? null : v;
};

const sanitizeBioParams = (bp: BioParams): BioParams => {
    const out: BioParams = {};
    (Object.keys(bp) as (keyof BioParams)[]).forEach((key) => {
        const value = bp[key];
        if (value !== undefined && value !== null && !Number.isNaN(value)) {
            out[key] = value;
        }
    });
    return out;
};

/** Every rule number is checked to be filled in before saving, so none is replaced by a default here. */
const toRulePayload = (r: FuzzyRule): FuzzyRule => ({
    hum_lo: r.hum_lo,
    hum_hi: r.hum_hi,
    temp_lo: r.temp_lo,
    temp_hi: r.temp_hi,
    rain_min: r.rain_min,
    risk_level: r.risk_level,
    type: r.type && r.type.trim() !== '' ? r.type.trim() : null,
});

const buildCreatePayload = (form: FormState): ThreatModelCreate => ({
    ...modelSourceBody(form.source),
    scientific_name: form.scientific_name.trim(),
    common_name: form.common_name.trim(),
    label: form.label.trim() === '' ? null : form.label.trim(),
    note: form.note.trim() === '' ? null : form.note.trim(),
    crop_id: form.crop_id,
    definition: {
        bio_params: sanitizeBioParams(form.bio_params),
        fuzzy_rules: form.fuzzy_rules.map(toRulePayload),
    },
});

/** The crop is sent too, so choosing another crop while editing moves the risk model to it. */
const buildUpdatePayload = (form: FormState): ThreatModelUpdate & { crop_id: string } => ({
    ...modelSourceBody(form.source),
    scientific_name: form.scientific_name.trim(),
    common_name: form.common_name.trim(),
    label: form.label.trim() === '' ? null : form.label.trim(),
    note: form.note.trim() === '' ? null : form.note.trim(),
    crop_id: form.crop_id,
    definition: {
        bio_params: sanitizeBioParams(form.bio_params),
        fuzzy_rules: form.fuzzy_rules.map(toRulePayload),
    },
});

const ThreatModelCRUDActions: React.FC<ThreatModelCRUDActionsProps> = ({
    threatModel,
    crops,
    onAction,
    canEdit,
    canDelete,
}) => {
    const theme = useTheme();
    const { session } = useSession();

    const [formData, setFormData] = useState<FormState>(createEmptyForm);
    // A model of Agrobit's iAgro PDM package: its rules, scientific name and crop come from the package (read-only);
    // its common name, label, note and source can be changed.
    const engine = threatModel?.definition?.engine;
    const packaged = engine?.name === 'iagro-pdm';
    const canEditRules = canEdit && !packaged;
    const [showErrors, setShowErrors] = useState(false);

    useEffect(() => {
        setFormData(threatModel ? fromThreatModel(threatModel) : createEmptyForm());
        setShowErrors(false);
    }, [threatModel]);

    const { dialogProps, showDialog } = useDialog();
    const { showSnackbar } = useSnackbar();

    const {
        fetchData: postFetch,
        response: postResponse,
        error: postError,
        loading: postLoading,
    } = useFetch<ThreatModel>(`proxy/pdm/api/v1/threat-model/`, { method: 'POST' });

    const {
        fetchData: patchFetch,
        response: patchResponse,
        error: patchError,
        loading: patchLoading,
    } = useFetch<ThreatModel>(`proxy/pdm/api/v1/threat-model/${threatModel?.id}/`, { method: 'PATCH' });

    const {
        fetchData: deleteFetch,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<ThreatModel>(`proxy/pdm/api/v1/threat-model/${threatModel?.id}/`, { method: 'DELETE' });

    useEffect(() => {
        if (postResponse) {
            // Start the next one from an empty form.
            setFormData(createEmptyForm());
            setShowErrors(false);
            onAction?.();
            showSnackbar('success', 'Risk model added.');
        }
    }, [postResponse]);

    useEffect(() => {
        if (patchResponse) {
            onAction?.();
            showSnackbar('success', 'Risk model saved.');
        }
    }, [patchResponse]);

    useEffect(() => {
        if (deleteResponse) {
            onAction?.();
            showSnackbar('success', 'Risk model deleted.');
        }
    }, [deleteResponse]);

    useEffect(() => {
        if (postError) showSnackbar('error', failureMessage("Couldn't add the risk model.", postError));
    }, [postError]);

    useEffect(() => {
        if (patchError) showSnackbar('error', failureMessage("Couldn't save the risk model.", patchError));
    }, [patchError]);

    useEffect(() => {
        if (deleteError) showSnackbar('error', failureMessage("Couldn't delete the risk model.", deleteError));
    }, [deleteError]);

    const handleTextChange =
        (field: keyof Pick<FormState, 'scientific_name' | 'common_name' | 'label' | 'note'>) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setFormData((prev) => ({ ...prev, [field]: e.target.value }));
        };

    const handleCropChange = (cropId: string) => {
        setFormData((prev) => ({ ...prev, crop_id: cropId }));
    };

    const handleBioParamChange = (key: keyof BioParams, raw: string) => {
        setFormData((prev) => ({
            ...prev,
            bio_params: { ...prev.bio_params, [key]: parseOptionalNumber(raw) },
        }));
    };

    const handleRuleNumberChange = (idx: number, key: RuleNumberKey, raw: string) => {
        const parsed = parseOptionalNumber(raw);
        setFormData((prev) => ({
            ...prev,
            fuzzy_rules: prev.fuzzy_rules.map((r, i) =>
                i === idx ? { ...r, [key]: parsed === null ? undefined : parsed } : r,
            ),
        }));
    };

    const handleRuleRiskLevelChange = (idx: number, level: RiskLevel) => {
        setFormData((prev) => ({
            ...prev,
            fuzzy_rules: prev.fuzzy_rules.map((r, i) => (i === idx ? { ...r, risk_level: level } : r)),
        }));
    };

    const handleRuleTypeChange = (idx: number, value: string) => {
        setFormData((prev) => ({
            ...prev,
            fuzzy_rules: prev.fuzzy_rules.map((r, i) => (i === idx ? { ...r, type: value } : r)),
        }));
    };

    const handleAddRule = () => {
        setFormData((prev) => ({ ...prev, fuzzy_rules: [...prev.fuzzy_rules, createEmptyRule()] }));
    };

    const handleRemoveRule = (idx: number) => {
        setFormData((prev) =>
            prev.fuzzy_rules.length <= 1
                ? prev
                : { ...prev, fuzzy_rules: prev.fuzzy_rules.filter((_, i) => i !== idx) },
        );
    };

    /** Shows what is wrong instead of a disabled button with no explanation. */
    const readyToSave = () => {
        const problemsNow = threatModelProblems(formData, true);
        const blocking = packaged ? Object.keys(problemsNow.source).length > 0 : problemsNow.any;
        if (!blocking) return true;
        setShowErrors(true);
        showSnackbar('error', 'Check the highlighted fields.');
        return false;
    };

    const handlePost = () => {
        if (postLoading || !readyToSave()) return;
        postFetch({ body: buildCreatePayload(formData) });
    };

    const handlePatch = () => {
        if (patchLoading || !readyToSave()) return;
        patchFetch({
            body: packaged
                ? {
                      ...modelSourceBody(formData.source),
                      common_name: formData.common_name.trim(),
                      label: formData.label.trim() || null,
                      note: formData.note.trim() || null,
                  }
                : buildUpdatePayload(formData),
        });
    };

    const handleDelete = () => {
        if (deleteLoading) return;
        deleteFetch();
    };

    const problems = threatModelProblems(formData, showErrors);

    return (
        <>
            <Box
                component="form"
                noValidate
                autoComplete="off"
                sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}
            >
                {packaged && (
                    <Alert severity="info">
                        A model of Agrobit srl&apos;s iAgro PDM package, version {engine?.version}. Its rules,
                        parameters, scientific name and crop come from that package and change only with a new version
                        of it; they are shown here for reading. Its common name, label, note and source can be changed.
                    </Alert>
                )}
                <Stack direction="column" spacing={2}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEditRules } }}
                            fullWidth
                            label="Scientific name"
                            value={formData.scientific_name}
                            onChange={handleTextChange('scientific_name')}
                            required
                            error={!!problems.fields.scientific_name}
                            helperText={problems.fields.scientific_name}
                            inputProps={{ maxLength: 50 }}
                        />
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth
                            label="Common name"
                            value={formData.common_name}
                            onChange={handleTextChange('common_name')}
                            required
                            error={!!problems.fields.common_name}
                            helperText={problems.fields.common_name}
                            inputProps={{ maxLength: 50 }}
                        />
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth
                            label="Label"
                            value={formData.label}
                            onChange={handleTextChange('label')}
                            inputProps={{ maxLength: 50 }}
                        />
                        <FormControl fullWidth required error={!!problems.fields.crop_id}>
                            <InputLabel id="crop-select-label">Crop</InputLabel>
                            <Select
                                labelId="crop-select-label"
                                label="Crop"
                                value={formData.crop_id}
                                readOnly={!canEditRules}
                                onChange={(e) => handleCropChange(e.target.value)}
                            >
                                <MenuItem value="">
                                    <em>Please select a crop</em>
                                </MenuItem>
                                {crops.map((c) => (
                                    <MenuItem key={c.id} value={c.id}>
                                        {c.name}
                                    </MenuItem>
                                ))}
                            </Select>
                            {problems.fields.crop_id && <FormHelperText>{problems.fields.crop_id}</FormHelperText>}
                        </FormControl>
                    </Stack>
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth
                        multiline
                        minRows={2}
                        label="Note"
                        value={formData.note}
                        onChange={handleTextChange('note')}
                        inputProps={{ maxLength: 300 }}
                    />
                    <ModelSourceFields
                        value={formData.source}
                        onChange={(source) => setFormData((prev) => ({ ...prev, source }))}
                        problems={problems.source}
                        canEdit={canEdit}
                        of="the risk model"
                        canVerify={!!session?.profile?.is_platform_admin}
                        setBy={threatModel?.validation_set_by}
                        setAt={threatModel?.validation_set_at}
                    />
                </Stack>

                <Accordion sx={{ backgroundColor: theme.palette.background.default }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography variant="h6">Bio parameters</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                        <Box
                            display="grid"
                            gap={2}
                            gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }}
                        >
                            {BIO_PARAM_FIELDS.map(({ key, label, hint }) => {
                                const value = formData.bio_params[key];
                                return (
                                    <TextField
                                        key={key}
                                        slotProps={{ input: { readOnly: !canEditRules } }}
                                        label={label}
                                        type="number"
                                        value={
                                            value === undefined || value === null || Number.isNaN(value) ? '' : value
                                        }
                                        onChange={(e) => handleBioParamChange(key, e.target.value)}
                                        error={!!problems.bio[key]}
                                        helperText={problems.bio[key] ?? hint}
                                    />
                                );
                            })}
                        </Box>
                    </AccordionDetails>
                </Accordion>

                <Typography variant="h6">Fuzzy rules</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: -1 }}>
                    Each rule is weather this threat likes and the risk level it brings. Every day the weather is
                    compared with each rule; the closer the match, the more that rule's level counts in the day's score.
                </Typography>
                {formData.fuzzy_rules.map((rule, idx) => {
                    const shouldShowRemoveButton = formData.fuzzy_rules.length > 1;
                    const ruleProblems = problems.rules[idx] ?? {};
                    return (
                        <Card key={`rule-${idx}`} sx={{ backgroundColor: theme.palette.background.default }}>
                            <CardContent>
                                <Stack direction="column" spacing={2}>
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
                                        <Typography variant="body1" sx={{ minWidth: 60 }}>
                                            #{idx + 1}
                                        </Typography>
                                        <FormControl fullWidth>
                                            <InputLabel id={`risk-level-${idx}`}>Risk level</InputLabel>
                                            <Select
                                                labelId={`risk-level-${idx}`}
                                                label="Risk level"
                                                value={rule.risk_level}
                                                readOnly={!canEditRules}
                                                onChange={(e) =>
                                                    handleRuleRiskLevelChange(idx, e.target.value as RiskLevel)
                                                }
                                            >
                                                {RISK_LEVELS.map((l) => (
                                                    <MenuItem key={l} value={l}>
                                                        {RISK_LEVEL_LABELS[l]}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEditRules } }}
                                            fullWidth
                                            label="Type"
                                            value={rule.type ?? ''}
                                            onChange={(e) => handleRuleTypeChange(idx, e.target.value)}
                                            helperText="A label for the rule, for your own use."
                                        />
                                        {shouldShowRemoveButton && (
                                            <IconButton
                                                disabled={!canEditRules}
                                                aria-label="remove rule"
                                                onClick={() => handleRemoveRule(idx)}
                                            >
                                                <RemoveCircleOutlineIcon />
                                            </IconButton>
                                        )}
                                    </Stack>
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEditRules } }}
                                            fullWidth
                                            label="Hum lo"
                                            type="number"
                                            value={rule.hum_lo ?? ''}
                                            onChange={(e) => handleRuleNumberChange(idx, 'hum_lo', e.target.value)}
                                            required
                                            error={!!ruleProblems.hum_lo}
                                            helperText={ruleProblems.hum_lo ?? 'Lowest humidity (%) of this weather.'}
                                            inputProps={{ min: 0, max: 100 }}
                                        />
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEditRules } }}
                                            fullWidth
                                            label="Hum hi"
                                            type="number"
                                            value={rule.hum_hi ?? ''}
                                            onChange={(e) => handleRuleNumberChange(idx, 'hum_hi', e.target.value)}
                                            required
                                            error={!!ruleProblems.hum_hi}
                                            helperText={ruleProblems.hum_hi ?? 'Highest humidity (%).'}
                                            inputProps={{ min: 0, max: 100 }}
                                        />
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEditRules } }}
                                            fullWidth
                                            label="Temp lo"
                                            type="number"
                                            value={rule.temp_lo ?? ''}
                                            onChange={(e) => handleRuleNumberChange(idx, 'temp_lo', e.target.value)}
                                            required
                                            error={!!ruleProblems.temp_lo}
                                            helperText={ruleProblems.temp_lo ?? 'Lowest temperature (°C).'}
                                        />
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEditRules } }}
                                            fullWidth
                                            label="Temp hi"
                                            type="number"
                                            value={rule.temp_hi ?? ''}
                                            onChange={(e) => handleRuleNumberChange(idx, 'temp_hi', e.target.value)}
                                            required
                                            error={!!ruleProblems.temp_hi}
                                            helperText={ruleProblems.temp_hi ?? 'Highest temperature (°C).'}
                                        />
                                        <TextField
                                            slotProps={{ input: { readOnly: !canEditRules } }}
                                            fullWidth
                                            label="Rain min"
                                            type="number"
                                            value={rule.rain_min ?? ''}
                                            onChange={(e) => handleRuleNumberChange(idx, 'rain_min', e.target.value)}
                                            required
                                            error={!!ruleProblems.rain_min}
                                            helperText={
                                                ruleProblems.rain_min ??
                                                'Rain over 3 days (mm); a full match at 1 to 3 times this.'
                                            }
                                            inputProps={{ min: 0 }}
                                        />
                                    </Stack>
                                </Stack>
                            </CardContent>
                        </Card>
                    );
                })}
                {canEditRules && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
                        <Button variant="outlined" startIcon={<AddIcon />} onClick={handleAddRule}>
                            Add fuzzy rule
                        </Button>
                    </Box>
                )}

                <Divider />

                {threatModel && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                        <Button
                            variant="contained"
                            color="error"
                            startIcon={<DeleteIcon />}
                            loading={deleteLoading}
                            loadingPosition="start"
                            disabled={!canDelete}
                            onClick={() => {
                                showDialog({
                                    title: `Delete risk model "${formData?.common_name ?? ''}"?`,
                                    variant: 'yes-no',
                                    children: <></>,
                                });
                            }}
                        >
                            Delete
                        </Button>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<SaveIcon />}
                            loading={patchLoading}
                            loadingPosition="start"
                            disabled={!canEdit}
                            onClick={handlePatch}
                        >
                            Save changes
                        </Button>
                    </Box>
                )}
                {!threatModel && (
                    <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-start' }}>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<AddIcon />}
                            loading={postLoading}
                            loadingPosition="start"
                            onClick={handlePost}
                        >
                            Add risk model
                        </Button>
                    </Box>
                )}
            </Box>
            <GenericDialog {...dialogProps} onYes={handleDelete} />
        </>
    );
};

export default ThreatModelCRUDActions;
