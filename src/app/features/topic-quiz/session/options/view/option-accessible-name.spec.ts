import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { TestBed } from '@angular/core/testing';

import { Option } from '@shared/models';

import { OptionService } from './option.service';

/**
 * A symbol-only answer (":", ";", "!", "&") was announced as just its number, because a screen reader's punctuation setting may skip a
 * bare symbol. The accessible NAME of the control spells such text out; nothing else changes: the visible text, the stored text, the
 * checked value and every ordinary option are untouched, and correct and incorrect options are named by the same rule.
 */
describe('OptionService accessible name (symbol-only answers)', () => {
  let service: OptionService;
  const option = (text: string, extra: Partial<Option> = {}): Option =>
    ({ optionId: 1, text, ...extra }) as Option;

  beforeEach(() => {
    service = TestBed.inject(OptionService);
  });

  it('spells out the four TypeScript Q1 options', () => {
    expect(service.getOptionAccessibleName(option(':'), 0)).toBe('1. colon');
    expect(service.getOptionAccessibleName(option(';'), 1)).toBe('2. semicolon');
    expect(service.getOptionAccessibleName(option('!'), 2)).toBe('3. exclamation mark');
    expect(service.getOptionAccessibleName(option('&'), 3)).toBe('4. ampersand');
  });

  it('spells out common programming operators', () => {
    expect(service.getOptionAccessibleName(option('=>'), 0)).toBe('1. arrow');
    expect(service.getOptionAccessibleName(option('==='), 1)).toBe('2. strict equals');
    expect(service.getOptionAccessibleName(option('&&'), 2)).toBe('3. double ampersand');
    expect(service.getOptionAccessibleName(option('?.'), 3)).toBe('4. optional chaining');
  });

  it('keeps the ordinary name for text with letters or digits', () => {
    for (const text of ['string', 'a: b', 'x => y', '42', 'GET retrieves data and should not change server state.']) {
      expect(service.getOptionAccessibleName(option(text), 0)).toBe(
        service.getOptionDisplayText(option(text), 0)
      );
    }
  });

  it('keeps a safe literal fallback for a symbol it cannot name', () => {
    expect(service.getOptionAccessibleName(option('✓'), 0)).toBe('1. ✓');
    expect(service.getOptionAccessibleName(option(''), 0)).toBe('1. ');
  });

  it('names correct and incorrect options by the same rule (nothing about the answer is revealed)', () => {
    const correct = option(':', { correct: true });
    const wrong = option(';', { correct: false });
    expect(service.getOptionAccessibleName(correct, 0)).toBe('1. colon');
    expect(service.getOptionAccessibleName(wrong, 0)).toBe('1. semicolon');
    expect(service.getOptionAccessibleName(option(':', { correct: false }), 0)).toBe(
      service.getOptionAccessibleName(correct, 0)
    );
  });

  it('never changes the visible display text, the option object or its value', () => {
    const o = option(':');
    const before = JSON.stringify(o);
    service.getOptionAccessibleName(o, 0);
    expect(JSON.stringify(o)).toBe(before);
    expect(service.getOptionDisplayText(o, 0)).toBe('1. :');
  });
});

describe('option item template (pinned in the source)', () => {
  const html = readFileSync(
    join(
      process.cwd(),
      'src/app/features/topic-quiz/session/components/question/answer/shared-option-component/option-item/option-item.component.html'
    ),
    'utf8'
  );

  it('the radio and the checkbox are named with the accessible name, and the visible text is still the display text', () => {
    expect(html.match(/\[aria-label\]="getOptionAccessibleName\(\)"/g)).toHaveLength(2);
    expect(html).not.toContain('[aria-label]="getOptionDisplayText()"');
    expect(html).toContain('<span class="option-text">{{ getOptionDisplayText() }}</span>');
  });
});
