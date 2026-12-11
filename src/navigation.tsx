import type { ReactNode } from 'react';
import type { Navigation, NavigationPageItem } from '@toolpad/core/AppProvider';
import type { Breadcrumb } from '@toolpad/core/PageContainer';
import type { Session } from '@contexts/SessionContext';

import WbSunnyIcon from '@mui/icons-material/WbSunny';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CottageIcon from '@mui/icons-material/Cottage';
import FenceIcon from '@mui/icons-material/Fence';
import MapIcon from '@mui/icons-material/Map';
import GrassIcon from '@mui/icons-material/Grass';
import PetsIcon from '@mui/icons-material/Pets';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import YardIcon from '@mui/icons-material/Yard';
import SanitizerIcon from '@mui/icons-material/Sanitizer';
import CloudIcon from '@mui/icons-material/Cloud';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import OpacityIcon from '@mui/icons-material/Opacity';
import SensorsIcon from '@mui/icons-material/Sensors';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AssessmentIcon from '@mui/icons-material/Assessment';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CompostIcon from '@mui/icons-material/Compost';
import SettingsIcon from '@mui/icons-material/Settings';
import CategoryIcon from '@mui/icons-material/Category';
import TerrainIcon from '@mui/icons-material/Terrain';
import BugReportIcon from '@mui/icons-material/BugReport';
import TuneIcon from '@mui/icons-material/Tune';
import MenuIcon from '@mui/icons-material/Menu';
import HelpCenterOutlinedIcon from '@mui/icons-material/HelpCenterOutlined';
import FeedbackOutlinedIcon from '@mui/icons-material/FeedbackOutlined';
import VpnKeyIcon from '@mui/icons-material/VpnKey';

/** GateKeeper service codes, as returned by /api/me. */
type ServiceCode = 'FC' | 'IRM' | 'PDM' | 'WD' | 'RP';

export interface MenuEntry {
    title: string;
    /** URL segment. Groups without one keep their pages at their existing addresses. */
    segment?: string;
    icon: ReactNode;
    /** Hidden unless the account can view this service. */
    service?: ServiceCode;
    /** Also requires the "add" right (e.g. uploading data). */
    needsAdd?: boolean;
    /** Detail pages that belong to this entry, for breadcrumbs (e.g. one farm under "Farms"). */
    detailPrefixes?: string[];
    /** Platform admins only (the GateKeeper refuses everyone else too). */
    adminOnly?: boolean;
    children?: MenuEntry[];
}

/**
 * The menu, in farmers' words: daily work first, one-off expert setup in Settings.
 * One definition drives the sidebar, page titles, breadcrumbs, the phone menu and the bottom bar.
 */
