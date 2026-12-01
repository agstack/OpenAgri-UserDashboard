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
