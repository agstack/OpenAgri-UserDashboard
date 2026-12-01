import type { Session } from '@contexts/SessionContext';
import { bottomTabs, visibleMenu } from '../../../navigation';

export type TourPlacement = 'bottom' | 'top' | 'right';

export interface TourStep {
    id: string;
    title: string;
    body: string;
    /** The element to point at. Without one, the step is a message in the middle of the screen. */
    target?: () => HTMLElement | null;
    /** Where the card goes first; it moves to another side when there's no room. */
    placement?: TourPlacement;
    /** The last step's main button: choose a parcel instead of just closing. */
    choosesParcel?: boolean;
}

/** What each part of the menu is for, keyed by its title in the menu. */
const ABOUT: Record<string, string> = {
    Today: "Your home page: today's weather, spraying conditions, risks and planned work for the chosen parcel, at a glance.",
    Calendar: 'Plan and record the work on your parcels, such as spraying, fertilising, irrigation and harvest, and note what you see in the field.',
    'My farm': 'Your farms and parcels, with their boundaries on the map, and the crops, animals, machinery, fertilisers and pesticides on them.',
    Weather: 'The forecast for your parcel, the best hours to spray, and when drones can fly.',
    Water: 'How much water your crops need, and what your soil moisture readings show.',
    'Crop protection': 'The risk of diseases and pests on your parcel, and how far pests have developed.',
    Reports: 'Reports to download and print, such as your field notebook and records of irrigation, compost and animals.',
    Settings: "One-off setup, such as your own activity types, soil types, pests and risk models. Most days you won't need it.",
};

/** Whether an element is on screen (not inside something hidden with display: none). */
export const isShown = (element: Element | null): element is HTMLElement =>
    !!element && element.isConnected && element.getClientRects().length > 0;

const shown = (selector: string) => () => {
    const element = document.querySelector(selector);
    return isShown(element) ? element : null;
};

/** A top-level entry of the sidebar, found by its title (Toolpad renders the sidebar). */
const sidebarItem = (title: string) => () => {
    const items = document.querySelectorAll('nav[aria-label="Desktop"] .MuiListItemButton-root');
    return Array.from(items).find((item): item is HTMLElement => isShown(item) && item.textContent?.trim() === title) ?? null;
};

const listOf = (words: string[]) =>
    words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;

interface TourContext {
    session: Session | null;
    /** Phones and small tablets: the bottom bar instead of the sidebar. */
    compact: boolean;
}

/**
 * The tour for this account and screen: the parcel button, each part of the menu the account can
 * use (the sidebar, or the bottom bar on phones), offline use and the account menu. Steps whose
 * element isn't on screen are left out, so call this once the dashboard is showing.
 */
export const buildTourSteps = ({ session, compact }: TourContext): TourStep[] => {
    const menu = visibleMenu(session);

    const menuSteps: TourStep[] = compact
        ? bottomTabs(session).map((tab) => {
            if (tab.label !== 'More') {
                return { id: `menu:${tab.label}`, title: tab.label, body: ABOUT[tab.label] ?? '', target: shown(`[data-tour="tab:${tab.label}"]`), placement: 'top' };
            }
            const inBar = new Set(bottomTabs(session).map((t) => t.label));
            const rest = menu.map((entry) => entry.title).filter((title) => !inBar.has(title));
            return {
                id: 'menu:More',
                title: 'More',
                body: rest.length ? `Everything else, as one list: ${listOf(rest)}.` : 'The whole menu, as one list.',
                target: shown('[data-tour="tab:More"]'),
                placement: 'top',
            };
        })
        : menu.map((entry) => ({ id: `menu:${entry.title}`, title: entry.title, body: ABOUT[entry.title] ?? '', target: sidebarItem(entry.title), placement: 'right' }));

    const offlineButton = shown('[data-tour="offline"]');
    const hasOfflineButton = !!offlineButton();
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
        ...menuSteps.filter((step) => step.target?.()),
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
