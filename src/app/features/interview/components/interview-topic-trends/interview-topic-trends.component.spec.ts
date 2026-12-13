import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import {
  InterviewAttemptHistoryEntry,
  InterviewTopicHistoryEntry,
  InterviewTopicTrendsResult
} from '@shared/models';
import { calculateTopicTrends } from '@features/interview/services/interview-topic-trends.service';
import { InterviewTopicTrendsComponent } from './interview-topic-trends.component';

function tp(
  topicId: string,
  correct: number,
  total: number
): InterviewTopicHistoryEntry {
  return {
    topicId,
    topicName: topicId,
    correct,
    total,
    percentage: Math.round((correct / total) * 100)
  };
}
function att(
  i: number,
  topics: InterviewTopicHistoryEntry[]
): InterviewAttemptHistoryEntry {
  return {
    id: `a${i}`,
    attemptNumber: i + 1,
    completedAt: `2026-07-${String(10 + i).padStart(2, '0')}T10:00:00.000Z`,
    score: 50,
    totalQuestions: 10,
    percentage: 50,
    completionReason: 'submitted',
    selectedTopicIds: topics.map((t) => t.topicId),
    topicPerformance: topics
  };
}

// Signals: 50% → 60% improving, aggregate 55% (Needs Review); Router steady/strong.
const MULTI = calculateTopicTrends([
  att(0, [tp('Signals', 5, 10), tp('Router', 8, 10)]),
  att(1, [tp('Signals', 6, 10), tp('Router', 8, 10)])
]);
const SINGLE = calculateTopicTrends([att(0, [tp('Signals', 5, 10)])]);

