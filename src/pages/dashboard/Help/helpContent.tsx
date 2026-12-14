import type { ReactElement } from 'react';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import DownloadForOfflineOutlinedIcon from '@mui/icons-material/DownloadForOfflineOutlined';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CottageIcon from '@mui/icons-material/Cottage';
import CloudIcon from '@mui/icons-material/Cloud';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import AssessmentIcon from '@mui/icons-material/Assessment';
import {
    OFFLINE_KEEP_DAYS,
    DEFAULT_FROM_OFFSET_DAYS,
    DEFAULT_TO_OFFSET_DAYS,
    MAX_RANGE_DAYS,
} from '@utils/prefetchOffline';
import { ASSET_REGISTRY_URL } from '@utils/serviceNotice';

export interface HelpTerm {
    term: string;
    text: string;
    /** A link for more, opened in a new tab. */
    link?: { label: string; href: string };
}

export interface HelpSection {
    /** Anchor, e.g. /help#offline. */
    id: string;
    title: string;
    icon: ReactElement;
    /** What this part is for, in a sentence or two. */
    intro: string;
    /** Numbered steps, for things to do. */
    steps?: string[];
    /** Words you meet there, explained. */
    terms?: HelpTerm[];
    /** Short facts worth knowing. */
    notes?: string[];
}

/**
 * The Help page's text. Plain words for farmers and reviewers; every fact here was checked against the
 * dashboard and the services (keep it that way when a page changes).
 */
