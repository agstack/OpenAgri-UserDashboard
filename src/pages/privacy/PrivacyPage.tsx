import { Box, Button, Link, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Redirect from '@components/shared/Redirect/Redirect';
import { useSession } from '@contexts/SessionContext';
import { EVALUATION_SERVICE, INSTALLATION_URL } from '@utils/serviceNotice';
import { useSatelliteAllowed, withdrawSatellite } from '@utils/satelliteConsent';
import { ANALYTICS_ENABLED, CHOICE_MONTHS, chooseAnalytics, useAnalyticsChoice } from '@utils/analytics';
import { RECAPTCHA_SITE_KEY } from '@utils/recaptcha';

import logo from '/logo-color.png';

const OSM_PRIVACY_URL = 'https://osmfoundation.org/wiki/Privacy_Policy';
const MAPBOX_PRIVACY_URL = 'https://www.mapbox.com/legal/privacy';
const GITHUB_PRIVACY_URL = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';
const GOOGLE_ANALYTICS_PRIVACY_URL = 'https://support.google.com/analytics/answer/6004245';
/** How long Google Analytics keeps the statistics: the property's data retention setting (Admin, Data retention). */
const ANALYTICS_RETENTION = '2 months';
const GOOGLE_PRIVACY_URL = 'https://policies.google.com/privacy';
const GOOGLE_TERMS_URL = 'https://policies.google.com/terms';
/** The sign-in page asks Google for a score only where a site key is set; see src/utils/recaptcha.ts. */
const RECAPTCHA_ENABLED = RECAPTCHA_SITE_KEY !== '';
const HELLENIC_DPA_URL = 'https://www.dpa.gr';
const PRIVACY_EMAIL = 'privacy@greensupplychain.eu';
const CONTACT_EMAIL = 'info@greensupplychain.eu';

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

/** Whether this browser takes part in the visitor statistics, and a button to change that (withdrawing the consent). */
const AnalyticsChoiceControl = () => {
    const choice = useAnalyticsChoice();
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
                In this browser, visitor statistics are <strong>{choice === 'yes' ? 'on' : 'off'}</strong>.
            </Typography>
            {choice === 'yes' ? (
                <Button size="small" variant="outlined" onClick={() => chooseAnalytics('no')}>
                    Stop visitor statistics
                </Button>
            ) : (
                <Button size="small" variant="outlined" onClick={() => chooseAnalytics('yes')}>
                    Allow visitor statistics
                </Button>
            )}
        </Box>
    );
};

