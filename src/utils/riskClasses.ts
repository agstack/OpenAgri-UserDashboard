import { StatusLevel } from '@components/shared/StatusChip/StatusChip';

/**
 * The pest and disease service's risk classes as it sends them, ranked worst highest. Anything else,
 * such as "Out of season", is not a rating and has no rank. Nothing here is computed by the dashboard.
 */
export const RISK_RANK: Record<string, number> = { Low: 1, Moderate: 2, High: 3, Critical: 4 };

export const RISK_STATUS: Record<string, StatusLevel> = {
    Low: 'good',
    Moderate: 'caution',
    High: 'bad',
    Critical: 'critical',
};

/** Rated Moderate or worse. */
export const isElevated = (riskClass: string): boolean => (RISK_RANK[riskClass] ?? 0) >= RISK_RANK.Moderate;
