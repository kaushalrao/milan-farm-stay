import type { AdvisoryOverrideEntry } from "@/types/advisory";

/**
 * Manual host overrides for immediate local road or weather alerts
 * (e.g., fallen tree on Devaramane road) before news outlets report them.
 * Entries automatically expire once `validUntil` has passed.
 */
export const ADVISORY_OVERRIDES: readonly AdvisoryOverrideEntry[] = [];
