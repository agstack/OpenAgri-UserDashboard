import { catalogueCrop } from '@data/cropCatalogue';

/**
 * Which of the pest and disease service's risk models apply to a parcel's crops.
 *
 * Farm Calendar and the pest and disease service keep separate crop lists ("Grapes (wine)" there,
 * "Vineyard" here; "Sugar beet" and "Sugar Beets"), so crops are matched on their names, the
 * catalogue's scientific names and the synonyms below. The longest synonym found wins, so a
 * "Sweet potato" never takes the potato models.
 */
const SAME_CROP: string[][] = [
    ['almond', 'prunus dulcis'],
    ['apple', 'malus domestica'],
    ['apricot', 'prunus armeniaca'],
    ['avocado', 'persea americana'],
    ['banana', 'musa'],
    ['cherry', 'sweet cherry', 'sour cherry', 'prunus avium', 'prunus cerasus'],
    [
        'citrus',
        'orange',
        'lemon',
        'mandarin',
        'clementine',
        'grapefruit',
        'lime',
        'citrus sinensis',
        'citrus limon',
        'citrus reticulata',
    ],
    ['cocoa', 'cacao', 'theobroma cacao'],
    ['coffee', 'coffea arabica', 'coffea canephora'],
    ['guava', 'psidium guajava'],
    ['hazelnut', 'corylus avellana'],
    ['maize', 'corn', 'zea mays'],
    ['mango', 'mangifera indica'],
    ['olive', 'olea europaea'],
    ['papaya', 'carica papaya'],
    ['peach', 'nectarine', 'prunus persica'],
    ['pear', 'pyrus communis'],
    ['pistachio', 'pistacia vera'],
    ['plum', 'prunus domestica'],
    ['potato', 'solanum tuberosum'],
    ['sugar beet', 'beta vulgaris'],
    ['sweet potato', 'ipomoea batatas'],
    ['tomato', 'solanum lycopersicum'],
    ['vineyard', 'grape', 'grapevine', 'vine', 'vitis vinifera'],
    ['wheat', 'durum wheat', 'soft wheat', 'triticum aestivum', 'triticum durum'],
];

const singular = (word: string) => {
    if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
    if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
    return word;
};

/** "Grapes (wine)" -> "grape"; "Sugar Beets" -> "sugar beet". */
export const cropWords = (name: string | null | undefined): string =>
    (name ?? '')
        .toLowerCase()
        .replace(/\([^)]*\)/g, ' ')
        .replace(/[^a-zÀ-ɏ]+/g, ' ')
        .split(' ')
        .filter(Boolean)
        .map(singular)
        .join(' ');

const SYNONYMS = SAME_CROP.map((group) => group.map(cropWords));

/** What a crop name stands for: its synonym group when one fits, otherwise the name itself. */
export const cropKey = (name: string | null | undefined): string => {
    const words = cropWords(name);
    if (!words) return '';
    let best: { key: string; length: number } | undefined;
    for (const group of SYNONYMS) {
        for (const synonym of group) {
            const fits = words === synonym || ` ${words} `.includes(` ${synonym} `);
            if (fits && (!best || synonym.length > best.length)) best = { key: group[0], length: synonym.length };
        }
    }
    return best?.key ?? words;
};

/** Keys for a Farm Calendar crop: its name, its species name and the catalogue's scientific name. */
export const farmCropKeys = (crop: {
    name?: string | null;
    cropSpecies?: { name?: string | null } | null;
}): Set<string> => {
    const names = [crop.name, crop.cropSpecies?.name];
    const keys = new Set(names.map(cropKey).filter(Boolean));
    // The scientific name only helps when the common names said nothing the synonyms know.
    if (![...keys].some((key) => KNOWN.has(key))) {
        names
            .map((n) => (n ? catalogueCrop(n)?.scientific : undefined))
            .map(cropKey)
            .filter(Boolean)
            .forEach((key) => keys.add(key));
    }
    return keys;
};

const KNOWN = new Set(SAME_CROP.map((group) => group[0]));
