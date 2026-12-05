import { readFileSync } from 'fs';
import { join } from 'path';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PracticeOptionsComponent } from './practice-options.component';
import type { Option } from '@shared/models';

/**
 * Narrator: each option is ONE reading stop. A <label> wrapping an <input> names the input from its text, but the visible text stays
 * exposed as a second, separate node, so every option was announced twice (radio AND checkbox). The input now carries an explicit
 * aria-label and the visible text / status are aria-hidden, the same fix verified for the Interview options.
 */
const OPTIONS: Option[] = [
  { optionId: 1, text: 'Wrong' },
  { optionId: 2, text: 'Right' },
  { optionId: 3, text: 'Also right' }
] as Option[];

type Inputs = Partial<{
  options: Option[];
  selectedIds: number[];
  resolved: boolean;
  multiSelect: boolean;
  revealedCorrectTexts: string[];
  knownIncorrectTexts: string[];
}>;

function mount(
  inputs: Inputs = {}
): ComponentFixture<PracticeOptionsComponent> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [PracticeOptionsComponent] });
  const fixture = TestBed.createComponent(PracticeOptionsComponent);
  const all: Inputs = { options: OPTIONS, ...inputs };
  for (const [k, v] of Object.entries(all)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return fixture;
}

const rows = (f: ComponentFixture<PracticeOptionsComponent>): HTMLElement[] =>
  Array.from(
    (f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
      'li > label.io-option'
    )
  );
const inputOf = (row: HTMLElement): HTMLInputElement =>
  row.querySelector('input') as HTMLInputElement;

/** Everything inside an option row except the control itself: none of it may be exposed (it is all aria-hidden). */
function exposedSiblings(row: HTMLElement): Element[] {
  return Array.from(row.querySelectorAll('*')).filter(
    (el) => el !== inputOf(row) && el.closest('[aria-hidden="true"]') === null
  );
}

describe.each([
  { kind: 'single-answer (radio)', multiSelect: false, type: 'radio' },
  { kind: 'multiple-answer (checkbox)', multiSelect: true, type: 'checkbox' }
])(
  'PracticeOptionsComponent — $kind: each option is announced ONCE',
  ({ multiSelect, type }) => {
    it('keeps the NATIVE control (no role override, no tabindex), named explicitly by the option text', () => {
      const f = mount({ multiSelect });
      const r = rows(f);
      expect(r).toHaveLength(3);
      r.forEach((row, i) => {
        const input = inputOf(row);
        expect(input.type).toBe(type);
        expect(input.getAttribute('aria-label')).toBe(OPTIONS[i].text);
        expect(input.hasAttribute('role')).toBe(false);
        expect(input.hasAttribute('tabindex')).toBe(false);
        expect(input.hasAttribute('aria-labelledby')).toBe(false);
      });
    });

    it('hides the visible option text from assistive technology, so nothing else in the row is exposed (no second reading stop)', () => {
      const f = mount({ multiSelect });
      for (const row of rows(f)) {
        expect(row.querySelector('.io-text')!.getAttribute('aria-hidden')).toBe(
          'true'
        );
        expect(exposedSiblings(row)).toEqual([]);
      }
    });

    it('keeps the visible text exactly as it was', () => {
      const f = mount({ multiSelect });
      expect(
        rows(f).map((row) => row.querySelector('.io-text')!.textContent!.trim())
      ).toEqual(['Wrong', 'Right', 'Also right']);
    });

    it('reflects the checked state of the native control', () => {
      const f = mount({ multiSelect, selectedIds: multiSelect ? [1, 3] : [2] });
      expect(rows(f).map((row) => inputOf(row).checked)).toEqual(
        multiSelect ? [true, false, true] : [false, true, false]
      );
    });

    it('still selects through the native control (the keyboard Space / click path): emits the right selection', () => {
      const f = mount({ multiSelect });
      const emitted: number[][] = [];
      f.componentInstance.selectionChange.subscribe((v) => emitted.push(v));
      inputOf(rows(f)[1]).click();
      expect(emitted).toEqual([[2]]);
    });

    it('is locked once resolved: the controls are disabled and nothing is emitted', () => {
      const f = mount({ multiSelect, resolved: true });
      const emitted: number[][] = [];
      f.componentInstance.selectionChange.subscribe((v) => emitted.push(v));
      for (const row of rows(f)) expect(inputOf(row).disabled).toBe(true);
      inputOf(rows(f)[0]).click();
      expect(emitted).toEqual([]);
    });

    it('shares ONE answer group name and keeps the group label', () => {
      const f = mount({ multiSelect });
      const group = (f.nativeElement as HTMLElement).querySelector(
        'ul.io-list'
      ) as HTMLElement;
      expect(group.getAttribute('role')).toBe('group');
      expect(group.getAttribute('aria-label')).toBe('Answer options');
      expect(new Set(rows(f).map((row) => inputOf(row).name)).size).toBe(1);
    });
  }
);

