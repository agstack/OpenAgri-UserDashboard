/** The OpenAgri project's website. */
export const OPENAGRI_WEBSITE_URL = 'https://horizon-openagri.eu/';

/** OpenAgri at AgStack, the Linux Foundation's open-source agriculture project. */
export const AGSTACK_URL = 'https://github.com/agstack#openagri-platform';

/** The Linux Foundation's AgStack Asset Registry, which gives each field boundary its unique Geo ID. */
export const ASSET_REGISTRY_URL = 'https://github.com/agstack/asset-registry';

/** Everything needed to run all OpenAgri services on one's own server (Docker Compose). */
export const INSTALLATION_URL = 'https://github.com/agstack/OpenAgri-Bootstrap-Deployment';

/**
 * Whether this environment is an evaluation service (FMIS): a per-environment runtime setting
 * (env-config.js), VITE_EVALUATION_NOTICE=true. The sign-in page and Help then say that data may be
 * reset and that real use means installing OpenAgri on one's own server. Unset, nothing is shown.
 */
export const EVALUATION_SERVICE =
    String(window.env?.VITE_EVALUATION_NOTICE || import.meta.env.VITE_EVALUATION_NOTICE || '')
        .trim()
        .toLowerCase() === 'true';
