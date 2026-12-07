import { createTheme, lighten, PaletteOptions, ThemeOptions } from '@mui/material/styles';
import { colors, darkColors } from './colors';
import { fontFamily } from './typography';

// A white-label primary colour (VITE_PRIMARY_COLOR) is lightened for dark mode, like OpenAgri blue.
const darkPrimary = import.meta.env.VITE_PRIMARY_COLOR
    ? {
          main: lighten(colors.primary.main, 0.45),
          dark: lighten(colors.primary.main, 0.3),
          light: lighten(colors.primary.main, 0.65),
      }
    : darkColors.primary;

const lightPalette: PaletteOptions = {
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
};

const darkPalette: PaletteOptions = {
    mode: 'dark',
    primary: { ...darkPrimary, contrastText: darkColors.primary.contrastText },
    secondary: {
        main: darkColors.accent,
        contrastText: colors.text.primary,
    },
    success: darkColors.status.success,
    warning: darkColors.status.warning,
    error: darkColors.status.error,
    info: darkColors.status.info,
    background: {
        default: darkColors.background.default,
        paper: darkColors.background.paper,
    },
    text: {
        primary: darkColors.text.primary,
        secondary: darkColors.text.secondary,
    },
    divider: darkColors.divider,
};

/** Everything but the colours is the same in both modes. */
const themeOptions = (mode: 'light' | 'dark'): ThemeOptions => {
    const dark = mode === 'dark';
    const divider = dark ? darkColors.divider : colors.divider;
    const paper = dark ? darkColors.background.paper : colors.background.paper;
    return {
        palette: dark ? darkPalette : lightPalette,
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
            h4: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.25 }, // page titles
            h5: { fontSize: '1.375rem', fontWeight: 600, lineHeight: 1.3 }, // sections
            h6: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.35 }, // card titles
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
                    elevation1: { boxShadow: 'none', border: `1px solid ${divider}` },
                    elevation2: { boxShadow: 'none', border: `1px solid ${divider}` },
                    elevation3: { boxShadow: 'none', border: `1px solid ${divider}` },
                    // Menus and dialogs float above dark surfaces with an edge, not only a shadow.
                    ...(dark
                        ? {
                              elevation8: { backgroundImage: 'none', border: `1px solid ${divider}` },
                              elevation24: { backgroundImage: 'none', border: `1px solid ${divider}` },
                          }
                        : {}),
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
                styleOverrides: {
                    root: { minHeight: 52, '&.Mui-expanded': { minHeight: 52 } },
                    content: { fontWeight: 600 },
                },
            },
            MuiOutlinedInput: {
                styleOverrides: { root: { backgroundColor: paper, borderRadius: 8 } },
            },
            MuiTab: {
                styleOverrides: {
                    root: { textTransform: 'none', fontWeight: 600, minHeight: 48, fontSize: '0.9375rem' },
                },
            },
            MuiTableCell: {
                styleOverrides: {
                    head: {
                        fontWeight: 600,
                        color: dark ? darkColors.text.secondary : colors.text.secondary,
                        backgroundColor: dark ? darkColors.background.subtle : colors.background.subtle,
                    },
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
                styleOverrides: {
                    tooltip: dark
                        ? {
                              fontSize: '0.8125rem',
                              backgroundColor: darkColors.tooltip.background,
                              color: darkColors.tooltip.text,
                              border: `1px solid ${divider}`,
                          }
                        : { fontSize: '0.8125rem', backgroundColor: colors.text.primary },
                },
            },
        },
    };
};

export const lightTheme = createTheme(themeOptions('light'));
export const darkTheme = createTheme(themeOptions('dark'));

/**
 * Both modes for Toolpad's AppProvider: it follows the device's light or dark setting until the switch in
 * the top bar is used, and remembers that choice in the browser.
 */
export const themes = { light: lightTheme, dark: darkTheme };