describe('PracticeOptionsComponent — multiple-answer specifics', () => {
  it('shows the "Select all that apply." hint, and a second click on the same option deselects it', () => {
    const f = mount({ multiSelect: true, selectedIds: [1, 3] });
    expect(
      (f.nativeElement as HTMLElement)
        .querySelector('.io-hint')!
        .textContent!.trim()
    ).toBe('Select all that apply.');
    const emitted: number[][] = [];
    f.componentInstance.selectionChange.subscribe((v) => emitted.push(v));
    inputOf(rows(f)[0]).click(); // 1 is selected: deselect it
    expect(emitted).toEqual([[3]]);
  });
});

describe('PracticeOptionsComponent — answer feedback is part of the option, not a second stop', () => {
  it('folds the status into the input name ("Right, Correct answer") and hides the visible status, which stays on screen', () => {
    const f = mount({
      resolved: true,
      revealedCorrectTexts: ['Right'],
      selectedIds: [2]
    });
    const row = rows(f)[1];
    expect(inputOf(row).getAttribute('aria-label')).toBe(
      'Right, Correct answer'
    );
    const status = row.querySelector('.po-status') as HTMLElement;
    expect(status.getAttribute('aria-hidden')).toBe('true');
    expect(status.textContent!.trim()).toBe('Correct answer');
    expect(exposedSiblings(row)).toEqual([]);
  });

  it('names a wrong pick with its status immediately ("Wrong, Your answer — incorrect"); other options stay plain', () => {
    const f = mount({ selectedIds: [1], knownIncorrectTexts: ['Wrong'] });
    const r = rows(f);
    expect(inputOf(r[0]).getAttribute('aria-label')).toBe(
      'Wrong, Your answer — incorrect'
    );
    expect(inputOf(r[1]).getAttribute('aria-label')).toBe('Right');
    expect(r[0].querySelector('.po-status')!.getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(r[1].querySelector('.po-status')).toBeNull();
  });

  it('keeps the correct / incorrect styling classes', () => {
    const f = mount({
      resolved: true,
      revealedCorrectTexts: ['Right'],
      selectedIds: [1],
      knownIncorrectTexts: ['Wrong']
    });
    const r = rows(f);
    expect(r[0].classList.contains('po-incorrect')).toBe(true);
    expect(r[1].classList.contains('po-correct')).toBe(true);
  });
});

describe('PracticeOptionsComponent — styled exactly like the Interview Mode options', () => {
  // jsdom does not compile SCSS, so the contract is pinned in the stylesheet source itself.
  const practice = readFileSync(
    join(__dirname, 'practice-options.component.scss'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const interview = readFileSync(
    join(
      process.cwd(),
      'src',
      'app',
      'features',
      'interview',
      'components',
      'interview-options',
      'interview-options.component.scss'
    ),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const optionList = readFileSync(
    join(process.cwd(), 'src', 'app', 'shared', 'styles', '_option-list.scss'),
    'utf8'
  ).replace(/\r\n/g, '\n');

  it('uses the shared option-list partial itself (so radio / checkbox, container, hover, selected, focus ring and dark mode cannot drift)', () => {
    expect(practice).toContain("@use '../../../../shared/styles/option-list';");
    // the partial really defines those pieces
    for (const rule of [
      '.io-option {',
      '.io-option:has(input:focus-visible)',
      '.io-input {',
      '.io-text {',
      '.io-option.io-selected {',
      "[data-theme='dark']"
    ]) {
      expect(optionList).toContain(rule);
    }
  });

  it('Interview Mode uses the very same partial and carries no option rules of its own (so neither look can drift from the other)', () => {
    expect(interview).toContain(
      "@use '../../../../shared/styles/option-list';"
    );
    expect(interview).not.toMatch(/\.io-(option|input|text)\s*\{/);
    expect(practice).not.toContain('interview-options.component'); // the old cross-feature stylesheet dependency is gone
  });

  it('does NOT carry its own copy of the shared option rules (no duplicate container, input or text rule, and no :focus-within ring)', () => {
    expect(practice).not.toMatch(/^\.io-option\s*\{/m);
    expect(practice).not.toMatch(/^\.io-input\s*\{/m);
    expect(practice).not.toMatch(/^\.io-text\s*\{/m);
    expect(practice).not.toContain('focus-within'); // that ring showed on mouse clicks too, and (global styles) leaked into Interview Mode
  });

  it('keeps the practice-only feedback: correct / incorrect colours, status text and the read-only cursor', () => {
    const flat = practice.replace(/\s+/g, ' ');
    expect(flat).toContain(
      '.po-correct { border-color: #2e9e5b; background: rgba(46, 158, 91, 0.12); }'
    );
    expect(flat).toContain(
      '.po-incorrect { border-color: #d64545; background: rgba(214, 69, 69, 0.12); }'
    );
    expect(flat).toContain('.po-correct .po-status { color: #2e7d4f; }');
    expect(flat).toContain('.po-incorrect .po-status { color: #b03636; }');
    expect(flat).toContain(
      '.io-option:has(.io-input:disabled) { cursor: default; }'
    );
  });

  it('on phones only a row that SHOWS a status wraps; every other row stays one line like the Interview options', () => {
    const flat = practice.replace(/\s+/g, ' ');
    expect(flat).toContain('.io-option:has(.po-status) { flex-wrap: wrap;');
    expect(flat).not.toMatch(/\.io-option\s*\{\s*flex-wrap:\s*wrap;\s*\}/);
  });
});
