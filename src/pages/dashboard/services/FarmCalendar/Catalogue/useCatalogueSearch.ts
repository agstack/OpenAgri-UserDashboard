import { useEffect, useRef, useState } from 'react';
import useFetch from '@hooks/useFetch';
import {
    CatalogueEntry,
    CatalogueFound,
    CatalogueSupport,
    countOf,
    entriesOf,
    nameLookupUrl,
    needsNameLookup,
    searchUrl,
    supportFrom,
} from './catalogueSuggestions';

const MIN_CHARS = 2;
const DEBOUNCE_MS = 300;

/** What each catalogue endpoint supports, learnt once and kept until the page is reloaded. */
const supportByEndpoint = new Map<string, CatalogueSupport>();

type RequestKind = 'search' | 'lookup';

const NOTHING: never[] = [];

interface Options {
    /** Off while the field holds its saved value, or can't be edited: nothing is asked. */
    active?: boolean;
    /** Also make sure an entry with exactly the typed name is found (the commercial name field). */
    checkName?: boolean;
}

/**
 * Looks up what is typed in a pesticide or fertiliser field in Farm Calendar's catalogue, for
 * suggestions: once typing pauses (300 ms) and at least 2 characters are typed, never per keystroke.
 *
 * A catalogue's first lookup of the session is an exact-name lookup, small on every Farm Calendar version, and
 * its answer shows whether the catalogue can be searched. If it can, each pause sends one search for
 * one page of matches, plus, for the commercial name, an exact-name lookup when that page doesn't
 * settle whether the name exists. An older Farm Calendar would answer a search with the whole
 * catalogue, so there only the commercial name is looked up (exactly, with case) and the other
 * fields keep their fixed suggestions. One request at a time: a newer term waits for the answer.
 *
 * `found` holds the latest search's entries and `named` the latest exact-name lookup's; both are
 * empty while there is nothing to look up.
 */
const useCatalogueSearch = <M extends CatalogueEntry>(
    endpoint: string,
    text: string,
    { active = true, checkName = false }: Options = {},
) => {
    const typed = active ? text.trim() : '';
    const wanted = typed.length >= MIN_CHARS ? typed : '';

    const [term, setTerm] = useState('');
    useEffect(() => {
        if (!wanted) {
            setTerm('');
            return undefined;
        }
        const timer = window.setTimeout(() => setTerm(wanted), DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [wanted]);

    const { fetchData, response, loading } = useFetch<unknown>('', { method: 'GET' });
    const inFlight = useRef<{ kind: RequestKind; term: string } | null>(null);
    const asked = useRef<Partial<Record<RequestKind, string>>>({});
    const [found, setFound] = useState<CatalogueFound<M> | null>(null);
    const [named, setNamed] = useState<M[]>(NOTHING);

    // Declared before the effect that sends the next request, so each answer is matched with its request.
    useEffect(() => {
        const request = inFlight.current;
        if (!request || response === undefined) return;
        inFlight.current = null;
        if (request.kind === 'lookup') {
            if (!supportByEndpoint.has(endpoint)) {
                const support = supportFrom(response, request.term);
                if (support) supportByEndpoint.set(endpoint, support);
            }
            setNamed(entriesOf<M>(response));
        } else {
            setFound({ term: request.term, entries: entriesOf<M>(response), count: countOf(response) });
        }
    }, [response]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!term) {
            // Asked afresh next time: an entry may have been added meanwhile.
            asked.current = {};
            setFound(null);
            setNamed(NOTHING);
            return;
        }
        if (loading) return; // sent once the answer is in
        const send = (kind: RequestKind) => {
            inFlight.current = { kind, term };
            asked.current[kind] = term;
            fetchData({ url: kind === 'search' ? searchUrl(endpoint, term) : nameLookupUrl(endpoint, term) });
        };
        const support = supportByEndpoint.get(endpoint);
        if (!support) {
            if (asked.current.lookup !== term) send('lookup');
        } else if (support === 'search' && asked.current.search !== term) {
            send('search');
        } else if (checkName && asked.current.lookup !== term && needsNameLookup(support, found, term)) {
            send('lookup');
        }
    }, [term, loading, found]); // eslint-disable-line react-hooks/exhaustive-deps

    return {
        found: wanted && found ? found.entries : (NOTHING as M[]),
        named: wanted ? named : (NOTHING as M[]),
    };
};

export default useCatalogueSearch;
