import { createTheme, ThemeOptions } from '@mui/material/styles';
import { colors } from './colors';
import { fontFamily } from './typography';

const themeOptions: ThemeOptions = {
    palette: {
        mode: 'light',
        primary: {
            main: colors.primary.main,
            dark: colors.primary.dark,
            light: colors.primary.light,
            contrastText: '#FFFFFF',
        },
        secondary: {
            main: colors.accent,
            contrastText: colors.text.primary,
        },
        success: { main: colors.status.success.main, light: colors.status.success.light, contrastText: '#FFFFFF' },
        warning: { main: colors.status.warning.main, light: colors.status.warning.light, contrastText: '#FFFFFF' },
        error: { main: colors.status.error.main, light: colors.status.error.light, contrastText: '#FFFFFF' },
        info: { main: colors.status.info.main, light: colors.status.info.light, contrastText: '#FFFFFF' },
        background: {
            default: colors.background.default,
            paper: colors.background.paper,
        },
        text: {
            primary: colors.text.primary,
            secondary: colors.text.secondary,
        },
        divider: colors.divider,
    },
    shape: {
        borderRadius: 8,
    },
    typography: {
        fontFamily,
        // Body 16px, small text 14px minimum: readable outdoors on a phone.
        body1: { fontSize: '1rem', lineHeight: 1.5 },
        body2: { fontSize: '0.875rem', lineHeight: 1.5 },
        caption: { fontSize: '0.875rem', lineHeight: 1.45 },
        h1: { fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.2 },
        h2: { fontSize: '2rem', fontWeight: 700, lineHeight: 1.2 },
        h3: { fontSize: '1.875rem', fontWeight: 700, lineHeight: 1.2 },
        h4: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.25 },   // page titles
        h5: { fontSize: '1.375rem', fontWeight: 600, lineHeight: 1.3 },   // sections
        h6: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.35 },  // card titles
        subtitle1: { fontSize: '1rem', fontWeight: 600 },
        subtitle2: { fontSize: '0.875rem', fontWeight: 600 },
        button: { fontSize: '0.9375rem', fontWeight: 600, textTransform: 'none' },
        overline: { fontSize: '0.8125rem', fontWeight: 600, letterSpacing: '0.06em' },
    },
    components: {
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: { textTransform: 'none', borderRadius: 8, minHeight: 44, paddingInline: 18 },
                sizeLarge: { minHeight: 48 },
                sizeSmall: { minHeight: 36, paddingInline: 12 },
            },
        },
        MuiIconButton: {
            // 44px touch target around 24px icons.
            styleOverrides: { root: { padding: 10 }, sizeSmall: { padding: 8 } },
        },
        MuiPaper: {
            styleOverrides: {
                // Flat surfaces with a hairline border; shadows stay for menus and dialogs.
                elevation1: { boxShadow: 'none', border: `1px solid ${colors.divider}` },
                elevation2: { boxShadow: 'none', border: `1px solid ${colors.divider}` },
                elevation3: { boxShadow: 'none', border: `1px solid ${colors.divider}` },
            },
        },
        MuiCard: {
            styleOverrides: { root: { borderRadius: 12 } },
        },
        MuiAccordion: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    '&:before': { display: 'none' },
                    '&.Mui-expanded': { margin: 0 },
                },
            },
        },
        MuiAccordionSummary: {
            styleOverrides: { root: { minHeight: 52, '&.Mui-expanded': { minHeight: 52 } }, content: { fontWeight: 600 } },
        },
        MuiOutlinedInput: {
            styleOverrides: { root: { backgroundColor: colors.background.paper, borderRadius: 8 } },
        },
        MuiTab: {
            styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 48, fontSize: '0.9375rem' } },
        },
        MuiTableCell: {
            styleOverrides: {
                head: { fontWeight: 600, color: colors.text.secondary, backgroundColor: colors.background.subtle },
            },
        },
        MuiChip: {
            styleOverrides: { root: { fontWeight: 600 } },
        },
        MuiAlert: {
            styleOverrides: { root: { borderRadius: 8 } },
        },
        MuiDialog: {
            styleOverrides: { paper: { borderRadius: 12 } },
        },
        MuiTooltip: {
            styleOverrides: { tooltip: { fontSize: '0.8125rem', backgroundColor: colors.text.primary } },
        },
    },
};

export const theme = createTheme(themeOptions);
