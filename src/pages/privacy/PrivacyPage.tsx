import { Alert, Box, Link, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Redirect from '@components/shared/Redirect/Redirect';
import { EVALUATION_SERVICE, INSTALLATION_URL } from '@utils/serviceNotice';

import logo from '/logo-color.png';

/** A detail still to be decided by the partners: highlighted, so reviewers see what is missing. */
const ToComplete = ({ children }: { children: ReactNode }) => (
    <Box component="mark" sx={{ bgcolor: 'warning.main', color: 'warning.contrastText', px: 0.5, borderRadius: 0.5 }}>
        To be completed: {children}
    </Box>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <Box component="section">
        <Typography variant="h6" component="h2" gutterBottom>
            {title}
        </Typography>
        {children}
    </Box>
);

const Bullets = ({ items }: { items: ReactNode[] }) => (
    <Box component="ul" sx={{ m: 0, pl: 3, '& li': { mb: 0.75 } }}>
        {items.map((item, i) => (
            <Typography component="li" key={i}>
                {item}
            </Typography>
        ))}
    </Box>
);

/**
 * The privacy notice of the FMIS demo (an evaluation service, VITE_EVALUATION_NOTICE). Public: readable
 * without signing in. Elsewhere there is no notice here, so the page sends people to the start.
 * The text is a draft for the partners (GSC GR, work package 2) to review on the page itself.
 */
const PrivacyPage = () => {
    if (!EVALUATION_SERVICE) return <Redirect to="/" />;

    return (
        <Stack spacing={3} sx={{ maxWidth: 760, width: '100%' }}>
            <Box sx={{ textAlign: 'center' }}>
                <img src={logo} alt="OpenAgri" width={180} />
            </Box>
            <div>
                <Typography variant="h4" component="h1">
                    Privacy notice
                </Typography>
                <Typography color="text.secondary">OpenAgri FMIS demo, fmis.horizon-openagri.eu</Typography>
            </div>
            <Typography>
                <strong>This notice covers only this demo website.</strong> OpenAgri's software is open source: if you
                install it yourself, you are responsible for the data in your own installation.
            </Typography>
            <Alert severity="warning">
                <strong>Draft for review by the OpenAgri partners.</strong> The highlighted details are still to be
                completed; please send corrections and suggestions to the OpenAgri work package 2 team.
            </Alert>

            <Section title="What this is">
                <Typography>
                    This is a demonstration of OpenAgri, run by the partners of the OpenAgri project's work package 2
                    (Horizon Europe grant no. 101134083), with GSC GR as contact point. It contains invented example
                    farms. <strong>Please don't enter real personal data.</strong> To use OpenAgri with your own data,
                    install it on your own server with the{' '}
                    <Link href={INSTALLATION_URL} target="_blank" rel="noopener">
                        installation files
                    </Link>
                    .
                </Typography>
            </Section>

            <Section title="What we keep about you">
                <Bullets
                    items={[
                        <>
                            <strong>Server logs:</strong> your internet address, the time, the page asked for and your
                            browser type, for every visit. Kept <strong>90 days</strong>, then deleted automatically.
                        </>,
                        <>
                            <strong>Failed sign-in attempts:</strong> per username and internet address, for{' '}
                            <strong>10 minutes</strong>, to stop password guessing.
                        </>,
                        <>
                            <strong>Accounts given on request:</strong> username, e-mail address and name, until you ask
                            us to remove the account or the demo is shut down.
                        </>,
                        <>
                            <strong>Database backups:</strong> 14 days.
                        </>,
                        <>
                            <strong>In your browser:</strong> your sign-in and, only if you use "Prepare for offline
                            use", a copy of the chosen parcels' data for up to 7 days; both are removed when you sign
                            out.
                        </>,
                    ]}
                />
            </Section>

            <Section title="Who else receives data">
                <Typography gutterBottom>
                    Maps load their background pictures straight from outside services, which receive your internet
                    address and the map area shown:
                </Typography>
                <Bullets
                    items={[
                        <>
                            The <strong>street map</strong> comes from <strong>OpenStreetMap</strong> (OpenStreetMap
                            Foundation, United Kingdom; the EU recognises the UK as protecting personal data
                            adequately).
                        </>,
                        <>
                            <strong>Satellite pictures</strong> come from <strong>Mapbox</strong> (USA), and only once
                            you ask for them: by choosing "Satellite" on a map or "Show satellite pictures" in the
                            parcel chooser; this browser then remembers your choice. Mapbox is certified under the
                            EU-U.S. Data Privacy Framework, and its terms include the European Commission's standard
                            contractual clauses.
                        </>,
                    ]}
                />
                <Typography sx={{ mt: 1 }}>
                    Weather and elevation services (Open-Meteo, OpenWeatherMap, opentopodata.org) receive only the
                    locations of the example parcels, not information about you. No data is sold or used for
                    advertising.
                </Typography>
            </Section>

            <Section title="Where">
                <Typography>On a server in Germany, rented from Contabo GmbH.</Typography>
            </Section>

            <Section title="Why we may do this">
                <Bullets
                    items={[
                        <>
                            <strong>Server logs, failed sign-in records and backups:</strong> to keep the demo secure
                            and working, the project's legitimate interest (GDPR Article 6(1)(f)).
                        </>,
                        <>
                            <strong>Accounts you asked for:</strong> to provide the account (Article 6(1)(b)).
                        </>,
                        <>
                            <strong>Satellite pictures from Mapbox:</strong> loaded only after you choose them.
                        </>,
                        <>
                            <strong>Your sign-in and offline copy in your browser:</strong> strictly necessary for what
                            you asked for, so no consent is needed.
                        </>,
                    ]}
                />
            </Section>

            <Section title="Your rights">
                <Typography>
                    You can ask what we hold about you, and have it corrected or deleted, and you can object. Write to{' '}
                    <ToComplete>privacy e-mail address</ToComplete>. You can also complain to the data protection
                    authority where you live or work, or to the Hellenic Data Protection Authority (Greece), where GSC
                    GR is based.
                </Typography>
            </Section>

            <Section title="Responsible">
                <Typography>
                    <ToComplete>
                        GSC GR's legal name and address, and the other work package 2 partners who share responsibility
                    </ToComplete>
                </Typography>
            </Section>

            <Typography variant="body2" color="text.secondary">
                Version: <ToComplete>date</ToComplete>
            </Typography>
            <Link component={RouterLink} to="/sign-in">
                Back to sign in
            </Link>
        </Stack>
    );
};

export default PrivacyPage;
