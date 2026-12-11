import { describe, expect, it } from 'vitest';
import {
    Feedback,
    FEEDBACK_AREAS,
    feedbackBody,
    feedbackText,
    feedbackTitle,
    issueUrl,
    MAX_ISSUE_URL_LENGTH,
    pageWithoutIds,
} from './feedback';

const area = (key: string) => FEEDBACK_AREAS.find((a) => a.key === key)!;

const context = {
    page: 'Weather',
    from: '/weather-data',
    installation: 'fmis.horizon-openagri.eu',
    build: 'index-Bl4SHjyI.js',
    browser: 'Mozilla/5.0 (X11; Linux x86_64)',
    time: '2026-12-10T12:00:00.000Z',
    lastError: 'The weather service did not answer.',
};

const problem = (overrides: Partial<Feedback> = {}): Feedback => ({
    kind: 'problem',
    area: area('weather'),
    main: 'The forecast stays empty\nand the page keeps loading',
    extra: 'Opening the forecast for my olive grove',
    context,
    ...overrides,
});

const idea = (overrides: Partial<Feedback> = {}): Feedback => ({
    kind: 'idea',
    area: area('weather'),
    main: 'Warn me a day before frost is expected',
    extra: 'I could cover young plants in time',
    context,
    ...overrides,
});

describe('FEEDBACK_AREAS', () => {
    it('sends each area to its AgStack repository', () => {
        expect(Object.fromEntries(FEEDBACK_AREAS.map((a) => [a.key, a.repository]))).toEqual({
            farm: 'OpenAgri-FarmCalendar',
            weather: 'OpenAgri-WeatherService',
            irrigation: 'OpenAgri-IrrigationManagement',
            'crop-protection': 'OpenAgri-PestAndDiseaseManagement',
            reports: 'OpenAgri-ReportingService',
            'sign-in': 'OpenAgri-GateKeeper',
            app: 'OpenAgri-UserDashboard',
        });
    });
});

describe('pageWithoutIds', () => {
    it("keeps the page's name and drops record IDs, query and fragment", () => {
        expect(pageWithoutIds('/farm-parcels/3f1c2a9e-5b7d-4e1a-9c3b-1d2e3f4a5b6c')).toBe('/farm-parcels/…');
        expect(pageWithoutIds('/farm-animals/42/edit')).toBe('/farm-animals/…/edit');
        expect(pageWithoutIds('/risk-forecast?parcel=abc#top')).toBe('/risk-forecast');
        expect(pageWithoutIds('/geo/agstack:a6431e977ead79a801fa5be266dc3d50daf1125080b413d8e2fbf6a2c2139eae')).toBe(
            '/geo/…',
        );
        expect(pageWithoutIds('/farm-calendar/register-activity')).toBe('/farm-calendar/register-activity');
        expect(pageWithoutIds('')).toBe('/');
    });
});

describe('a problem', () => {
    it('has a title that says it is a problem, from the first line of what happened', () => {
        expect(feedbackTitle(problem())).toBe('Problem: Weather: The forecast stays empty');
        expect(feedbackTitle(problem({ main: 'x'.repeat(200) })).length).toBeLessThanOrEqual(
            'Problem: Weather: '.length + 80,
        );
    });

    it("holds the person's words, the details the app adds and the last error", () => {
        const body = feedbackBody(problem());
        expect(body).toContain('### What happened\nThe forecast stays empty\nand the page keeps loading');
        expect(body).toContain('### What I was doing\nOpening the forecast for my olive grove');
        expect(body).toContain('- Page: Weather');
        expect(body).toContain('- Address before Feedback: /weather-data');
        expect(body).toContain('- Installation: fmis.horizon-openagri.eu');
        expect(body).toContain('- App build: index-Bl4SHjyI.js');
        expect(body).toContain('- Last error message shown: The weather service did not answer.');
    });

    it('says so when something was not given', () => {
        const body = feedbackBody(
            problem({ extra: '  ', context: { ...context, page: '', from: '', lastError: undefined } }),
        );
        expect(body).toContain('### What I was doing\n(not given)');
        expect(body).toContain('- Page: not given');
        expect(body).toContain('- Address before Feedback: not known');
        expect(body).toContain('- Last error message shown: none');
    });
});

describe('an idea', () => {
    it('has a title that says it is an idea', () => {
        expect(feedbackTitle(idea())).toBe('Idea: Weather: Warn me a day before frost is expected');
    });

    it('asks what OpenAgri should do and how it would help, without the last error', () => {
        const body = feedbackBody(idea());
        expect(body).toContain('### What I would like OpenAgri to do\nWarn me a day before frost is expected');
        expect(body).toContain('### How it would help\nI could cover young plants in time');
        expect(body).toContain('- Page: Weather');
        expect(body).not.toContain('Last error');
    });
});

describe('sending', () => {
    it('copies as title and text together', () => {
        expect(feedbackText(idea())).toBe(`${feedbackTitle(idea())}\n\n${feedbackBody(idea())}`);
    });

    it("opens the area's new-issue page at AgStack with the report filled in", () => {
        const feedback = problem({ area: area('crop-protection') });
        const url = new URL(issueUrl(feedback));
        expect(url.origin + url.pathname).toBe(
            'https://github.com/agstack/OpenAgri-PestAndDiseaseManagement/issues/new',
        );
        expect(url.searchParams.get('title')).toBe(feedbackTitle(feedback));
        expect(url.searchParams.get('body')).toBe(feedbackBody(feedback));
    });

    it('shortens a very long report to an address GitHub accepts', () => {
        const url = issueUrl(problem({ main: 'Ελιά '.repeat(3000) }));
        expect(url.length).toBeLessThanOrEqual(MAX_ISSUE_URL_LENGTH);
        expect(new URL(url).searchParams.get('body')).toMatch(/\(shortened\)$/);
    });
});
