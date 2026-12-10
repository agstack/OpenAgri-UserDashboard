import { Box, Button, Link, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Redirect from '@components/shared/Redirect/Redirect';
import { useSession } from '@contexts/SessionContext';
import { EVALUATION_SERVICE, INSTALLATION_URL } from '@utils/serviceNotice';
import { useSatelliteAllowed, withdrawSatellite } from '@utils/satelliteConsent';

import logo from '/logo-color.png';

const OSM_PRIVACY_URL = 'https://osmfoundation.org/wiki/Privacy_Policy';
const MAPBOX_PRIVACY_URL = 'https://www.mapbox.com/legal/privacy';
const GITHUB_PRIVACY_URL = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';
const HELLENIC_DPA_URL = 'https://www.dpa.gr';
const PRIVACY_EMAIL = 'privacy@greensupplychain.eu';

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

const External = ({ href, children }: { href: string; children: ReactNode }) => (
    <Link href={href} target="_blank" rel="noopener noreferrer">
        {children}
    </Link>
);

/**
 * Back to the page the person came from in this app; opened on its own (a new tab, a typed address), to the
 * dashboard when signed in and to the sign-in page otherwise.
 */
const BackLink = () => {
    const navigate = useNavigate();
    const { session } = useSession();
    // React Router numbers the entries of this tab's history: above 0, an earlier page of this app is there.
    const canGoBack = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;
    return (
        <Link
            component="button"
            type="button"
            onClick={() => (canGoBack ? navigate(-1) : navigate(session ? '/' : '/sign-in'))}
            sx={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
        >
            <ArrowBackIcon fontSize="small" />
            {session ? 'Back to OpenAgri' : 'Back to sign in'}
        </Link>
    );
};

/** Whether this browser loads satellite pictures, and a button to stop them (withdrawing the consent). */
const SatelliteChoice = () => {
    const allowed = useSatelliteAllowed();
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
                In this browser, satellite pictures are <strong>{allowed ? 'on' : 'off'}</strong>.
            </Typography>
            {allowed && (
                <Button size="small" variant="outlined" onClick={withdrawSatellite}>
                    Stop satellite pictures
                </Button>
            )}
        </Box>
    );
};

/**
 * The privacy notice of the FMIS demo (an evaluation service, VITE_EVALUATION_NOTICE). Public: readable
 * without signing in. Elsewhere there is no notice here, so the page sends people to the start.
 * The text includes the legal review of 10 December 2026; the highlighted details are for the partners to complete.
 */
const PrivacyPage = () => {
    if (!EVALUATION_SERVICE) return <Redirect to="/" />;

    return (
        <Stack spacing={3} sx={{ maxWidth: 760, width: '100%' }}>
            <BackLink />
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
                <strong>
                    This notice applies only to the OpenAgri FMIS demonstration at fmis.horizon-openagri.eu.
                </strong>{' '}
                OpenAgri's software is open source. Organisations that install it themselves are responsible for
                determining their own roles and for meeting the data protection obligations of their installations.
            </Typography>

            <Section title="What this is">
                <Typography>
                    This is a demonstration of OpenAgri, operated within the OpenAgri project's work package 2 (Horizon
                    Europe grant no. 101134083). The data controller is named under "Data controller" below.
                </Typography>
                <Typography sx={{ mt: 1 }}>
                    The demonstration contains invented example farms. Except for the information necessary to create
                    and manage your demo account, please use only invented data.{' '}
                    <strong>
                        Do not enter real personal data, tax identification numbers, confidential farm information or
                        information about identifiable third parties.
                    </strong>{' '}
                    To use OpenAgri with your own data, install it on your own server with the{' '}
                    <External href={INSTALLATION_URL}>installation files</External>.
                </Typography>
            </Section>

            <Section title="What we keep about you">
                <Bullets
                    items={[
                        <>
                            <strong>Server logs:</strong> your IP address, the date and time of your visit, the
                            requested page and your browser type. These records are retained for{' '}
                            <strong>90 days</strong> for security purposes and are then automatically deleted. The
                            services' own logs, which include the username of each sign-in, are kept no longer.
                        </>,
                        <>
                            <strong>Failed sign-in attempts:</strong> per username and IP address, for{' '}
                            <strong>10 minutes</strong>, to stop password guessing. This applies to every sign-in,
                            including the administration pages.
                        </>,
                        <>
                            <strong>Blocked addresses:</strong> an IP address that repeatedly fails or probes the server
                            for weak points is blocked for between one hour and one week. The record of the block is
                            kept for <strong>35 days</strong>.
                        </>,
                        <>
                            <strong>Accounts given on request:</strong> username, e-mail address and name, until you ask
                            us to remove the account or the demonstration is shut down.
                        </>,
                        <>
                            <strong>Sign-in records:</strong> when you sign in, and until when that sign-in stays valid
                            (at most <strong>30 days</strong>). Each record is deleted once it has expired.
                        </>,
                        <>
                            <strong>What you enter:</strong> farms, parcels, records and the reports you create, until
                            you delete them, the account is removed or the demonstration is shut down.
                        </>,
                        <>
                            <strong>Database backups:</strong> made nightly and kept for <strong>14 days</strong>.
                            Deleted account data may remain in these protected backups until they are automatically
                            deleted.
                        </>,
                        <>
                            <strong>In your browser:</strong> this website sets no cookies. Your browser keeps your
                            sign-in and, only if you use "Prepare for offline use", a copy of the chosen parcels' data
                            for up to 7 days; both are removed when you sign out. It also keeps your display choices
                            (light or dark, area unit, map background, whether you chose satellite pictures, and that
                            you have seen the tour) until you clear this website's data in your browser.{' '}
                            <strong>If you use a shared device, please sign out after your session.</strong> The
                            GateKeeper's own sign-in and administration pages (gk.fmis.horizon-openagri.eu), which most
                            people never open, use only strictly necessary cookies: a security code against forged
                            forms, a short-lived note carried from one page to the next and, for administrators, the
                            sign-in, which ends after 8 hours.
                        </>,
                    ]}
                />
            </Section>

            <Section title="Who else receives data">
                <Typography gutterBottom>From your browser:</Typography>
                <Bullets
                    items={[
                        <>
                            The <strong>street map</strong> comes from <strong>OpenStreetMap</strong> (OpenStreetMap
                            Foundation, United Kingdom; the EU recognises the UK as protecting personal data
                            adequately), which receives your IP address and the map area shown. More in the{' '}
                            <External href={OSM_PRIVACY_URL}>OpenStreetMap Foundation's privacy policy</External>.
                        </>,
                        <>
                            <strong>Satellite pictures</strong> come from <strong>Mapbox</strong> (USA), which receives
                            your IP address and the map area shown, and they are loaded only with your consent: by
                            choosing "Satellite" on a map or "Show satellite pictures" in the parcel chooser. You can
                            withdraw your consent at any time with "Stop satellite pictures", here or in the parcel
                            chooser. Mapbox is certified under the EU-U.S. Data Privacy Framework, and its terms include
                            the European Commission's standard contractual clauses. More in{' '}
                            <External href={MAPBOX_PRIVACY_URL}>Mapbox's privacy policy</External>.
                            <SatelliteChoice />
                        </>,
                        <>
                            <strong>GitHub</strong> (USA), only if you use "Feedback" and choose "Continue on GitHub":
                            you then submit the report yourself, under your own GitHub account, and it is public. The
                            report contains what you wrote and the details listed on the Feedback page, nothing else.
                            More in <External href={GITHUB_PRIVACY_URL}>GitHub's privacy statement</External>.
                        </>,
                    ]}
                />
                <Typography gutterBottom sx={{ mt: 1.5 }}>
                    From our server, with no information about you:
                </Typography>
                <Bullets
                    items={[
                        <>
                            Weather and elevation services (<strong>Open-Meteo</strong>, <strong>OpenWeatherMap</strong>
                            , <strong>opentopodata.org</strong>) receive the locations of the parcels.
                        </>,
                        <>
                            <strong>OpenStreetMap</strong> receives the area of a parcel when a report with a map of it
                            is created.
                        </>,
                        <>
                            The <strong>AgStack Asset Registry</strong> (a Linux Foundation project) receives parcel
                            boundaries, to give each boundary its unique Geo ID.
                        </>,
                    ]}
                />
                <Typography sx={{ mt: 1 }}>
                    We do not sell personal data collected through this demonstration or use it for advertising
                    purposes.
                </Typography>
            </Section>

            <Section title="How your data is protected">
                <Typography gutterBottom>
                    Everyone signs in with an individual account. Accounts of different organisations have separate
                    spaces: the farms, parcels and records entered and the reports created are visible only within that
                    space. The example farms are shared by the accounts given out to review them, and the soil-moisture
                    data uploaded under Irrigation and the lists of pests and risk models under Crop protection are
                    shared by all accounts.
                </Typography>
                <Typography>
                    Appropriate technical and organisational measures protect personal data against unauthorised access,
                    disclosure, alteration or loss. Among them: your connection to this website is encrypted; repeated
                    failed sign-ins are locked out, including on the administration pages, and administration sign-ins
                    end after 8 hours; the pages refuse scripts from elsewhere and being shown inside other websites;
                    addresses that probe the server for weak points are blocked automatically; the server accepts only
                    web connections and key-based administrator access; and the databases are backed up every night.
                </Typography>
            </Section>

            <Section title="Where">
                <Typography>
                    The demonstration is hosted on a server located in Germany, provided by Contabo GmbH. Access to
                    personal data is restricted to authorised personnel and relevant service providers where necessary
                    for hosting, maintenance and security purposes.
                </Typography>
            </Section>

            <Section title="Why we may do this">
                <Bullets
                    items={[
                        <>
                            <strong>
                                Server logs, failed sign-in records, blocked addresses, sign-in records and backups
                            </strong>{' '}
                            are processed on the basis of the data controller's legitimate interests in maintaining the
                            security, availability and proper functioning of the demonstration (Article 6(1)(f) GDPR).
                        </>,
                        <>
                            <strong>Account information</strong> is processed for the purpose of providing and managing
                            access to the demonstration, based on the data controller's legitimate interest in
                            facilitating the demonstration and evaluation of the FMIS (Article 6(1)(f) GDPR).
                        </>,
                        <>
                            <strong>Optional satellite imagery</strong> is loaded only with your consent (Article
                            6(1)(a) GDPR). You may withdraw your consent at any time with "Stop satellite pictures".
                        </>,
                        <>
                            <strong>Your sign-in and offline copy in your browser</strong> are strictly necessary for
                            the service you asked for, so no consent is needed to store them. Any associated processing
                            of personal data remains subject to the applicable GDPR requirements.
                        </>,
                    ]}
                />
            </Section>

            <Section title="Your rights">
                <Typography gutterBottom>
                    Under the GDPR, you have the right to request access to your personal data, rectification, erasure
                    and restriction of processing and, where applicable, data portability. You also have the right to
                    object to processing based on legitimate interests and to withdraw your consent at any time where
                    processing is based on consent, without affecting the lawfulness of processing before its
                    withdrawal.
                </Typography>
                <Typography>
                    To exercise your rights, please contact us at{' '}
                    <Link href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</Link>. You can also lodge a complaint with
                    the data protection authority where you live or work, or with the Hellenic Data Protection Authority
                    (Greece, <External href={HELLENIC_DPA_URL}>www.dpa.gr</External>
                    ), where GSC GR is based.
                </Typography>
            </Section>

            <Section title="Data controller">
                <Typography gutterBottom>
                    The data controller responsible for the processing of personal data through this FMIS demonstration
                    is:
                </Typography>
                <Typography component="div">
                    <ToComplete>
                        full legal name (GSC GR alone, or jointly with other work package 2 partners: taking part in
                        work package 2 does not by itself make a partner a joint controller)
                    </ToComplete>
                    <br />
                    <ToComplete>registered address</ToComplete>
                    <br />
                    Privacy contact: <Link href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</Link>
                </Typography>
            </Section>

            <Typography variant="body2" color="text.secondary">
                Version: draft of 10 December 2026
            </Typography>
            <BackLink />
        </Stack>
    );
};

export default PrivacyPage;
