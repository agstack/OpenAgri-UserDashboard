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
    if (status === 429) return 'Too many requests. Please wait a few minutes and try again.';
    if (status >= 500) return `The server ran into a problem (HTTP ${status}). Please try again later.`;
    return `The request failed (HTTP ${status}).`;
};

/** A waiting time in words: "45 seconds", "10 minutes", "3 hours" (rounded up). */
export const describeWait = (seconds: number): string => {
    const total = Math.max(1, Math.ceil(seconds));
    if (total < 60) return total === 1 ? '1 second' : `${total} seconds`;
    const minutes = Math.ceil(total / 60);
    if (minutes < 120) return minutes === 1 ? '1 minute' : `${minutes} minutes`;
    return `${Math.ceil(minutes / 60)} hours`;
};

/**
 * Seconds to wait before trying again: from the Retry-After header when the browser may read it
 * (not across origins unless the server exposes it), else from the "... in 600 seconds" of the message.
 */
export const retryAfterSeconds = (response: Response | undefined, message?: string): number | undefined => {
    const header = response?.headers.get('Retry-After')?.trim();
    if (header) {
        const seconds = /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
        if (Number.isFinite(seconds) && seconds > 0) return seconds;
    }
    const inMessage = message?.match(/(\d+)\s*seconds?\b/i);
    return inMessage ? Number(inMessage[1]) : undefined;
};

const DRF_THROTTLED = /^Request was throttled\.(?:\s*Expected available in (\d+) seconds?\.)?$/i;

/**
 * The message for a 429, with waiting times in minutes. GateKeeper answers "Request was throttled.
 * Expected available in 3600 seconds." (request rates) or "Too many login attempts. Try again in
 * 593 seconds." (sign-in lockout); these become "... try again in 60 minutes." and "... in 10 minutes."
 */
export const throttledMessage = (serverMessage: string | undefined, waitSeconds?: number): string => {
    const drf = serverMessage?.match(DRF_THROTTLED);
    if (!serverMessage || drf) {
        const wait = drf?.[1] ? Number(drf[1]) : waitSeconds;
        return wait ? `Too many requests. Please try again in ${describeWait(wait)}.` : messageForStatus(429);
    }
    return serverMessage.replace(/\b(\d+)\s*seconds?\b/gi, (_, n: string) => describeWait(Number(n)));
};

/** The message for a failed answer: the server's own words (waiting times made readable for a 429), else a fallback by status. */
export const messageForFailure = (status: number, serverMessage: string | undefined, response?: Response): string =>
    status === 429
        ? throttledMessage(serverMessage, retryAfterSeconds(response, serverMessage))
        : (serverMessage ?? messageForStatus(status));

/**
 * Why the session could not be renewed although it was not refused: GateKeeper (the sign-in service)
 * was busy (429), failing (5xx and other answers) or not reached (0). The person stays signed in.
 */
export const sessionRenewalMessage = (status: number, waitSeconds?: number): string => {
    if (status === 0) {
        return "Couldn't reach the sign-in service to renew your session. You're still signed in: check your connection and try again.";
    }
    if (status === 429) {
        const when = waitSeconds ? `in ${describeWait(waitSeconds)}` : 'in a few minutes';
        return `The sign-in service is busy, so your session couldn't be renewed. You're still signed in: please try again ${when}.`;
    }
    return `The sign-in service isn't available right now (HTTP ${status}), so your session couldn't be renewed. You're still signed in: please try again in a few minutes.`;
};
