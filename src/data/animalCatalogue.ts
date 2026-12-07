/**
 * Farm animal species and their common breeds, for the animal form's suggestions.
 *
 * Farm Calendar stores species, breed and group as free text; this list only suggests.
 * Breeds are the widely kept ones in Europe, plus the common commercial hybrids for poultry
 * and rabbits; any other breed can be typed. `aliases` are everyday words that should find
 * the species ("cow" finds Cattle). `code` is stable so the list can move to a shared
 * catalogue later.
 */

export const ANIMAL_GROUPS = [
    'Cattle and buffalo',
    'Sheep and goats',
    'Pigs',
    'Poultry',
    'Horses and donkeys',
    'Rabbits',
    'Bees',
    'Other livestock',
] as const;

export type AnimalGroup = (typeof ANIMAL_GROUPS)[number];

export interface CatalogueSpecies {
    code: string;
    name: string;
    scientific: string;
    group: AnimalGroup;
    aliases: string[];
    breeds: string[];
}

export const SPECIES_CATALOGUE: CatalogueSpecies[] = [
    {
        code: 'cattle',
        name: 'Cattle',
        scientific: 'Bos taurus',
        group: 'Cattle and buffalo',
        aliases: ['cow', 'cows', 'bull', 'heifer', 'calf', 'bovine', 'dairy cow', 'beef cattle'],
        breeds: [
            'Holstein-Friesian',
            'Red Holstein',
            'Brown Swiss',
            'Jersey',
            'Simmental (Fleckvieh)',
            'Montbéliarde',
            'Normande',
            'Ayrshire',
            'Guernsey',
            'Limousin',
            'Charolais',
            'Aberdeen Angus',
            'Hereford',
            "Blonde d'Aquitaine",
            'Belgian Blue',
            'Piedmontese',
            'Chianina',
            'Marchigiana',
            'Romagnola',
            'Podolica',
            'Salers',
            'Aubrac',
            'Highland',
            'Galloway',
            'Pinzgauer',
            'Polish Red',
            'Greek Shorthorn',
            'Crossbred',
        ],
    },
    {
        code: 'water-buffalo',
        name: 'Water buffalo',
        scientific: 'Bubalus bubalis',
        group: 'Cattle and buffalo',
        aliases: ['buffalo'],
        breeds: ['Mediterranean Italian', 'Murrah', 'Bulgarian Murrah'],
    },
    {
        code: 'sheep',
        name: 'Sheep',
        scientific: 'Ovis aries',
        group: 'Sheep and goats',
        aliases: ['ewe', 'ram', 'lamb', 'ovine'],
        breeds: [
            'Merino',
            'Lacaune',
            'Assaf',
            'Awassi',
            'East Friesian',
            'Chios',
            'Karagouniko',
            'Sarda',
            'Comisana',
            'Manchega',
            'Latxa',
            'Churra',
            'Suffolk',
            'Texel',
            'Dorper',
            'Romanov',
            'Île-de-France',
            'Charollais',
            'Crossbred',
        ],
    },
    {
        code: 'goat',
        name: 'Goat',
        scientific: 'Capra hircus',
        group: 'Sheep and goats',
        aliases: ['goats', 'kid', 'billy', 'nanny', 'caprine'],
        breeds: [
            'Saanen',
            'Alpine',
            'Toggenburg',
            'Anglo-Nubian',
            'LaMancha',
            'Murciano-Granadina',
            'Malagueña',
            'Damascus',
            'Boer',
            'Skopelos',
            'Maltese',
            'Sarda',
            'Crossbred',
        ],
    },
    {
        code: 'pig',
        name: 'Pig',
        scientific: 'Sus scrofa domesticus',
        group: 'Pigs',
        aliases: ['pigs', 'swine', 'hog', 'sow', 'boar', 'piglet', 'porcine'],
        breeds: [
            'Large White (Yorkshire)',
            'Landrace',
            'Duroc',
            'Piétrain',
            'Hampshire',
            'Berkshire',
            'Iberian',
            'Mangalica',
            'Cinta Senese',
            'Large Black',
            'Tamworth',
            'Commercial hybrid',
        ],
    },
    {
        code: 'chicken',
        name: 'Chicken',
        scientific: 'Gallus gallus domesticus',
        group: 'Poultry',
        aliases: ['chickens', 'hen', 'hens', 'rooster', 'cockerel', 'broiler', 'layer', 'poultry'],
        breeds: [
            'Leghorn',
            'Rhode Island Red',
            'Sussex',
            'Plymouth Rock',
            'Australorp',
            'Orpington',
            'Brahma',
            'Marans',
            'Wyandotte',
            'Ross 308 (broiler)',
            'Cobb 500 (broiler)',
            'ISA Brown (layer)',
            'Lohmann Brown (layer)',
            'Hy-Line Brown (layer)',
            'Dekalb White (layer)',
        ],
    },
    {
        code: 'turkey',
        name: 'Turkey',
        scientific: 'Meleagris gallopavo',
        group: 'Poultry',
        aliases: ['turkeys'],
        breeds: ['Broad Breasted White', 'Bronze', 'Norfolk Black'],
    },
    {
        code: 'duck',
        name: 'Duck',
        scientific: 'Anas platyrhynchos domesticus',
        group: 'Poultry',
        aliases: ['ducks', 'duckling'],
        breeds: ['Pekin', 'Khaki Campbell', 'Indian Runner', 'Rouen', 'Aylesbury'],
    },
    {
        code: 'muscovy-duck',
        name: 'Muscovy duck',
        scientific: 'Cairina moschata',
        group: 'Poultry',
        aliases: [],
        breeds: [],
    },
    {
        code: 'goose',
        name: 'Goose',
        scientific: 'Anser anser domesticus',
        group: 'Poultry',
        aliases: ['geese', 'gosling'],
        breeds: ['Toulouse', 'Embden', 'Landes'],
    },
    {
        code: 'quail',
        name: 'Quail',
        scientific: 'Coturnix japonica',
        group: 'Poultry',
        aliases: ['quails'],
        breeds: [],
    },
    {
        code: 'guinea-fowl',
        name: 'Guinea fowl',
        scientific: 'Numida meleagris',
        group: 'Poultry',
        aliases: [],
        breeds: [],
    },
    {
        code: 'horse',
        name: 'Horse',
        scientific: 'Equus caballus',
        group: 'Horses and donkeys',
        aliases: ['horses', 'mare', 'stallion', 'foal', 'pony', 'equine'],
        breeds: [
            'Arabian',
            'Thoroughbred',
            'Andalusian',
            'Haflinger',
            'Friesian',
            'Lipizzaner',
            'Percheron',
            'Belgian Draught',
            'Quarter Horse',
            'Shetland Pony',
            'Welsh Pony',
        ],
    },
    {
        code: 'donkey',
        name: 'Donkey',
        scientific: 'Equus asinus',
        group: 'Horses and donkeys',
        aliases: ['donkeys', 'ass'],
        breeds: ['Andalusian', 'Catalan', 'Martina Franca', 'Poitou', 'Ragusano', 'Provence'],
    },
    {
        code: 'rabbit',
        name: 'Rabbit',
        scientific: 'Oryctolagus cuniculus',
        group: 'Rabbits',
        aliases: ['rabbits'],
        breeds: ['New Zealand White', 'Californian', 'Flemish Giant', 'Rex', 'Hyla (hybrid)', 'Hycole (hybrid)'],
    },
    {
        code: 'honey-bee',
        name: 'Honey bee',
        scientific: 'Apis mellifera',
        group: 'Bees',
        aliases: ['bee', 'bees', 'hive', 'colony'],
        breeds: [
            'Carniolan (A. m. carnica)',
            'Italian (A. m. ligustica)',
            'Buckfast',
            'Caucasian (A. m. caucasia)',
            'Macedonian (A. m. macedonica)',
            'Cecropian (A. m. cecropia)',
            'Iberian (A. m. iberiensis)',
            'European dark bee (A. m. mellifera)',
        ],
    },
    {
        code: 'alpaca',
        name: 'Alpaca',
        scientific: 'Vicugna pacos',
        group: 'Other livestock',
        aliases: ['alpacas'],
        breeds: ['Huacaya', 'Suri'],
    },
    {
        code: 'llama',
        name: 'Llama',
        scientific: 'Lama glama',
        group: 'Other livestock',
        aliases: ['llamas'],
        breeds: [],
    },
    {
        code: 'red-deer',
        name: 'Red deer',
        scientific: 'Cervus elaphus',
        group: 'Other livestock',
        aliases: ['deer'],
        breeds: [],
    },
    {
        code: 'ostrich',
        name: 'Ostrich',
        scientific: 'Struthio camelus',
        group: 'Other livestock',
        aliases: ['ostriches'],
        breeds: [],
    },
];

/** A name compared without case or extra spaces. */
export const normaliseAnimalName = (name: string) => name.split(/\s+/).filter(Boolean).join(' ').toLowerCase();

/** The catalogue species a name refers to, by its name, scientific name or an everyday word. */
export const catalogueSpecies = (name: string): CatalogueSpecies | undefined => {
    const key = normaliseAnimalName(name);
    if (!key) return undefined;
    return SPECIES_CATALOGUE.find(
        (s) =>
            normaliseAnimalName(s.name) === key ||
            normaliseAnimalName(s.scientific) === key ||
            s.aliases.some((a) => normaliseAnimalName(a) === key),
    );
};