export const MENU: MenuEntry[] = [
    { title: 'Today', segment: 'today', icon: <WbSunnyIcon /> },
    { title: 'Calendar', segment: 'farm-calendar', icon: <CalendarMonthIcon />, service: 'FC' },
    {
        title: 'My farm',
        icon: <CottageIcon />,
        service: 'FC',
        children: [
            {
                title: 'Farms',
                segment: 'farm-locations/farms',
                icon: <FenceIcon />,
                service: 'FC',
                detailPrefixes: ['/farm-locations/farm'],
            },
            {
                title: 'Parcels',
                segment: 'farm-locations/farm-parcels',
                icon: <MapIcon />,
                service: 'FC',
                detailPrefixes: ['/farm-locations/farm-parcel'],
            },
            { title: 'Crops', segment: 'farm-crops', icon: <GrassIcon />, service: 'FC' },
            { title: 'Livestock', segment: 'farm-animals', icon: <PetsIcon />, service: 'FC' },
            { title: 'Machinery', segment: 'agricultural-machines', icon: <AgricultureIcon />, service: 'FC' },
            { title: 'Fertilisers', segment: 'fertilizers', icon: <YardIcon />, service: 'FC' },
            { title: 'Pesticides', segment: 'pesticides', icon: <SanitizerIcon />, service: 'FC' },
        ],
    },
    { title: 'Weather', segment: 'weather-data', icon: <CloudIcon />, service: 'WD' },
    {
        title: 'Irrigation',
        icon: <WaterDropIcon />,
        service: 'IRM',
        children: [
            { title: 'Crop water need', segment: 'eto-calculator', icon: <OpacityIcon />, service: 'IRM' },
            { title: 'Soil moisture', segment: 'soil-moisture-analysis', icon: <SensorsIcon />, service: 'IRM' },
            {
                title: 'Upload soil readings',
                segment: 'upload-dataset',
                icon: <UploadFileIcon />,
                service: 'IRM',
                needsAdd: true,
            },
        ],
    },
    {
        title: 'Crop protection',
        icon: <HealthAndSafetyIcon />,
        service: 'PDM',
        children: [
            { title: 'Disease and pest risk', segment: 'risk-forecast', icon: <ReportProblemIcon />, service: 'PDM' },
            { title: 'Pest development', segment: 'gdd', icon: <TrendingUpIcon />, service: 'PDM' },
        ],
    },
    {
        title: 'Reports',
        segment: 'reporting-service',
        icon: <AssessmentIcon />,
        service: 'RP',
        children: [
            { title: 'Field notebook', segment: 'field-notebook', icon: <MenuBookIcon />, service: 'RP' },
            { title: 'Irrigation', segment: 'irrigation-operations', icon: <WaterDropIcon />, service: 'RP' },
            { title: 'Compost', segment: 'compost-operations', icon: <CompostIcon />, service: 'RP' },
            { title: 'Livestock', segment: 'farm-animals', icon: <PetsIcon />, service: 'RP' },
        ],
    },
    {
        title: 'Settings',
        icon: <SettingsIcon />,
        children: [
            { title: 'Activity types', segment: 'farm-calendar/activity-types', icon: <CategoryIcon />, service: 'FC' },
            { title: 'Soil types', segment: 'soil-types', icon: <TerrainIcon />, service: 'IRM' },
            { title: 'Pest list', segment: 'pests', icon: <BugReportIcon />, service: 'PDM' },
            { title: 'Risk models', segment: 'threat-models', icon: <TuneIcon />, service: 'PDM' },
            { title: 'Installation', segment: 'installation-settings', icon: <VpnKeyIcon />, adminOnly: true },
        ],
    },
    { title: 'Feedback', segment: 'feedback', icon: <FeedbackOutlinedIcon /> },
    { title: 'Help', segment: 'help', icon: <HelpCenterOutlinedIcon /> },
];

const canView = (session: Session | null, code?: ServiceCode): boolean =>
    !code || (session?.services?.find((s) => s.code === code)?.actions.includes('view') ?? false);

const canUse = (session: Session | null, entry: MenuEntry): boolean => {
    if (!canView(session, entry.service)) return false;
    if (entry.adminOnly && !session?.profile?.is_platform_admin) return false;
    return (
        !entry.needsAdd || (session?.services?.find((s) => s.code === entry.service)?.actions.includes('add') ?? false)
    );
};

/** The menu this account may use: entries without access are hidden, empty groups dropped. */
export const visibleMenu = (session: Session | null, entries: MenuEntry[] = MENU): MenuEntry[] =>
    entries.flatMap((entry) => {
        if (!canUse(session, entry)) return [];
        if (!entry.children) return [entry];
        const children = visibleMenu(session, entry.children);
        return children.length ? [{ ...entry, children }] : [];
    });

/** Toolpad navigation built from the visible menu. */
export const buildNavigation = (session: Session | null): Navigation =>
    visibleMenu(session).map(function toItem(entry): NavigationPageItem {
        return {
            title: entry.title,
            icon: entry.icon,
            ...(entry.segment ? { segment: entry.segment } : {}),
            ...(entry.children ? { children: entry.children.map(toItem) } : {}),
        };
    });

interface IndexedPage {
    path: string;
    title: string;
    group?: string;
    detailPrefixes: string[];
    entry: MenuEntry;
}

const indexPages = (entries: MenuEntry[], base = '', group?: string): IndexedPage[] =>
    entries.flatMap((entry) => {
        const path = entry.segment ? `${base}/${entry.segment}` : base;
        if (entry.children) return indexPages(entry.children, path, entry.title);
        return [{ path, title: entry.title, group, detailPrefixes: entry.detailPrefixes ?? [], entry }];
    });

