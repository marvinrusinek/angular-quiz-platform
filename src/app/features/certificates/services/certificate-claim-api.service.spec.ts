import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from '@core/tokens/api-base-url.token';
import { API_TARGET } from '@core/http/api-target';
import { CertificateClaimApiError, CertificateClaimApiService } from './certificate-claim-api.service';

const BASE = 'https://api.test/api';
let api: CertificateClaimApiService;
let http: HttpTestingController;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: BASE }]
  });
  api = TestBed.inject(CertificateClaimApiService);
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

const outcome = (obs: Observable<unknown>): Promise<unknown> =>
  new Promise((resolve) => obs.subscribe({ next: (v) => resolve(v), error: (e: unknown) => resolve(e) }));

describe('certificate response bodies are validated before use (T11)', () => {
  it('previewToken returns a valid body, node-tagged', async () => {
    const result = outcome(api.previewToken('t'));
    const req = http.expectOne(`${BASE}/certificate-claims/verify/preview`);
    expect(req.request.context.get(API_TARGET)).toBe('node');
    req.flush({ claimedName: 'Ada', emailMasked: 'a***@x.com', extra: 1 });
    expect(await result).toEqual({ claimedName: 'Ada', emailMasked: 'a***@x.com' });
  });

  it('previewToken rejects a malformed body as UNKNOWN', async () => {
    const result = outcome(api.previewToken('t'));
    http.expectOne(`${BASE}/certificate-claims/verify/preview`).flush({ claimedName: 'Ada' });
    const err = (await result) as CertificateClaimApiError;
    expect(err).toBeInstanceOf(CertificateClaimApiError);
    expect(err.code).toBe('UNKNOWN');
  });

  it('confirmToken accepts the contract and rejects a missing retrieval token', async () => {
    const ok = outcome(api.confirmToken('t'));
    http
      .expectOne(`${BASE}/certificate-claims/verify/confirm`)
      .flush({ certificateId: 'c', recipientName: 'Ada', issuedAt: 1_780_000_000_000, retrievalToken: 'r' });
    expect(await ok).toEqual({ certificateId: 'c', recipientName: 'Ada', issuedAt: 1_780_000_000_000, retrievalToken: 'r' });

    const bad = outcome(api.confirmToken('t'));
    http
      .expectOne(`${BASE}/certificate-claims/verify/confirm`)
      .flush({ certificateId: 'c', recipientName: 'Ada', issuedAt: 1_780_000_000_000 });
    expect(((await bad) as CertificateClaimApiError).code).toBe('UNKNOWN');
  });

  it('getCertificateByRetrievalToken maps issuedAt to ISO and sends the bearer header; a bad timestamp is UNKNOWN', async () => {
    const ok = outcome(api.getCertificateByRetrievalToken('rt'));
    const req = http.expectOne(`${BASE}/certificates/me`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer rt');
    req.flush({ certificateId: 'c', recipientName: 'Ada', issuedAt: 1_780_000_000_000 });
    expect(await ok).toEqual({ certificateId: 'c', recipientName: 'Ada', issuedAt: new Date(1_780_000_000_000).toISOString() });

    const bad = outcome(api.getCertificateByRetrievalToken('rt'));
    http.expectOne(`${BASE}/certificates/me`).flush({ certificateId: 'c', recipientName: 'Ada', issuedAt: '2026-01-01' });
    expect(((await bad) as CertificateClaimApiError).code).toBe('UNKNOWN');
  });
});
