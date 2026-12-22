import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Topic Trends, appearance-history table on phones. jsdom has no layout, so this pins the stylesheet; the measured proof (live probe at 320, 360,
 * 375, 390 and 412px, light and dark: the table fits its box at every width) is in the commit message. What it protects: "View Interview #N" must be
 * able to wrap on phones (its nowrap width set a 313px minimum that scrolled and clipped the table below 390px), the phone cells stay tighter,
 * and the desktop table is untouched.
 */
const scss = readFileSync(join(__dirname, 'interview-topic-trends.component.scss'), 'utf8').replace(/\r\n/g, '\n');

/** The text of the first `@media (<query>) { ... }` block, found by brace matching. */
function mediaBlock(query: string): string {
  const start = scss.indexOf(`@media (${query}) {`);
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = scss.indexOf('{', start); i < scss.length; i++) {
    if (scss[i] === '{') depth++;
    else if (scss[i] === '}' && --depth === 0) return scss.slice(start, i + 1);
  }
  throw new Error('unbalanced media block');
}

describe('Topic Trends history table on phones', () => {
  const phone = mediaBlock('max-width: 600px');
  const narrow = mediaBlock('max-width: 340px');

  it('lets "View Interview #N" wrap on phones', () => {
    expect(phone).toMatch(/\.tt-history__link-text\s*\{\s*white-space:\s*normal;/);
  });

  it('tightens the cells to 4px on phones and 3px on the narrowest (320px), and drops the heading letter-spacing without shrinking the heading font', () => {
    expect(phone).toMatch(/\.tt-history__cell\s*\{\s*padding-left:\s*4px;\s*padding-right:\s*4px;/);
    expect(narrow).toMatch(/\.tt-history__cell\s*\{\s*padding-left:\s*3px;\s*padding-right:\s*3px;/);
    expect(phone).toMatch(/\.tt-history__cell--head\s*\{\s*letter-spacing:\s*0;\s*\}/);
    expect(phone).not.toMatch(/font-size/); // the heading font size is deliberately unchanged
  });

  it('leaves the desktop table as it was: the link text stays nowrap and the cells keep 6px 8px', () => {
    expect(scss).toMatch(/&__link-text\s*\{[^}]*white-space:\s*nowrap;/);
    expect(scss).toMatch(/&__cell\s*\{[^}]*padding:\s*6px 8px;/);
  });

  it('keeps the table scrolling inside its own box, and never the page', () => {
    expect(scss).toMatch(/\.tt-history\s*\{\s*margin-top:\s*12px;\s*overflow-x:\s*auto;/);
    expect(phone).toMatch(/\.tt-history\s*\{\s*contain:\s*inline-size;/);
  });
});
