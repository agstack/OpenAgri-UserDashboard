import { Autocomplete, Box, TextField, Typography } from '@mui/material';

export interface Suggestion {
    label: string;
    /** Heading the suggestion is listed under while browsing. */
    group?: string;
    /** A second line, e.g. a scientific name. */
    detail?: string;
    /** Other words that should find it, e.g. "cow" for Cattle. */
    keywords?: string[];
}

interface SuggestFieldProps {
    label: string;
    name: string;
    value: string;
    onChange: (value: string) => void;
    /** In display order, with each group's suggestions together. */
    suggestions: Suggestion[];
    required?: boolean;
    error?: boolean;
    /** Text, or e.g. a notice with a link. */
    helperText?: React.ReactNode;
    canEdit?: boolean;
}

const norm = (text: string) => text.split(/\s+/).filter(Boolean).join(' ').toLowerCase();

/**
 * While typing: labels that start with the text first, then a word or keyword that starts
 * with it, then labels containing it, then the second line, group and keywords. Ties keep
 * the given order.
 */
const rankSuggestions = (suggestions: Suggestion[], text: string): Suggestion[] => {
    const q = norm(text);
    const rank = (s: Suggestion) => {
        const label = norm(s.label);
        if (label.startsWith(q)) return 0;
        if (label.split(/[\s(/-]+/).some((word) => word.startsWith(q))) return 1;
        if ((s.keywords ?? []).some((k) => norm(k).startsWith(q))) return 1;
        if (label.includes(q)) return 2;
        return norm(`${s.detail ?? ''} ${s.group ?? ''} ${(s.keywords ?? []).join(' ')}`).includes(q) ? 3 : -1;
    };
    return suggestions
        .map((s, i) => ({ s, i, r: rank(s) }))
        .filter((x) => x.r >= 0)
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .map((x) => x.s);
};

/** A free-text field with suggestions: grouped while browsing, ranked while typing; anything can be typed. */
const SuggestField = ({
    label,
    name,
    value,
    onChange,
    suggestions,
    required,
    error,
    helperText,
    canEdit = true,
}: SuggestFieldProps) => {
    const searching = value.trim() !== '';
    const grouped = suggestions.some((s) => s.group);
    return (
        <Autocomplete<Suggestion, false, false, true>
            freeSolo
            fullWidth
            // The outer margin sits on the root, like a plain TextField's, so rows and stacks that
            // reset their children's margins line this field up with the fields beside it.
            sx={{ mt: 2, mb: 1 }}
            readOnly={!canEdit}
            options={suggestions}
            groupBy={grouped && !searching ? (s) => s.group ?? '' : undefined}
            getOptionLabel={(s) => (typeof s === 'string' ? s : s.label)}
            filterOptions={(options, state) =>
                state.inputValue.trim() ? rankSuggestions(options, state.inputValue) : options
            }
            inputValue={value}
            onInputChange={(_, text, reason) => {
                if (reason === 'input' || reason === 'clear') onChange(text);
            }}
            value={value || null}
            onChange={(_, picked) =>
                onChange(picked === null ? '' : typeof picked === 'string' ? picked : picked.label)
            }
            renderOption={({ key, ...props }, s) => {
                const second = [searching ? s.group : '', s.detail].filter(Boolean).join(' — ');
                return (
                    <li key={key} {...props}>
                        <Box>
                            <Typography>{s.label}</Typography>
                            {second && (
                                <Typography variant="body2" color="text.secondary">
                                    {second}
                                </Typography>
                            )}
                        </Box>
                    </li>
                );
            }}
            renderInput={(params) => (
                <TextField
                    {...params}
                    label={label}
                    name={name}
                    required={required}
                    error={error}
                    helperText={helperText}
                />
            )}
        />
    );
};

export default SuggestField;
