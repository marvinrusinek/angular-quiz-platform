import { computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  InterviewCertificateProgress,
  InterviewCertificateRecord,
  InterviewReadiness,
  InterviewReadinessBand
} from '@shared/models';
import type { VerifiedCertificate } from '@shared/models/certificate-claim.model';
import { InterviewCertificateService } from '@features/certificates/services/interview-certificate.service';
import { CertificateClaimService } from '@features/certificates/services/certificate-claim.service';
import { InterviewReadinessService } from '@features/interview/services/interview-readiness.service';
import { InterviewHistoryService } from '@features/interview/services/interview-history.service';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';
import { InterviewCertificateComponent } from './interview-certificate.component';

const recordSig = signal<InterviewCertificateRecord | null>(null);
const readinessSig = signal<InterviewReadiness | null>({
  band: 'interview-ready'
} as InterviewReadiness);
const trendsSig = signal<{ best: number | null }>({ best: 95 });
const historySig = signal<Array<{ sessionId?: string }>>([]);
const setRecipientName = jest.fn();
const ensureQualificationStarted = jest.fn();

function progress(
  over: Partial<InterviewCertificateProgress> = {}
): InterviewCertificateProgress {
  return {
    angularExplorerEarned: false,
    qualifyingInterviewsCompleted: 0,
    requiredInterviews: 5,
    interviewsRemaining: 5,
    isEligible: false,
    isUnlocked: false,
    interviewMasterEarned: false,
    ...over
  };
}
const progressSig = signal<InterviewCertificateProgress>(progress());

function band(b: InterviewReadinessBand | null): void {
  readinessSig.set(b === null ? null : ({ band: b } as InterviewReadiness));
}

const persistFailedSig = signal(false);

const serviceStub = {
  record: recordSig,
  unlocked: computed(() => recordSig()?.unlocked === true),
  persistenceFailed: persistFailedSig,
  progress: progressSig,
  setRecipientName,
  ensureQualificationStarted
} as unknown as InterviewCertificateService;

const verifiedCertSig = signal<VerifiedCertificate | undefined>(undefined);
const claimStatusSig = signal<'none' | 'pending' | 'verified'>('none');
const refresh = jest.fn(() => Promise.resolve());
const claimStub = {
  certificate: verifiedCertSig,
  status: claimStatusSig,
  refresh
} as unknown as CertificateClaimService;

function issued(
  over: Partial<InterviewCertificateRecord> = {}
): InterviewCertificateRecord {
  return {
    version: 1,
    unlocked: true,
    unlockedAt: '2026-07-24T15:00:00.000Z',
    certificateId: 'AQ-2026-000128',
    ...over
  };
}

function verified(
  over: Partial<VerifiedCertificate> = {}
): VerifiedCertificate {
  return {
    certificateId: 'AQ-2026-000200-K',
    recipientName: 'Ada Lovelace',
    issuedAt: '2026-08-01T00:00:00.000Z',
    ...over
  };
}

function render(): ComponentFixture<InterviewCertificateComponent> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [InterviewCertificateComponent],
    providers: [
      provideRouter([]),
      { provide: InterviewCertificateService, useValue: serviceStub },
      { provide: CertificateClaimService, useValue: claimStub },
      {
        provide: InterviewReadinessService,
        useValue: { readiness: readinessSig }
      },
      {
        provide: InterviewHistoryService,
        useValue: { trends: trendsSig, history: historySig }
      }
    ]
  });
  const fixture = TestBed.createComponent(InterviewCertificateComponent);
  fixture.detectChanges();
  return fixture;
}

