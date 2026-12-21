import { describe, expect, it } from 'vitest';
import { RECAPTCHA_SITE_KEY, SIGN_IN_ACTION, recaptchaToken } from './recaptcha';

describe('reCAPTCHA', () => {
    it('is off where no site key is set, without reaching for Google', async () => {
        expect(RECAPTCHA_SITE_KEY).toBe('');
        // No window and no document here: asking for a token must not touch either.
        await expect(recaptchaToken(SIGN_IN_ACTION)).resolves.toBe('');
    });

    it('names the action GateKeeper checks for', () => {
        expect(SIGN_IN_ACTION).toBe('login');
    });
});
