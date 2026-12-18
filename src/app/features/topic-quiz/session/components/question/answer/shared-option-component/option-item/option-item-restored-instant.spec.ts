import { OptionItemComponent } from './option-item.component';
import { readFileSync } from 'fs';
import { join } from 'path';

/** TODO #76 follow-up: options repainted by the post-refresh restore appear at once (no 0.2s fade), so restored picks do not turn red one after another. */
describe('OptionItemComponent restored-instant (TODO #76 follow-up)', () => {
  const make = (restored: string | undefined, clicked: boolean) => {
    const c = Object.create(OptionItemComponent.prototype) as any;
    c.binding = () => ({ option: { _restoredFromVerdict: restored } });
    c._userHasClicked = clicked;
    return c;
  };

  it.each([
    ['incorrect', false, true],
    ['correct', false, true],
    ['open', false, true],
    [undefined, false, false], // an ordinary option keeps its transition
    ['incorrect', true, false] // once the player clicks again the normal transition is back
  ])('restored=%s clicked=%s -> instant=%s', (restored, clicked, expected) => {
    expect(make(restored as string | undefined, clicked).isRestoredFromVerdict()).toBe(expected);
  });

  const dir = join(__dirname);
  it('both option rows (single and multiple) carry the class, and the style removes the transition', () => {
    const html = readFileSync(join(dir, 'option-item.component.html'), 'utf8');
    expect(html.match(/\[class\.restored-instant\]="isRestoredFromVerdict\(\)"/g)).toHaveLength(2);
    const scss = readFileSync(join(dir, 'option-item.component.scss'), 'utf8');
    expect(scss).toMatch(/\.option-row\.restored-instant\s*\{\s*transition:\s*none\s*!important;/);
  });
});
