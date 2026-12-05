import { Routes } from '@angular/router';

/**
 * Angular Interview Master Certificate — the certificate view. Read-only and
 * deep-linkable; shows a friendly locked state until it has been unlocked.
 * The three certificate pages are lazy-loaded (one chunk each, fetched on first
 * navigation and precached by the service worker), so they are not part of the
 * initial bundle. Paths, order and behaviour are unchanged; the routes are unguarded.
 */
export const CERTIFICATES_ROUTES: Routes = [
  {
    path: 'interview/certificate',
    loadComponent: () =>
      import('./pages/interview-certificate/interview-certificate.component').then(
        (m) => m.InterviewCertificateComponent
      )
  },
  // Required name/verified-email claim form (new issuance, or recovery of an
  // existing one via the same form). More specific path listed first.
  {
    path: 'interview/certificate/claim',
    loadComponent: () =>
      import('./pages/interview-certificate-claim/interview-certificate-claim.component').then(
        (m) => m.InterviewCertificateClaimComponent
      )
  },
  // The emailed verification link's confirmation page. Reads the raw token
  // from the URL FRAGMENT only — see the component's own doc comment for why
  // it never auto-verifies on load.
  {
    path: 'interview/certificate/verify',
    loadComponent: () =>
      import('./pages/interview-certificate-verify/interview-certificate-verify.component').then(
        (m) => m.InterviewCertificateVerifyComponent
      )
  }
];