export const HELP_SECTIONS: HelpSection[] = [
    {
        id: 'getting-around',
        title: 'Getting around',
        icon: <ExploreOutlinedIcon />,
        intro: 'Most pages show one parcel at a time: the one named on the parcel button at the top. Choose another parcel there and every page follows.',
        terms: [
            { term: 'Farm', text: 'A farm and its details. Each farm has one or more parcels.' },
            {
                term: 'Parcel',
                text: 'A field, orchard, vineyard, pasture or farmyard, drawn on the map. Its location is what the weather forecasts and risk calculations use.',
            },
            {
                term: 'Menu',
                text: 'Daily work comes first (Today, Calendar, My farm, Weather, Irrigation, Crop protection, Reports); one-off setup is under Settings. On a phone, the bar at the bottom holds the main pages and "More" opens the rest.',
            },
        ],
        notes: [
            'Dates are written day/month/year: 01/03/2026 is 1 March 2026.',
            'The account menu (the person icon, top right) has "Take the tour", which points out the main controls.',
            'The sun and moon button switches between light and dark; on a phone it is in the account menu.',
            'Something not working, or an idea? "Feedback" in the menu prepares a report of a problem or an idea for the people who develop OpenAgri; you can send it on GitHub or copy it into a message.',
        ],
    },
    {
        id: 'today',
        title: 'Today',
        icon: <WbSunnyIcon />,
        intro: "The chosen parcel at a glance: what the weather is doing, whether you can spray, which diseases or pests to watch, how much water the land is losing, and what's coming up.",
        terms: [
            { term: 'Weather', text: 'The weather now and for the next 3 days, at the parcel.' },
            {
                term: 'Spraying',
                text: 'Whether conditions are good for spraying now, and the next good moment in the coming 3 days.',
            },
            {
                term: 'Disease and pest risk',
                text: 'The worst risk for each disease or pest over the next 7 days. Only Moderate or worse is listed (at most 3); with none, it says "Low risk this week".',
            },
            {
                term: 'Coming up',
                text: 'Work planned in the calendar for the next two weeks, with a button to log something you did.',
            },
            {
                term: 'Water use',
                text: 'How much water a short, well-watered lawn would have lost at this spot over the last 7 days (ETo, see Irrigation). Your crop can use more or less; check rain and soil moisture before irrigating.',
            },
        ],
        notes: [
            'Weather and spraying need the parcel to have a location. Without one, the card says how to add it under My farm › Parcels.',
            'Until there is a farm, a parcel and a crop, a "Get started" card shows those three steps.',
        ],
    },
    {
        id: 'calendar',
        title: 'Calendar',
        icon: <CalendarMonthIcon />,
        intro: 'Everything done or planned on the parcel, coloured by kind of work. "Log activity" asks "What did you do?" and shows the right form for it.',
        terms: [
            {
                term: 'Activity type',
                text: "The kind of record: spraying, fertilising, irrigation, harvest, an observation, and so on. Types are grouped: field work, crop season, crop observations, livestock, compost, and the farm's own types.",
            },
            {
                term: 'Activity, observation, alert',
                text: 'An activity is work done or planned; an observation is something seen or measured; an alert is a warning.',
            },
            {
                term: 'Planned work',
                text: 'Anything dated in the future. The next two weeks of it also show on Today, under "Coming up".',
            },
            {
                term: 'Season',
                text: 'The growing season a record belongs to, for example 2026, or 2026/2027 for a crop that grows over winter.',
            },
            { term: 'Planted from', text: 'What was planted: for example seed, seedlings, cuttings or tubers.' },
            {
                term: 'Compost pile',
                text: 'A compost heap followed over time: the materials added, each turning and watering, and temperature readings.',
            },
            {
                term: 'Days in milk, lactation number',
                text: 'For a milk record: how many days since the cow last calved, and which lactation it is (1 after her first calf, 2 after her second, and so on).',
            },
            {
                term: 'Automatic entries',
                text: 'Some entries are written by the Weather service itself, such as spraying and drone-flight forecasts and heat-stress (THI) readings and alerts. You see them in the calendar but cannot add them by hand.',
            },
        ],
        notes: ['Your own activity types (Settings › Activity types) appear among the others, with your own colours.'],
    },
    {
        id: 'my-farm',
        title: 'My farm',
        icon: <CottageIcon />,
        intro: 'The basic records everything else builds on: farms, parcels, crops, animals, machines, and the fertilisers and pesticides you use.',
        terms: [
            {
                term: 'Parcel boundary and area',
                text: 'Draw the parcel on the map; its area is calculated from the drawing, or type your own figure.',
            },
            {
                term: 'Geo ID',
                text: "A unique identifier for the parcel's boundary, created by the Linux Foundation's AgStack Asset Registry when you draw or change the boundary. The same boundary always gets the same Geo ID, so other systems can recognise the field; it holds nothing else about you or your farm. If the registry can't be reached, the parcel gets a local ID for now, marked Local ID on its page.",
                link: { label: 'More about the Asset Registry', href: ASSET_REGISTRY_URL },
            },
            {
                term: 'Nitro area',
                text: 'The parcel lies in a nitrate vulnerable zone, where rules limit fertiliser use to protect water.',
            },
            {
                term: 'Natura 2000 area',
                text: "The parcel lies in a protected nature area of the EU's Natura 2000 network.",
            },
            {
                term: 'PDOPG area',
                text: 'The parcel lies in the area of a protected food name: a Protected Designation of Origin (PDO) or Protected Geographical Indication (PGI).',
            },
            {
                term: 'Growth stage (BBCH)',
                text: 'A standard way to say how far a crop has grown, from 00 (dry seed) to 99 (harvested), e.g. BBCH 61 is the start of flowering for many crops.',
            },
            {
                term: 'Crop coefficient (Kc)',
                text: 'How much water a crop uses compared with short grass: 1.0 is the same, 1.15 is 15 % more. It changes with the stage: initial, mid-season and late. Typical values are filled in from FAO guidelines; adjust them for your climate and how you grow the crop.',
            },
            { term: 'N-P-K', text: 'The share of nitrogen, phosphorus and potassium in a fertiliser, e.g. 15-15-15.' },
            {
                term: 'Pre-harvest interval',
                text: 'The minimum number of days to wait between the last application of a pesticide and harvest.',
            },
            {
                term: 'Catalogue',
                text: 'Fertilisers and pesticides come from a catalogue of tens of thousands of products; start typing a name to find one, or add your own.',
            },
        ],
        notes: [
            'A drone needs its model chosen from the list to get flight forecasts under Weather.',
            'Animal species and breeds offer suggestions of the ones widely kept in Europe, but you can type any name.',
        ],
    },
    {
        id: 'weather',
        title: 'Weather',
        icon: <CloudIcon />,
        intro: "Forecasts for the parcel's location, in three tabs: the forecast itself, the best moments to spray, and when your drones can fly.",
        terms: [
            {
                term: 'Forecast',
                text: 'Five days ahead in three-hour steps: temperature, wind, rain and the chance of rain.',
            },
            { term: 'Chance of rain', text: 'How likely it is to rain in that three-hour step, as a percentage.' },
            {
                term: 'Spray window',
                text: 'Each three-hour step is rated Good, Marginal or Not suitable for spraying, from five checks; the rating is the worst of the five. "Held back by" names the checks that fail.',
            },
            {
                term: 'Good for spraying',
                text: 'Between 8 and 18 °C, wind below 15 km/h, no rain, humidity between 60 and 85 %, and Delta-T between 2 and 8. Below 4 °C (risk of frost) or above 25 °C it is not suitable.',
            },
            {
                term: 'Delta-T',
                text: 'The gap between the air temperature and the "wet-bulb" temperature. It shows how quickly spray droplets dry out: a high Delta-T means droplets dry out before they reach the plant; a very low one means they stay wet for a long time.',
            },
            {
                term: 'Drone flights',
                text: "For each of your drones on this parcel: Good to fly, Marginal or Don't fly, from that drone model's own limits for temperature, wind and rain.",
            },
            {
                term: 'THI (heat stress)',
                text: 'The temperature-humidity index: one number for how hot and humid it is for livestock. Alerts start at 72 (minor), then 79 (moderate), 84 (severe) and 89 (critical). Where it is switched on, the Weather service adds it to the calendar every 8 hours.',
            },
        ],
        notes: [
            'Parcels without a location get no forecasts; add one under My farm › Parcels.',
            'Times are shown in your own time zone, and wind in km/h.',
        ],
    },
    {
        id: 'water',
        title: 'Irrigation',
        icon: <WaterDropIcon />,
        intro: 'How much water the crop is using, and how wet the soil is according to your soil moisture sensors.',
        terms: [
            {
                term: 'ETo (reference evapotranspiration)',
                text: 'How much water a short, well-watered lawn would lose in a day, through evaporation from the soil and the leaves, in millimetres. It is worked out from the weather at the parcel (sun, temperature, humidity, wind) with the standard FAO formula. 1 mm is 1 litre per square metre.',
            },
            {
                term: 'Crop water need (ETc)',
                text: "The water your crop uses: ETo multiplied by the crop's coefficient (Kc) for the stage you choose. With no crop chosen, the page shows ETo.",
            },
            {
                term: 'Stage',
                text: "Initial (young plants), Mid-season (fully grown, using the most water) or Late season (ripening). You choose it; each uses the crop's Kc for that stage.",
            },
            {
                term: 'Soil moisture',
                text: 'How much water the soil holds, measured by sensors at several depths (10 to 60 cm) and uploaded under Upload soil readings.',
            },
            {
                term: 'Root zone (average)',
                text: 'One line for the whole depth the roots reach: the readings at each depth averaged, with 20 and 30 cm counting a little more than the others. The thresholds apply to this line.',
            },
            {
                term: 'Field capacity',
                text: 'The most water the soil can hold after the extra has drained away, about a day after heavy rain. Above it, water drains away unused.',
            },
            { term: 'Wilting point', text: 'So dry that plants can no longer draw water and start to wilt.' },
            {
                term: 'Stress level',
                text: 'Roughly halfway between the two: below it, plants have used about half the water they can reach and start to suffer. The time to irrigate.',
            },
            {
                term: 'Soil type',
                text: "Choosing the soil type (sand, loam, clay…) lets the page use that soil's known values; without one, it estimates the levels from your readings.",
            },
            {
                term: 'Heavy watering (rain or irrigation)',
                text: "Days the parcel got a lot of water: 5 mm or more in the soil file's rain gauge, which catches rain and sprinklers alike, or the soil getting clearly wetter (by 3 points or more in a day) with nothing in the gauge, as drip lines do. The data can't tell which was rain and which was irrigation.",
            },
        ],
        notes: [
            'Upload readings as a .csv file (at most 10 MB) with a date, soil moisture at each depth, rain, temperature and humidity; one reading per hour works well.',
            'A reading of 0 is treated as missing.',
        ],
    },
    {
        id: 'crop-protection',
        title: 'Crop protection',
        icon: <HealthAndSafetyIcon />,
        intro: 'Which diseases and pests the weather favours on your crops, coming or past, and how far a pest has developed.',
        terms: [
            {
                term: 'Risk level',
                text: 'Each day gets a score from 0 to 100 for each disease or pest: Low (below 30), Moderate (30–64), High (65–87) or Critical (88 and above).',
            },
            {
                term: 'How risk is worked out',
                text: 'Every disease and pest has weather it likes: a range of temperature and humidity, and an amount of rain. The forecast for the parcel (up to 14 days ahead) is compared with those conditions; the closer the match, the higher the score. For fungi and bacteria the last week counts, for insects the day itself.',
            },
            {
                term: 'Out of season',
                text: "The pest or disease isn't active at this point of the year, judged from the warmth built up since 1 January (recorded weather, then the forecast) against a normal year's total, so it gets no risk score.",
            },
            {
                term: 'Past period',
                text: 'Disease and pest risk can also look back: choose "Past period" and the dates (up to 92 days, ending yesterday) to see which risks the recorded weather favoured, for example over the last two weeks.',
            },
            {
                term: 'Risk model',
                text: "The conditions a disease or pest likes, per crop. The built-in models cover 23 crops; Settings › Risk models lists them. The models of Agrobit's iAgro PDM package are read-only there: their rules change with a new version of the package.",
            },
            {
                term: 'Model source and validation',
                text: "Every risk model and pest says who made it and where its values come from. The built-in risk models are Agrobit srl's iAgro PDM, version 3.0, whose values come from published sources, with potato and sugar beet by VLF. Validation says how far a model has been checked: from the literature, reviewed by an expert, or checked in the field. None of the built-in models is field-validated yet, so use the risks as an indication, together with field monitoring.",
            },
            {
                term: 'Degree days',
                text: 'A measure of the warmth a pest has had: for each day, the degrees above its base temperature, added up. Pests develop from stage to stage as degree days build up, more or less regardless of the calendar.',
            },
            { term: 'Base temperature', text: "The temperature below which the pest doesn't develop at all." },
            {
                term: 'Stage',
                text: "A step in the pest's life, such as egg, larva or adult, reached after a set number of degree days. Pest development shows when each stage was reached.",
            },
            {
                term: 'From date',
                text: 'Where the counting starts, for example the day the first moth was caught in a trap, or 1 January.',
            },
            {
                term: 'EPPO code',
                text: 'A short international code for a pest or disease, e.g. DACUOL for the olive fruit fly.',
            },
        ],
        notes: [
            'Pest development uses recorded weather, so it can count up to 2 days ago.',
            'The pests for Pest development are your own list under Settings › Pest list, each with its base temperature and stages.',
        ],
    },
    {
        id: 'reports',
        title: 'Reports',
        icon: <AssessmentIcon />,
        intro: "Ready-made PDF reports from the parcel's records, for inspections, advisers or your own files.",
        terms: [
            {
                term: 'Field notebook',
                text: 'Everything done on the parcel in date order: pest treatments, fertilisation, irrigation, and crop observations, with the farm and parcel details. Leave both dates empty for every record up to today; you can attach a quality certificate.',
            },
            {
                term: 'Irrigation report',
                text: 'The irrigations in a date range, or click one irrigation in the calendar for its own report.',
            },
            {
                term: 'Compost report',
                text: 'One compost pile from start to end: materials, turnings, watering and temperatures. Click the pile in the calendar; dates are optional.',
            },
            {
                term: 'Livestock report',
                text: 'The herd on the parcel over a date range (animals, visits and treatments, milk recordings with a yield chart), or click one animal for her own record.',
            },
        ],
        notes: [
            'Records on the From and To dates are included. If there is nothing to report for the dates, the field notebook and the irrigation report say so instead of making an empty PDF.',
            'View-only accounts can make reports too.',
        ],
    },
    {
        id: 'notices',
        title: 'Notices (the bell)',
        icon: <NotificationsNoneOutlinedIcon />,
        intro: 'The bell in the top bar collects things worth knowing that belong to no single page: a service that is not answering, a new version of the dashboard, or that you are offline. The number on it counts what you have not looked at yet.',
        notes: [
            'A notice about a service disappears by itself when the service answers again. The cross hides it, but it comes back if the service fails again; other notices stay away for the rest of your session.',
            'Administrators of the installation also see why a service fails and what to set, and get amber hints about optional settings (such as satellite pictures); everyone else sees only that a service is unavailable for the moment.',
        ],
    },
    {
        id: 'offline',
        title: 'Using the dashboard offline',
        icon: <DownloadForOfflineOutlinedIcon />,
        intro: 'Going somewhere without signal, such as out in the fields? Save your parcels on this device beforehand, and the dashboard can still show them without internet.',
        steps: [
            'While you still have internet, click the download button in the top bar, "Prepare for offline use" (on a phone: in the account menu).',
            `Choose the dates: it suggests the last ${DEFAULT_FROM_OFFSET_DAYS} days and the next ${DEFAULT_TO_OFFSET_DAYS}, up to ${MAX_RANGE_DAYS} days in all.`,
            'Tick the parcels you need. The parcel you are working on is ticked to start with; "Select all" ticks every parcel.',
            'Click Start and wait for "Ready offline until …". If some items could not be saved, try them again while you still have internet.',
        ],
        terms: [
            {
                term: 'What is saved',
                text: 'For each ticked parcel: its calendar for the chosen months, its crops, and its weather, spraying and drone-flight forecasts (when the parcel has a location). For all parcels: the lists of farms, parcels, animals, machines and activity types, and the pest and disease models.',
            },
            {
                term: 'How long',
                text: `${OFFLINE_KEEP_DAYS} days, or until you sign out. Opening the window again shows what was prepared last and until when.`,
            },
            {
                term: 'When it is used',
                text: 'Only when there is no connection, or the connection takes more than 10 seconds to answer. With internet the dashboard always shows the latest data.',
            },
        ],
        notes: [
            'Adding or changing records and making reports need internet. Pages that calculate something (disease and pest risk, pest development, crop water need, soil moisture) are not prepared in advance, so they may not work offline.',
            'Forecasts are saved as they were on the day you prepared, so they get older each day.',
            'The fertiliser and pesticide catalogues are not saved: they hold tens of thousands of products.',
            'A small "Offline" badge appears at the top when the device has no connection.',
        ],
    },
    {
        id: 'account',
        title: 'Your account',
        icon: <PersonOutlineIcon />,
        intro: 'What you can do depends on your account. The account menu shows who you are signed in as.',
        terms: [
            {
                term: 'View-only account',
                text: 'You can look at everything, make reports and see forecasts and risks, but the buttons to add, change or delete are greyed out. The account menu says "View-only account".',
            },
            {
                term: 'Signing out',
                text: 'Ends your session and deletes anything this device saved for offline use, so the next person using it cannot see your data.',
            },
        ],
    },
];
