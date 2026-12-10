/**
 * Crops a farmer can pick when adding a crop, with typical crop coefficients (Kc).
 *
 * Kc values come from FAO Irrigation and Drainage Paper 56 (Allen et al., 1998), Table 12,
 * "Single (time-averaged) crop coefficients for non-stressed, well-managed crops in subhumid
 * climates" (https://www.fao.org/4/x0490e/x0490e0b.htm). `fao` names the table row used.
 * Where the table gives a range, the middle of the range is used and `range` keeps the
 * published range. Crops the table doesn't list have no Kc: the farmer fills them in or
 * copies them from a similar crop. Real values depend on climate and management, so the
 * form shows these as a starting point to adjust.
 *
 * `code` is stable so the list can move to a shared catalogue (e.g. Farm Calendar) later.
 */

export const CROP_GROUPS = [
    'Cereals',
    'Legumes',
    'Vegetables',
    'Roots and tubers',
    'Fruit trees and nuts',
    'Grapes and berries',
    'Oil, fibre and industrial crops',
    'Forage and pasture',
    'Herbs',
    'Tropical crops',
] as const;

export type CropGroup = (typeof CROP_GROUPS)[number];

export interface CatalogueCrop {
    code: string;
    name: string;
    scientific: string;
    group: CropGroup;
    /** Kc initial, mid-season and end of season. */
    kc?: [number, number, number];
    /** The FAO-56 Table 12 row the values come from. */
    fao?: string;
    /** A published range shown with the value used (its middle). */
    range?: string;
}

const crop = (
    code: string,
    name: string,
    scientific: string,
    group: CropGroup,
    kc?: [number, number, number],
    fao?: string,
    range?: string,
): CatalogueCrop => ({ code, name, scientific, group, kc, fao, range });

