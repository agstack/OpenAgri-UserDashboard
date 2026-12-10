import type { Session } from '@contexts/SessionContext';
import { bottomTabs, visibleMenu } from '@navigation';

export type TourPlacement = 'bottom' | 'top' | 'right';

export interface TourStep {
    id: string;
    title: string;
    /** Line breaks start a new line. */
    body: string;
    /**
     * The elements to point at, highlighted together as one area. Without any, the step is a
     * message in the middle of the screen.
     */
    target?: () => HTMLElement[];
    /** Where the card goes first; it moves to another side when there's no room. */
    placement?: TourPlacement;
    /** The last step's main button: choose a parcel instead of just closing. */
    choosesParcel?: boolean;
}

/** What each part of the menu is for, keyed by its title in the menu. */
const ABOUT: Record<string, string> = {
    Today: "Your home page: today's weather, spraying conditions, risks and planned work for the chosen parcel, at a glance.",
    Calendar:
        'Plan and record the work on your parcels, such as spraying, fertilising, irrigation and harvest, and note what you see in the field.',
    'My farm':
        'Your farms and parcels, with their boundaries on the map, and the crops, livestock, machinery, fertilisers and pesticides on them.',
    Weather: 'The forecast for your parcel, the best hours to spray, and when drones can fly.',
    Irrigation: 'How much water your crops need, and what your soil moisture readings show.',
    'Crop protection': 'The risk of diseases and pests on your parcel, and how far pests have developed.',
    Reports:
        'Reports to download and print, such as your field notebook and records of irrigation, compost and livestock.',
    Settings:
        "One-off setup, such as your own activity types, soil types, pests and risk models. Most days you won't need it.",
    'Report a problem':
        'Something not working as it should? Describe it here and send it to the people who develop OpenAgri at AgStack.',
};

/** The same, in a few words, for the parts that share one step. */
const IN_SHORT: Record<string, string> = {
    Irrigation: 'what your crops need, and soil moisture',
    'Crop protection': 'disease and pest risk',
    Reports: 'records to download and print',
    Settings: "one-off setup you won't need most days",
};

const shortList = (titles: string[]) =>
    titles.map((title) => (IN_SHORT[title] ? `${title}: ${IN_SHORT[title]}.` : title)).join('\n');

/** Whether an element is on screen (not inside something hidden with display: none). */
export const isShown = (element: Element | null): element is HTMLElement =>
    !!element && element.isConnected && element.getClientRects().length > 0;

const shown = (selector: string) => (): HTMLElement[] => {
    const element = document.querySelector(selector);
    return isShown(element) ? [element] : [];
};

/** Top-level entries of the sidebar, found by their titles (Toolpad renders the sidebar). */
const sidebarItems = (titles: string[]) => (): HTMLElement[] => {
    const items = Array.from(document.querySelectorAll('nav[aria-label="Desktop"] .MuiListItemButton-root'));
    return titles
        .map((title) => items.find((item): item is HTMLElement => isShown(item) && item.textContent?.trim() === title))
        .filter((item): item is HTMLElement => !!item);
};

interface TourContext {
    session: Session | null;
    /** Phones and small tablets: the bottom bar instead of the sidebar. */
    compact: boolean;
}

/**
 * The tour for this account and screen: the parcel button, the main parts of the menu one by one
 * and the rest together (the sidebar, or the bottom bar and its "More" on phones), offline use and
 * the account menu. Only the parts this account can use are included, and steps whose element
 * isn't on screen are left out, so call this once the dashboard is showing.
 */
export const buildTourSteps = ({ session, compact }: TourContext): TourStep[] => {
    const menu = visibleMenu(session).map((entry) => entry.title);
    // The parts that have their own tab on phones get a step each; the rest share one.
    const tabs = bottomTabs(session).map((tab) => tab.label);
    const main = menu.filter((title) => tabs.includes(title));
    const rest = menu.filter((title) => !tabs.includes(title));

    const one = (title: string, target: () => HTMLElement[], placement: TourPlacement): TourStep => ({
        id: `menu:${title}`,
        title,
        body: ABOUT[title] ?? '',
        target,
        placement,
    });

    const menuSteps: TourStep[] = compact
        ? tabs.map((label) =>
              label !== 'More'
                  ? one(label, shown(`[data-tour="tab:${label}"]`), 'top')
                  : {
                        id: 'menu:More',
                        title: 'More',
                        body: rest.length
                            ? `Everything else, as one list:\n${shortList(rest)}`
                            : 'The whole menu, as one list.',
                        target: shown('[data-tour="tab:More"]'),
                        placement: 'top',
                    },
          )
        : [
              ...main.map((title) => one(title, sidebarItems([title]), 'right')),
              ...(rest.length > 1
                  ? [
                        {
                            id: 'menu:rest',
                            title: 'More tools',
                            body: shortList(rest),
                            target: sidebarItems(rest),
                            placement: 'right' as const,
                        },
                    ]
                  : rest.map((title) => one(title, sidebarItems([title]), 'right'))),
          ];

    const offlineButton = shown('[data-tour="offline"]');
    const hasOfflineButton = offlineButton().length > 0;
    const hasParcel = !!session?.farm_parcel;

    const steps: (TourStep | false)[] = [
        {
            id: 'welcome',
            title: 'Welcome to OpenAgri',
            body: 'A one-minute tour of the dashboard: where things are and what they do. You can skip it and take it again any time from the account menu.',
        },
        {
            id: 'parcel',
            title: hasParcel ? 'Your parcel' : 'Choose your parcel',
            body: 'Most pages show information for one parcel: its weather, risks, work and water. Tap here to pick a parcel from the list; you can change it at any time.',
            target: shown('[data-tour="parcel"]'),
            placement: 'bottom',
        },
        ...menuSteps.filter((step) => step.target?.().length),
        hasOfflineButton && {
            id: 'offline',
            title: 'Going to the field?',
            body: 'Before you go somewhere without signal, tap here. The dashboard saves your farm data on this device, so you can still look things up offline.',
            target: offlineButton,
            placement: 'bottom',
        },
        {
            id: 'account',
            title: 'Your account',
            body: hasOfflineButton
                ? 'See who is signed in, or sign out. You can take this tour again from here.'
                : 'See who is signed in, get ready for offline use before you lose signal, or sign out. You can take this tour again from here.',
            target: shown('[data-tour="account"]'),
            placement: 'bottom',
        },
        !hasParcel && {
            id: 'start',
            title: 'Ready to start',
            body: 'First, choose the parcel you want to work on. The pages then show its weather, risks, work and water.',
            choosesParcel: true,
        },
    ];
    return steps.filter((step): step is TourStep => !!step);
};
