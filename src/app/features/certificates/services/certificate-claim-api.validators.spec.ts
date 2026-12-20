import { DtoShapeError } from '@core/http/dto-guards';
import {
  parseCertificateByRetrieval,
  parseConfirmedCertificate,
  parsePreviewToken
} from './certificate-claim-api.validators';

type Json = Record<string, unknown>;
const NAME = 'Ada-Lovelace-PRIVATE';
const TOKEN = 'retrieval-token-PRIVATE';

const preview = (): Json => ({ claimedName: NAME, emailMasked: 'a***@example.com' });
const confirmed = (): Json => ({ certificateId: 'c-1', recipientName: NAME, issuedAt: 1_780_000_000_000, retrievalToken: TOKEN });
const mine = (): Json => ({ certificateId: 'c-1', recipientName: NAME, issuedAt: 1_780_000_000_000 });
const mutate = (b: Json, f: (c: Json) => void): Json => {
  const c = JSON.parse(JSON.stringify(b)) as Json;
  f(c);
  return c;
};
function expectShape(fn: () => unknown, path: string): void {
  let caught: unknown;
  try {
    fn();
  } catch (e) {
    caught = e;
  }
  expect(caught).toBeInstanceOf(DtoShapeError);
  expect((caught as DtoShapeError).path).toBe(path);
  const message = (caught as DtoShapeError).message;
  expect(message).not.toContain(NAME);
  expect(message).not.toContain(TOKEN);
}

describe('parsePreviewToken', () => {
  it('accepts a valid body and ignores extras', () => {
    expect(parsePreviewToken({ ...preview(), future: 1 })).toEqual(preview());
  });
  it.each([
    ['a non-object', () => 5, 'response'],
    ['a missing claimedName', () => mutate(preview(), (s) => delete s['claimedName']), 'response.claimedName'],
    ['a null emailMasked', () => mutate(preview(), (s) => (s['emailMasked'] = null)), 'response.emailMasked']
  ])('rejects %s', (_n, body, path) => expectShape(() => parsePreviewToken(body()), path));
});

describe('parseConfirmedCertificate', () => {
  it('accepts a valid body and ignores extras', () => {
    expect(parseConfirmedCertificate({ ...confirmed(), extra: {} })).toEqual(confirmed());
  });
  it.each([
    ['null', () => null, 'response'],
    ['a missing certificateId', () => mutate(confirmed(), (s) => delete s['certificateId']), 'response.certificateId'],
    ['an empty certificateId', () => mutate(confirmed(), (s) => (s['certificateId'] = '')), 'response.certificateId'],
    ['a numeric recipientName', () => mutate(confirmed(), (s) => (s['recipientName'] = 7)), 'response.recipientName'],
    ['an ISO-string issuedAt (the contract is epoch ms)', () => mutate(confirmed(), (s) => (s['issuedAt'] = '2026-01-01T00:00:00Z')), 'response.issuedAt'],
    ['an out-of-range issuedAt', () => mutate(confirmed(), (s) => (s['issuedAt'] = 9e15)), 'response.issuedAt'],
    ['a missing retrievalToken', () => mutate(confirmed(), (s) => delete s['retrievalToken']), 'response.retrievalToken'],
    ['an empty retrievalToken', () => mutate(confirmed(), (s) => (s['retrievalToken'] = '')), 'response.retrievalToken']
  ])('rejects %s', (_n, body, path) => expectShape(() => parseConfirmedCertificate(body()), path));
});

describe('parseCertificateByRetrieval', () => {
  it('accepts a valid body and ignores extras (including a token that must never be copied)', () => {
    const dto = parseCertificateByRetrieval({ ...mine(), retrievalToken: TOKEN }) as unknown as Json;
    expect(dto).toEqual(mine());
  });
  it.each([
    ['a missing recipientName', () => mutate(mine(), (s) => delete s['recipientName']), 'response.recipientName'],
    ['a string issuedAt', () => mutate(mine(), (s) => (s['issuedAt'] = '1')), 'response.issuedAt'],
    ['an array body', () => [], 'response']
  ])('rejects %s', (_n, body, path) => expectShape(() => parseCertificateByRetrieval(body()), path));
});
