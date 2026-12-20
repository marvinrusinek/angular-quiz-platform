import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Only the page (<html>, the viewport) may scroll vertically. `overflow-x: hidden` on <body> makes its overflow-y compute to `auto`, which
 * turned <body> into a SECOND vertical scroll container: while a question transition's scale-bounce overflowed its bottom, <body> briefly
 * showed its own scrollbar next to the page's (about one second, on every Next / Previous). jsdom does not compute global styles, so the
 * contract is pinned in the stylesheet source.
 */
describe('global styles: <body> is never a scroll container', () => {
  const css = readFileSync(
    join(process.cwd(), 'src/styles.scss'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const bodyRules = [...css.matchAll(/(^|\n)body\s*\{([^}]*)\}/g)].map(
    (m) => m[2]
  );

  it('clips <body> with overflow: clip, which never creates a scroll container (no second vertical scrollbar)', () => {
    expect(bodyRules.some((rule) => /overflow:\s*clip;/.test(rule))).toBe(true);
  });

  it('keeps <html> as the viewport scroller with horizontal overflow hidden (no horizontal page scroll)', () => {
    const shared = /(^|\n)html,\s*body\s*\{([^}]*)\}/.exec(css);
    expect(shared).not.toBeNull();
    expect(shared![2]).toMatch(/overflow-x:\s*hidden;/);
  });

  it('never gives <body> an auto / scroll overflow-y anywhere in the global stylesheet', () => {
    for (const rule of bodyRules)
      expect(rule).not.toMatch(/overflow(-y)?:\s*(auto|scroll)/);
  });

  it('leaves the question-transition animation untouched (the scale-bounce is intended)', () => {
    const animations = readFileSync(
      join(process.cwd(), 'src/app/features/topic-quiz/animations/animations.ts'),
      'utf8'
    );
    expect(animations).toContain(
      "style({ transform: 'scale(1.35)', offset: 0.55 })"
    );
  });
});
