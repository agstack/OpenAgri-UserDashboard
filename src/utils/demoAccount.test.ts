import { describe, expect, it } from 'vitest';
import { demoSignInEnabled, demoSignInRequested } from './demoAccount';

describe('whether an environment offers the demo sign-in', () => {
    it('is on only for true', () => {
        expect(demoSignInEnabled({ VITE_DEMO_SIGN_IN: 'true' })).toBe(true);
        expect(demoSignInEnabled({ VITE_DEMO_SIGN_IN: ' TRUE ' })).toBe(true);
    });

    it('is off for anything else', () => {
        for (const value of [undefined, '', '  ', 'false', '1', 'yes', 'demo']) {
            expect(demoSignInEnabled({ VITE_DEMO_SIGN_IN: value })).toBe(false);
        }
        expect(demoSignInEnabled({})).toBe(false);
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
