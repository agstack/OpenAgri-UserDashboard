import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

// Unit tests of the dashboard's plain TypeScript (validation, formatting, parsing): `npm test`.
// They run in Node without a browser, so they cover code that doesn't need the page.
export default defineConfig({
    plugins: [tsconfigPaths()],
    test: {
        environment: 'node',
        include: ['src/**/*.test.ts'],
        // Local-time code (forecast hours, report dates) gives the same answers on every machine.
        env: { TZ: 'UTC' },
    },
});