const PAGES = indexPages(MENU);

/** Menu path of a page (e.g. "/farm-crops"), for links built from the menu. */
export const pathOf = (entry: MenuEntry, parent?: MenuEntry): string =>
    `${parent?.segment ? `/${parent.segment}` : ''}/${entry.segment ?? ''}`;

/**
 * Title and breadcrumbs from the menu above (Toolpad would guess them from the URL,
 * which does not know about groups such as "My farm").
 */
/** The menu page an address belongs to: the page itself, or the one it is a detail or sub page of. */
const ownerOf = (pathname: string): IndexedPage | undefined => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    return (
        PAGES.find((p) => p.path === path) ??
        PAGES.filter(
            (p) => path.startsWith(`${p.path}/`) || p.detailPrefixes.some((prefix) => path.startsWith(`${prefix}/`)),
        ).sort((a, b) => b.path.length - a.path.length)[0]
    );
};

/**
 * Whether this account may open an address, by the same rules as the menu, so a page that is hidden
 * from the menu can't be opened by typing its address either. Addresses outside the menu (Today, the
 * phone menu, …) are always open. While the account's services aren't known yet nothing is blocked;
 * GateKeeper still checks every request.
 */
/** The menu page an address belongs to (itself, or the page it is a detail or sub page of), e.g. "/farm-crops". */
export const menuPathOf = (pathname: string): string | undefined => ownerOf(pathname)?.path;

/** The pages this account sees, in the menu's words ("My farm: Parcels"), for saying where feedback is about. */
export const menuPages = (session: Session | null): { title: string; path: string }[] =>
    visibleMenu(session).flatMap((entry) =>
        entry.children
            ? entry.children.map((child) => ({ title: `${entry.title}: ${child.title}`, path: pathOf(child, entry) }))
            : [{ title: entry.title, path: pathOf(entry) }],
    );

export const canOpen = (session: Session | null, pathname: string): boolean => {
    const owner = ownerOf(pathname);
    return !owner || !session?.services || canUse(session, owner.entry);
};

export const pageMetaFor = (pathname: string): { title?: string; breadcrumbs: Breadcrumb[] } => {
    const exact = PAGES.find((p) => p.path === pathname);
    if (exact) {
        return {
            title: exact.title,
            breadcrumbs: exact.group
                ? [
                      { title: exact.group, path: '' },
                      { title: exact.title, path: exact.path },
                  ]
                : [],
        };
    }
    // A detail or sub page (e.g. one crop, or adding an activity): show where it belongs.
    const owner = ownerOf(pathname);
    if (owner) {
        return {
            title: undefined,
            breadcrumbs: [
                ...(owner.group ? [{ title: owner.group, path: '' }] : []),
                { title: owner.title, path: owner.path },
            ],
        };
    }
    return { title: undefined, breadcrumbs: [] };
};

export interface BottomTab {
    label: string;
    path: string;
    icon: ReactNode;
    /** Other addresses that count as this tab. */
    match: string[];
    service?: ServiceCode;
}

/** The phone bottom bar: the daily pages, and "More" for the whole menu. */
const BOTTOM_TABS: BottomTab[] = [
    { label: 'Today', path: '/today', icon: <WbSunnyIcon />, match: ['/today'] },
    {
        label: 'Calendar',
        path: '/farm-calendar',
        icon: <CalendarMonthIcon />,
        match: ['/farm-calendar'],
        service: 'FC',
    },
    { label: 'Weather', path: '/weather-data', icon: <CloudIcon />, match: ['/weather-data'], service: 'WD' },
    {
        label: 'My farm',
        path: '/farm-locations/farm-parcels',
        icon: <CottageIcon />,
        service: 'FC',
        match: [
            '/farm-locations',
            '/farm-crops',
            '/farm-animals',
            '/agricultural-machines',
            '/fertilizers',
            '/pesticides',
        ],
    },
    { label: 'More', path: '/menu', icon: <MenuIcon />, match: ['/menu'] },
];

/** The bottom bar tabs this account may use. */
export const bottomTabs = (session: Session | null): BottomTab[] =>
    BOTTOM_TABS.filter((tab) => canView(session, tab.service));
