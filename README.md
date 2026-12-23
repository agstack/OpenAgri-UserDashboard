# OpenAgri-UserDashboard
A user-friendly graphical interface that exposes the functionality of the OpenAgri services. 
🇪🇺
*"This service was created in the context of OpenAgri project (https://horizon-openagri.eu/). OpenAgri has received funding from the EU’s Horizon Europe research and innovation programme under Grant Agreement no. 101134083."*


The objective of the OpenAgri Dashboard is to act as a user-friendly graphical interface (GUI) that will serve the needs of the farmers/advisors. The offered functionalities will be based on the combined use of the core OpenAgri services e.g. farm calendar, reporting service, weather service, irrigation service and pest and disease management service.


The OpenAgri Dashboard ensures a quick, seamless, and engaging user experience. In more details, the OpenAgri Dashboard will: 

 - Deliver a smooth UX even in poor network conditions. 
 - Will work offline, load quickly, and feel like native mobile apps
 - Perform faster load times, better user engagement, and no need for users to download an app from the store. 


The technology selected for the development of the GUI complies with [Progressive Web App](https://developer.chrome.com/blog/getting-started-pwa) (PWA) type of web applications that native app-like experience to users, using web technologies. This ensures maximum compatibility with desktop, tablets and smart phones with reduced development effort.  
Progressive web apps are typically built on top of web technologies such as HTML, CSS, JavaScript, and on top of joint open-source projects, such as React Native and Angular Ionic. 
In the case of the OpenAgri project the React open-source front-end JavaScript library will be used. It should be noted that React supports the development of PWA. 

# What the dashboard offers
The menu follows a farmer's day:

- **Today**: the home page for the chosen parcel, with today's weather, spraying conditions, disease and pest risk, planned work and water.
- **Calendar**: plan and record work on the parcels (spraying, fertilising, irrigation, harvest, …) and what is seen in the field.
- **My farm**: farms and parcels on a map (street map, or satellite photos where a Mapbox token is set), and the crops, livestock, machinery, fertilisers and pesticides on them.
- **Weather**: the forecast, the best hours to spray, and when the farm's drones can fly.
- **Irrigation**: how much water the crops need, and soil moisture readings (which can be uploaded).
- **Crop protection**: the risk of diseases and pests, for the coming days or a past period, and how far pests have developed.
- **Reports**: the field notebook and other records to download and print, as a PDF or, for other tools, as JSON (the Farm Calendar records the report is made from).
- **Settings**: one-off setup, such as activity types, soil types, pests and risk models.
- **Help**: what each part of the dashboard does and what its terms mean, in plain language, with a search.

Most pages are about one parcel, chosen with the parcel button in the header. Each account only sees the parts it has access to. On phones a bar at the bottom holds the main sections. A short guided tour starts the first time someone signs in on a device, and can be taken again from the account menu. A switch in the header (on phones, in the account menu) changes between light and dark mode.

# License
This project code is licensed under the Apache 2.0 license, see the LICENSE file for more details.
Please note that each service may have different licenses, which can be found their specific source code repository.

# Prerequisites
To run this web application locally, [Node.js](https://nodejs.org/) needs to be installed on your machine. The application was generated using [Vite PWA](https://vite-pwa-org.netlify.app/guide/) with Node version `22.17.0`. Make sure that your Node version is not older than this.

# Running
Simply by cloning this repository and navigating into it, first install the node modules using the `npm install` command. After this the web application can be run via the `npm run dev` command. The application will be available at: [http://localhost:5173/](http://localhost:5173/)

The dashboard needs to know where GateKeeper is. Locally, put `VITE_API_URL=https://your-gatekeeper/api/` in a `.env` file in this folder (Vite reads the `VITE_*` settings listed under [Settings](#settings) from it when `npm run dev` or `npm run build` starts).

Check the code with `npm run lint`. `npm run build` also checks the types. Run the unit tests with `npm test` (Vitest); GitHub runs them, with the type check, on every push and pull request. [CONTRIBUTING.md](CONTRIBUTING.md) says how to propose a change.

# Installation and Building
To install dependencies run `npm install`

Building the application is also a very simple task, running the `npm run build` command will put all of the static files into the newly generated `dist` folder.

# Docker
To build the application's Docker image, run:

```
docker build -t openagri-dashboard .
```

Run

```
docker run --rm -it -p 80:80 -e SERVICE_PORT=80 -e VITE_API_URL=https://your-gatekeeper/api/ openagri-dashboard
```

You can now visit the page [http://127.0.0.1](http://127.0.0.1) to access the WEB Dashboard

## Settings
Set these when the container starts (they are read at runtime, so one image works everywhere):

| Variable | Required | Meaning |
|---|---|---|
| `SERVICE_PORT` | yes | Port nginx listens on inside the container. |
| `VITE_API_URL` | yes | GateKeeper's API address, e.g. `https://gk.example.org/api/`. |
| `VITE_MAPBOX_TOKEN` | no | A Mapbox **public** token (`pk.…`) to offer satellite photos on the parcel maps. Without it, the maps show OpenStreetMap only. A token a platform admin saves in the dashboard (*Settings*, *Installation*, kept by the GateKeeper) takes precedence. |
| `VITE_DEMO_SIGN_IN` | no | `true` offers a demo sign-in for people who were not given an account: the sign-in page shows a "Demo access" box with an *Enter as a reviewer* button, and `/sign-in?demo=1` enters without a click, for an invitation or an announcement. No credentials are involved anywhere — the button asks GateKeeper for a session on the account named in its `GATEKEEPER_DEMO_ACCOUNT` setting, which has to be read-only — so nothing is printed on the page, nothing sits in `/env-config.js`, and the link carries only the wish to use it. Needs that GateKeeper setting to be set too, or the button answers that the demo is not available. Unset, the sign-in page says nothing about a demo. |
| `VITE_RECAPTCHA_SITE_KEY` | no | A reCAPTCHA **v3** site key (Google's public one). The sign-in page then asks Google for a token with each sign-in and sends it with the password, and Google's badge appears in the corner, as its terms require. It only means something together with GateKeeper's `GATEKEEPER_RECAPTCHA_SECRET`, which checks the token before the password: this key alone stops nobody, because a bot posts to the API without opening the page. The page's security policy opens to Google's reCAPTCHA addresses only when this is set. Note that Google's script is loaded when someone presses *Sign In*, not while the page is being read, and that it then sends that visitor's data to Google, so an installation with a privacy notice or a consent banner has to say so. Unset, nothing is loaded from Google. |
| `VITE_DISABLE_SIGN_UP` | no | `true` removes the "Register for free" link from the sign-in page and sends `/sign-up` to the sign-in page, for a service whose accounts are handed out. Unset (or anything else), people can register. |
| `VITE_EVALUATION_NOTICE` | no | `true` marks an evaluation service: the sign-in page and Help say it is for testing and evaluation, that data may be reset, and point to the installation files for real use; the footer links a privacy notice at `/privacy`. That notice is written for the OpenAgri FMIS demo, so check it before turning this on elsewhere. Unset, none of this is shown and `/privacy` goes to the start page. |
| `VITE_GA_MEASUREMENT_ID` | no | A Google Analytics 4 measurement ID (`G-…`) for visitor statistics. A banner asks each visitor first, with *Accept* and *Reject* alike; nothing is loaded from Google before *Accept* or after *Reject*, and *Cookie settings* in the footer changes the choice at any time (it is kept for 6 months). Page addresses are sent without record IDs. With it set, the privacy notice (`VITE_EVALUATION_NOTICE`) gets a section on Google Analytics; elsewhere, add one to your own notice. Unset, there is no banner and the page is closed to Google's addresses. |

Values can't contain `$`, `"` or `\`: nginx writes them into `env-config.js` when the container starts.

The repository also has a `docker-compose.yml`, which takes its values from a `.env` file (see `.env.sample`). It passes `SERVICE_PORT`, `VITE_API_URL`, `VITE_MAPBOX_TOKEN`, `VITE_DISABLE_SIGN_UP`, `VITE_EVALUATION_NOTICE`, `VITE_GA_MEASUREMENT_ID`, `VITE_DEMO_SIGN_IN` and `VITE_RECAPTCHA_SITE_KEY` to the container.

About `VITE_MAPBOX_TOKEN`:
- It is sent to every browser, so use a **public** token (`pk.…`), never a secret one (`sk.…`; the dashboard ignores those). In your Mapbox account, restrict the token to your dashboard's address so others can't use your allowance.
- The maps request Mapbox's satellite style through its Static Tiles API (512-pixel tiles, a few requests per map view). Mapbox's free allowance for that API is counted per month; see Mapbox's pricing page. If tiles stop loading (no network, wrong token, allowance used up), the map switches back to the street map and says so.
- Small satellite pictures of parcels (for example in the parcel chooser) come from Mapbox's Static Images API, one request per picture until the browser has cached it.
- Nothing is loaded from Mapbox until someone chooses satellite pictures (*Satellite* on a map, or *Show satellite pictures* in the parcel chooser), since Mapbox then sees their internet address. The choice is remembered in that browser; until then maps open on the street map and parcel pictures show the parcel's outline.
- Mapbox requires its logo and attribution on the map, which the dashboard shows while satellite photos are on. Check Mapbox's terms for tracing boundaries from its imagery for your use.

## Working with different service versions
The dashboard asks the services what they support and adapts, so it works with older versions too:

- **Machine types and N-P-K ratios** appear once Farm Calendar has machine types (openagri-eu/OpenAgri-FarmCalendar #29 and #30). With an older Farm Calendar, adding a machine doesn't ask for its type, and a fertiliser's nutrient concentration stays a number.
- **Catalogue search and paging:** when Farm Calendar accepts `page`, `page_size` and `search` on Fertilizers and Pesticides, those lists are searched and paged on the server. Otherwise the whole list is loaded and searched in the browser.
- **Optional fields:** a farm with only a name, a parcel without validity dates, region or toponym, and a machine without manufacturer, model, serial number or purchase date are accepted once Farm Calendar allows it. With an older Farm Calendar the forms ask for all of them.

# Releases
Every push to `main` builds the Docker image with GitHub Actions (amd64 and arm64) and publishes it as `ghcr.io/openagri-eu/openagri-userdashboard:latest` (and `:main`). Creating a GitHub release also publishes an image tagged with the release's tag. A server picks up a new version when it pulls the image again.

The dashboard as it was before the redesign is kept as the git tag `legacy-ui`.

# Using as a PWA
The dashboard is a Progressive Web App, so it can be installed and run like a native app on desktop and mobile, with offline support for the app shell.

A service worker is registered automatically (`registerType: 'autoUpdate'`). The dashboard checks for a new version when it opens, when someone comes back to the tab, and every 30 minutes. A new version that is ready within 30 seconds of opening, before anything has been clicked or typed, replaces the old one straight away. Later, a "new version is ready" notice offers a reload, so nobody loses what they are typing.

### Runtime caching
The service worker also caches API responses to keep the dashboard usable on poor or absent network. Strategies per endpoint group:

| Cache | Strategy | TTL | Scope |
|---|---|---|---|
| `oa-reference` | StaleWhileRevalidate | 7 days | Global catalogs (activity types; Pest and Disease crops, diseases, models and threat models) |
| `oa-user-semi` | NetworkFirst (10s timeout) | 7 days | User-scoped semi-static (Farm, FarmParcels, FarmCrops, FarmAnimals, AgriculturalMachines, Pesticides, Fertilizers, `me/`) |
| `oa-user-live` | NetworkFirst (10s timeout) | 7 days | User-scoped live data (FarmCalendarActivities, Observations, Alerts, CompostOperations, IrrigationOperations, irrigation datasets/calculations) |
| `oa-forecast-v2` | NetworkFirst (10s timeout) | 7 days | Weather forecasts (5-day, spray, drone flights) and risk forecasts |
| `oa-env` | NetworkFirst (3s timeout) | – | The settings file `/env-config.js` the app needs to start; the last copy answers when there is no network |

All of these caches are wiped on sign-out, or when the session ends, to prevent cross-user data leak on the same device. Only the app's own files stay, so the dashboard still opens offline.

> **Offline writes are NOT supported yet.** Mutations (POST/PATCH/DELETE) bypass the service worker entirely — they fail without a live connection. A future round will add Workbox Background Sync to queue mutations and replay them on reconnect.

An `OfflineChip` appears in the toolbar whenever `navigator.onLine` reports offline, with a tooltip explaining that data shown may be stale and submissions will fail.

### Preparing for offline use
Before going somewhere without signal, *Prepare for offline use* (the download icon in the header, or the account menu) saves on the device, for the parcels picked: the farm lists (farms, parcels, crops, animals, machinery, activity types and observations), the crop protection lists (crops, diseases and risk models), soil types, the activities in the chosen months (up to a year), and the weather, spray and drone flight forecasts. These are then shown when there is no network, for 7 days or until sign-out. The fertiliser and pesticide catalogues are not downloaded, as they can hold tens of thousands of entries.

> **Note:** Installing requires a secure context — HTTPS, or `localhost` during local development. Plain `http://<ip>` over the LAN will not offer installation.

### Install
- **Desktop (Chrome/Edge):** click the install icon at the right of the address bar, or open the ⋮ menu → *Install OpenAgri-UserDashboard…*
- **Android (Chrome):** ⋮ menu → *Install app* / *Add to Home screen*
- **iOS (Safari):** Share → *Add to Home Screen*

The installed app launches in its own standalone window using the OpenAgri logo as its icon.

### Regenerating icons
App icons (favicon, Apple touch icon, and the `pwa-*`/`maskable` PNGs) are generated from `public/logo.png`. After changing that image, regenerate them with:

```
npm run generate-pwa-assets
```

### Testing on a mobile device
The production build (`npm run build` + `npm run preview`) serves the service worker reliably (the dev server's is best-effort). To install on a phone you need an HTTPS origin:

- **Android:** Chrome `chrome://inspect` → *Port forwarding* maps the phone's `localhost:4173` to your machine — this counts as a secure context and keeps the same origin the backend expects.
- **Any device:** expose the preview over an HTTPS tunnel, e.g. `npx cloudflared tunnel --url http://localhost:4173`. Tunnel hostnames are already allowed in `vite.config.ts` (`preview.allowedHosts`). Note that API calls still require the tunnel origin to be on the backend's CORS allow-list.
