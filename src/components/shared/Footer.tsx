import { Box, Typography, Container, Link } from '@mui/material';
import { AGSTACK_URL, EVALUATION_SERVICE, OPENAGRI_WEBSITE_URL } from '@utils/serviceNotice';
import { ANALYTICS_ENABLED, openCookieSettings } from '@utils/analytics';
import { Link as RouterLink } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import { colors } from '@theme/colors';

import logo from '/logo-white.png';
import flag from '/eu-flag-white.png';
import flagOnly from '/eu-flag-only.png';
import agstackLogo from '/agstack-logo.png';

/**
 * "Powered by" with the AgStack logo (a Linux Foundation project), linking to OpenAgri at AgStack. The logo
 * sits on a small white badge: its dark tagline needs a light background, also on the blue sign-in footer.
 */
const PoweredBy = ({ color, height = 28 }: { color?: string; height?: number }) => (
    <Link
        href={AGSTACK_URL}
        target="_blank"
        rel="noopener"
        underline="none"
        variant="body2"
        aria-label="Powered by AgStack, a Linux Foundation project"
        sx={{
            color: color ?? 'text.secondary',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            whiteSpace: 'nowrap',
            '&:hover img': { opacity: 0.85 },
        }}
    >
        Powered by
        <Box
            component="img"
            src={agstackLogo}
            alt=""
            sx={{
                height,
                width: 'auto',
                display: 'block',
                bgcolor: '#FFFFFF',
                borderRadius: 1,
                px: 0.75,
                py: 0.5,
                boxSizing: 'content-box',
            }}
        />
    </Link>
);

/**
 * Full EU funding footer on the sign-in pages; a one-line version inside the app,
 * so working pages keep their space.
 */
const Footer = ({ compact = false }: { compact?: boolean }) => {
    const theme = useTheme();

    if (compact) {
        return (
            <Box
                component="footer"
                sx={{
                    mt: 'auto',
                    py: 1.5,
                    px: 2,
                    borderTop: 1,
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    // Computers and tablets: stays at the bottom of the window while the page scrolls under it.
                    // Phones: after the page, as their bottom bar is already fixed there.
                    position: { md: 'sticky' },
                    bottom: { md: 0 },
                    zIndex: { md: theme.zIndex.appBar - 1 },
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 1.5,
                        flexWrap: 'wrap',
                        rowGap: 0.5,
                    }}
                >
                    {/* EU emblem with the funding statement beside it in readable text, as the grant's visibility rules ask. */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <img src={flagOnly} alt="" style={{ height: 24, width: 'auto', flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Funded by the European Union
                        </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                        Horizon Europe grant no. 101134083 · © {new Date().getFullYear()}{' '}
                        <Link
                            href={OPENAGRI_WEBSITE_URL}
                            target="_blank"
                            rel="noopener"
                            underline="hover"
                            color="inherit"
                        >
                            OpenAgri Project
                        </Link>
                    </Typography>
                    {EVALUATION_SERVICE && (
                        <Link
                            component={RouterLink}
                            to="/privacy"
                            variant="body2"
                            underline="hover"
                            color="text.secondary"
                        >
                            Privacy
                        </Link>
                    )}
                    {ANALYTICS_ENABLED && (
                        <Link
                            component="button"
                            type="button"
                            onClick={openCookieSettings}
                            variant="body2"
                            underline="hover"
                            color="text.secondary"
                        >
                            Cookie settings
                        </Link>
                    )}
                    <Typography variant="body2" color="text.secondary" aria-hidden>
                        ·
                    </Typography>
                    <PoweredBy />
                </Box>
            </Box>
        );
    }

    return (
        <Box
            component="footer"
            sx={{
                // The white logo and EU emblem need a deep blue: dark mode's primary blue is too light for them.
                backgroundColor: theme.palette.mode === 'dark' ? colors.primary.dark : theme.palette.primary.main,
                color: theme.palette.mode === 'dark' ? '#FFFFFF' : theme.palette.primary.contrastText,
                py: 2,
                mt: 'auto',
            }}
        >
            <Container maxWidth="xl">
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', rowGap: 4 }}>
                    <Box sx={{ width: { xs: '100%', md: '50%' }, pr: { md: 2 } }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Link
                                href={OPENAGRI_WEBSITE_URL}
                                target="_blank"
                                rel="noopener"
                                aria-label="OpenAgri website"
                                sx={{ display: 'inline-block', width: 'fit-content' }}
                            >
                                <img
                                    src={logo}
                                    alt="OpenAgri Logo"
                                    style={{ width: '168px', height: 'auto', display: 'block' }}
                                />
                            </Link>
                            <Typography variant="h6" component="p" sx={{ fontWeight: 'bold' }}>
                                OpenAgri — Where Inclusive Innovation Meets Agriculture!
                            </Typography>
                        </Box>
                    </Box>

                    <Box sx={{ width: { xs: '100%', md: '50%' }, pl: { md: 2 } }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
                            <img
                                src={flag}
                                alt="European Union Flag"
                                style={{ width: '168px', height: 'auto', flexShrink: 0 }}
                            />
                            <Typography variant="body2">
                                OpenAgri has received funding from the EU’s Horizon Europe research and innovation
                                programme under Grant Agreement no. 101134083. This output reflects only the author’s
                                view and the European Commission cannot be held responsible for any use that may be made
                                of the information contained therein.
                            </Typography>
                        </Box>
                    </Box>
                </Box>

                <Box
                    sx={{
                        mt: 4,
                        pt: 2,
                        borderTop: 1,
                        borderColor: 'divider',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1,
                    }}
                >
                    <Typography variant="body2">
                        © {new Date().getFullYear()} OpenAgri Project. All Rights Reserved.
                        {EVALUATION_SERVICE && (
                            <>
                                {' · '}
                                <Link component={RouterLink} to="/privacy" color="inherit" underline="hover">
                                    Privacy notice
                                </Link>
                            </>
                        )}
                        {ANALYTICS_ENABLED && (
                            <>
                                {' · '}
                                <Link
                                    component="button"
                                    type="button"
                                    onClick={openCookieSettings}
                                    color="inherit"
                                    underline="hover"
                                    sx={{ verticalAlign: 'baseline', font: 'inherit' }}
                                >
                                    Cookie settings
                                </Link>
                            </>
                        )}
                    </Typography>
                    <PoweredBy color="inherit" height={32} />
                </Box>
            </Container>
        </Box>
    );
};

export default Footer;