/**
 * The privacy notice of the FMIS demo (an evaluation service, VITE_EVALUATION_NOTICE). Public: readable
 * without signing in. Elsewhere there is no notice here, so the page sends people to the start.
 * Text: version 1.0 of 10 December 2026 by the data controller (GreenSupplyChain), with the facts of the
 * services as they are (sign-in records, blocked addresses, cookies, withdrawing the satellite consent, ...).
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
                <strong>This notice applies exclusively to the OpenAgri FMIS demonstration instance.</strong> OpenAgri's
                software is open source. Organisations independently deploying the software are responsible for
                determining their respective roles and complying with the applicable data protection obligations in
                relation to their own installations.
            </Typography>

            <Section title="What this is">
                <Typography gutterBottom>
                    This is a demonstration of OpenAgri, run by the partners of the OpenAgri project's work package 2
                    (Horizon Europe grant no. 101134083), with GSC as contact point (
                    <Link href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</Link>).
                </Typography>
                <Typography gutterBottom>
                    The demonstration contains invented example farms. Please use only invented data.{' '}
                    <strong>
                        Do not enter real personal data, tax identification numbers, confidential farm information or
                        information relating to identifiable third parties into the demonstration functionalities.
                    </strong>{' '}
                    To use OpenAgri with your own data, install it on your own server with the{' '}
                    <External href={INSTALLATION_URL}>installation files</External>.
                </Typography>
                <Typography gutterBottom>
                    The demonstration instance uses individual user accounts and access controls. Each organisation's
                    account has its own space: the farms, parcels and records entered and the reports created are
                    visible only within that space. The example farms are shared by the accounts given out to review
                    them, and the soil-moisture data uploaded under Irrigation and the lists of pests and risk models
                    under Crop protection are shared by all accounts.
                </Typography>
                <Typography>
                    Appropriate technical and organisational measures are implemented to protect personal data against
                    unauthorised access, disclosure, alteration or loss. Among them: your connection to this website is
                    encrypted; repeated failed sign-ins are locked out, including on the administration pages, and
                    administration sign-ins end after 8 hours; the pages refuse scripts from elsewhere and being shown
                    inside other websites; addresses that probe the server for weak points are blocked automatically;
                    the server accepts only web connections and key-based administrator access; and the databases are
                    backed up every night.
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
                            us to remove the account or the demo is shut down.
                        </>,
                        <>
                            <strong>Sign-in records:</strong> when you sign in, and until when that sign-in stays valid
                            (at most <strong>30 days</strong>). Each record is deleted once it has expired.
                        </>,
                        <>
                            <strong>What you enter:</strong> farms, parcels, records and the reports you create, until
                            you delete them, the account is removed or the demo is shut down.
                        </>,
                        <>
                            <strong>Database backups:</strong> <strong>14 days</strong>. Deleted account data may remain
                            in protected backups until those backups are automatically overwritten or deleted.
                        </>,
                        <>
                            <strong>In your browser:</strong> your sign-in and, only if you use "Prepare for offline
                            use", a copy of the chosen parcels' data for up to 7 days; both are removed when you sign
                            out. Your display choices (light or dark, area unit, map background, whether you chose
                            satellite pictures{ANALYTICS_ENABLED ? ', your answer about visitor statistics' : ''}, and
                            that you have seen the tour) stay until you clear this website's data in your browser
                            {ANALYTICS_ENABLED
                                ? ` (the answer about visitor statistics for ${CHOICE_MONTHS} months)`
                                : ''}
                            .{' '}
                            {ANALYTICS_ENABLED
                                ? 'This website sets cookies only for visitor statistics, and only if you accept them (see below).'
                                : 'This website sets no cookies.'}{' '}
                            The GateKeeper's own sign-in and administration pages (gk.fmis.horizon-openagri.eu), which
                            most people never open, use only strictly necessary cookies: a security code against forged
                            forms, a short-lived note carried from one page to the next and, for administrators, the
                            sign-in, which ends after 8 hours.{' '}
                            <strong>
                                If you use a shared device, please sign out after completing your demonstration session.
                            </strong>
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
                            adequately). Further information about the processing of personal data by the OpenStreetMap
                            Foundation is available in its <External href={OSM_PRIVACY_URL}>Privacy Policy</External>.
                        </>,
                        <>
                            <strong>Satellite pictures</strong> come from <strong>Mapbox</strong> (USA), and only once
                            you ask for them: by choosing "Satellite" on a map or "Show satellite pictures" in the
                            parcel chooser; this browser then remembers your choice. You can withdraw it at any time
                            with "Stop satellite pictures", here or in the parcel chooser. Mapbox is certified under the
                            EU-U.S. Data Privacy Framework, and its terms include the European Commission's standard
                            contractual clauses. Further information in{' '}
                            <External href={MAPBOX_PRIVACY_URL}>Mapbox's privacy policy</External>.
                            <SatelliteChoice />
                        </>,
                    ]}
                />
                <Typography sx={{ mt: 1.5 }} gutterBottom>
                    If you use "Feedback" and choose "Continue on GitHub", you submit the report yourself, under your
                    own GitHub account, to <strong>GitHub</strong> (USA), where it is public. The report contains what
                    you wrote and the details listed on the Feedback page, nothing else. Further information in{' '}
                    <External href={GITHUB_PRIVACY_URL}>GitHub's privacy statement</External>.
                </Typography>
                {ANALYTICS_ENABLED && (
                    <Typography component="div" gutterBottom>
                        <strong>Visitor statistics</strong> come from <strong>Google Analytics</strong> (Google Ireland
                        Limited), and only if you accept them in the banner shown on your first visit. Google Analytics
                        then sets cookies in your browser (_ga and _ga_…, for up to {CHOICE_MONTHS} months) and receives
                        the pages you open, without farm, parcel or record details; the website you came from (its
                        address only); your browser, device type, screen size and language; and your approximate
                        location, which Google derives from your internet address. Google states that Google Analytics
                        does not log or store internet addresses. We use the statistics only in total, to see how the
                        demonstration is used; Google's advertising features are switched off. The statistics are kept
                        for {ANALYTICS_RETENTION}. Google LLC (USA), which may receive the data, is certified under the
                        EU-U.S. Data Privacy Framework. You can withdraw your consent at any time with "Cookie settings"
                        at the bottom of each page or here; this also deletes Google Analytics' cookies from this
                        browser. Further information in{' '}
                        <External href={GOOGLE_ANALYTICS_PRIVACY_URL}>
                            Google's description of Google Analytics' data protection
                        </External>
                        .
                        <AnalyticsChoiceControl />
                    </Typography>
                )}
                {RECAPTCHA_ENABLED && (
                    <Typography gutterBottom>
                        <strong>Protection against automated sign-ins</strong> comes from{' '}
                        <strong>Google reCAPTCHA v3</strong> (Google Ireland Limited), on the sign-in page only. Nothing
                        is sent to Google while you read that page: reCAPTCHA is loaded the moment you press "Sign In".
                        From then until you leave the page it receives your internet address, information about your
                        browser and device, and how you interacted with the page (mouse movement, keystrokes, touches
                        and time spent), which it uses to judge whether the request comes from a person. It also sets a
                        cookie (_GRECAPTCHA) for google.com. In return we receive only a score and whether the check
                        passed, nothing else about you; a sign-in that scores too low is refused before the password is
                        checked. We use it because this sign-in page is reachable from the whole internet and would
                        otherwise be a target for automated password guessing. Google LLC (USA), which may receive the
                        data, is certified under the EU-U.S. Data Privacy Framework. You can look around the
                        demonstration without any of this: the "Enter as a reviewer" button on the sign-in page uses no
                        reCAPTCHA. Further information in{' '}
                        <External href={GOOGLE_PRIVACY_URL}>Google's privacy policy</External> and{' '}
                        <External href={GOOGLE_TERMS_URL}>terms of service</External>.
                    </Typography>
                )}
                <Typography gutterBottom>
                    From our server, with no information about you: weather and elevation services (Open-Meteo,
                    OpenWeatherMap, opentopodata.org) receive only the locations of the parcels; OpenStreetMap receives
                    the area of a parcel when a report with a map of it is created; and the AgStack Asset Registry (a
                    Linux Foundation project) receives parcel boundaries, to give each boundary its unique Geo ID.
                </Typography>
                <Typography>
                    We do not sell personal data collected through this demonstration instance or use it for advertising
                    purposes.
                </Typography>
            </Section>

            <Section title="Where">
                <Typography>
                    The FMIS demonstration instance is hosted on a server located in Germany, provided by Contabo GmbH.
                    Access to personal data is restricted to authorised personnel and relevant service providers where
                    necessary for hosting, maintenance and security purposes.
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
                            security, availability and proper functioning of the demonstration instance (Article 6(1)(f)
                            GDPR).
                        </>,
                        <>
                            <strong>Accounts you asked for:</strong> account information is processed for the purpose of
                            providing and managing access to the demonstration instance, based on the data controller's
                            legitimate interest in facilitating the demonstration and evaluation of the FMIS (Article
                            6(1)(f) GDPR).
                        </>,
                        <>
                            <strong>Satellite pictures from Mapbox:</strong> optional satellite imagery is loaded only
                            with your consent (Article 6(1)(a) GDPR). You may withdraw your consent at any time with
                            "Stop satellite pictures".
                        </>,
                        ...(ANALYTICS_ENABLED
                            ? [
                                  <>
                                      <strong>Visitor statistics with Google Analytics:</strong> only with your consent
                                      (Article 6(1)(a) GDPR; for the cookies, Article 4(5) of Greek Law 3471/2006). You
                                      may withdraw your consent at any time with "Cookie settings".
                                  </>,
                              ]
                            : []),
                        ...(RECAPTCHA_ENABLED
                            ? [
                                  <>
                                      <strong>Protection of the sign-in with reCAPTCHA:</strong> the data controller's
                                      legitimate interest in keeping the demonstration instance and its accounts secure
                                      (Article 6(1)(f) GDPR). It runs only when you press "Sign In", on that page alone.
                                  </>,
                              ]
                            : []),
                        <>
                            <strong>Your sign-in and offline copy in your browser:</strong> strictly necessary for what
                            you asked for, so no consent is needed. Any associated processing of personal data remains
                            subject to the applicable GDPR requirements.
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
                <Typography gutterBottom>
                    To exercise your rights, please contact us at{' '}
                    <Link href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</Link>.
                </Typography>
                <Typography>
                    You can also complain to the data protection authority where you live or work, or to the Hellenic
                    Data Protection Authority (Greece) (<External href={HELLENIC_DPA_URL}>www.dpa.gr</External>), where
                    GSC GR is based.
                </Typography>
            </Section>

            <Section title="Responsible">
                <Typography gutterBottom>
                    The data controller responsible for the processing of personal data through this FMIS instance is:
                </Typography>
                <Typography component="div">
                    <strong>GreenSupplyChain – Digital Innovation Hub</strong>
                    <br />
                    Greek Office: Paramythias 39, 10435, Athens, Greece
                    <br />
                    Privacy contact: <Link href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</Link>
                </Typography>
            </Section>

            <Typography variant="body2" color="text.secondary">
                {RECAPTCHA_ENABLED
                    ? 'Version: 1.2, 22/12/2026'
                    : ANALYTICS_ENABLED
                      ? 'Version: 1.1, 11/12/2026'
                      : 'Version: 1.0, 10/12/2026'}
            </Typography>
            <BackLink />
        </Stack>
    );
};

export default PrivacyPage;
