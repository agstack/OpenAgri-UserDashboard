/** Where OpenAgri's code lives for the long term; feedback becomes issues in its repositories there. */
export const ISSUES_URL = 'https://github.com/agstack';

/** A problem (something isn't working) or an idea (a suggested improvement). */
export type FeedbackKind = 'problem' | 'idea';

/** A part of OpenAgri feedback can be about, and the AgStack repository whose issues it goes to. */
export interface FeedbackArea {
    key: string;
    label: string;
    repository: string;
}

export const FEEDBACK_AREAS: FeedbackArea[] = [
    { key: 'farm', label: 'Calendar and farm records', repository: 'OpenAgri-FarmCalendar' },
    { key: 'weather', label: 'Weather', repository: 'OpenAgri-WeatherService' },
    { key: 'irrigation', label: 'Irrigation', repository: 'OpenAgri-IrrigationManagement' },
    { key: 'crop-protection', label: 'Crop protection', repository: 'OpenAgri-PestAndDiseaseManagement' },
    { key: 'reports', label: 'Reports', repository: 'OpenAgri-ReportingService' },
    { key: 'sign-in', label: 'Signing in and accounts', repository: 'OpenAgri-GateKeeper' },
    { key: 'app', label: 'The app itself, or not sure', repository: 'OpenAgri-UserDashboard' },
];

/** What the app adds by itself: nothing about the person or the farm. */
export interface FeedbackContext {
    /** The page as the person named it (the menu's words), or empty. */
    page: string;
    /** The address of the page opened before Feedback, without record IDs, for the developers. */
    from: string;
    installation: string;
    build: string;
    browser: string;
    time: string;
    lastError?: string;
}

export interface Feedback {
    kind: FeedbackKind;
    area: FeedbackArea;
    /** Problem: what happened. Idea: what OpenAgri should do. */
    main: string;
    /** Problem: what the person was doing. Idea: how it would help. Optional. */
    extra: string;
    context: FeedbackContext;
}

/** The words each kind uses: headings in the report and the start of its title. */
export const KIND_WORDS: Record<FeedbackKind, { title: string; main: string; extra: string }> = {
    problem: { title: 'Problem', main: 'What happened', extra: 'What I was doing' },
    idea: { title: 'Idea', main: 'What I would like OpenAgri to do', extra: 'How it would help' },
};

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

export const feedbackTitle = (feedback: Feedback): string =>
    `${KIND_WORDS[feedback.kind].title}: ${feedback.area.label}: ${oneLine(feedback.main, 80)}`;

export const feedbackBody = (feedback: Feedback): string => {
    const { context } = feedback;
    const words = KIND_WORDS[feedback.kind];
    const details = [
        `- Area: ${feedback.area.label}`,
        `- Page: ${context.page || 'not given'}`,
        `- Address before Feedback: ${context.from || 'not known'}`,
        `- Installation: ${context.installation}`,
        `- App build: ${context.build}`,
        `- Browser: ${context.browser}`,
        `- Time: ${context.time}`,
        // The last error only says something about a problem.
        ...(feedback.kind === 'problem' ? [`- Last error message shown: ${context.lastError?.trim() || 'none'}`] : []),
    ];
    return [
        `### ${words.main}`,
        feedback.main.trim(),
        '',
        `### ${words.extra}`,
        feedback.extra.trim() || '(not given)',
        '',
        '### Details added by the app',
        ...details,
        '',
        '_Sent from the "Feedback" page of the OpenAgri dashboard._',
    ].join('\n');
};

/** The whole report as plain text, for copying into a message. */
export const feedbackText = (feedback: Feedback): string => `${feedbackTitle(feedback)}\n\n${feedbackBody(feedback)}`;

/** GitHub refuses very long addresses; the text is shortened to keep the new-issue address below this. */
export const MAX_ISSUE_URL_LENGTH = 7500;

/** The repository's new-issue page with the title and text filled in; the person reads it and submits it. */
export const issueUrl = (feedback: Feedback): string => {
    const base = `${ISSUES_URL}/${feedback.area.repository}/issues/new`;
    const title = encodeURIComponent(feedbackTitle(feedback));
    let body = feedbackBody(feedback);
    let url = `${base}?title=${title}&body=${encodeURIComponent(body)}`;
    while (url.length > MAX_ISSUE_URL_LENGTH && body.length > 0) {
        body = `${body.slice(0, Math.max(0, body.length - 200)).trimEnd()}\n\n(shortened)`;
        url = `${base}?title=${title}&body=${encodeURIComponent(body)}`;
    }
    return url;
};
