import { useEffect, useMemo, useRef, useState } from 'react';
import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import useFetch from '@hooks/useFetch';
import { sortByLabel } from '@utils/text';

interface SearchableSelectProps<T> {
    /** List endpoint, e.g. "proxy/farmcalendar/api/v1/Fertilizers/?format=json". */
    endpoint: string;
    /** Endpoint for one saved item by id, used to show a saved choice without loading the catalogue. */
    itemEndpoint?: (id: string) => string;
    label: string;
    selectedValue: string;
    setSelectedValue: (value: string) => void;
    getOptionLabel: (item: T) => string;
    getOptionValue: (item: T) => string;
    required?: boolean;
    error?: boolean;
    canEdit?: boolean;
    /** Most matches shown at once; long catalogues stay fast to search and scroll. */
    limit?: number;
}

interface Page<T> {
    count: number;
    results: T[];
}

const isPage = <T,>(value: unknown): value is Page<T> =>
    !!value && typeof value === 'object' && Array.isArray((value as Page<T>).results);

const MIN_CHARS = 2;
const DEBOUNCE_MS = 300;

/**
 * A type-to-search picker for long catalogues (fertilisers, pesticides).
 *
 * If the service supports search and paging (`search` + `page_size`), each search asks the
 * server for at most `limit` matches. Otherwise it falls back to downloading the whole list
 * once, when first opened, and searching it in the browser. Either way at most `limit`
 * matches are drawn, so catalogues of tens of thousands of entries stay usable.
 */
const SearchableSelect = <T,>({
    endpoint,
    itemEndpoint,
    label,
    selectedValue,
    setSelectedValue,
    getOptionLabel,
    getOptionValue,
    required,
    error,
    canEdit = true,
    limit = 50,
}: SearchableSelectProps<T>) => {
    const separator = endpoint.includes('?') ? '&' : '?';
    const { fetchData, loading, response } = useFetch<T[] | Page<T>>(endpoint, { method: 'GET' });
    const { fetchData: fetchItem, response: savedItem } = useFetch<T>('', { method: 'GET' });

    // 'unknown' until the first answer shows whether the service can search.
    const [mode, setMode] = useState<'unknown' | 'server' | 'local'>('unknown');
    const [input, setInput] = useState('');
    const [total, setTotal] = useState<number | undefined>(undefined);
    const fullList = useRef<T[] | null>(null);
    const debounce = useRef<number | undefined>(undefined);

    useEffect(() => {
        if (response === undefined) return;
        if (isPage<T>(response)) {
            setMode('server');
            setTotal(response.count);
        } else if (Array.isArray(response)) {
            setMode('local');
            fullList.current = response;
            setTotal(response.length);
        }
    }, [response]);

    const serverResults = isPage<T>(response) ? response.results : undefined;
    const options = useMemo(() => {
        // The server decides the order of its own matches; a list we hold ourselves is alphabetical.
        if (mode === 'server') return serverResults ?? [];
        return sortByLabel(fullList.current ?? [], getOptionLabel);
    }, [mode, serverResults, response, getOptionLabel]);

    const search = (text: string) => {
        if (mode === 'local') return; // the whole list is here already
        window.clearTimeout(debounce.current);
        debounce.current = window.setTimeout(() => {
            const term = text.trim();
            if (mode === 'server' && term.length < MIN_CHARS) return;
            // The first request also tells us which kind of service this is.
            fetchData({
                url: `${endpoint}${separator}page_size=${limit}${term ? `&search=${encodeURIComponent(term)}` : ''}`,
            });
        }, DEBOUNCE_MS);
    };

    // Show a saved choice (e.g. when editing) by fetching just that item.
    useEffect(() => {
        if (selectedValue && itemEndpoint) fetchItem({ url: itemEndpoint(selectedValue) });
    }, [selectedValue]);

    const selected =
        options.find((item) => getOptionValue(item) === selectedValue) ??
        (savedItem && getOptionValue(savedItem as T) === selectedValue ? (savedItem as T) : null);

    const allOptions =
        selected && !options.some((o) => getOptionValue(o) === selectedValue) ? [selected, ...options] : options;

    return (
        <Autocomplete<T>
            options={allOptions}
            value={selected}
            loading={loading}
            disabled={!canEdit}
            onOpen={() => {
                if (mode === 'unknown' && !loading) search(input);
            }}
            inputValue={input}
            onInputChange={(_, text, reason) => {
                setInput(text);
                if (reason === 'input') search(text);
            }}
            onChange={(_, item) => setSelectedValue(item ? getOptionValue(item) : '')}
            getOptionLabel={getOptionLabel}
            isOptionEqualToValue={(a, b) => getOptionValue(a) === getOptionValue(b)}
            filterOptions={(all, state) => {
                // Server mode: the server already filtered. Local mode: filter here.
                if (mode === 'server') return all.slice(0, limit);
                const words = state.inputValue.toLowerCase().split(/\s+/).filter(Boolean);
                const matches: T[] = [];
                for (const item of all) {
                    const text = getOptionLabel(item).toLowerCase();
                    if (words.every((w) => text.includes(w))) matches.push(item);
                    if (matches.length >= limit) break;
                }
                return matches;
            }}
            noOptionsText={
                loading
                    ? 'Loading…'
                    : mode === 'server' && input.trim().length < MIN_CHARS
                      ? 'Type at least 2 letters to search.'
                      : 'No matches. Try another word.'
            }
            renderInput={(params) => (
                <TextField
                    {...params}
                    label={label}
                    required={required}
                    error={error}
                    margin="normal"
                    placeholder="Type to search"
                    helperText={
                        total !== undefined && total > limit
                            ? `${total.toLocaleString('en-GB')} ${mode === 'server' && input.trim() ? 'matches' : 'entries'}: type a name or substance to narrow the list.`
                            : undefined
                    }
                    InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                            <>
                                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                                {params.InputProps.endAdornment}
                            </>
                        ),
                    }}
                />
            )}
        />
    );
};

export default SearchableSelect;
