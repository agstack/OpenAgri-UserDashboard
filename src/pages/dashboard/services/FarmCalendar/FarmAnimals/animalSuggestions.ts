import { useEffect, useMemo } from 'react';
import useFetch from '@hooks/useFetch';
import { FarmAnimalModel } from '@models/FarmAnimalModel';
import { SPECIES_CATALOGUE, catalogueSpecies, normaliseAnimalName } from '@data/animalCatalogue';
import { Suggestion } from '@components/shared/SuggestField/SuggestField';
import { capitalise } from '@utils/text';

/** What this farm already uses: species, breeds per species and group names. */
export interface YourAnimals {
    species: string[];
    /** Keyed by the catalogue species code, or the typed species name when it isn't in the list. */
    breeds: Map<string, string[]>;
    groups: string[];
}

const speciesKey = (species: string) => catalogueSpecies(species)?.code ?? normaliseAnimalName(species);

/** Adds a value once, comparing without case or extra spaces. */
const addOnce = (list: string[], value: string | undefined) => {
    const v = value?.trim();
    if (v && !list.some((x) => normaliseAnimalName(x) === normaliseAnimalName(v))) list.push(v);
};

export const useYourAnimals = (): YourAnimals => {
    const { fetchData, response } = useFetch<FarmAnimalModel[]>('proxy/farmcalendar/api/v1/FarmAnimals/?format=json', {
        method: 'GET',
    });
    useEffect(() => {
        fetchData();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return useMemo(() => {
        const species: string[] = [];
        const breeds = new Map<string, string[]>();
        const groups: string[] = [];
        for (const a of Array.isArray(response) ? response : []) {
            addOnce(species, a.species);
            if (a.species?.trim() && a.breed?.trim()) {
                const key = speciesKey(a.species);
                const list = breeds.get(key) ?? [];
                addOnce(list, a.breed);
                breeds.set(key, list);
            }
            addOnce(groups, a.isMemberOfAnimalGroup?.hasName);
        }
        const byName = (a: string, b: string) => a.localeCompare(b);
        return { species: species.sort(byName), breeds, groups: groups.sort(byName) };
    }, [response]);
};

/**
 * The farm's own species first, then the list by group; everyday words find a species.
 * A species the list knows is offered under its standard name ("cow" on the farm is offered as
 * Cattle), so new animals are saved consistently; others are shown as typed, with a capital.
 */
export const speciesSuggestions = (yours: YourAnimals): Suggestion[] => {
    const own: Suggestion[] = [];
    const seen = new Set<string>();
    for (const name of yours.species) {
        const listed = catalogueSpecies(name);
        const key = listed?.code ?? normaliseAnimalName(name);
        if (seen.has(key)) continue;
        seen.add(key);
        own.push(
            listed
                ? {
                      label: listed.name,
                      group: 'Your animals',
                      keywords: [listed.scientific, ...listed.aliases, name],
                      detail:
                          normaliseAnimalName(name) === normaliseAnimalName(listed.name)
                              ? listed.scientific
                              : `${listed.scientific} · saved on this farm as “${name}”`,
                  }
                : { label: capitalise(name), group: 'Your animals', detail: 'Kept on this farm' },
        );
    }
    const taken = new Set(yours.species.map((s) => catalogueSpecies(s)?.code).filter(Boolean));
    const listed = SPECIES_CATALOGUE.filter((s) => !taken.has(s.code)).map((s): Suggestion => ({
        label: s.name,
        group: s.group,
        detail: s.scientific,
        keywords: [s.scientific, ...s.aliases],
    }));
    return [...own, ...listed];
};

/** Breeds this farm used for the species first, then the species' common breeds. */
export const breedSuggestions = (species: string, yours: YourAnimals): Suggestion[] => {
    if (!species.trim()) return [];
    const listed = catalogueSpecies(species);
    const own = yours.breeds.get(speciesKey(species)) ?? [];
    const ownKeys = new Set(own.map(normaliseAnimalName));
    return [
        ...own.map((b): Suggestion => ({ label: b, group: 'Used on this farm' })),
        ...(listed?.breeds ?? [])
            .filter((b) => !ownKeys.has(normaliseAnimalName(b)))
            .map((b): Suggestion => ({ label: b, group: `${listed!.name} breeds` })),
    ];
};

/** Group names already used on this farm. */
export const groupSuggestions = (yours: YourAnimals): Suggestion[] => yours.groups.map((g) => ({ label: g }));
