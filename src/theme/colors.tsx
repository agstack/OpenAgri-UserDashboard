const env = import.meta.env;

/**
 * "OpenAgri blue, refreshed". Every text/background pair used in the app passes
 * WCAG AA (4.5:1). Brand colours can still be overridden per build with the same
 * variables as the docker-vars-extraction branch (for white-label deployments).
 */
export const colors = {
    primary: {
        main: env.VITE_PRIMARY_COLOR || '#2B64A8',    // white text 6.0:1
        dark: '#1F4C82',                              // white text 8.7:1, top bar
        light: '#E6EEF8',                             // tinted surfaces, selected rows
    },
    // Logo lime: for marks and highlights only, never for text on a light background.
    accent: env.VITE_SECONDARY_COLOR || '#C8CC27',
    background: {
        default: env.VITE_BACKGROUND_DEFAULT || '#F4F5F2',
        paper: env.VITE_BACKGROUND_PAPER || '#FFFFFF',
        subtle: '#ECEFE9',
    },
    text: {
        primary: '#1B232B',     // 14.5:1 on the page background
        secondary: '#505B66',   // 6.3:1 on the page background
    },
    divider: '#D9DDD5',
    // Status colours mean go / caution / stop only; always pair them with an icon and a word.
    status: {
        success: { main: '#1F7A44', light: '#E4F2E9' },
        warning: { main: '#8F4E00', light: '#FDF0DC' },
        error: { main: '#B3261E', light: '#FBE8E6' },
        info: { main: '#2B64A8', light: '#E6EEF8' },
    },
};

/**
 * Dark mode: the same roles on dark surfaces. Every text/background pair passes WCAG AA (4.5:1) and
 * lines and marks 3:1 (checked 5 December 2026): text 13.8:1 and secondary text 7.5:1 on cards,
 * primary 7.9:1, status colours 7.1-8.6:1, button text 6.3-8.1:1, the logo's blue 4.8:1. Main colours
 * are lighter than in light mode, so text on them is dark. As in MUI, `light` is a lighter variant
 * (Alerts derive from it), not the pale tint light mode uses for surfaces.
 */
export const darkColors = {
    primary: {
        main: '#8AB4E8',        // dark text 8.1:1, as text on cards 7.9:1
        dark: '#6E9FDB',        // hover; dark text 6.3:1
        light: '#B5D0F2',
        contrastText: '#0D1B2A',
    },
    accent: '#C8CC27',
    background: {
        default: '#101418',
        paper: '#181D23',
        subtle: '#20262D',
    },
    text: {
        primary: '#E4E8EC',     // 13.8:1 on cards
        secondary: '#A3ADB8',   // 7.5:1 on cards
    },
    divider: '#2D343C',
    status: {
        success: { main: '#6CCB93', light: '#A8E3BF', contrastText: '#0E1A13' },
        warning: { main: '#F2A65A', light: '#F7C994', contrastText: '#2A1702' },
        error: { main: '#F28B82', light: '#F6B8B2', contrastText: '#2B0B08' },
        info: { main: '#8AB4E8', light: '#B5D0F2', contrastText: '#0D1B2A' },
    },
    tooltip: { background: '#2F3740', text: '#F1F4F6' },  // 10.9:1
};
