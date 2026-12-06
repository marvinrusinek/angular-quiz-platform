import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The Performance by Topic headings on narrow screens. Layout cannot be measured in jsdom (e2e/interview-report-mobile.spec.ts
 * measures the rendered headings at 320/360/390/412px); this pins the rules that spec depends on, so they cannot be dropped or
 * widened by accident.
 */
describe('Interview Report: Performance by Topic, narrow-screen headings (stylesheet)', () => {
  const scss = readFileSync(
    join(process.cwd(), 'src/app/features/interview/pages/interview-report/interview-report.component.scss'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const html = readFileSync(
    join(process.cwd(), 'src/app/features/interview/pages/interview-report/interview-report.component.html'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const narrow = /@media \(max-width: 700px\) \{([\s\S]*?)\n\}\n/.exec(scss)?.[1] ?? '';

  it('rotates the five numeric headings below 700px, keeping their full words, bottom-aligned and centred over the numbers', () => {
    expect(narrow).toMatch(/\.rp-topics__head \{\s*align-items: end;/);
    expect(narrow).toMatch(
      /\.rp-topics__head > span:not\(:first-child\) \{[^}]*justify-self: center;[^}]*writing-mode: vertical-rl;[^}]*transform: rotate\(180deg\);[^}]*white-space: nowrap;/
    );
  });

  it('leaves "Topic" (the first heading) horizontal and does not touch the desktop grid', () => {
    expect((narrow.match(/writing-mode/g) ?? []).length).toBe(1); // one rule rotates, and it excludes the first heading
    expect(scss).toContain('grid-template-columns: minmax(0, 2.4fr) repeat(5, minmax(0, 1fr));');
    expect(narrow).not.toContain('grid-template-columns');
  });

  it('keeps the headings visual-only (aria-hidden), so nothing changes for Narrator', () => {
    const head = /<div class="rp-topics__head" aria-hidden="true">[\s\S]*?<\/div>/.exec(html)?.[0] ?? '';
    expect(head).toContain('Topic');
    expect(head).toContain('Percentage');
    expect(head).not.toMatch(/role=|tabindex|aria-label/);
  });
});
