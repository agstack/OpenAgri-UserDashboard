# Contributing to the User Dashboard

The dashboard is where farmers and advisers use every OpenAgri service, so changes are kept small, checked and
easy to review.

## Where

Open issues and pull requests at `openagri-eu/OpenAgri-UserDashboard`, against `main`. Work from there is passed
on to the long-term copy at AgStack through pull requests.

Please report security problems privately as described in [SECURITY.md](SECURITY.md), never in a public issue.
Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Setting up

You need Node.js 22 (the version the image is built with).

```bash
npm ci
echo 'VITE_API_URL=https://your-gatekeeper/api/' > .env
npm run dev
```

The README explains the settings and how to run the dashboard against a GateKeeper.

## Before you open a pull request

GitHub runs the type check and the unit tests on every push and pull request (`.github/workflows/tests.yml`);
run them first, and look at the lint for the files you changed:

```bash
npx tsc -b
npm test
npx eslint <the files you changed>
```

- Add or change unit tests with the behaviour you change, next to the code, as `*.test.ts` (Vitest). Plain
  logic (checks, formatting, parsing) belongs in a module of its own, where it can be tested without a browser.
- Format code with Prettier and the settings in `.prettierrc.json`, e.g.
  `npx prettier --write "src/**/*.{ts,tsx}"`.
- Words on screen are plain British English (fertiliser, organisation), without jargon.
- Write commit messages as one short line that says what changes and why.

## Licence

The dashboard is licensed under the Apache License 2.0. By contributing you agree that your contribution is
licensed under the same terms.
