import { describe, expect, it } from 'vitest';
import { demoAccountIn, demoSignInRequested } from './demoAccount';

describe("an environment's demo account", () => {
    it('needs both a name and a password', () => {
        expect(demoAccountIn({ VITE_DEMO_USERNAME: 'demo', VITE_DEMO_PASSWORD: 'Look-around-1' })).toEqual({
            username: 'demo',
            password: 'Look-around-1',
        });
        expect(demoAccountIn({})).toBeNull();
        expect(demoAccountIn({ VITE_DEMO_USERNAME: 'demo' })).toBeNull();
        expect(demoAccountIn({ VITE_DEMO_PASSWORD: 'Look-around-1' })).toBeNull();
        expect(demoAccountIn({ VITE_DEMO_USERNAME: '   ', VITE_DEMO_PASSWORD: 'Look-around-1' })).toBeNull();
    });

    it('trims the name but never the password', () => {
        expect(demoAccountIn({ VITE_DEMO_USERNAME: ' demo \n', VITE_DEMO_PASSWORD: ' Look-around-1 ' })).toEqual({
            username: 'demo',
            password: ' Look-around-1 ',
        });
    });
});

describe('a link that asks to enter as the demo account', () => {
    it('recognises demo=1', () => {
        for (const search of ['?demo=1', 'demo=1', '?demo=true', '?demo=YES', '?callbackURL=%2Ffarms&demo=1']) {
            expect(demoSignInRequested(search)).toBe(true);
        }
        expect(demoSignInRequested(new URLSearchParams('demo=1'))).toBe(true);
    });

    it('ignores anything else', () => {
        for (const search of ['', '?demo=0', '?demo=', '?demo=please', '?callbackURL=%2Ffarms', '?demonstration=1']) {
            expect(demoSignInRequested(search)).toBe(false);
        }
        expect(demoSignInRequested(null)).toBe(false);
        expect(demoSignInRequested(undefined)).toBe(false);
    });
});
