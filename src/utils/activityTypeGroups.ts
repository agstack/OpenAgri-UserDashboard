import { FarmCalendarActivityTypeModel } from '@models/FarmCalendarActivityType';

/**
 * How "What did you do?" groups Farm Calendar's activity types.
 *
 * Farm Calendar's built-in types have the same fixed IDs on every installation
 * (settings.DEFAULT_CALENDAR_ACTIVITY_TYPES, ...0001 to ...0018), so they are placed by ID and
 * keep their place even if someone renames them. Types a farm adds itself go to a catch-all
 * group by their category. Entries the Weather service writes by itself are left out of the
 * picker; they still show in the calendar.
 */
export const ACTIVITY_TYPE_GROUPS = [
    'Field work',
    'Crop season',
    'Crop observations',
    'Livestock',
    'Compost',
    'Other activities',
    'Other observations',
    'Alerts',
] as const;

export type ActivityTypeGroup = (typeof ACTIVITY_TYPE_GROUPS)[number];

/** Built-in types by fixed ID number, in the order they show within their group. */
const BUILT_IN: [number, ActivityTypeGroup, string][] = [
    [15, 'Field work', 'Crop planting'],
    [1, 'Field work', 'Fertilisation'],
    [2, 'Field work', 'Irrigation'],
    [3, 'Field work', 'Crop protection'],
    [16, 'Field work', 'Crop harvest'],
    [17, 'Crop season', 'Start of cultivation'],
    [18, 'Crop season', 'End of cultivation'],
    [5, 'Crop observations', 'Growth stage'],
    [4, 'Crop observations', 'Crop stress'],
    [10, 'Crop observations', 'Disease detection'],
    [12, 'Crop observations', 'Spraying recommendation'],
    [11, 'Crop observations', 'Vigour estimation'],
    [9, 'Crop observations', 'Yield prediction'],
    [13, 'Livestock', 'Animal activity'],
    [14, 'Livestock', 'Lactation'],
    [6, 'Compost', 'Compost operation'],
    [7, 'Compost', 'Add raw material'],
    [8, 'Compost', 'Compost turning'],
];

const builtInId = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const BUILT_IN_BY_ID = new Map(BUILT_IN.map(([n, group, label], order) => [builtInId(n), { group, label, order }]));

/** Names compared without case, spaces or underscores: "THI Observation" is "THI_Observation". */
const normalise = (name: string) => name.toLowerCase().replace(/[\s_]+/g, '');

/** Types the Weather service creates and writes to by itself. */
const AUTOMATIC = new Set(
    [
        'Flight_Forecast_Observation',
        'Spray_Forecast_Observation',
        'THI_Observation',
        'THI_Alert_Minor',
        'THI_Alert_Moderate',
        'THI_Alert_Severe',
        'THI_Alert_Critical',
    ].map(normalise),
);

const BY_CATEGORY: Record<string, ActivityTypeGroup> = {
    activity: 'Other activities',
    observation: 'Other observations',
    alert: 'Alerts',
};

export interface PickableActivityType {
    type: FarmCalendarActivityTypeModel;
    group: ActivityTypeGroup;
    label: string;
    order: number;
}

/** The types someone can log by hand, grouped and in display order. */
export const pickableActivityTypes = (types: FarmCalendarActivityTypeModel[]): PickableActivityType[] =>
    types
        .flatMap((type): PickableActivityType[] => {
            const builtIn = BUILT_IN_BY_ID.get(type['@id']?.split(':').pop() ?? '');
            if (builtIn) return [{ type, ...builtIn }];
            if (AUTOMATIC.has(normalise(type.name ?? ''))) return [];
            return [
                {
                    type,
                    group: BY_CATEGORY[type.category] ?? 'Other activities',
                    label: type.name ?? '',
                    order: BUILT_IN.length,
                },
            ];
        })
        .sort(
            (a, b) =>
                ACTIVITY_TYPE_GROUPS.indexOf(a.group) - ACTIVITY_TYPE_GROUPS.indexOf(b.group) ||
                a.order - b.order ||
                a.label.localeCompare(b.label),
        );