export const CROP_CATALOGUE: CatalogueCrop[] = [
    // Cereals
    crop(
        'spring-wheat',
        'Spring wheat',
        'Triticum aestivum',
        'Cereals',
        [0.3, 1.15, 0.33],
        'Spring Wheat',
        'Kc end 0.25–0.4',
    ),
    crop(
        'winter-wheat',
        'Winter wheat',
        'Triticum aestivum',
        'Cereals',
        [0.7, 1.15, 0.33],
        'Winter Wheat – with non-frozen soils',
        'Kc end 0.25–0.4',
    ),
    crop(
        'winter-wheat-frozen',
        'Winter wheat (frozen soils)',
        'Triticum aestivum',
        'Cereals',
        [0.4, 1.15, 0.33],
        'Winter Wheat – with frozen soils',
        'Kc end 0.25–0.4',
    ),
    crop(
        'durum-wheat',
        'Durum wheat',
        'Triticum durum',
        'Cereals',
        [0.7, 1.15, 0.33],
        'Winter Wheat – with non-frozen soils (durum wheat is not listed on its own)',
        'Kc end 0.25–0.4',
    ),
    crop('barley', 'Barley', 'Hordeum vulgare', 'Cereals', [0.3, 1.15, 0.25], 'Barley'),
    crop('oats', 'Oats', 'Avena sativa', 'Cereals', [0.3, 1.15, 0.25], 'Oats'),
    crop('rye', 'Rye', 'Secale cereale', 'Cereals'),
    crop('triticale', 'Triticale', '× Triticosecale', 'Cereals'),
    crop('spelt', 'Spelt', 'Triticum spelta', 'Cereals'),
    crop(
        'maize-grain',
        'Maize (grain)',
        'Zea mays',
        'Cereals',
        [0.3, 1.2, 0.48],
        'Maize, Field (grain)',
        'Kc end 0.60 (harvest at high grain moisture) to 0.35 (after field drying)',
    ),
    crop('maize-silage', 'Maize (silage)', 'Zea mays', 'Cereals'),
    crop('sweet-corn', 'Sweet corn', 'Zea mays var. saccharata', 'Cereals', [0.3, 1.15, 1.05], 'Maize, Sweet'),
    crop(
        'sorghum',
        'Sorghum (grain)',
        'Sorghum bicolor',
        'Cereals',
        [0.3, 1.05, 0.55],
        'Sorghum – grain',
        'Kc mid 1.00–1.10',
    ),
    crop('sweet-sorghum', 'Sweet sorghum', 'Sorghum bicolor', 'Cereals', [0.3, 1.2, 1.05], 'Sorghum – sweet'),
    crop('millet', 'Millet', 'Panicum miliaceum', 'Cereals', [0.3, 1.0, 0.3], 'Millet'),
    crop('rice', 'Rice', 'Oryza sativa', 'Cereals', [1.05, 1.2, 0.75], 'Rice', 'Kc end 0.90–0.60'),
    crop('buckwheat', 'Buckwheat', 'Fagopyrum esculentum', 'Cereals'),
    crop('quinoa', 'Quinoa', 'Chenopodium quinoa', 'Cereals'),

    // Legumes
    crop('green-beans', 'Green beans', 'Phaseolus vulgaris', 'Legumes', [0.5, 1.05, 0.9], 'Beans, green'),
    crop('dry-beans', 'Dry beans', 'Phaseolus vulgaris', 'Legumes', [0.4, 1.15, 0.35], 'Beans, dry and Pulses'),
    crop('chickpea', 'Chickpea', 'Cicer arietinum', 'Legumes', [0.4, 1.0, 0.35], 'Chick pea'),
    crop(
        'faba-bean-fresh',
        'Faba bean (fresh)',
        'Vicia faba',
        'Legumes',
        [0.5, 1.15, 1.1],
        'Fababean (broad bean) – Fresh',
    ),
    crop(
        'faba-bean-dry',
        'Faba bean (dry seed)',
        'Vicia faba',
        'Legumes',
        [0.5, 1.15, 0.3],
        'Fababean (broad bean) – Dry/Seed',
    ),
    crop(
        'cowpea',
        'Cowpea',
        'Vigna unguiculata',
        'Legumes',
        [0.4, 1.05, 0.48],
        'Green Gram and Cowpeas',
        'Kc end 0.60 (fresh harvest) to 0.35 (dry harvest)',
    ),
    crop(
        'mung-bean',
        'Mung bean (green gram)',
        'Vigna radiata',
        'Legumes',
        [0.4, 1.05, 0.48],
        'Green Gram and Cowpeas',
        'Kc end 0.60 (fresh harvest) to 0.35 (dry harvest)',
    ),
    crop('peanut', 'Peanut (groundnut)', 'Arachis hypogaea', 'Legumes', [0.4, 1.15, 0.6], 'Groundnut (Peanut)'),
    crop('lentil', 'Lentil', 'Lens culinaris', 'Legumes', [0.4, 1.1, 0.3], 'Lentil'),
    crop('peas-fresh', 'Peas (fresh)', 'Pisum sativum', 'Legumes', [0.5, 1.15, 1.1], 'Peas – Fresh'),
    crop('peas-dry', 'Peas (dry seed)', 'Pisum sativum', 'Legumes', [0.4, 1.15, 0.3], 'Peas – Dry/Seed'),
    crop('soybean', 'Soybean', 'Glycine max', 'Legumes', [0.4, 1.15, 0.5], 'Soybeans'),
    crop('lupin', 'Lupin', 'Lupinus albus', 'Legumes'),
    crop('vetch', 'Vetch', 'Vicia sativa', 'Legumes'),

    // Vegetables
    crop('artichoke', 'Artichoke', 'Cynara cardunculus var. scolymus', 'Vegetables', [0.5, 1.0, 0.95], 'Artichokes'),
    crop('asparagus', 'Asparagus', 'Asparagus officinalis', 'Vegetables', [0.5, 0.95, 0.3], 'Asparagus'),
    crop('broccoli', 'Broccoli', 'Brassica oleracea var. italica', 'Vegetables', [0.7, 1.05, 0.95], 'Broccoli'),
    crop(
        'brussels-sprouts',
        'Brussels sprouts',
        'Brassica oleracea var. gemmifera',
        'Vegetables',
        [0.7, 1.05, 0.95],
        'Brussel Sprouts',
    ),
    crop('cabbage', 'Cabbage', 'Brassica oleracea var. capitata', 'Vegetables', [0.7, 1.05, 0.95], 'Cabbage'),
    crop(
        'cauliflower',
        'Cauliflower',
        'Brassica oleracea var. botrytis',
        'Vegetables',
        [0.7, 1.05, 0.95],
        'Cauliflower',
    ),
    crop('celery', 'Celery', 'Apium graveolens', 'Vegetables', [0.7, 1.05, 1.0], 'Celery'),
    crop('cucumber', 'Cucumber', 'Cucumis sativus', 'Vegetables', [0.6, 1.0, 0.75], 'Cucumber – Fresh Market'),
    crop('eggplant', 'Aubergine (eggplant)', 'Solanum melongena', 'Vegetables', [0.6, 1.05, 0.9], 'Egg Plant'),
    crop('fennel', 'Fennel', 'Foeniculum vulgare', 'Vegetables'),
    crop('garlic', 'Garlic', 'Allium sativum', 'Vegetables', [0.7, 1.0, 0.7], 'Garlic'),
    crop('hot-pepper', 'Hot pepper', 'Capsicum annuum', 'Vegetables'),
    crop('kale', 'Kale', 'Brassica oleracea var. sabellica', 'Vegetables'),
    crop('leek', 'Leek', 'Allium porrum', 'Vegetables'),
    crop('lettuce', 'Lettuce', 'Lactuca sativa', 'Vegetables', [0.7, 1.0, 0.95], 'Lettuce'),
    crop('melon', 'Melon', 'Cucumis melo', 'Vegetables', [0.5, 1.05, 0.75], 'Sweet Melons'),
    crop('onion', 'Onion (dry)', 'Allium cepa', 'Vegetables', [0.7, 1.05, 0.75], 'Onions – dry'),
    crop('green-onion', 'Green onion', 'Allium cepa', 'Vegetables', [0.7, 1.0, 1.0], 'Onions – green'),
    crop(
        'pumpkin',
        'Pumpkin (winter squash)',
        'Cucurbita maxima',
        'Vegetables',
        [0.5, 1.0, 0.8],
        'Pumpkin, Winter Squash',
    ),
    crop('spinach', 'Spinach', 'Spinacia oleracea', 'Vegetables', [0.7, 1.0, 0.95], 'Spinach'),
    crop('sweet-pepper', 'Sweet pepper', 'Capsicum annuum', 'Vegetables', [0.6, 1.05, 0.9], 'Sweet Peppers (bell)'),
    crop('tomato', 'Tomato', 'Solanum lycopersicum', 'Vegetables', [0.6, 1.15, 0.8], 'Tomato', 'Kc end 0.70–0.90'),
    crop('watermelon', 'Watermelon', 'Citrullus lanatus', 'Vegetables', [0.4, 1.0, 0.75], 'Watermelon'),
    crop('zucchini', 'Courgette (zucchini)', 'Cucurbita pepo', 'Vegetables', [0.5, 0.95, 0.75], 'Squash, Zucchini'),

    // Roots and tubers
    crop('beetroot', 'Beetroot', 'Beta vulgaris', 'Roots and tubers', [0.5, 1.05, 0.95], 'Beets – table'),
    crop('carrot', 'Carrot', 'Daucus carota', 'Roots and tubers', [0.7, 1.05, 0.95], 'Carrots'),
    crop('cassava', 'Cassava', 'Manihot esculenta', 'Roots and tubers', [0.3, 0.8, 0.3], 'Cassava – year 1'),
    crop('parsnip', 'Parsnip', 'Pastinaca sativa', 'Roots and tubers', [0.5, 1.05, 0.95], 'Parsnip'),
    crop('potato', 'Potato', 'Solanum tuberosum', 'Roots and tubers', [0.5, 1.15, 0.75], 'Potato'),
    crop('radish', 'Radish', 'Raphanus sativus', 'Roots and tubers', [0.7, 0.9, 0.85], 'Radish'),
    crop('sugar-beet', 'Sugar beet', 'Beta vulgaris', 'Roots and tubers', [0.35, 1.2, 0.7], 'Sugar Beet'),
    crop('sweet-potato', 'Sweet potato', 'Ipomoea batatas', 'Roots and tubers', [0.5, 1.15, 0.65], 'Sweet Potato'),
    crop('turnip', 'Turnip', 'Brassica rapa', 'Roots and tubers', [0.5, 1.1, 0.95], 'Turnip (and Rutabaga)'),
    crop(
        'swede',
        'Swede (rutabaga)',
        'Brassica napus var. napobrassica',
        'Roots and tubers',
        [0.5, 1.1, 0.95],
        'Turnip (and Rutabaga)',
    ),

    // Fruit trees and nuts (orchards: the "no ground cover, no frosts" rows)
    crop('almond', 'Almond', 'Prunus dulcis', 'Fruit trees and nuts', [0.4, 0.9, 0.65], 'Almonds, no ground cover'),
    crop(
        'apple',
        'Apple',
        'Malus domestica',
        'Fruit trees and nuts',
        [0.6, 0.95, 0.75],
        'Apples, Cherries, Pears – no ground cover, no frosts',
    ),
    crop(
        'apricot',
        'Apricot',
        'Prunus armeniaca',
        'Fruit trees and nuts',
        [0.55, 0.9, 0.65],
        'Apricots, Peaches, Stone Fruit – no ground cover, no frosts',
    ),
    crop(
        'avocado',
        'Avocado',
        'Persea americana',
        'Fruit trees and nuts',
        [0.6, 0.85, 0.75],
        'Avocado, no ground cover',
    ),
    crop(
        'cherry',
        'Cherry',
        'Prunus avium',
        'Fruit trees and nuts',
        [0.6, 0.95, 0.75],
        'Apples, Cherries, Pears – no ground cover, no frosts',
    ),
    crop('chestnut', 'Chestnut', 'Castanea sativa', 'Fruit trees and nuts'),
    crop('fig', 'Fig', 'Ficus carica', 'Fruit trees and nuts'),
    crop(
        'grapefruit',
        'Grapefruit',
        'Citrus × paradisi',
        'Fruit trees and nuts',
        [0.65, 0.6, 0.65],
        'Citrus, no ground cover – 50% canopy',
    ),
    crop('hazelnut', 'Hazelnut', 'Corylus avellana', 'Fruit trees and nuts'),
    crop('kiwi', 'Kiwi', 'Actinidia deliciosa', 'Fruit trees and nuts', [0.4, 1.05, 1.05], 'Kiwi'),
    crop(
        'lemon',
        'Lemon',
        'Citrus limon',
        'Fruit trees and nuts',
        [0.65, 0.6, 0.65],
        'Citrus, no ground cover – 50% canopy',
    ),
    crop(
        'mandarin',
        'Mandarin',
        'Citrus reticulata',
        'Fruit trees and nuts',
        [0.65, 0.6, 0.65],
        'Citrus, no ground cover – 50% canopy',
    ),
    crop(
        'nectarine',
        'Nectarine',
        'Prunus persica var. nucipersica',
        'Fruit trees and nuts',
        [0.55, 0.9, 0.65],
        'Apricots, Peaches, Stone Fruit – no ground cover, no frosts',
    ),
    crop(
        'olive',
        'Olive',
        'Olea europaea',
        'Fruit trees and nuts',
        [0.65, 0.7, 0.7],
        'Olives (40 to 60% ground coverage by canopy)',
    ),
    crop(
        'orange',
        'Orange',
        'Citrus sinensis',
        'Fruit trees and nuts',
        [0.65, 0.6, 0.65],
        'Citrus, no ground cover – 50% canopy',
    ),
    crop(
        'peach',
        'Peach',
        'Prunus persica',
        'Fruit trees and nuts',
        [0.55, 0.9, 0.65],
        'Apricots, Peaches, Stone Fruit – no ground cover, no frosts',
    ),
    crop(
        'pear',
        'Pear',
        'Pyrus communis',
        'Fruit trees and nuts',
        [0.6, 0.95, 0.75],
        'Apples, Cherries, Pears – no ground cover, no frosts',
    ),
    crop('persimmon', 'Persimmon', 'Diospyros kaki', 'Fruit trees and nuts'),
    crop(
        'pistachio',
        'Pistachio',
        'Pistacia vera',
        'Fruit trees and nuts',
        [0.4, 1.1, 0.45],
        'Pistachios, no ground cover',
    ),
    crop(
        'plum',
        'Plum',
        'Prunus domestica',
        'Fruit trees and nuts',
        [0.55, 0.9, 0.65],
        'Apricots, Peaches, Stone Fruit – no ground cover, no frosts',
    ),
    crop('pomegranate', 'Pomegranate', 'Punica granatum', 'Fruit trees and nuts'),
    crop('quince', 'Quince', 'Cydonia oblonga', 'Fruit trees and nuts'),
    crop('walnut', 'Walnut', 'Juglans regia', 'Fruit trees and nuts', [0.5, 1.1, 0.65], 'Walnut Orchard'),

    // Grapes and berries
    crop('wine-grape', 'Grapes (wine)', 'Vitis vinifera', 'Grapes and berries', [0.3, 0.7, 0.45], 'Grapes – Wine'),
    crop(
        'table-grape',
        'Grapes (table or raisin)',
        'Vitis vinifera',
        'Grapes and berries',
        [0.3, 0.85, 0.45],
        'Grapes – Table or Raisin',
    ),
    crop('blackberry', 'Blackberry', 'Rubus fruticosus', 'Grapes and berries', [0.3, 1.05, 0.5], 'Berries (bushes)'),
    crop('blueberry', 'Blueberry', 'Vaccinium corymbosum', 'Grapes and berries', [0.3, 1.05, 0.5], 'Berries (bushes)'),
    crop('currant', 'Currant', 'Ribes rubrum', 'Grapes and berries', [0.3, 1.05, 0.5], 'Berries (bushes)'),
    crop('hops', 'Hops', 'Humulus lupulus', 'Grapes and berries', [0.3, 1.05, 0.85], 'Hops'),
    crop('raspberry', 'Raspberry', 'Rubus idaeus', 'Grapes and berries', [0.3, 1.05, 0.5], 'Berries (bushes)'),
    crop('strawberry', 'Strawberry', 'Fragaria × ananassa', 'Grapes and berries', [0.4, 0.85, 0.75], 'Strawberries'),

    // Oil, fibre and industrial crops
    crop(
        'castor-bean',
        'Castor bean',
        'Ricinus communis',
        'Oil, fibre and industrial crops',
        [0.35, 1.15, 0.55],
        'Castorbean (Ricinus)',
    ),
    crop(
        'cotton',
        'Cotton',
        'Gossypium hirsutum',
        'Oil, fibre and industrial crops',
        [0.35, 1.18, 0.6],
        'Cotton',
        'Kc mid 1.15–1.20, Kc end 0.70–0.50',
    ),
    crop('flax', 'Flax', 'Linum usitatissimum', 'Oil, fibre and industrial crops', [0.35, 1.1, 0.25], 'Flax'),
    crop('hemp', 'Hemp', 'Cannabis sativa', 'Oil, fibre and industrial crops'),
    crop(
        'rapeseed',
        'Rapeseed (canola)',
        'Brassica napus',
        'Oil, fibre and industrial crops',
        [0.35, 1.08, 0.35],
        'Rapeseed, Canola',
        'Kc mid 1.0–1.15 (lower for rainfed crops)',
    ),
    crop(
        'safflower',
        'Safflower',
        'Carthamus tinctorius',
        'Oil, fibre and industrial crops',
        [0.35, 1.08, 0.25],
        'Safflower',
        'Kc mid 1.0–1.15 (lower for rainfed crops)',
    ),
    crop('sesame', 'Sesame', 'Sesamum indicum', 'Oil, fibre and industrial crops', [0.35, 1.1, 0.25], 'Sesame'),
    crop(
        'sisal',
        'Sisal',
        'Agave sisalana',
        'Oil, fibre and industrial crops',
        [0.35, 0.55, 0.55],
        'Sisal',
        'Kc mid and end 0.4–0.7',
    ),
    crop(
        'sunflower',
        'Sunflower',
        'Helianthus annuus',
        'Oil, fibre and industrial crops',
        [0.35, 1.08, 0.35],
        'Sunflower',
        'Kc mid 1.0–1.15 (lower for rainfed crops)',
    ),
    crop('tobacco', 'Tobacco', 'Nicotiana tabacum', 'Oil, fibre and industrial crops'),

    // Forage and pasture
    crop(
        'alfalfa',
        'Alfalfa (lucerne)',
        'Medicago sativa',
        'Forage and pasture',
        [0.4, 0.95, 0.9],
        'Alfalfa Hay – averaged cutting effects',
    ),
    crop(
        'bermuda-grass',
        'Bermuda grass',
        'Cynodon dactylon',
        'Forage and pasture',
        [0.55, 1.0, 0.85],
        'Bermuda hay – averaged cutting effects',
    ),
    crop(
        'clover',
        'Clover',
        'Trifolium spp.',
        'Forage and pasture',
        [0.4, 0.9, 0.85],
        'Clover hay, Berseem – averaged cutting effects',
    ),
    crop(
        'pasture-rotational',
        'Pasture (rotational grazing)',
        'Mixed grasses and legumes',
        'Forage and pasture',
        [0.4, 0.95, 0.85],
        'Grazing Pasture – Rotated Grazing',
        'Kc mid 0.85–1.05',
    ),
    crop(
        'pasture-extensive',
        'Pasture (extensive grazing)',
        'Mixed grasses and legumes',
        'Forage and pasture',
        [0.3, 0.75, 0.75],
        'Grazing Pasture – Extensive Grazing',
    ),
    crop(
        'ryegrass',
        'Ryegrass',
        'Lolium spp.',
        'Forage and pasture',
        [0.95, 1.05, 1.0],
        'Rye Grass hay – averaged cutting effects',
    ),
    crop(
        'sudan-grass',
        'Sudan grass',
        'Sorghum × drummondii',
        'Forage and pasture',
        [0.5, 0.9, 0.85],
        'Sudan Grass hay (annual) – averaged cutting effects',
    ),

    // Herbs
    crop('basil', 'Basil', 'Ocimum basilicum', 'Herbs'),
    crop('lavender', 'Lavender', 'Lavandula angustifolia', 'Herbs'),
    crop('mint', 'Mint', 'Mentha spp.', 'Herbs', [0.6, 1.15, 1.1], 'Mint'),
    crop('oregano', 'Oregano', 'Origanum vulgare', 'Herbs'),
    crop('rosemary', 'Rosemary', 'Salvia rosmarinus', 'Herbs'),
    crop('saffron', 'Saffron', 'Crocus sativus', 'Herbs'),
    crop('thyme', 'Thyme', 'Thymus vulgaris', 'Herbs'),

    // Tropical crops
    crop('banana', 'Banana', 'Musa spp.', 'Tropical crops', [0.5, 1.1, 1.0], 'Banana – 1st year'),
    crop('cacao', 'Cacao', 'Theobroma cacao', 'Tropical crops', [1.0, 1.05, 1.05], 'Cacao'),
    crop('coffee', 'Coffee', 'Coffea arabica', 'Tropical crops', [0.9, 0.95, 0.95], 'Coffee – bare ground cover'),
    crop('date-palm', 'Date palm', 'Phoenix dactylifera', 'Tropical crops', [0.9, 0.95, 0.95], 'Date Palms'),
    crop('oil-palm', 'Oil palm', 'Elaeis guineensis', 'Tropical crops', [0.95, 1.0, 1.0], 'Palm Trees'),
    crop('pineapple', 'Pineapple', 'Ananas comosus', 'Tropical crops', [0.5, 0.3, 0.3], 'Pineapple – bare soil'),
    crop('rubber', 'Rubber', 'Hevea brasiliensis', 'Tropical crops', [0.95, 1.0, 1.0], 'Rubber Trees'),
    crop('sugar-cane', 'Sugar cane', 'Saccharum officinarum', 'Tropical crops', [0.4, 1.25, 0.75], 'Sugar Cane'),
    crop('tea', 'Tea', 'Camellia sinensis', 'Tropical crops', [0.95, 1.0, 1.0], 'Tea – non-shaded'),
];

