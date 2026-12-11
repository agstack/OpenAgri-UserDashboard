/**
 * Which version each part of the installation runs and whether a newer one is available (platform admins; read-only).
 * The GateKeeper compares (api/installation-versions/): its own commit, what each service reports, and this app's
 * commit, sent along (VITE_APP_COMMIT, built in from the image build's OPENAGRI_COMMIT), with the latest image
 * builds on GitHub. Updating stays on the server: the dashboard only says so and names the commands.
 */

export type VersionState = 'up_to_date' | 'update_available' | 'unknown';

export interface ComponentVersion {
    key: string;
    name: string;
    /** The GitHub repository the installed images come from. */
    repository: string;
    running: string;
    latest: string | null;
    latest_date: string | null;
    state: VersionState;
    commits_behind: number;
    /** Why the state is unknown, in plain words. */
    reason: string;
}

export interface InstallationVersions {
    check_enabled: boolean;
    source: string;
    update_available: boolean;
    components: ComponentVersion[];
}

export const VERSIONS_PATH = 'installation-versions/';

/** The commit this build of the dashboard comes from ('' for a build without one, e.g. during development). */
export const APP_COMMIT = String(import.meta.env.VITE_APP_COMMIT || '').trim();

/** The request for the versions, with this app's own commit. */
export const versionsRequest = (commit: string = APP_COMMIT): string =>
    commit ? `${VERSIONS_PATH}?dashboard=${encodeURIComponent(commit)}` : VERSIONS_PATH;

/** The commands that update an installation made with the OpenAgri installer, in its folder on the server. */
export const UPDATE_COMMANDS = ['git pull', 'python3 openagri.py update'];

export const shortCommit = (commit: string | null | undefined): string => (commit ? commit.slice(0, 7) : '');

/** Where to see what changed: GitHub's comparison of the running and the latest commit. */
export const changesUrl = (part: ComponentVersion): string =>
    part.running && part.latest ? `${part.repository}/compare/${part.running}...${part.latest}` : part.repository;

export const commitUrl = (part: ComponentVersion): string | undefined =>
    part.running ? `${part.repository}/commit/${part.running}` : undefined;

/** "Weather", "Weather and Reporting", "Weather, Irrigation and Reporting". */
export const listOfNames = (names: string[]): string =>
    names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export interface UpdateNotice {
    /** Changes with the newer builds, so a dismissed notice comes back when there is something newer still. */
    id: string;
    title: string;
    text: string;
}

/** The bell's notice when newer versions are available, or undefined when everything known is up to date. */
export const updateNotice = (versions: InstallationVersions): UpdateNotice | undefined => {
    const outdated = versions.components.filter((part) => part.state === 'update_available');
    if (!outdated.length) return undefined;
    return {
        id: `updates:${outdated.map((part) => `${part.key}@${shortCommit(part.latest)}`).join(',')}`,
        title: outdated.length === 1 ? 'A newer version is available' : 'Newer versions are available',
        text:
            `${listOfNames(outdated.map((part) => part.name))}. To update, on the server in the OpenAgri ` +
            `installer's folder: ${UPDATE_COMMANDS.join(', then ')}. More under Settings, Installation.`,
    };
};
