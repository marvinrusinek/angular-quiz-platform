import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit
} from '@angular/core';
import { Router } from '@angular/router';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';

import { InterviewCertificateService } from '@features/certificates/services/interview-certificate.service';
import { CertificateClaimService } from '@features/certificates/services/certificate-claim.service';
import {
  certificateAccessibleSummary,
  certificateInterviewsShown,
  certificateNextAction
} from '@features/certificates/utils/interview-certificate-progress';

/**
 * Compact certificate progress callout for the Interview Builder — motivates
 * without competing with the primary "Build an Interview" action. Pure
 * presentation: it RENDERS the certificate service's progress model (never
 * recalculates eligibility) and never mutates any state. Reuses the same
 * next-action / accessible-summary helpers as the Results status card.
 */
@Component({
  selector: 'aqp-interview-certificate-callout',
  standalone: true,
  imports: [IntroExposedTextDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './interview-certificate-callout.component.html',
  styleUrl: './interview-certificate-callout.component.scss'
})
export class InterviewCertificateCalloutComponent implements OnInit {
  private readonly cert = inject(InterviewCertificateService);
  private readonly claimService = inject(CertificateClaimService);
  private readonly router = inject(Router);

  readonly unlocked = computed(
    () => this.claimService.status() === 'verified' || this.cert.unlocked()
  );
  readonly progress = this.cert.progress;

  /** What Narrator reads for the earned state: the visible phrase, as one text node. */
  readonly earnedSpoken = $localize`Certificate Earned`;

  readonly nextAction = computed(() => certificateNextAction(this.progress()));
  readonly srSummary = computed(() =>
    certificateAccessibleSummary(this.progress())
  );

  // Capped for display — never "18 / 5". See certificateInterviewsShown().
  readonly interviewsShown = computed(() =>
    certificateInterviewsShown(this.progress())
  );

  viewCertificate(): void {
    void this.router.navigateByUrl('/interview/certificate');
  }

  ngOnInit(): void {
    // First Builder visit with the curriculum complete starts the qualification
    // window (so interviews built from here on count). No-op otherwise.
    this.cert.ensureQualificationStarted();
  }
}
