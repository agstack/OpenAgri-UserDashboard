/**
 * Error thrown by useFetch. Keeps the HTTP status (0 = no response) so callers
 * can tell an expired session from a server or network problem.
 */
export class HttpError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
    }
}

export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.';

const MAX_LENGTH = 300;

const clip = (text: string) => (text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH - 1)}…` : text);

/**
 * Pulls a human-readable message out of the error bodies the OpenAgri services return:
 * DRF ({detail}), FastAPI ({detail: [{msg}]}), {error}/{message}, or field errors ({field: ["msg"]}).
 */
export const messageFromErrorBody = (body: unknown): string | undefined => {
    if (!body) return undefined;
    if (typeof body === 'string') return body.trim() ? clip(body.trim()) : undefined;
    if (Array.isArray(body)) {
        const parts = body.map(messageFromErrorBody).filter(Boolean);
        return parts.length ? clip(parts.join(' ')) : undefined;
    }
    if (typeof body === 'object') {
        const record = body as Record<string, unknown>;
        for (const key of ['detail', 'error', 'message', 'msg', 'non_field_errors']) {
            const found = messageFromErrorBody(record[key]);
            if (found) return found;
        }
        const fieldMessages = Object.entries(record)
            .map(([field, value]) => {
                const text = messageFromErrorBody(value);
                return text ? `${field.replace(/_/g, ' ')}: ${text}` : undefined;
            })
            .filter(Boolean);
        return fieldMessages.length ? clip(fieldMessages.join('; ')) : undefined;
    }
    return undefined;
};

/** Fallback text when the server gives no usable message. */
export const messageForStatus = (status: number): string => {
    if (status === 0) return 'Could not reach the server. Check your connection and try again.';
    if (status === 401) return SESSION_EXPIRED_MESSAGE;
    if (status === 403) return 'You do not have permission to do this.';
    if (status === 404) return 'The requested item was not found.';
    if (status >= 500) return `The server ran into a problem (HTTP ${status}). Please try again later.`;
    return `The request failed (HTTP ${status}).`;
};
