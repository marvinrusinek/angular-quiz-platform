import { dtoReaders } from '@core/http/dto-guards';

/**
 * Boundary validators for the certificate-claim responses that carry a body (T11). Contracts: the Node routes
 * `POST /certificate-claims/verify/preview` (`{ claimedName, emailMasked }`), `POST /certificate-claims/verify/confirm`
 * (`{ certificateId, recipientName, issuedAt, retrievalToken }`) and `GET /certificates/me` (`{ certificateId, recipientName, issuedAt }`),
 * where `issuedAt` is epoch milliseconds. `submitClaim` and `resendClaim` ignore their body on purpose (anti-enumeration), so they have no
 * validator. Unknown extras are ignored and never copied; errors carry the DTO name and path only, never a value (these bodies hold a
 * personal name, a masked email and a credential). The API service maps a failure to the existing `CertificateClaimApiError('UNKNOWN')`.
 */

export interface PreviewTokenBody {
  readonly claimedName: string;
  readonly emailMasked: string;
}

export interface ConfirmedCertificateBody {
  readonly certificateId: string;
  readonly recipientName: string;
  readonly issuedAt: number;
  readonly retrievalToken: string;
}

export interface CertificateByRetrievalBody {
  readonly certificateId: string;
  readonly recipientName: string;
  readonly issuedAt: number;
}

export function parsePreviewToken(body: unknown): PreviewTokenBody {
  const r = dtoReaders('PreviewTokenResult');
  const s = r.record(body, 'response');
  return {
    claimedName: r.string(s['claimedName'], 'response.claimedName'),
    emailMasked: r.string(s['emailMasked'], 'response.emailMasked')
  };
}

/** A timestamp must also be a REAL date: `new Date(x).toISOString()` throws on an out-of-range number. */
function issuedAt(r: ReturnType<typeof dtoReaders>, value: unknown, path: string): number {
  const n = r.number(value, path);
  if (Number.isNaN(new Date(n).getTime())) r.fail(path, 'a valid epoch-millisecond timestamp');
  return n;
}

function certificateFields(r: ReturnType<typeof dtoReaders>, s: Record<string, unknown>): CertificateByRetrievalBody {
  const certificateId = r.string(s['certificateId'], 'response.certificateId');
  if (certificateId.length === 0) r.fail('response.certificateId', 'a non-empty string');
  return {
    certificateId,
    recipientName: r.string(s['recipientName'], 'response.recipientName'),
    issuedAt: issuedAt(r, s['issuedAt'], 'response.issuedAt')
  };
}

export function parseConfirmedCertificate(body: unknown): ConfirmedCertificateBody {
  const r = dtoReaders('ConfirmedCertificate');
  const s = r.record(body, 'response');
  const retrievalToken = r.string(s['retrievalToken'], 'response.retrievalToken');
  if (retrievalToken.length === 0) r.fail('response.retrievalToken', 'a non-empty string');
  return { ...certificateFields(r, s), retrievalToken };
}

export function parseCertificateByRetrieval(body: unknown): CertificateByRetrievalBody {
  const r = dtoReaders('CertificateByRetrieval');
  return certificateFields(r, r.record(body, 'response'));
}
