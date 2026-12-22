import { messageForStatus, messageFromErrorBody } from './httpError';
import { getApiUrl } from './apiUrl';
import { fetchWithSession } from './sessionFetch';
export interface QualityCertification {
    cert_type?: string | null;
    cert_number?: string | null;
    cert_issuing_body?: string | null;
    cert_issue_date?: string | null;
    cert_expiry_date?: string | null;
    cert_notes?: string | null;
}

export interface FieldNotebookParams {
    parcel_id?: string;
    from_date?: string;
    to_date?: string;
    include_irrigation?: boolean;
    include_fertilization?: boolean;
    include_pesticides?: boolean;
    include_observations?: boolean;
}

const POLL_INTERVAL_MS = 2000;
const MAX_POLL_TRIES = 30;

const buildQuery = (params: FieldNotebookParams): string => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v === undefined || v === null || v === '') return;
        qs.append(k, String(v));
    });
    const s = qs.toString();
    return s ? `?${s}` : '';
};

const downloadPdf = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

export const generateFieldNotebook = async (
    token: string,
    params: FieldNotebookParams,
    certification?: QualityCertification | null,
): Promise<void> => {
    const apiUrl = getApiUrl();
    const session = { access: token };

    const postRes = await fetchWithSession(
        `${apiUrl}proxy/reporting/api/v1/openagri-report/field-notebook/${buildQuery(params)}`,
        session,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(certification ?? null),
            cache: 'no-store',
        },
    );
    if (!postRes.ok) {
        const text = await postRes.text().catch(() => '');
        // Only a JSON body can carry a message for people; an HTML error page is never shown.
        let body: unknown = undefined;
        try {
            body = text ? JSON.parse(text) : undefined;
        } catch {
            /* not JSON */
        }
        throw new Error(`Couldn't start the report. ${messageFromErrorBody(body) ?? messageForStatus(postRes.status)}`);
    }
    const { uuid } = (await postRes.json()) as { uuid: string };

    for (let tries = 0; tries < MAX_POLL_TRIES; tries++) {
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        const pollRes = await fetchWithSession(`${apiUrl}proxy/reporting/api/v1/openagri-report/${uuid}/`, session, {
            method: 'GET',
            cache: 'no-store',
        });
        // Reporting records why a report failed and answers 422 or 500 with the reason; other
        // non-OK answers (e.g. a gateway hiccup) are retried until the time runs out.
        if (pollRes.status === 422 || pollRes.status === 500) {
            const body = await pollRes.json().catch(() => undefined);
            throw new Error(
                `Couldn't make the report. ${messageFromErrorBody(body) ?? messageForStatus(pollRes.status)}`,
            );
        }
        if (!pollRes.ok) continue;
        const contentType = pollRes.headers.get('content-type') ?? '';
        if (contentType.includes('application/pdf') || contentType.includes('octet-stream')) {
            const blob = await pollRes.blob();
            downloadPdf(blob, `field-notebook-${uuid}.pdf`);
            return;
        }
    }
    throw new Error(
        "The report wasn't ready after a minute. Try again; if it keeps happening, the reporting service may be down.",
    );
};
