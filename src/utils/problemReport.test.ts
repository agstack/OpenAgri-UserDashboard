import { describe, expect, it } from 'vitest';
import {
    issueUrl,
    MAX_ISSUE_URL_LENGTH,
    pageWithoutIds,
    PROBLEM_AREAS,
    ProblemReport,
    reportBody,
    reportText,
    reportTitle,
} from './problemReport';

const area = (key: string) => PROBLEM_AREAS.find((a) => a.key === key)!;

const report = (overrides: Partial<ProblemReport> = {}): ProblemReport => ({
    area: area('weather'),
    doing: 'Opening the forecast for my olive grove',
    happened: 'The forecast stays empty\nand the page keeps loading',
    context: {
        page: '/weather-data',
        installation: 'fmis.horizon-openagri.eu',
        build: 'index-Bl4SHjyI.js',
        browser: 'Mozilla/5.0 (X11; Linux x86_64)',
        time: '2026-12-10T12:00:00.000Z',
        lastError: 'The weather service did not answer.',
    },
    ...overrides,
});

describe('PROBLEM_AREAS', () => {
    it('sends each area to its AgStack repository', () => {
        expect(Object.fromEntries(PROBLEM_AREAS.map((a) => [a.key, a.repository]))).toEqual({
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

describe('the report', () => {
    it('has a short title from the first line of what happened', () => {
        expect(reportTitle(report())).toBe('Weather: The forecast stays empty');
        expect(reportTitle(report({ happened: 'x'.repeat(200) })).length).toBeLessThanOrEqual('Weather: '.length + 80);
    });

    it("holds the person's words and the details the app adds", () => {
        const body = reportBody(report());
        expect(body).toContain('### What happened\nThe forecast stays empty\nand the page keeps loading');
        expect(body).toContain('### What I was doing\nOpening the forecast for my olive grove');
        expect(body).toContain('- Page: /weather-data');
        expect(body).toContain('- Installation: fmis.horizon-openagri.eu');
        expect(body).toContain('- App build: index-Bl4SHjyI.js');
        expect(body).toContain('- Last error message shown: The weather service did not answer.');
    });

    it('says so when something was not given', () => {
        const body = reportBody(
            report({ doing: '  ', context: { ...report().context, page: '', lastError: undefined } }),
        );
        expect(body).toContain('### What I was doing\n(not given)');
        expect(body).toContain('- Page: not known');
        expect(body).toContain('- Last error message shown: none');
    });

    it('copies as title and text together', () => {
        expect(reportText(report())).toBe(`${reportTitle(report())}\n\n${reportBody(report())}`);
    });
});

describe('issueUrl', () => {
    it("opens the area's new-issue page at AgStack with the report filled in", () => {
        const url = new URL(issueUrl(report({ area: area('crop-protection') })));
        expect(url.origin + url.pathname).toBe(
            'https://github.com/agstack/OpenAgri-PestAndDiseaseManagement/issues/new',
        );
        expect(url.searchParams.get('title')).toBe(reportTitle(report({ area: area('crop-protection') })));
        expect(url.searchParams.get('body')).toBe(reportBody(report({ area: area('crop-protection') })));
    });

    it('shortens a very long report to an address GitHub accepts', () => {
        const url = issueUrl(report({ happened: 'Ελιά '.repeat(3000) }));
        expect(url.length).toBeLessThanOrEqual(MAX_ISSUE_URL_LENGTH);
        expect(new URL(url).searchParams.get('body')).toMatch(/\(shortened\)$/);
    });
});