describe('InterviewTopicTrendsComponent', () => {
  let fixture: ComponentFixture<InterviewTopicTrendsComponent>;

  function render(trends: InterviewTopicTrendsResult | null): HTMLElement {
    fixture = TestBed.createComponent(InterviewTopicTrendsComponent);
    fixture.componentRef.setInput('trends', trends);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [InterviewTopicTrendsComponent],
      providers: [provideRouter([])]
    })
  );

  it('renders nothing when trends is null', () => {
    expect(render(null).querySelector('.topic-trends')).toBeNull();
  });

  it('41/42/43/44. shows name, latest %, SEPARATE strength + direction, counts, change', () => {
    const el = render(MULTI);
    const signals = el.querySelector('.tt-card');
    expect(signals?.querySelector('.tt-card__name')?.textContent).toContain(
      'Signals'
    );
    const badges = Array.from(signals!.querySelectorAll('.tt-badge')).map((b) =>
      b.textContent?.trim()
    );
    expect(badges).toContain('Needs Review'); // strength band (weak → "Needs Review")
    expect(badges).toContain('Improving'); // direction, separate label
    expect(signals?.textContent).toContain('appearances and');
    expect(signals?.querySelector('.tt-up')?.textContent).toContain('+');
  });

  it('45. the sparkline chart is hidden from AT to avoid a duplicate readout', () => {
    const el = render(MULTI);
    expect(el.querySelector('.tt-spark')?.getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(
      el.querySelector('.tt-spark')?.getAttribute('aria-label')
    ).toBeNull();
  });

  /**
   * CONFIRMED (manual Narrator Scan Mode report, 2026-10-19): entering a
   * card announced a full combined sentence (the former .tt-card__sr),
   * then Down Arrow read the heading, badges, and metrics a second time.
   * Fix: remove the combined sentence; each piece reads once, grouped
   * with its own label, via role="img" on the badges wrapper and
   * role="group" + a hidden-overlay span per metric row.
   */
  describe('each card reads once — no combined summary, no duplicate readout', () => {
    it('no longer renders a combined per-card summary sentence', () => {
      const el = render(MULTI);
      expect(el.querySelector('.tt-card__sr')).toBeNull();
    });

    it('strength + direction are ONE exposed phrase over the two visible badges (no "graphic")', () => {
      const el = render(MULTI);
      const badges = el.querySelector('.tt-card__badges') as HTMLElement;
      expect(badges.getAttribute('role')).toBe('group');
      expect(badges.hasAttribute('aria-label')).toBe(false);
      const items = badges.querySelectorAll(':scope > .intro-exposed-text');
      expect(items).toHaveLength(1);
      expect(items[0]!.textContent!.trim()).toBe(
        'Strength, Needs Review. Direction, Improving.'
      );
      // The two visible badges are still two real spans, hidden from AT as one unit.
      const visible = badges.querySelector(':scope > [data-intro-visible]')!;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.querySelectorAll('.tt-badge')).toHaveLength(2);
      expect(el.querySelector('.tt-card [role="img"]')).toBeNull();
    });

    it('groups each metric row with its real, dynamic value, as ONE exposed phrase', () => {
      const el = render(MULTI);
      const signalsCard = el.querySelector('.tt-card') as HTMLElement;
      const rows = signalsCard.querySelectorAll('.tt-card__metrics > div');
      expect(rows.length).toBe(4);
      rows.forEach((row) => expect(row.getAttribute('role')).toBe('group'));
      const phrase = (i: number) =>
        rows[i]
          .querySelector(':scope > .intro-exposed-text')
          ?.textContent?.trim();
      expect(phrase(0)).toBe('Latest, 60 percent');
      expect(phrase(1)).toBe('Previous, 50 percent'); // Signals: 50% -> 60%
      expect(phrase(2)).toBe('Change, up 10 points');
      expect(phrase(3)).toBe('Overall, 55 percent');
      rows.forEach((row) =>
        expect(
          row.querySelectorAll(':scope > .intro-exposed-text')
        ).toHaveLength(1)
      );
    });

    it('says "no previous attempt" rather than a number when there is none', () => {
      const el = render(SINGLE);
      const rows = el.querySelectorAll('.tt-card__metrics > div');
      expect(
        rows[1]
          .querySelector(':scope > .intro-exposed-text')
          ?.textContent?.trim()
      ).toBe('Previous, no previous attempt');
    });

    it('hides the visible metric label and value as one unit, so nothing is spoken twice', () => {
      const el = render(MULTI);
      el.querySelectorAll('.tt-card__metrics > div').forEach((row) => {
        const visible = row.querySelector(':scope > [data-intro-visible]')!;
        expect(visible.getAttribute('aria-hidden')).toBe('true');
        expect(visible.querySelector('dt')).not.toBeNull();
        expect(visible.querySelector('dd')).not.toBeNull();
      });
    });

    it('is not announced as a list: the metrics dl, the card list and its items carry role="none"', () => {
      const el = render(MULTI);
      expect(el.querySelector('.tt-card__metrics')!.getAttribute('role')).toBe(
        'none'
      );
      expect(el.querySelector('ul.tt-list')!.getAttribute('role')).toBe('none');
      el.querySelectorAll('ul.tt-list > li').forEach((li) =>
        expect(li.getAttribute('role')).toBe('none')
      );
      expect(
        el.querySelector('.tt-card [aria-posinset], .tt-card [aria-setsize]')
      ).toBeNull();
    });

    it('keeps each topic heading as a real level-3 heading, before its badges and metrics', () => {
      const el = render(MULTI);
      const card = el.querySelector('.tt-card')!;
      const heading = card.querySelector('h3.tt-card__name')!;
      expect(heading.hasAttribute('aria-hidden')).toBe(false);
      const badges = card.querySelector('.tt-card__badges')!;
      const metrics = card.querySelector('.tt-card__metrics')!;
      expect(
        heading.compareDocumentPosition(badges) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(
        badges.compareDocumentPosition(metrics) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it('does not change the visible metric text', () => {
      const el = render(MULTI);
      const rows = el.querySelectorAll('.tt-card__metrics > div');
      expect(rows[0].querySelector('dd')?.textContent?.trim()).toBe('60%');
    });

    it('introduces no new tabindex or live regions on the card', () => {
      const el = render(MULTI);
      el.querySelectorAll(
        '.tt-card [role="group"], .tt-card .intro-exposed-text'
      ).forEach((node) => {
        expect(node.getAttribute('tabindex')).toBeNull();
        expect(node.getAttribute('aria-live')).toBeNull();
      });
    });
  });

  /**
   * CONFIRMED (manual Narrator Scan Mode report, 2026-10-19): right after
   * the Topic Trends heading, Down Arrow read each of these four stats'
   * label and value as two separate stops. Two earlier candidates fixed
   * the SPEECH grouping but not the HIGHLIGHT: a `role="group"` div with
   * a hidden `<span>` child shifted the highlight left of the label
   * (centering two different-width strings independently); moving the
   * phrase to the span's aria-label fixed the position but a manual
   * retest still showed TWO rectangles — confirmed via
   * Accessibility.getFullAXTree: `role="group"` does not suppress its
   * children, so the group AND its span child were both separately
   * exposed accessible objects. Current fix: role="img" + aria-label
   * directly on `dt` (no wrapping group, no hidden span) — the same
   * collapse-to-one-leaf technique already proven for the badges wrapper
   * and the score-hero/Readiness summary blocks. The wrapping `<div>` is
   * now unexposed (role=none/ignored) and dt's own box is unchanged
   * (confirmed via live measurement: same box as the original label),
   * so the one exposed object's bounds are the label's own, not the
   * value's or the whole tile's.
   */
  describe('the compact summary reads as one combined "Label, value" phrase per stat', () => {
    const dtFor = (el: HTMLElement, i: number): HTMLElement | null =>
      el.querySelectorAll<HTMLElement>('.tt-summary dt')[i] ?? null;

    it('groups each stat with its real, dynamic count, as ONE exposed phrase in a group', () => {
      const el = render(MULTI);
      const rows = el.querySelectorAll('.tt-summary > div');
      expect(rows.length).toBe(4);
      rows.forEach((row) => {
        expect(row.getAttribute('role')).toBe('group');
        expect(
          row.querySelectorAll(':scope > .intro-exposed-text')
        ).toHaveLength(1);
      });
      const phrases = Array.from(rows).map((r) =>
        r.querySelector(':scope > .intro-exposed-text')!.textContent!.trim()
      );
      expect(phrases).toEqual([
        'Topics Tracked, 2',
        'Improving, 1',
        'Holding Steady, 1',
        'Needs Attention, 1'
      ]);
    });

    it('has no "graphic" (role="img") and no list role on the summary', () => {
      const el = render(MULTI);
      expect(el.querySelector('.tt-summary [role="img"]')).toBeNull();
      expect(el.querySelector('.tt-summary')!.getAttribute('role')).toBe(
        'none'
      );
    });

    it('hides the visible label and value as one unit; both keep their visible text', () => {
      const el = render(MULTI);
      el.querySelectorAll('.tt-summary > div').forEach((row) => {
        const visible = row.querySelector(':scope > [data-intro-visible]')!;
        expect(visible.getAttribute('aria-hidden')).toBe('true');
      });
      expect(dtFor(el, 0)?.textContent?.trim()).toBe('Topics Tracked');
      expect(el.querySelector('.tt-summary dd')?.textContent?.trim()).toBe('2');
    });

    it('does not introduce a hidden overlay span', () => {
      const el = render(MULTI);
      expect(
        el.querySelector('.tt-summary .visually-hidden-overlay')
      ).toBeNull();
    });

    it('introduces no new tabindex or live regions on the grouped stats', () => {
      const el = render(MULTI);
      el.querySelectorAll(
        '.tt-summary [role="group"], .tt-summary .intro-exposed-text'
      ).forEach((node) => {
        expect(node.getAttribute('tabindex')).toBeNull();
        expect(node.getAttribute('aria-live')).toBeNull();
      });
    });
  });

  it('reads in order: heading, four statistics, filters, then each card (heading, badges, four metrics, text, toggle)', () => {
    const el = render(MULTI);
    // what a screen reader can reach, in order: hidden subtrees skipped, one stop per exposed text
    const stops: string[] = [];
    const walk = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (text) stops.push(text);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const e = node as Element;
      if (e.getAttribute('aria-hidden') === 'true') return;
      if (e.tagName === 'BUTTON' && e.closest('.tt-filters')) {
        stops.push('[filter]');
        return;
      }
      e.childNodes.forEach(walk);
    };
    el.childNodes.forEach(walk);
    const first = stops.indexOf('Topic Trends');
    expect(first).toBe(0);
    expect(stops.slice(1, 5)).toEqual([
      'Topics Tracked, 2',
      'Improving, 1',
      'Holding Steady, 1',
      'Needs Attention, 1'
    ]);
    expect(stops.slice(5, 10).every((s) => s === '[filter]')).toBe(true);
    const card = stops.slice(10);
    expect(card.slice(1, 6)).toEqual([
      'Strength, Needs Review. Direction, Improving.',
      'Latest, 60 percent',
      'Previous, 50 percent',
      'Change, up 10 points',
      'Overall, 55 percent'
    ]);
    // no statistic's bare label or value is a stop of its own
    expect(stops).not.toContain('Latest');
    expect(stops).not.toContain('Topics Tracked');
  });

  it('46/47. expands and collapses topic history with aria-expanded', () => {
    const el = render(MULTI);
    const toggle = el.querySelector('.tt-card__toggle') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('.tt-history')).toBeNull();
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const rows = el.querySelectorAll('.tt-history__row');
    expect(rows.length).toBe(2);
    const navigate = jest
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    (el.querySelector('.tt-history__link') as HTMLButtonElement).click();
    expect(navigate.mock.calls[0][0].toString()).toContain('/interview/history/a');
  });

  it('48. filter buttons expose aria-pressed and filter the list', () => {
    const el = render(MULTI);
    const filters = el.querySelectorAll<HTMLButtonElement>('.tt-filter');
    expect(filters[0].getAttribute('aria-pressed')).toBe('true'); // All active
    // Click "Improving" (index 1) → only Signals remains.
    filters[1].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.tt-card')).toHaveLength(1);
    expect(el.querySelector('.tt-card__name')?.textContent).toContain(
      'Signals'
    );
  });

  it('49. renders the limited-data (all insufficient) state', () => {
    const el = render(SINGLE);
    expect(el.querySelector('.topic-trends__note')?.textContent).toContain(
      'repeated topics'
    );
    expect(
      el.querySelector('.tt-badge--dir-insufficient')?.textContent
    ).toContain('More data needed');
  });

  it('renders the no-topic-data state when history has no topic performance', () => {
    const el = render(calculateTopicTrends([att(0, [])]));
    expect(el.querySelector('.topic-trends__empty')?.textContent).toContain(
      'not available'
    );
  });

  it('50. does not force a fixed width (responsive: sparkline scales, table scrolls in-box)', () => {
    const el = render(MULTI);
    const svg = el.querySelector('.tt-spark') as SVGElement;
    expect(svg.getAttribute('viewBox')).toBe('0 0 120 36');
    expect(svg.getAttribute('width')).toBeNull();
  });
  // TODO #17B: Narrator read each Appearance History row as four stops (the <time> element, "100%", "1/1", the link). Each row is
  // now ONE stop: the native link stretched over the row, whose single exposed text is the row sentence.
  describe('Appearance History rows (one stop per row)', () => {
    function openFirstHistory(): HTMLElement {
      const el = render(MULTI);
      (el.querySelector('.tt-card__toggle') as HTMLButtonElement).click();
      fixture.detectChanges();
      return el;
    }
    const rowsOf = (el: HTMLElement): HTMLElement[] => [
      ...el.querySelectorAll<HTMLElement>('.tt-history__row')
    ];
    /** What assistive technology can reach inside a row: text leaves with no aria-hidden ancestor. */
    const reachable = (row: HTMLElement): HTMLElement[] =>
      [...row.querySelectorAll('*')].filter(
        (n) =>
          n.children.length === 0 &&
          (n.textContent ?? '').trim() !== '' &&
          !n.closest('[aria-hidden="true"]')
      ) as HTMLElement[];

    it('each row has exactly ONE reachable text item: the row sentence, inside the native link', () => {
      const el = openFirstHistory();
      const rows = rowsOf(el);
      expect(rows).toHaveLength(2);
      for (const row of rows) {
        const items = reachable(row);
        expect(items).toHaveLength(1);
        expect(items[0].classList.contains('intro-exposed-text')).toBe(true);
        expect(items[0].closest('button.tt-history__link')).not.toBeNull();
        expect(items[0].children.length).toBe(0);
      }
    });

    it('the sentence is date, percent, "N out of M", then "View Interview number N" ("#" is never spoken)', () => {
      const el = openFirstHistory();
      const c = fixture.componentInstance;
      const spoken = rowsOf(el).map((r) => reachable(r)[0].textContent);
      expect(spoken).toEqual([
        c.formatDate('2026-07-10T10:00:00.000Z') + ', 50 percent, 5 out of 10, View Interview number 1',
        c.formatDate('2026-07-11T10:00:00.000Z') + ', 60 percent, 6 out of 10, View Interview number 2'
      ]);
      for (const t of spoken) expect(t).not.toContain('#');
    });

    it('the group reads, in order: the caption, the column headings, then one item per row (each ONE exposed text item)', () => {
      const el = openFirstHistory();
      const group = el.querySelector('.tt-history__table') as HTMLElement;
      const items = [...group.querySelectorAll('*')].filter(
        (n) =>
          n.children.length === 0 &&
          (n.textContent ?? '').trim() !== '' &&
          !n.closest('[aria-hidden="true"]')
      ) as HTMLElement[];
      expect(items.every((i) => i.classList.contains('intro-exposed-text'))).toBe(true);
      expect(items.map((i) => i.textContent)).toEqual([
        'Signals appearance history',
        'Date, Score, Correct, Interview',
        ...rowsOf(el).map((r) => reachable(r)[0].textContent)
      ]);
      expect(items).toHaveLength(2 + rowsOf(el).length);
    });

    it('is a native BUTTON that keeps the route (a link after a link got only a text-sized Narrator rectangle), one tab stop per row, no <time> element', () => {
      const el = openFirstHistory();
      const links = [...el.querySelectorAll<HTMLButtonElement>('.tt-history__link')];
      expect(links).toHaveLength(2);
      expect(links.map((a) => a.tagName)).toEqual(['BUTTON', 'BUTTON']);
      expect(links.map((a) => a.getAttribute('type'))).toEqual(['button', 'button']);
      // a plain button: role=link made rows 2 and 3 lose their full Narrator rectangle (TODO #17B)
      for (const a of links) expect(a.hasAttribute('role')).toBe(false);
      expect(el.querySelector('.tt-history a')).toBeNull();
      const navigate = jest
        .spyOn(TestBed.inject(Router), 'navigateByUrl')
        .mockResolvedValue(true);
      links[0].click();
      links[1].click();
      expect(navigate.mock.calls.map((c) => c[0].toString())).toEqual([
        '/interview/history/a0',
        '/interview/history/a1'
      ]);
      for (const a of links) {
        expect(a.tabIndex).toBe(0); // one natural tab stop per row (RouterLink adds tabindex=0 to a non-anchor host)
        expect(a.hasAttribute('aria-label')).toBe(false); // its name is its one exposed text
      }
      expect(el.querySelector('.tt-history time')).toBeNull();
    });

    it('is laid out as a table by CSS only: no <table>, row or cell element, ONE unnamed group, visible headings and caption kept for sighted users', () => {
      const el = openFirstHistory();
      // TODO #17B: a real <table> keeps each data row as an exposed row element, which Narrator announced as a stop of its own.
      expect(el.querySelector('.tt-history table, .tt-history tr, .tt-history td, .tt-history th')).toBeNull();
      expect(el.querySelector('.tt-history [role="table"], .tt-history [role="row"], .tt-history [role="cell"]')).toBeNull();
      const group = el.querySelector('.tt-history__table') as HTMLElement;
      expect(group.getAttribute('role')).toBe('group');
      // unnamed, like the Interview History card groups: a NAMED group left the first row's Narrator rectangle partial
      expect(group.hasAttribute('aria-label')).toBe(false);
      expect(group.hasAttribute('aria-labelledby')).toBe(false);
      // the caption and the column headings keep their visible text for sighted users; each is hidden from AT behind ONE exposed item
      const caption = group.querySelector('.tt-history__caption') as HTMLElement;
      expect(caption.querySelector('[data-intro-visible]')?.getAttribute('aria-hidden')).toBe('true');
      expect(caption.querySelector('[data-intro-visible]')?.textContent).toContain('Signals appearance history');
      const head = group.querySelector('.tt-history__row-head') as HTMLElement;
      expect([...head.querySelectorAll(':scope > .tt-history__cell')].map((c) => (c.textContent ?? '').trim())).toEqual(['Date', 'Score', 'Correct', 'Interview']);
      for (const c of head.querySelectorAll(':scope > .tt-history__cell')) expect(c.getAttribute('aria-hidden')).toBe('true');
      for (const row of rowsOf(el)) {
        const cells = row.querySelectorAll(':scope > .tt-history__cell');
        expect(cells).toHaveLength(4);
        expect(cells[3].querySelector('button.tt-history__link')).not.toBeNull();
        // the three data cells are hidden together (an emptied cell would be exposed as its own object stop)
        for (const i of [0, 1, 2]) expect(cells[i].getAttribute('aria-hidden')).toBe('true');
      }
    });

    it('shows the same visible text as before ("View Interview #N" in the last cell, percent and "c/t")', () => {
      const el = openFirstHistory();
      const visible = rowsOf(el).map((r) =>
        [...r.querySelectorAll(':scope > .tt-history__cell')].map((td) => {
          const copy = td.cloneNode(true) as HTMLElement;
          copy.querySelectorAll('button').forEach((x) => x.remove());
          return (copy.textContent ?? '').trim();
        })
      );
      expect(visible[0].slice(1)).toEqual(['50%', '5/10', 'View Interview #1']);
      expect(visible[1].slice(1)).toEqual(['60%', '6/10', 'View Interview #2']);
    });

    it('the stylesheet stretches the link over its row and keeps it transparent', () => {
      const sheet = readFileSync(
        join(__dirname, 'interview-topic-trends.component.scss'),
        'utf8'
      );
      const rowAt = sheet.indexOf('&__row {');
      expect(rowAt).toBeGreaterThan(-1);
      expect(sheet.slice(rowAt, sheet.indexOf('}', rowAt))).toContain('position: relative;');
      const open = sheet.indexOf('&__link {');
      const block = sheet.slice(open, sheet.indexOf('&:focus-visible', open));
      expect(block).toContain('position: absolute;');
      expect(block).toContain('inset: 0;');
      expect(block).toContain('color: transparent;');
    });
  });
});

describe('InterviewTopicTrendsComponent — asPage', () => {
  function mount(asPage: boolean): HTMLElement {
    TestBed.configureTestingModule({
      imports: [InterviewTopicTrendsComponent],
      providers: [provideRouter([])]
    });
    const f = TestBed.createComponent(InterviewTopicTrendsComponent);
    f.componentRef.setInput('trends', MULTI);
    f.componentRef.setInput('asPage', asPage);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('renders the heading as the page h1 with no named region when asPage', () => {
    const el = mount(true);
    expect(el.querySelector('h1#topic-trends-heading')).not.toBeNull();
    expect(el.querySelector('h2#topic-trends-heading')).toBeNull();
    expect(el.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(
      false
    );
    // no skipped level: the topic names sit one level below the page h1
    expect(el.querySelector('.tt-card__name')!.tagName).toBe('H2');
  });

  it('keeps the h2 and the named region when embedded', () => {
    const el = mount(false);
    expect(el.querySelector('.tt-card__name')!.tagName).toBe('H3');
    expect(el.querySelector('h2#topic-trends-heading')).not.toBeNull();
    expect(el.querySelector('section')!.getAttribute('aria-labelledby')).toBe(
      'topic-trends-heading'
    );
  });

});
