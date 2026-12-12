import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ViewEncapsulation
} from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  CERTIFICATE_REQUIRED_BAND,
  CERTIFICATE_TITLE,
  REQUIRED_CERTIFICATE_INTERVIEWS
} from '@shared/models';
import {
  InterviewCertificateService,
  readinessBandLabel
} from '@features/certificates/services/interview-certificate.service';
import { CertificateClaimService } from '@features/certificates/services/certificate-claim.service';
import { InterviewReadinessService } from '@features/interview/services/interview-readiness.service';
import { InterviewHistoryService } from '@features/interview/services/interview-history.service';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';
import { scrollToTopOnEntry } from '@shared/utils/scroll-to-top-on-entry';
import { IntroExposedTextDirective } from '../../../../directives/intro-exposed-text.directive';
import { ThemeToggleComponent } from '../../../../components/theme-toggle/theme-toggle.component';

/**
 * The Angular Interview Master Certificate page. READ-ONLY and
 * presentation-only. Reachable at /interview/certificate.
 *
 * THREE possible states, checked in this order:
 *   1. A VERIFIED, backend-issued certificate exists (CertificateClaimService)
 *      — the normal path going forward. Shown with no "legacy" label.
 *   2. No verified certificate, but a LEGACY locally-issued one exists
 *      (InterviewCertificateService, from before this feature) — preserved
 *      exactly as issued, never deleted, but clearly labelled as legacy and
 *      not email-verified, with a CTA to claim a verified one.
 *   3. Neither exists. If eligible, a CTA to the claim form
 *      (/interview/certificate/claim) — NOT an automatic unlock. Unlocking a
 *      local record on page load is what this feature replaces; see
 *      InterviewCertificateService's own doc comment.
 *
 * Print-friendly: only the certificate itself prints (see the SCSS
 * `@media print`), so it doubles as a portfolio artifact.
 */
