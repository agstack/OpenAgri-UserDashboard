import { describe, expect, it } from 'vitest';
import {
    HttpError,
    SESSION_EXPIRED_MESSAGE,
    describeWait,
    messageForFailure,
    messageForStatus,
    messageFromErrorBody,
    retryAfterSeconds,
    sessionRenewalMessage,
    throttledMessage,
} from './httpError';

const response = (headers: Record<string, string>) => new Response(null, { headers });

describe('HttpError', () => {
    it('keeps the status next to the message', () => {
        const error = new HttpError('Not found.', 404);
        expect(error).toBeInstanceOf(Error);
        expect([error.name, error.message, error.status]).toEqual(['HttpError', 'Not found.', 404]);
    });
});

describe('messageFromErrorBody', () => {
    it('reads the shapes the OpenAgri services answer with', () => {
        expect(messageFromErrorBody({ detail: 'Not found.' })).toBe('Not found.');
        expect(messageFromErrorBody({ detail: [{ msg: 'field required' }, { msg: 'too long' }] })).toBe(
            'field required too long',
        );
        expect(messageFromErrorBody({ error: 'Invalid or expired token' })).toBe('Invalid or expired token');
        expect(messageFromErrorBody({ message: 'Busy' })).toBe('Busy');
        expect(messageFromErrorBody({ non_field_errors: ['Dates overlap.'] })).toBe('Dates overlap.');
    });

    it('names the fields of field errors, in plain words', () => {
        expect(messageFromErrorBody({ start_date: ['This field is required.'], name: ['Too long.'] })).toBe(
            'start date: This field is required.; name: Too long.',
        );
    });

    it('takes a plain text answer, trimmed', () => {
        expect(messageFromErrorBody('  Service unavailable  ')).toBe('Service unavailable');
    });

    it('gives nothing for empty answers', () => {
        for (const body of [undefined, null, '', '   ', [], {}, { detail: '' }, 42]) {
            expect(messageFromErrorBody(body), JSON.stringify(body)).toBeUndefined();
        }
    });

    it('shortens very long messages to 300 characters', () => {
        const message = messageFromErrorBody('x'.repeat(500)) ?? '';
        expect(message).toHaveLength(300);
        expect(message.endsWith('…')).toBe(true);
    });
});

describe('messageForStatus', () => {
    it('says what each status means', () => {
        expect(messageForStatus(0)).toBe('Could not reach the server. Check your connection and try again.');
        expect(messageForStatus(401)).toBe(SESSION_EXPIRED_MESSAGE);
        expect(messageForStatus(403)).toBe('You do not have permission to do this.');
        expect(messageForStatus(404)).toBe('The requested item was not found.');
        expect(messageForStatus(429)).toBe('Too many requests. Please wait a few minutes and try again.');
        expect(messageForStatus(503)).toBe('The server ran into a problem (HTTP 503). Please try again later.');
        expect(messageForStatus(418)).toBe('The request failed (HTTP 418).');
    });
});

describe('describeWait', () => {
    it('rounds up to whole seconds, minutes or hours', () => {
        expect(describeWait(0)).toBe('1 second');
        expect(describeWait(45.2)).toBe('46 seconds');
        expect(describeWait(60)).toBe('1 minute');
        expect(describeWait(593)).toBe('10 minutes');
        expect(describeWait(7199)).toBe('2 hours');
        expect(describeWait(3600 * 5)).toBe('5 hours');
    });
});

describe('retryAfterSeconds', () => {
    it('reads the Retry-After header in seconds', () => {
        expect(retryAfterSeconds(response({ 'Retry-After': '120' }))).toBe(120);
    });

    it('falls back to the seconds in the message', () => {
        expect(retryAfterSeconds(undefined, 'Try again in 593 seconds.')).toBe(593);
        expect(retryAfterSeconds(response({}), 'Expected available in 1 second.')).toBe(1);
        expect(retryAfterSeconds(undefined, 'Try again later.')).toBeUndefined();
    });

    it('ignores a header in the past', () => {
        expect(retryAfterSeconds(response({ 'Retry-After': 'Wed, 21 Oct 2015 07:28:00 GMT' }), 'in 30 seconds')).toBe(
            30,
        );
    });
});

describe('throttledMessage and messageForFailure', () => {
    it("turns GateKeeper's throttling message into minutes", () => {
        expect(throttledMessage('Request was throttled. Expected available in 3600 seconds.')).toBe(
            'Too many requests. Please try again in 60 minutes.',
        );
        expect(throttledMessage('Too many login attempts. Try again in 593 seconds.')).toBe(
            'Too many login attempts. Try again in 10 minutes.',
        );
    });

    it('uses the waiting time from the header when the message has none', () => {
        expect(throttledMessage(undefined, 90)).toBe('Too many requests. Please try again in 2 minutes.');
        expect(throttledMessage('Request was throttled.')).toBe(messageForStatus(429));
    });

    it("keeps the server's words for other failures, else a message by status", () => {
        expect(messageForFailure(400, 'Name already used.')).toBe('Name already used.');
        expect(messageForFailure(500, undefined)).toBe(messageForStatus(500));
        expect(messageForFailure(429, undefined, response({ 'Retry-After': '30' }))).toBe(
            'Too many requests. Please try again in 30 seconds.',
        );
    });
});

describe('sessionRenewalMessage', () => {
    it('says the person stays signed in, and why the renewal failed', () => {
        expect(sessionRenewalMessage(0)).toContain("Couldn't reach the sign-in service");
        expect(sessionRenewalMessage(429, 120)).toContain('please try again in 2 minutes.');
        expect(sessionRenewalMessage(429)).toContain('please try again in a few minutes.');
        expect(sessionRenewalMessage(502)).toContain('(HTTP 502)');
        for (const status of [0, 429, 502]) expect(sessionRenewalMessage(status)).toContain("You're still signed in");
    });
});
