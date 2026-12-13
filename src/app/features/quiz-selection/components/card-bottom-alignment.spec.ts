import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * TODO #70: on a wide screen the Your Progress and Continue Practicing cards share a stretched grid row. "View Progress" used to sit right
 * under the statistics (51 px above the card bottom instead of 21) and the "Start Quiz" button was centred in its panel. Both now sit at the
 * bottom with flexbox / margin-top: auto (no hard-coded offsets). jsdom does not compute layout, so this pins the style rules; the measured
 * result (link and button gaps, light and dark, desktop / tablet / phone, completed state unchanged) is in the TODO #70 report.
 */
const read = (p: string): string => readFileSync(join(__dirname, p), 'utf8');

describe('Quiz Selection card action alignment (TODO #70)', () => {
  it('Your Progress is a column and its action row is pushed to the bottom (the 16px gap kept as padding)', () => {
    const scss = read('dashboard-progress/dashboard-progress.component.scss');
    const card = scss.slice(scss.indexOf('.dp {'), scss.indexOf('.dp__head'));
    expect(card).toContain('display: flex;');
    expect(card).toContain('flex-direction: column;');
    const actions = scss.slice(scss.indexOf('.dp__actions {'), scss.indexOf('.dp__link {'));
    expect(actions).toContain('margin-top: auto;');
    expect(actions).toContain('padding-top: 16px;');
  });

  it('the recommendation button is centred by default and bottom-aligned only where the card asks for it', () => {
    const scss = read('recommended-next-quiz/recommended-next-quiz.component.scss');
    expect(scss).toContain('align-self: var(--rec-btn-align, center);');
    const page = read('../pages/quiz-selection/quiz-selection.component.scss');
    const at = page.indexOf('.qd-continue aqp-recommended-next-quiz {');
    expect(at).toBeGreaterThan(-1);
    const block = page.slice(at, page.indexOf('}', at));
    expect(block).toContain('--rec-btn-align: end;');
    expect(block).toContain('grid-template-rows: 1fr;');
    expect(page).toMatch(/\.qd-continue \{\s*display: flex;\s*flex-direction: column;/);
  });
});