describe('InterviewCertificateComponent', () => {
  beforeEach(() => {
    recordSig.set(null);
    verifiedCertSig.set(undefined);
    claimStatusSig.set('none');
    progressSig.set(progress());
    band('interview-ready');
    trendsSig.set({ best: 95 });
    setRecipientName.mockClear();
    refresh.mockClear();
    historySig.set([]);
    sessionStorage.clear();
  });

  describe('the award statement is ONE Narrator reading stop', () => {
    const SENTENCE =
      'for completing every Angular achievement, mastering the quizzes, and demonstrating strong performance under interview conditions — earning recognition as an Angular Interview Master.';
    const statement = () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      return el.querySelector('.ic-cert__statement') as HTMLElement;
    };

    it('exposes the whole sentence as ONE text node (the bold phrase is not a separate element in the accessibility tree)', () => {
      const p = statement();
      const exposed = p.querySelector('.intro-exposed-text') as HTMLElement;
      expect(exposed).not.toBeNull();
      expect(exposed.childNodes.length).toBe(1);
      expect(exposed.childNodes[0].nodeType).toBe(Node.TEXT_NODE);
      expect(exposed.textContent).toBe(SENTENCE);
      expect(exposed.querySelector('strong')).toBeNull();
    });

    it('keeps the visible sentence and its bold phrase, hidden from assistive technology so it is not read twice', () => {
      const p = statement();
      const visible = p.querySelector('[data-intro-visible]') as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.querySelector('strong')?.textContent).toBe(
        'Angular Interview Master'
      );
      expect(
        (visible.textContent ?? '')
          .split(' ')
          .filter((w) => w.trim() !== '')
          .map((w) => w.trim())
          .join(' ')
      ).toBe(SENTENCE);
    });

    it('adds no role, no tab stop and no accessible name (a plain paragraph with one exposed text node)', () => {
      const p = statement();
      expect(p.tagName).toBe('P');
      expect(p.hasAttribute('role')).toBe(false);
      expect(p.hasAttribute('aria-label')).toBe(false);
      expect(p.querySelectorAll('[tabindex]').length).toBe(0);
    });

    it('is the same for a verified certificate', () => {
      verifiedCertSig.set(verified());
      claimStatusSig.set('verified');
      const el = render().nativeElement as HTMLElement;
      const exposed = el.querySelector(
        '.ic-cert__statement .intro-exposed-text'
      ) as HTMLElement;
      expect(exposed.textContent).toBe(SENTENCE);
    });
  });

  describe('Date Issued, Issuing Authority and Certificate ID are three separate Narrator reading stops', () => {
    // one line per visible row inside each exposed text node
    const NL = String.fromCharCode(10);
    const exposed = (el: HTMLElement, group: string) =>
      el.querySelector(group + ' .intro-exposed-text') as HTMLElement | null;
    const stops = (el: HTMLElement) =>
      Array.from(
        el.querySelectorAll(
          '.ic-fact .intro-exposed-text, .ic-cert__foot .intro-exposed-text'
        )
      ).map((e) => e.textContent ?? '');

    it('Date Issued and the date are ONE text node, label first; the visible term and definition are hidden from AT', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      const stop = exposed(el, '.ic-fact--exposed');
      expect(stop?.childNodes.length).toBe(1);
      expect(stop?.childNodes[0].nodeType).toBe(Node.TEXT_NODE);
      expect(stop?.textContent).toBe('Date Issued:' + NL + 'July 24, 2026');
      const visible = el.querySelector('.ic-fact__visible') as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.querySelector('dt')?.textContent?.trim()).toBe(
        'Date Issued'
      );
      expect(visible.querySelector('dd')?.textContent?.trim()).toBe(
        'July 24, 2026'
      );
    });

    it('Certificate ID and the id are ONE text node, label first, the id never split', () => {
      recordSig.set(issued({ certificateId: 'AQ-2026-000128' }));
      const el = render().nativeElement as HTMLElement;
      const stop = exposed(el, '.ic-cert__id');
      expect(stop?.childNodes.length).toBe(1);
      expect(stop?.textContent).toBe('Certificate ID:' + NL + 'AQ-2026-000128');
      const visible = el.querySelector('.ic-cert__id-visible') as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.querySelector('strong')?.textContent).toBe(
        'AQ-2026-000128'
      );
    });

    it('Issuing Authority is announced BEFORE the name, as ONE text node, whatever the visible order', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      const stop = exposed(el, '.ic-cert__signature');
      expect(stop?.childNodes.length).toBe(1);
      expect(stop?.textContent).toBe(
        'Issuing Authority:' + NL + 'Angular Quiz Platform'
      );
      const visible = el.querySelector(
        '.ic-cert__signature-visible'
      ) as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      // the visible order is unchanged: the name above the role
      expect(visible.children[0].className).toContain(
        'ic-cert__signature-name'
      );
      expect(visible.children[1].className).toContain(
        'ic-cert__signature-role'
      );
    });

    it('they stay three SEPARATE stops, in reading order: Date Issued, Issuing Authority, Certificate ID', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      expect(stops(el).map((t) => t.split(NL)[0])).toEqual([
        'Date Issued:',
        'Issuing Authority:',
        'Certificate ID:'
      ]);
    });

    it('adds no role, no tab stop and no accessible name to any of them', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      for (const sel of [
        '.ic-fact--exposed',
        '.ic-cert__signature',
        '.ic-cert__id'
      ]) {
        const g = el.querySelector(sel) as HTMLElement;
        expect(g.hasAttribute('role')).toBe(false);
        expect(g.hasAttribute('aria-label')).toBe(false);
        expect(g.querySelectorAll('[tabindex]').length).toBe(0);
      }
    });

    it('a VERIFIED certificate (Date Issued is its only fact) reads the same way', () => {
      verifiedCertSig.set(
        verified({
          certificateId: 'AQ-2026-000200-K',
          issuedAt: '2026-08-01T00:00:00.000Z'
        })
      );
      claimStatusSig.set('verified');
      const el = render().nativeElement as HTMLElement;
      const all = stops(el);
      expect(all.length).toBe(3);
      expect(all[0].startsWith('Date Issued:' + NL)).toBe(true);
      expect(all[1]).toBe('Issuing Authority:' + NL + 'Angular Quiz Platform');
      expect(all[2]).toBe('Certificate ID:' + NL + 'AQ-2026-000200-K');
    });

    it('the other facts (legacy Interview Readiness and Best Interview Score) are left as they were', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      const terms = Array.from(el.querySelectorAll('dt')).map((d) =>
        d.textContent?.trim()
      );
      expect(terms).toEqual([
        'Interview Readiness',
        'Best Interview Score',
        'Date Issued'
      ]);
      expect(
        el.querySelectorAll(
          '.ic-fact:not(.ic-fact--exposed) .intro-exposed-text'
        ).length
      ).toBe(0);
    });
  });

  describe('navigation buttons (each label describes where it goes)', () => {
    const buttonByText = (el: HTMLElement, text: string) =>
      Array.from(el.querySelectorAll('a.ic-btn, button.ic-btn')).find((b) =>
        (b.textContent ?? '').trim().includes(text)
      ) as HTMLAnchorElement | undefined;

    /** The attempt taken in THIS tab: its session reference is in sessionStorage and the attempt is in the recorded history. */
    const takeInterviewInThisTab = (sessionId = 'sess-42') => {
      new InterviewSessionReferenceStorage().write(sessionId, 'token');
      historySig.set([{ sessionId }]);
    };

    it('Back to Results opens the Results page of THIS attempt (/interview/results/:sessionId), not the Build Your Interview redirect', () => {
      recordSig.set(issued());
      takeInterviewInThisTab('sess-42');
      const el = render().nativeElement as HTMLElement;
      const back = buttonByText(el, 'Back to Results');
      expect(back?.getAttribute('href')).toBe('/interview/results/sess-42');
      expect(buttonByText(el, 'Build Your Interview')).toBeUndefined();
    });

    it('works the same for a VERIFIED certificate', () => {
      verifiedCertSig.set(verified());
      claimStatusSig.set('verified');
      takeInterviewInThisTab('sess-7');
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'Back to Results')?.getAttribute('href')).toBe(
        '/interview/results/sess-7'
      );
    });

    it('with no interview taken in this tab (certificate opened directly, or after a refresh in a new tab) the button says where it really goes: Build Your Interview', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'Back to Results')).toBeUndefined();
      expect(
        buttonByText(el, 'Build Your Interview')?.getAttribute('href')
      ).toBe('/interview');
    });

    it('a session reference that is not a recorded attempt (an unfinished or missing session) is not offered as Results', () => {
      recordSig.set(issued());
      new InterviewSessionReferenceStorage().write('sess-unfinished', 'token');
      historySig.set([{ sessionId: 'someone-else' }]);
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'Back to Results')).toBeUndefined();
      expect(buttonByText(el, 'Build Your Interview')).toBeDefined();
    });

    it('a recorded attempt whose session is not the one in this tab (an older attempt) is not offered either', () => {
      recordSig.set(issued());
      historySig.set([{ sessionId: 'older-attempt' }]);
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'Back to Results')).toBeUndefined();
      expect(buttonByText(el, 'Build Your Interview')).toBeDefined();
    });

    it('a malformed session reference falls back instead of throwing', () => {
      recordSig.set(issued());
      sessionStorage.setItem('interviewSessionRef:v2', '{not json');
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'Build Your Interview')).toBeDefined();
    });

    it('View your progress (locked state) opens Your Progress, not the Build Your Interview redirect', () => {
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'View your progress')?.getAttribute('href')).toBe(
        '/progress'
      );
    });

    it('the other buttons keep their destinations (Interview History, Claim, Print)', () => {
      recordSig.set(issued());
      const el = render().nativeElement as HTMLElement;
      expect(buttonByText(el, 'Interview History')?.getAttribute('href')).toBe(
        '/interview/history'
      );
      expect(buttonByText(el, 'Print Certificate')).toBeDefined();
      progressSig.set(progress({ isEligible: true }));
      recordSig.set(null);
      const el2 = render().nativeElement as HTMLElement;
      expect(
        buttonByText(el2, 'Claim your certificate')?.getAttribute('href')
      ).toBe('/interview/certificate/claim');
    });
  });

  it('shows a friendly locked state (not eligible, no certificate)', () => {
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-locked')).not.toBeNull();
    expect(el.querySelector('.ic-locked__title')?.textContent).toContain(
      'not yet unlocked'
    );
    expect(el.querySelector('.ic-cert')).toBeNull();
  });

  it('eligible but not yet claimed: shows a CTA to the claim form, never an automatic certificate', () => {
    progressSig.set(progress({ isEligible: true }));
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-cert')).toBeNull();
    const cta = el.querySelector(
      '.ic-locked .ic-btn--primary'
    ) as HTMLAnchorElement;
    expect(cta?.getAttribute('href')).toContain('/interview/certificate/claim');
  });

  it('renders a VERIFIED certificate with title, id and date, no legacy badge', () => {
    verifiedCertSig.set(verified());
    claimStatusSig.set('verified');
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-locked')).toBeNull();
    expect(el.querySelector('.ic-cert__title')?.textContent).toContain(
      'Angular Interview Master'
    );
    expect(el.querySelector('.ic-cert__id')?.textContent).toContain(
      'AQ-2026-000200-K'
    );
    expect(el.querySelector('.ic-cert__name')?.textContent).toContain(
      'Ada Lovelace'
    );
    expect(el.querySelector('.ic-legacy-badge')).toBeNull();
    // A verified certificate's name is not locally editable.
    expect(el.querySelector('.ic-name-btn')).toBeNull();
  });

  it('a VERIFIED certificate shows ONLY Date Issued — never Interview Readiness or Interview Score, both browser-local and absent from the backend record', () => {
    verifiedCertSig.set(verified());
    claimStatusSig.set('verified');
    const el = render().nativeElement as HTMLElement;
    const facts = el.querySelector('.ic-cert__facts');
    expect(facts?.textContent).not.toMatch(/Interview Score/i);
    expect(facts?.textContent).not.toMatch(/Interview Readiness/i);
    expect(facts?.textContent).not.toMatch(/Interview Ready\b/i); // the readiness BAND label, not just the field name
    expect(facts?.textContent).toContain('Date Issued');
    expect(facts?.querySelectorAll('.ic-fact')).toHaveLength(1);
    expect(facts?.classList.contains('ic-cert__facts--one')).toBe(true);
  });

  it('a VERIFIED certificate displays IDENTICALLY regardless of this browser’s local interview history OR readiness band — the exact bug a mismatched regular/Incognito display would be', () => {
    verifiedCertSig.set(verified());
    claimStatusSig.set('verified');

    trendsSig.set({ best: 95 }); // e.g. regular Chrome, rich local history
    band('interview-ready');
    const withHistory = (render().nativeElement as HTMLElement).querySelector(
      '.ic-cert__facts'
    )?.innerHTML;

    trendsSig.set({ best: null }); // e.g. a fresh Incognito window, no local history
    band(null); // and no readiness computed either
    const withoutHistory = (
      render().nativeElement as HTMLElement
    ).querySelector('.ic-cert__facts')?.innerHTML;

    expect(withHistory).toBe(withoutHistory);
  });

  it('renders a LEGACY certificate (locally issued, pre-feature) with the legacy badge, editable name, and a "Best Interview Score" fact', () => {
    recordSig.set(issued());
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-locked')).toBeNull();
    expect(el.querySelector('.ic-cert__id')?.textContent).toContain(
      'AQ-2026-000128'
    );
    expect(el.querySelector('.ic-legacy-badge')).not.toBeNull();
    expect(el.querySelector('.ic-name-btn')).not.toBeNull();
    const facts = el.querySelector('.ic-cert__facts');
    expect(facts?.textContent).toContain('Interview Readiness');
    expect(facts?.textContent).toContain('Best Interview Score');
    expect(facts?.textContent).toContain('95%');
    expect(facts?.querySelectorAll('.ic-fact')).toHaveLength(3);
    expect(facts?.classList.contains('ic-cert__facts--one')).toBe(false);
  });

  it('prefers the VERIFIED certificate over a legacy one when both exist', () => {
    recordSig.set(issued());
    verifiedCertSig.set(verified());
    claimStatusSig.set('verified');
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-cert__id')?.textContent).toContain(
      'AQ-2026-000200-K'
    );
    expect(el.querySelector('.ic-legacy-badge')).toBeNull();
  });

  it('shows a placeholder name until one is entered, then the entered name (legacy)', () => {
    recordSig.set(issued());
    let el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-cert__name')?.textContent).toContain(
      'Angular Developer'
    );
    expect(el.querySelector('.ic-cert__name--placeholder')).not.toBeNull();

    recordSig.set(issued({ recipientName: 'Ada Lovelace' }));
    el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.ic-cert__name')?.textContent).toContain(
      'Ada Lovelace'
    );
    expect(el.querySelector('.ic-cert__name--placeholder')).toBeNull();
  });

  it('edits the recipient name through the service (legacy only)', () => {
    recordSig.set(issued());
    const fixture = render();
    const comp = fixture.componentInstance;
    comp.startEditName();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.ic-name-input')
    ).not.toBeNull();
    comp.onNameInput('Grace Hopper');
    comp.saveName();
    expect(setRecipientName).toHaveBeenCalledWith('Grace Hopper');
    expect(comp.editingName()).toBe(false);
  });

  it('print() triggers the browser print dialog', () => {
    recordSig.set(issued());
    const spy = jest.spyOn(window, 'print').mockImplementation(() => {});
    render().componentInstance.print();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('falls back to the required tier label + score placeholder if history aged out post-issue (legacy only)', () => {
    recordSig.set(issued());
    band(null);
    trendsSig.set({ best: null });
    const facts =
      (render().nativeElement as HTMLElement).querySelector('.ic-cert__facts')
        ?.textContent ?? '';
    expect(facts).toContain('Interview Ready'); // required-tier fallback
    expect(facts).toContain('Best Interview Score'); // still shown — this IS the legacy, same-browser case
    expect(facts).toContain('—'); // score placeholder
  });

  it('calls ensureQualificationStarted + refresh on visit — never unlock()', () => {
    render();
    expect(ensureQualificationStarted).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
    expect(
      (serviceStub as unknown as { unlock?: unknown }).unlock
    ).toBeUndefined();
  });

  it('warns when the certificate could not be saved, and stays silent otherwise', () => {
    recordSig.set(issued());
    persistFailedSig.set(false);
    expect(
      (render().nativeElement as HTMLElement).querySelector('.ic-warning')
    ).toBeNull();

    persistFailedSig.set(true);
    const warning = (render().nativeElement as HTMLElement).querySelector(
      '.ic-warning'
    );
    expect(warning?.textContent).toContain(
      'could not be saved to this browser'
    );
    persistFailedSig.set(false);
  });
});