/** A crop name compared without case or extra spaces. */
export const normaliseCropName = (name: string) => name.split(/\s+/).filter(Boolean).join(' ').toLowerCase();

const BY_NAME = new Map(CROP_CATALOGUE.map((c) => [normaliseCropName(c.name), c]));

/** The catalogue crop with this name, if any. */
export const catalogueCrop = (name: string): CatalogueCrop | undefined => BY_NAME.get(normaliseCropName(name));

/**
 * BBCH growth stages (general scale, Meier 2001): the ten principal stages and the
 * secondary stages farmers use most. Stored as the code ("BBCH 61"), shown with its name.
 */
export const BBCH_STAGES: { code: string; name: string }[] = [
    { code: 'BBCH 00', name: 'Dry seed' },
    { code: 'BBCH 09', name: 'Emergence' },
    { code: 'BBCH 10', name: 'First leaf (cotyledons) unfolded' },
    { code: 'BBCH 12', name: 'Two true leaves unfolded' },
    { code: 'BBCH 19', name: 'Nine or more leaves unfolded' },
    { code: 'BBCH 21', name: 'First side shoot or tiller' },
    { code: 'BBCH 29', name: 'Nine or more side shoots or tillers' },
    { code: 'BBCH 30', name: 'Beginning of stem elongation' },
    { code: 'BBCH 39', name: 'Maximum stem length' },
    { code: 'BBCH 41', name: 'Harvestable parts begin to develop' },
    { code: 'BBCH 49', name: 'Harvestable parts fully developed' },
    { code: 'BBCH 51', name: 'Inflorescence or flower buds visible' },
    { code: 'BBCH 59', name: 'First flower petals visible' },
    { code: 'BBCH 61', name: 'Beginning of flowering (10% of flowers open)' },
    { code: 'BBCH 65', name: 'Full flowering (50% of flowers open)' },
    { code: 'BBCH 69', name: 'End of flowering' },
    { code: 'BBCH 71', name: 'Fruit development begins' },
    { code: 'BBCH 79', name: 'Nearly all fruits at final size' },
    { code: 'BBCH 81', name: 'Beginning of ripening' },
    { code: 'BBCH 85', name: 'Advanced ripening' },
    { code: 'BBCH 89', name: 'Fully ripe' },
    { code: 'BBCH 91', name: 'Shoot growth completed' },
    { code: 'BBCH 93', name: 'Beginning of leaf fall' },
    { code: 'BBCH 97', name: 'End of leaf fall, or plant dead' },
    { code: 'BBCH 99', name: 'Harvested product' },
];
