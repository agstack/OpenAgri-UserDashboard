/** Where OpenAgri's code lives for the long term; problem reports become issues in its repositories there. */
export const ISSUES_URL = 'https://github.com/agstack';

/** A part of OpenAgri a problem can be about, and the AgStack repository whose issues it goes to. */
export interface ProblemArea {
    key: string;
    label: string;
    repository: string;
}

export const PROBLEM_AREAS: ProblemArea[] = [
    { key: 'farm', label: 'Calendar and farm records', repository: 'OpenAgri-FarmCalendar' },
    { key: 'weather', label: 'Weather', repository: 'OpenAgri-WeatherService' },
    { key: 'irrigation', label: 'Irrigation', repository: 'OpenAgri-IrrigationManagement' },
    { key: 'crop-protection', label: 'Crop protection', repository: 'OpenAgri-PestAndDiseaseManagement' },
    { key: 'reports', label: 'Reports', repository: 'OpenAgri-ReportingService' },
    { key: 'sign-in', label: 'Signing in and accounts', repository: 'OpenAgri-GateKeeper' },
    { key: 'app', label: 'The app itself, or not sure', repository: 'OpenAgri-UserDashboard' },
];

/** What the app adds to a report by itself: nothing about the person or the farm. */
export interface ReportContext {
    page: string;
    installation: string;
    build: string;
    browser: string;
    time: string;
    lastError?: string;
}

export interface ProblemReport {
    area: ProblemArea;
    doing: string;
    happened: string;
    context: ReportContext;
}

/** A segment that is a record's ID or another long code rather than the name of a page. */
const isId = (segment: string): boolean =>
    /^\d+$/.test(segment) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) ||
    /^[0-9a-f]{16,}$/i.test(segment) ||
    (segment.length >= 20 && /\d/.test(segment) && /^[A-Za-z0-9_:.-]+$/.test(segment));

/** The page's address without record IDs, query or fragment: it names the page, not the farm's records. */
export const pageWithoutIds = (path: string): string =>
    path
        .split(/[?#]/)[0]
        .split('/')
        .map((segment) => (segment && isId(decodeURIComponent(segment)) ? '…' : segment))
        .join('/') || '/';

const oneLine = (text: string, max: number): string => {
    const line = text.trim().split('\n')[0].trim();
    return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
};

export const reportTitle = (report: ProblemReport): string => `${report.area.label}: ${oneLine(report.happened, 80)}`;

export const reportBody = (report: ProblemReport): string => {
    const { context } = report;
    const details = [
        `- Area: ${report.area.label}`,
        `- Page: ${context.page || 'not known'}`,
        `- Installation: ${context.installation}`,
        `- App build: ${context.build}`,
        `- Browser: ${context.browser}`,
        `- Time: ${context.time}`,
        `- Last error message shown: ${context.lastError?.trim() || 'none'}`,
    ];
    return [
        '### What happened',
        report.happened.trim(),
        '',
        '### What I was doing',
        report.doing.trim() || '(not given)',
        '',
        '### Details added by the app',
        ...details,
        '',
        '_Sent from the "Report a problem" page of the OpenAgri dashboard._',
    ].join('\n');
};

/** The whole report as plain text, for copying into a message. */
export const reportText = (report: ProblemReport): string => `${reportTitle(report)}\n\n${reportBody(report)}`;

/** GitHub refuses very long addresses; the body is shortened to keep the new-issue address below this. */
export const MAX_ISSUE_URL_LENGTH = 7500;

/** The repository's new-issue page with the title and text filled in; the person reads it and submits it. */
export const issueUrl = (report: ProblemReport): string => {
    const base = `${ISSUES_URL}/${report.area.repository}/issues/new`;
    const title = encodeURIComponent(reportTitle(report));
    let body = reportBody(report);
    let url = `${base}?title=${title}&body=${encodeURIComponent(body)}`;
    while (url.length > MAX_ISSUE_URL_LENGTH && body.length > 0) {
        body = `${body.slice(0, Math.max(0, body.length - 200)).trimEnd()}\n\n(shortened)`;
        url = `${base}?title=${title}&body=${encodeURIComponent(body)}`;
    }
    return url;
};
