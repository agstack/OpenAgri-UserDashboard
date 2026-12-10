/**
 * What else changes when a Farm Calendar record is deleted, so the confirmation can say so.
 *
 * Farm Calendar erases records for good (no recycle bin) and follows its database links:
 * a farm takes its parcels with it, a parcel takes every activity recorded on it, and a crop
 * takes everything recorded for it (planting, harvest, start and end of cultivation, growth
 * stages, crop stress). Other links are only cleared: the activity or asset stays, without
 * the deleted item. Checked against Farm Calendar's models on 2026-12-04 (main 5487253);
 * update these texts if those links change.
 */
export type DeletableThing = 'farm' | 'parcel' | 'crop' | 'animal' | 'machine' | 'fertiliser' | 'pesticide';

const plural = (count: number, one: string, many: string) =>
    `${count.toLocaleString('en-GB')} ${count === 1 ? one : many}`;

/** One or two sentences for the confirmation; `parcelCount` is a farm's number of parcels, when known. */
export const deleteConsequence = (thing: DeletableThing, parcelCount?: number): string => {
    switch (thing) {
        case 'farm':
            if (parcelCount === 0) return 'It has no parcels, so nothing else is deleted.';
            if (parcelCount === 1)
                return 'Its one parcel is deleted too, with every activity recorded on it. Crops, animals and machines on that parcel are kept, without a parcel.';
            return `${parcelCount === undefined ? 'Its parcels are' : `Its ${plural(parcelCount, 'parcel is', 'parcels are')}`} deleted too, with every activity recorded on them. Crops, animals and machines on those parcels are kept, without a parcel.`;
        case 'parcel':
            return 'Every activity recorded on this parcel is deleted too. Its crops, animals and machines are kept, without a parcel.';
        case 'crop':
            return 'Everything recorded for this crop is deleted too: planting, harvest, start and end of cultivation, growth stages and crop stress. Other activities on the parcel are kept.';
        case 'animal':
            return 'Activities recorded for this animal are kept, but will no longer say which animal.';
        case 'machine':
            return 'Activities that used this machine are kept, but will no longer list it.';
        case 'fertiliser':
            return 'Fertilisation activities that used it are kept, but will no longer say which fertiliser.';
        case 'pesticide':
            return 'Crop-protection activities and spraying recommendations that used it are kept, but will no longer say which pesticide.';
    }
};

const THINGS: readonly string[] = ['farm', 'parcel', 'crop', 'animal', 'machine', 'fertiliser', 'pesticide'];

/** For shared list pages that only know their item's name in the singular. */
export const isDeletableThing = (thing: string): thing is DeletableThing => THINGS.includes(thing);
