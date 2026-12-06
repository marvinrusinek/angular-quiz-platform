import { accuracyPercent } from '@shared/utils/performance-insights';

/**
 * Pure helpers for "how many of a quiz's questions were answered". A quiz is
 * completed when EVERY question was answered; these hold the arithmetic once, so
 * the completion store, the Results page and the progress bar cannot disagree.
 */

/** A usable total: a finite number above zero. */
function isUsableTotal(total: number | null | undefined): total is number {
  return typeof total === 'number' && Number.isFinite(total) && total > 0;
}

/**
 * The answered count as a whole number from 0 to `total`. Missing or invalid
 * input counts as 0 answered; more than the total is capped at the total.
 */
export function clampAnsweredCount(answered: number, total: number): number {
  const whole = Math.floor(Number.isFinite(answered) ? answered : 0);
  return Math.min(total, Math.max(0, whole));
}

/** Was every question answered? False for a missing or empty quiz. */
export function isFullyAnswered(answered: number, total: number): boolean {
  return isUsableTotal(total) && clampAnsweredCount(answered, total) >= total;
}

/**
 * Whole-percent answered, 0 to 100, for a progress bar. Null when either count
 * is unknown or the total is not above zero (nothing real to show). The math is
 * shared with accuracyPercent (clamped, rounded to a whole percent).
 */
export function answeredPercent(
  answered: number | null | undefined,
  total: number | null | undefined
): number | null {
  if (typeof answered !== 'number' || !isUsableTotal(total)) return null;
  return accuracyPercent(answered, total);
}

/** "7/10" for known counts, else null. */
export function formatAnsweredCount(
  answered: number | null | undefined,
  total: number | null | undefined
): string | null {
  if (typeof answered !== 'number' || !isUsableTotal(total)) return null;
  return `${clampAnsweredCount(answered, total)}/${total}`;
}
