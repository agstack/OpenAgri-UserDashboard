import { describe, expect, it } from 'vitest';
import type { Session } from '@contexts/SessionContext';
import { canOpen, visibleMenu } from '../navigation';

const account = (isAdmin: boolean): Session => ({
    user: { token: 't' },
    profile: { username: isAdmin ? 'admin' : 'farmer', is_platform_admin: isAdmin },
    services: [{ code: 'FC', actions: ['view', 'add', 'edit', 'delete'] }],
});

const settingsPages = (session: Session) =>
    visibleMenu(session)
        .find((entry) => entry.title === 'Settings')
        ?.children?.map((child) => child.title) ?? [];

describe('Settings, Installation', () => {
    it('is in the menu for platform admins only', () => {
        expect(settingsPages(account(true))).toContain('Installation');
        expect(settingsPages(account(false))).not.toContain('Installation');
    });

    it("can't be opened by typing its address either", () => {
        expect(canOpen(account(true), '/installation-settings')).toBe(true);
        expect(canOpen(account(false), '/installation-settings')).toBe(false);
    });
});
