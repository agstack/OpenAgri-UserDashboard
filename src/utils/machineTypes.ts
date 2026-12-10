import type { ApiChoice } from '@hooks/useApiFields';

export interface MachineTypeInfo {
    label: string;
    /** What falls under the type, shown under the option and under the field. */
    examples: string;
}

/**
 * The dashboard's words for Farm Calendar's machine types, under headings for the form. The codes
 * belong to Farm Calendar (agreed with its maintainer); a code it adds later still appears, with
 * Farm Calendar's own label, until it gets words here.
 */
export const MACHINE_TYPE_GROUPS: { heading: string; types: Record<string, MachineTypeInfo> }[] = [
    {
        heading: 'Tractors and vehicles',
        types: {
            tractor: { label: 'Tractor', examples: 'standard, orchard or vineyard, compact, tracked, two-wheel' },
            utility_vehicle: { label: 'Utility vehicle', examples: 'quad (ATV), side-by-side, pickup' },
            loader_handler: { label: 'Loader or handler', examples: 'telehandler, front loader, skid-steer, forklift' },
            trailer_transport: {
                label: 'Trailer or transport',
                examples: 'tipping trailer, flatbed, grain cart, water tanker',
            },
        },
    },
    {
        heading: 'Soil and sowing',
        types: {
            tillage_implement: {
                label: 'Soil tillage',
                examples: 'plough, subsoiler, cultivator, harrow, rotary tiller, roller',
            },
            seeder_planter: {
                label: 'Seeder or planter',
                examples: 'seed drill, precision planter, potato planter, transplanter',
            },
        },
    },
    {
        heading: 'Feeding and protecting the crop',
        types: {
            fertiliser_spreader: {
                label: 'Fertiliser spreader',
                examples: 'spinner, pneumatic, liquid applicator, lime spreader',
            },
            manure_spreader: {
                label: 'Manure or slurry spreader',
                examples: 'solid manure spreader, slurry tanker, trailing hose or injector',
            },
            sprayer: { label: 'Sprayer', examples: 'boom, air-blast for orchards and vineyards, knapsack' },
            mechanical_weeder: { label: 'Mechanical weeder', examples: 'hoe, finger or tine weeder, flame weeder' },
            irrigation_equipment: {
                label: 'Irrigation equipment',
                examples: 'centre pivot, hose reel, drip or sprinkler controller, pump',
            },
        },
    },
    {
        heading: 'Harvest and after',
        types: {
            harvester: { label: 'Harvester', examples: 'combine, potato, grape, olive or fruit shaker, vegetable' },
            forage_equipment: {
                label: 'Forage and hay',
                examples: 'mower, tedder, rake, baler, forage harvester, bale wrapper',
            },
            post_harvest_equipment: {
                label: 'Post-harvest',
                examples: 'grain dryer, grader or sorter, washer, storage cooling',
            },
        },
    },
    {
        heading: 'Orchards and vineyards',
        types: {
            orchard_vineyard_equipment: {
                label: 'Orchard and vineyard care',
                examples: 'pruner, hedge trimmer, leaf stripper, mulcher',
            },
        },
    },
    {
        heading: 'Livestock',
        types: {
            milking_robot: { label: 'Milking robot', examples: 'automatic milking system' },
            milking_equipment: {
                label: 'Milking parlour or machine',
                examples: 'parlour, mobile milking machine, milk cooling tank',
            },
            feeding_equipment: {
                label: 'Feeding equipment',
                examples: 'mixer wagon, feed pusher, automatic or calf feeder',
            },
            barn_equipment: {
                label: 'Barn and manure handling',
                examples: 'manure scraper or robot, bedding spreader',
            },
        },
    },
    {
        heading: 'Drones and robots',
        types: {
            uav: {
                label: 'Drone',
                examples: 'spraying, mapping or multispectral, scouting. Drones get flight forecasts under Weather.',
            },
            field_robot: { label: 'Field robot', examples: 'weeding or scouting robot, autonomous tractor' },
        },
    },
    {
        heading: 'Compost and other',
        types: {
            compost_equipment: {
                label: 'Compost and biomass',
                examples: 'compost turner, shredder or chipper, screen',
            },
            other: { label: 'Other', examples: 'say what it is in the name or description' },
        },
    },
];

/** Machines saved before Farm Calendar had types. Not offered in the form. */
export const UNSPECIFIED_TYPE = 'unspecified';
export const DRONE_TYPE = 'uav';

const INFO: Record<string, MachineTypeInfo> = Object.fromEntries(
    MACHINE_TYPE_GROUPS.flatMap((g) => Object.entries(g.types)),
);

/** "tillage_implement" → "Tillage implement", for a code the dashboard has no words for. */
const humanise = (code: string) => {
    const words = code.replace(/_/g, ' ').trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
};

/** How a type is shown; Farm Calendar's own label (if given) for a code the dashboard doesn't know. */
export const machineTypeLabel = (code: string, farmCalendarLabel?: string): string =>
    code === UNSPECIFIED_TYPE ? 'Type not set' : (INFO[code]?.label ?? farmCalendarLabel ?? humanise(code));

export const machineTypeExamples = (code: string): string | undefined => INFO[code]?.examples;

export interface MachineTypeOption {
    value: string;
    label: string;
    examples?: string;
}

/**
 * The form's options: the types Farm Calendar offers, under the dashboard's headings and in its
 * order. Types the dashboard doesn't know yet go in a group of their own before the last one.
 */
export const groupMachineTypes = (choices: ApiChoice[]): { heading: string; options: MachineTypeOption[] }[] => {
    const offered = new Map(choices.map((c) => [String(c.value), c.display_name]));
    offered.delete(UNSPECIFIED_TYPE);
    const groups: { heading: string; options: MachineTypeOption[] }[] = MACHINE_TYPE_GROUPS.map((g) => ({
        heading: g.heading,
        options: Object.entries(g.types)
            .filter(([code]) => offered.has(code))
            .map(([code, info]) => ({ value: code, label: info.label, examples: info.examples })),
    })).filter((g) => g.options.length);
    const unknown = [...offered.entries()]
        .filter(([code]) => !INFO[code])
        .map(([code, label]) => ({ value: code, label: label || humanise(code) }));
    if (unknown.length) groups.splice(Math.max(groups.length - 1, 0), 0, { heading: 'More types', options: unknown });
    return groups;
};
