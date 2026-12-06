import { quizTileDescription } from './quiz-teaser';

describe('quizTileDescription', () => {
  const summary = 'The full, detailed summary.';

  it('shows the teaser, trimmed, when there is a usable one', () => {
    expect(quizTileDescription('  A short teaser.  ', summary)).toBe('A short teaser.');
  });

  it('falls back to the summary for a missing, null, empty or whitespace-only teaser', () => {
    for (const teaser of [undefined, null, '', '   ', '\t\n']) {
      expect(quizTileDescription(teaser, summary)).toBe(summary);
    }
  });

  it('leaves the summary exactly as it is (never trimmed or altered)', () => {
    expect(quizTileDescription(null, '  padded summary ')).toBe('  padded summary ');
  });

  it('is empty only when there is neither a teaser nor a summary', () => {
    expect(quizTileDescription(null, null)).toBe('');
    expect(quizTileDescription('', undefined)).toBe('');
  });
});
