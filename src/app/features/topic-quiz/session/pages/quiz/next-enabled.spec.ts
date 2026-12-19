import { isNextEnabled } from './next-enabled';

describe('isNextEnabled (TODO #81)', () => {
  it('an expired question is open whatever the reactive Next state says (unanswered multiple answer after a refresh)', () => {
    expect(isNextEnabled(false, false, 'expired')).toBe(true);
    expect(isNextEnabled(true, false, 'expired')).toBe(true);
  });
  it('the existing rule is unchanged for every other phase: the click-time state decides', () => {
    for (const phase of ['idle', 'checking', 'incomplete', 'resolved', 'error', null, undefined] as const) {
      expect(isNextEnabled(true, false, phase)).toBe(true);
      expect(isNextEnabled(false, false, phase)).toBe(false);
    }
  });
  it('a verdict that blocks progression always wins (a disabled button never opens)', () => {
    expect(isNextEnabled(true, true, 'incomplete')).toBe(false);
    expect(isNextEnabled(false, true, 'expired')).toBe(false);
  });
});
