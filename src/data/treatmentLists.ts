import { Suggestion } from '@components/shared/SuggestField/SuggestField';
import { CROP_CATALOGUE, CROP_GROUPS } from '@data/cropCatalogue';

/**
 * Suggestions for the pesticide and fertiliser forms. Suggestions only: Farm Calendar stores these
 * fields as text, and anything can still be typed. Compiled from common plant-protection groups
 * and examples (not from one published list); worth reviewing with an agronomist.
 */

interface TargetGroup {
    group: string;
    /** Words that should find the whole group, e.g. the product type. */
    keywords: string[];
    targets: string[];
}

const PESTICIDE_TARGET_GROUPS: TargetGroup[] = [
    {
        group: 'Fungal diseases',
        keywords: ['fungicide', 'fungus', 'fungi', 'disease'],
        targets: [
            'Fungal diseases',
            'Powdery mildew',
            'Downy mildew',
            'Grey mould (Botrytis)',
            'Rusts',
            'Leaf spots',
            'Late blight',
            'Early blight',
            'Scab',
            'Brown rot (Monilia)',
            'Peach leaf curl',
            'Olive leaf spot',
            'Anthracnose',
            'Fusarium',
            'Septoria',
            'Cladosporium',
            'Seed-borne diseases (seed treatment)',
        ],
    },
    {
        group: 'Bacterial diseases',
        keywords: ['bactericide', 'bacteria'],
        targets: ['Bacterial diseases', 'Fire blight', 'Bacterial canker', 'Olive knot', 'Bacterial spot'],
    },
    {
        group: 'Weeds',
        keywords: ['herbicide', 'weed killer', 'weed treatment'],
        targets: [
            'Weeds',
            'Broadleaf weeds',
            'Grass weeds',
            'Annual weeds',
            'Perennial weeds',
            'All vegetation (total herbicide)',
        ],
    },
    {
        group: 'Insects',
        keywords: ['insecticide', 'insect', 'pest'],
        targets: [
            'Insects',
            'Aphids',
            'Whiteflies',
            'Thrips',
            'Caterpillars',
            'Codling moth',
            'Grape berry moth',
            'Olive fruit fly',
            'Mediterranean fruit fly',
            'Leaf miners',
            'Tomato leaf miner (Tuta absoluta)',
            'Colorado potato beetle',
            'Wireworms',
            'Scale insects',
            'Mealybugs',
            'Psyllids',
        ],
    },
    {
        group: 'Mites',
        keywords: ['acaricide', 'miticide'],
        targets: ['Mites', 'Spider mites', 'Rust mites'],
    },
    {
        group: 'Nematodes',
        keywords: ['nematicide'],
        targets: ['Nematodes', 'Root-knot nematodes', 'Cyst nematodes'],
    },
    {
        group: 'Slugs and snails',
        keywords: ['molluscicide'],
        targets: ['Slugs and snails'],
    },
    {
        group: 'Rodents',
        keywords: ['rodenticide'],
        targets: ['Rodents', 'Voles', 'Mice', 'Rats'],
    },
    {
        group: 'Growth regulation',
        keywords: ['growth regulator', 'regulator'],
        targets: ['Growth regulation', 'Fruit thinning', 'Sprout suppression', 'Leaf destruction (desiccation)'],
    },
];

/** Pesticide targets, grouped; the product type ("fungicide", "herbicide") finds its group. */
export const PESTICIDE_TARGETS: Suggestion[] = PESTICIDE_TARGET_GROUPS.flatMap((g) =>
    g.targets.map((t): Suggestion => ({ label: t, group: g.group, keywords: g.keywords })),
);

/** Fertiliser targets: all crops, then the crop list by group, in the same order as the crop form. */
export const FERTILISER_TARGETS: Suggestion[] = [
    { label: 'All crops', group: 'Any crop', keywords: ['any', 'every', 'general'] },
    ...[...CROP_CATALOGUE]
        .sort((a, b) => CROP_GROUPS.indexOf(a.group) - CROP_GROUPS.indexOf(b.group) || a.name.localeCompare(b.name))
        .map((c): Suggestion => ({ label: c.name, group: c.group, detail: c.scientific, keywords: [c.scientific] })),
];

/** Units a catalogue price can be per. */
export const PRICE_UNITS: Suggestion[] = [
    { label: 'litre', keywords: ['l', 'lt', 'liter'] },
    { label: 'kg', keywords: ['kilo', 'kilogram'] },
    { label: 'tonne', keywords: ['t', 'ton'] },
    { label: 'mL', keywords: ['millilitre', 'ml'] },
    { label: 'g', keywords: ['gram'] },
    { label: 'pack', keywords: ['bottle', 'bag', 'can'] },
    { label: 'ha', detail: 'per hectare treated', keywords: ['hectare'] },
];

/**
 * "Price per" names a unit, not an amount: people have typed prices such as "1.58" here. Empty is
 * left to the form's required check.
 */
export const priceUnitProblem = (value: string): string | undefined => {
    const text = value.trim();
    if (!text) return undefined;
    return /^[\d.,\s€$£-]+$/.test(text)
        ? 'Enter the unit the price is for (for example litre or kg), not the price.'
        : undefined;
};
