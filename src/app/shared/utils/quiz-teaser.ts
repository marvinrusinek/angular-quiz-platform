/**
 * The description a Quiz Selection tile shows for a quiz.
 *
 * The short TEASER when there is a usable one (a string with at least one non-whitespace
 * character, shown trimmed); otherwise the full SUMMARY, exactly as it was before teasers
 * existed. Missing, null, empty and whitespace-only teasers all fall back, so a quiz can
 * never render an empty description line while it has a summary.
 *
 * Only the Quiz Selection tile uses this: the Introduction page always shows the summary.
 */
export function quizTileDescription(
  teaser: string | null | undefined,
  summary: string | null | undefined
): string {
  const trimmed = typeof teaser === 'string' ? teaser.trim() : '';
  if (trimmed) return trimmed;
  return typeof summary === 'string' ? summary : '';
}