@Component({
  selector: 'aqp-interview-certificate',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent, IntroExposedTextDirective],
  templateUrl: './interview-certificate.component.html',
  styleUrls: ['./interview-certificate.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterviewCertificateComponent implements OnInit {
  private readonly certService = inject(InterviewCertificateService);
  private readonly claimService = inject(CertificateClaimService);
  private readonly readinessService = inject(InterviewReadinessService);
  private readonly historyService = inject(InterviewHistoryService);
  private readonly sessionRef = inject(InterviewSessionReferenceStorage);

  constructor() {
    scrollToTopOnEntry();
  }

  readonly title = CERTIFICATE_TITLE;

  /** The award statement as ONE plain string: the single text node Narrator reads (the bold phrase is styling only). */
  readonly statementText = $localize`for completing every Angular achievement, mastering the quizzes, and demonstrating strong performance under interview conditions — earning recognition as an Angular Interview Master.`;
  readonly requiredInterviews = REQUIRED_CERTIFICATE_INTERVIEWS;

  readonly verifiedCertificate = this.claimService.certificate;
  readonly isVerified = computed(
    () => this.claimService.status() === 'verified'
  );

  /** The legacy, locally-issued record — never shown once a verified certificate exists. */
  readonly legacyRecord = this.certService.record;
  readonly hasLegacy = computed(
    () => this.certService.unlocked() && !this.isVerified()
  );

  readonly unlocked = computed(() => this.isVerified() || this.hasLegacy());

  /**
   * Where "Back to Results" can really go, or null when there is nowhere to go back to.
   *
   * The Results page is `/interview/results/:sessionId` and is read from the server with the session reference kept in THIS browser
   * tab's sessionStorage, so it can open only for the attempt taken in this tab (the same rule Interview History uses for
   * "Review Answers"). The id-less `/interview/results` is a legacy path that redirects to Build Your Interview, so linking to it made
   * "Back to Results" land on the builder.
   */
  readonly resultsLink = computed<string[] | null>(() => {
    const sessionId = this.sessionRef.read()?.sessionId;
    if (!sessionId) return null;
    return this.historyService.history().some((e) => e.sessionId === sessionId)
      ? ['/interview/results', sessionId]
      : null;
  });
  readonly isEligible = computed(() => this.certService.progress().isEligible);
  readonly persistenceFailed = this.certService.persistenceFailed;

  // LEGACY CERTIFICATES ONLY — never read for a verified one (see the
  // template's own comment next to its one usage). Reuses the readiness
  // service, which is itself derived from this BROWSER's local Interview
  // History — not part of the issued certificate record, same reasoning as
  // `score` below. Falls back to the required tier if history has since
  // aged out (the certificate stays valid; the tier was met when it was
  // issued) — a legacy-only fallback, since a verified certificate never
  // reads this at all.
  readonly tierLabel = computed(() =>
    readinessBandLabel(
      this.readinessService.readiness()?.band ?? CERTIFICATE_REQUIRED_BAND
    )
  );

  // LEGACY CERTIFICATES ONLY — never read for a verified one (see the
  // template's own comment next to its one usage). This is this BROWSER's
  // local Interview History, so it is NOT part of the issued certificate
  // record and will differ (or be entirely absent) on a different browser
  // or device — exactly the kind of inconsistency a verified, server-issued
  // certificate must never show. Null only if history was cleared post-issue.
  readonly score = computed(() => this.historyService.trends().best);

  /**
   * "Date Issued" and the date as ONE text node (the single item Narrator reads for that fact): one line per visible row, label above
   * value, so the date is never split by the directive's own line wrapping.
   */
  readonly dateIssuedText = computed(
    () => `${$localize`Date Issued`}:
${this.issuedDate()}`
  );

  /** "Issuing Authority" then the authority's name as ONE text node, one line per visible row (read in that order, whatever the visible order). */
  readonly issuingAuthorityText = computed(
    () => `${$localize`Issuing Authority`}:
${$localize`Angular Quiz Platform`}`
  );

  /** "Certificate ID" and the id as ONE text node, one line per visible row (the id is never split across lines). */
  readonly certificateIdText = computed(
    () => `${$localize`Certificate ID`}:
${this.certificateId()}`
  );

  readonly recipientName = computed(
    () =>
      this.verifiedCertificate()?.recipientName ??
      this.legacyRecord()?.recipientName ??
      ''
  );
  readonly certificateId = computed(
    () =>
      this.verifiedCertificate()?.certificateId ??
      this.legacyRecord()?.certificateId ??
      ''
  );

  ngOnInit(): void {
    // Qualification-date tracking is unaffected by this feature — it only
    // counts WHICH interviews qualify, never issues anything. Kept so
    // progress()/isEligible() stay correct for a user reaching this page
    // for the first time.
    this.certService.ensureQualificationStarted();
    // Re-fetch a verified certificate via its stored retrieval token, so a
    // refresh or a later visit shows it without re-confirming. No-ops
    // silently if there is nothing to refresh (see the service's own doc
    // comment) — the legacy/eligible states below still render correctly
    // either way.
    void this.claimService.refresh();
  }

  readonly issuedDate = computed(() => {
    const iso =
      this.verifiedCertificate()?.issuedAt ?? this.legacyRecord()?.unlockedAt;
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return iso;
    }
  });

  // ── recipient name editing — LEGACY certificates only. A verified
  // certificate's name is the one confirmed by email and is not locally
  // editable; its recipientName comes from the backend. ──
  readonly canEditName = computed(() => this.hasLegacy());
  readonly editingName = signal(false);
  readonly nameDraft = signal('');

  startEditName(): void {
    this.nameDraft.set(this.recipientName());
    this.editingName.set(true);
  }

  onNameInput(value: string): void {
    this.nameDraft.set(value);
  }

  saveName(): void {
    this.certService.setRecipientName(this.nameDraft());
    this.editingName.set(false);
  }

  cancelEditName(): void {
    this.editingName.set(false);
  }

  print(): void {
    window.print();
  }
}
