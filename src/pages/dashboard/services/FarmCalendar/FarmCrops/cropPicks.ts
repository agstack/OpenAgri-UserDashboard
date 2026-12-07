import { useEffect, useMemo, useRef } from 'react';
import useFetch from '@hooks/useFetch';
import { FarmCropModel } from '@models/FarmCrop';
import { catalogueCrop, normaliseCropName } from '@data/cropCatalogue';
import { capitalise } from '@utils/text';
import { CropFormValues } from './AddFarmCrop/AddFarmCrop.types';

export type KcTriple = [string, string, string];

/** What picking a crop sets: its name and, when known, its crop coefficients. */
export interface CropPick {
    name: string;
    kc?: KcTriple;
}

/** A crop this farm already has, for "Your crops" and variety suggestions. */
export interface YourCrop {
    name: string;
    kc?: KcTriple;
    varieties: string[];
}

export const kcText = (kc: [number, number, number]): KcTriple => [
    kc[0].toFixed(2),
    kc[1].toFixed(2),
    kc[2].toFixed(2),
];
export const sameKc = (a: string[], b: string[]) => a.every((v, i) => Number(v) === Number(b[i]));

/** The farm's own crops by name: the latest one's coefficients and every variety used. */
export const useYourCrops = (): YourCrop[] => {
    const { fetchData, response } = useFetch<FarmCropModel[]>('proxy/farmcalendar/api/v1/FarmCrops/?format=json', {
        method: 'GET',
    });
    useEffect(() => {
        fetchData();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return useMemo(() => {
        const byName = new Map<string, YourCrop & { modified: string }>();
        for (const c of Array.isArray(response) ? response : []) {
            const name = capitalise(c.name?.trim() ?? '');
            if (!name) continue;
            const key = normaliseCropName(name);
            const entry = byName.get(key) ?? { name, varieties: [], modified: '' };
            const variety = c.cropSpecies?.variety?.trim();
            if (variety && !entry.varieties.some((v) => normaliseCropName(v) === normaliseCropName(variety)))
                entry.varieties.push(variety);
            const kc: string[] = [c.kc_init ?? '', c.kc_mid ?? '', c.kc_end ?? ''];
            if ((c.dateModified ?? '') >= entry.modified && kc.every((v) => v !== '' && !Number.isNaN(Number(v)))) {
                entry.kc = kc as KcTriple;
                entry.modified = c.dateModified ?? '';
            }
            byName.set(key, entry);
        }
        return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
    }, [response]);
};

/** Typical coefficients for a crop name: the farm's own latest values, else the crop list's. */
export const knownKc = (name: string, yourCrops: YourCrop[]): KcTriple | undefined => {
    const mine = yourCrops.find((c) => normaliseCropName(c.name) === normaliseCropName(name))?.kc;
    if (mine) return mine;
    const listed = catalogueCrop(name);
    return listed?.kc ? kcText(listed.kc) : undefined;
};

type FormUpdate = (update: (prev: CropFormValues) => CropFormValues) => void;

/**
 * Keeps the Kc fields in step with the crop name. A known crop fills them in when they are
 * empty or still hold values filled in here; changing to a crop with no known values clears
 * values filled in here. Values someone typed, or that came saved with the crop, are kept.
 */
export const useCropKc = (update: FormUpdate, yourCrops: YourCrop[]) => {
    const filled = useRef<KcTriple | undefined>(undefined);
    const withKc = (values: CropFormValues, kc: KcTriple | undefined): CropFormValues => {
        filled.current = kc;
        return { ...values, kc_init: kc?.[0] ?? '', kc_mid: kc?.[1] ?? '', kc_end: kc?.[2] ?? '' };
    };
    const setName = (name: string) =>
        update((prev) => {
            const next = { ...prev, name };
            const current = [prev.kc_init, prev.kc_mid, prev.kc_end];
            const empty = current.every((v) => !v.trim());
            const ours = !empty && !!filled.current && sameKc(current, filled.current);
            const kc = knownKc(name, yourCrops);
            if (kc && (empty || ours)) return withKc(next, kc);
            if (!kc && ours) return withKc(next, undefined);
            return next;
        });
    const takeValues = (kc: KcTriple) => update((prev) => withKc(prev, kc));
    return { setName, takeValues };
};
