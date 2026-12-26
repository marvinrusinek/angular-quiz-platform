import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Previous / Restart / Next / Show Results follow the verified Interview paginator buttons: native buttons named by their
 * aria-label, decorative icons hidden (no ligature text such as "navigate_before" in the accessibility tree), and no tooltip
 * text that differs from the label (Material turns a differing tooltip into an aria-describedby description, so Narrator read
 * the name twice). A solid :focus-visible outline gives the keyboard focus a rounded ring.
 */
describe('Quiz navigation buttons (Narrator)', () => {
  const html = readFileSync(join(__dirname, 'quiz.component.html'), 'utf8');
  const scss = readFileSync(join(__dirname, 'quiz.component.scss'), 'utf8');

  const button = (label: string): string => {
    const at = html.indexOf(`aria-label="${label}"`);
    expect(at).toBeGreaterThan(-1);
    const start = html.lastIndexOf('<button', at);
    return html.slice(start, html.indexOf('</button>', at));
  };

  it.each(['Previous Question', 'Restart Quiz', 'Next Question', 'Show Results'])(
    '%s: decorative icon is hidden from assistive technology',
    (label) => {
      expect(button(label)).toMatch(/<i class="material-icons" aria-hidden="true">/);
    }
  );

  it.each(['Previous Question', 'Restart Quiz', 'Next Question'])(
    '%s: the tooltip text equals the accessible name (no duplicate description)',
    (label) => {
      expect(button(label)).toContain(`matTooltip="${label}"`);
    }
  );

  it('keeps Next disabled through the existing binding', () => {
    expect(button('Next Question')).toContain('[disabled]="!nextButtonEnabled()"');
  });

  it('gives both button styles a solid :focus-visible outline', () => {
    expect(scss.match(/&:focus-visible \{\s*outline: 2px solid/g)?.length).toBe(2);
  });
});
