import { useMemo } from 'react';
import { Autocomplete, Box, Button, TextField, Typography, createFilterOptions } from '@mui/material';
import { BBCH_STAGES, CROP_CATALOGUE, CROP_GROUPS, catalogueCrop, normaliseCropName } from '@data/cropCatalogue';
import { KcTriple, YourCrop, kcText, sameKc } from './cropPicks';

type CropOption =
    | { kind: 'mine'; group: string; name: string; kc?: KcTriple }
    | { kind: 'catalogue'; group: string; name: string; scientific: string; kc?: KcTriple }
    | { kind: 'new'; group: string; name: string };

const YOUR_CROPS = 'Your crops';
const NEW_CROP = 'Not in the list';

/**
 * While searching: names that start with the text first, then names with a word that starts
 * with it, then names containing it, then scientific names and groups. Ties keep the list order.
 */
const searchCrops = (options: CropOption[], text: string): CropOption[] => {
    const q = normaliseCropName(text);
    const rank = (o: CropOption) => {
        const name = normaliseCropName(o.name);
        if (name.startsWith(q)) return 0;
        if (name.split(/[\s(/-]+/).some((word) => word.startsWith(q))) return 1;
        if (name.includes(q)) return 2;
        const other = normaliseCropName(`${o.kind === 'catalogue' ? o.scientific : ''} ${o.group}`);
        return other.includes(q) ? 3 : -1;
    };
    return options
        .map((o, i) => ({ o, i, r: rank(o) }))
        .filter((x) => x.r >= 0)
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .map((x) => x.o);
};

interface CropNameFieldProps {
    value: string;
    /** Called with the new name, typed or picked. */
    onChange: (name: string) => void;
    yourCrops: YourCrop[];
    canEdit?: boolean;
    error?: boolean;
    helperText?: string;
}

/** Crop name: the farm's own crops, then the catalogue by group; anything else can be typed. */
export const CropNameField = ({
    value,
    onChange,
    yourCrops,
    canEdit = true,
    error,
    helperText,
}: CropNameFieldProps) => {
    const searching = value.trim() !== '';
    const options = useMemo<CropOption[]>(() => {
        // A farm crop saved without coefficients shows the crop list's typical ones, if any.
        const mine = yourCrops.map((c): CropOption => {
            const listed = catalogueCrop(c.name)?.kc;
            return { kind: 'mine', group: YOUR_CROPS, name: c.name, kc: c.kc ?? (listed ? kcText(listed) : undefined) };
        });
        const taken = new Set(yourCrops.map((c) => normaliseCropName(c.name)));
        const catalogue = CROP_CATALOGUE.filter((c) => !taken.has(normaliseCropName(c.name)))
            .sort((a, b) => CROP_GROUPS.indexOf(a.group) - CROP_GROUPS.indexOf(b.group) || a.name.localeCompare(b.name))
            .map((c): CropOption => ({
                kind: 'catalogue',
                group: c.group,
                name: c.name,
                scientific: c.scientific,
                kc: c.kc ? kcText(c.kc) : undefined,
            }));
        return [...mine, ...catalogue];
    }, [yourCrops]);

    return (
        <Autocomplete<CropOption, false, false, true>
            freeSolo
            fullWidth
            readOnly={!canEdit}
            options={options}
            // Group headings while browsing; one ranked list while searching.
            groupBy={searching ? undefined : (o) => o.group}
            getOptionLabel={(o) => (typeof o === 'string' ? o : o.name)}
            filterOptions={(opts, state) => {
                const typed = state.inputValue.trim();
                const found = typed ? searchCrops(opts, typed) : opts;
                const exact = typed && opts.some((o) => normaliseCropName(o.name) === normaliseCropName(typed));
                return typed && !exact ? [...found, { kind: 'new', group: NEW_CROP, name: typed }] : found;
            }}
            inputValue={value}
            onInputChange={(_, text, reason) => {
                if (reason === 'input' || reason === 'clear') onChange(text);
            }}
            value={value || null}
            onChange={(_, picked) => {
                if (picked === null) onChange('');
                else onChange(typeof picked === 'string' ? picked : picked.name);
            }}
            renderOption={({ key, ...props }, o) => (
                <li key={key} {...props}>
                    {o.kind === 'new' ? (
                        <Typography>Add “{o.name}” as a new crop</Typography>
                    ) : (
                        <Box>
                            <Typography>{o.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                                {[
                                    searching ? o.group : '',
                                    o.kind === 'catalogue' ? o.scientific : 'Used on this farm',
                                    o.kc ? `Kc ${o.kc.join(' · ')}` : 'No Kc values',
                                ]
                                    .filter(Boolean)
                                    .join(' — ')}
                            </Typography>
                        </Box>
                    )}
                </li>
            )}
            renderInput={(params) => (
                <TextField
                    {...params}
                    margin="normal"
                    label="Crop name"
                    name="name"
                    required
                    error={error}
                    helperText={helperText ?? 'Search the list or type your own'}
                />
            )}
        />
    );
};

interface VarietyFieldProps {
    value: string;
    onChange: (variety: string) => void;
    cropName: string;
    yourCrops: YourCrop[];
    canEdit?: boolean;
    error?: boolean;
    helperText?: string;
}

/** Variety: free text, with the varieties this farm has used for the same crop. */
export const VarietyField = ({
    value,
    onChange,
    cropName,
    yourCrops,
    canEdit = true,
    error,
    helperText,
}: VarietyFieldProps) => {
    const suggestions =
        yourCrops.find((c) => normaliseCropName(c.name) === normaliseCropName(cropName))?.varieties ?? [];
    return (
        <Autocomplete<string, false, false, true>
            freeSolo
            fullWidth
            readOnly={!canEdit}
            options={suggestions}
            inputValue={value}
            onInputChange={(_, text, reason) => {
                if (reason !== 'reset') onChange(text);
            }}
            value={value || null}
            onChange={(_, picked) => onChange(picked ?? '')}
            renderInput={(params) => (
                <TextField
                    {...params}
                    margin="normal"
                    label="Variety"
                    name="variety"
                    required
                    error={error}
                    helperText={helperText}
                />
            )}
        />
    );
};

const stageFilter = createFilterOptions<(typeof BBCH_STAGES)[number]>({ stringify: (s) => `${s.code} ${s.name}` });

interface GrowthStageFieldProps {
    value: string;
    onChange: (stage: string) => void;
    canEdit?: boolean;
    error?: boolean;
    helperText?: string;
}

/** Growth stage: a BBCH stage from the list (saved as its code, e.g. "BBCH 61"), or free text. */
export const GrowthStageField = ({ value, onChange, canEdit = true, error, helperText }: GrowthStageFieldProps) => {
    const known = BBCH_STAGES.find((s) => s.code.toLowerCase() === value.trim().toLowerCase());
    return (
        <Autocomplete<(typeof BBCH_STAGES)[number], false, false, true>
            freeSolo
            fullWidth
            readOnly={!canEdit}
            options={BBCH_STAGES}
            filterOptions={stageFilter}
            getOptionLabel={(s) => (typeof s === 'string' ? s : s.code)}
            inputValue={value}
            onInputChange={(_, text, reason) => {
                if (reason === 'input' || reason === 'clear') onChange(text);
            }}
            value={value || null}
            onChange={(_, picked) => onChange(picked === null ? '' : typeof picked === 'string' ? picked : picked.code)}
            renderOption={({ key, ...props }, s) => (
                <li key={key} {...props}>
                    <Typography>
                        <b>{s.code}</b> · {s.name}
                    </Typography>
                </li>
            )}
            renderInput={(params) => (
                <TextField
                    {...params}
                    margin="normal"
                    label="Growth stage"
                    name="growth_stage"
                    error={error}
                    helperText={helperText ?? (known ? known.name : 'Choose a BBCH stage, or type your own')}
                />
            )}
        />
    );
};

interface KcNoteProps {
    cropName: string;
    values: KcTriple;
    onUse: (kc: KcTriple) => void;
    yourCrops: YourCrop[];
    canEdit?: boolean;
}

const similarFilter = createFilterOptions<CropOption>({
    stringify: (o) => `${o.name} ${o.kind === 'catalogue' ? o.scientific : ''}`,
});

/** Under the Kc fields: where typical values come from, or a way to copy them from a similar crop. */
export const KcNote = ({ cropName, values, onUse, yourCrops, canEdit = true }: KcNoteProps) => {
    const known = catalogueCrop(cropName);
    const similar = useMemo<CropOption[]>(
        () => [
            ...yourCrops
                .filter((c) => c.kc)
                .map((c): CropOption => ({ kind: 'mine', group: YOUR_CROPS, name: c.name, kc: c.kc })),
            ...CROP_CATALOGUE.filter((c) => c.kc)
                .sort(
                    (a, b) =>
                        CROP_GROUPS.indexOf(a.group) - CROP_GROUPS.indexOf(b.group) || a.name.localeCompare(b.name),
                )
                .map((c): CropOption => ({
                    kind: 'catalogue',
                    group: c.group,
                    name: c.name,
                    scientific: c.scientific,
                    kc: kcText(c.kc!),
                })),
        ],
        [yourCrops],
    );

    if (known?.kc) {
        const typical = kcText(known.kc);
        return (
            <Box sx={{ mt: -1 }}>
                <Typography variant="body2" color="text.secondary">
                    Typical values for {known.name.toLowerCase()}: Kc init {typical[0]} · mid {typical[1]} · end{' '}
                    {typical[2]}
                    {known.range ? ` (FAO gives ${known.range}; the middle is used)` : ''}. From FAO-56, Table 12, “
                    {known.fao}”. Adjust them for your climate and how the crop is grown.
                </Typography>
                {canEdit && !sameKc(values, typical) && (
                    <Button size="small" sx={{ mt: 0.5, px: 0 }} onClick={() => onUse(typical)}>
                        Use these values
                    </Button>
                )}
            </Box>
        );
    }
    if (!canEdit || !cropName.trim()) return null;
    return (
        <Box sx={{ mt: -1, maxWidth: 480 }}>
            <Typography variant="body2" color="text.secondary">
                The crop list has no typical values for this crop. You can copy them from a similar crop and adjust
                them:
            </Typography>
            <Autocomplete<CropOption>
                size="small"
                options={similar}
                groupBy={(o) => o.group}
                getOptionLabel={(o) => `${o.name}${o.kind !== 'new' && o.kc ? ` (Kc ${o.kc.join(' · ')})` : ''}`}
                filterOptions={similarFilter}
                onChange={(_, picked) => {
                    if (picked && picked.kind !== 'new' && picked.kc) onUse(picked.kc);
                }}
                renderInput={(params) => <TextField {...params} margin="dense" label="Copy Kc from a similar crop" />}
            />
        </Box>
    );
};
