import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseActiveSession, parseResult, parseReviewFlagResponse, parseSaveAnswerResponse } from '@features/interview/services/api/interview-api.validators';
import { parseQuestionStart, parseTopicQuizReview } from '@features/topic-quiz/session/services/verdict/topic-quiz-attempt.validators';
import {
  parseCertificateByRetrieval,
  parseConfirmedCertificate,
  parsePreviewToken
} from '@features/certificates/services/certificate-claim-api.validators';

/**
 * T11 x T12 drift guard: the Angular response validators are checked against the committed OpenAPI documents, so a contract change
 * cannot slip past them.
 *
 *  - Whatever the SPEC says a backend sends (a body generated from its schema, every optional field present) is ACCEPTED.
 *  - Node spec (the only one with `required` lists): removing a required property is REJECTED, removing an optional one is ACCEPTED, an
 *    optional nullable one may be null, a value outside an enum is REJECTED. Properties the app deliberately never reads are listed
 *    per validator in `unread`, so a NEW required property in the spec fails here until a validator covers it or someone lists it.
 *
 * The YAML parser is loaded from backend/node_modules (Frontend CI installs it; no new root dependency).
 */

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const root = process.cwd();
const yaml = createRequire(join(root, 'backend', 'package.json'))('yaml') as { parse(text: string): Json };
const nodeSpec = yaml.parse(readFileSync(join(root, 'docs', 'api', 'node-openapi.yaml'), 'utf8'));
const springSpec = JSON.parse(readFileSync(join(root, 'docs', 'api', 'spring-openapi.json'), 'utf8')) as Json;

interface Case {
  readonly schema: string;
  readonly parse: (body: unknown) => unknown;
  /** Top-level properties the app never reads (so a missing one is deliberately not an error). */
  readonly unread?: readonly string[];
}

const CASES: readonly Case[] = [
  { schema: 'ActiveInterviewSessionDto', parse: parseActiveSession },
  { schema: 'InterviewResultDto', parse: parseResult },
  { schema: 'AnswerSaveResponseDto', parse: parseSaveAnswerResponse },
  { schema: 'FlagResponseDto', parse: parseReviewFlagResponse },
  { schema: 'QuestionStartedDto', parse: parseQuestionStart, unread: ['quizId', 'questionText', 'durationSeconds'] },
  { schema: 'TopicQuizReview', parse: parseTopicQuizReview },
  { schema: 'PreviewTokenResult', parse: parsePreviewToken },
  { schema: 'ConfirmedCertificate', parse: parseConfirmedCertificate },
  { schema: 'CertificateByRetrieval', parse: parseCertificateByRetrieval }
];
/** Spring's names differ for the one TopicQuizReview-style body it does not serve; only shared schemas are compared. */
const SPRING_NAMES: Record<string, string> = {
  ActiveInterviewSessionDto: 'ActiveInterviewSessionDto',
  InterviewResultDto: 'InterviewResultDto',
  AnswerSaveResponseDto: 'AnswerSaveResponseDto',
  FlagResponseDto: 'FlagResponseDto',
  QuestionStartedDto: 'QuestionStartedDto'
};

const resolve = (spec: Json, schema: Json): Json => {
  if (schema['$ref']) return resolve(spec, String(schema['$ref']).replace(/^#\//, '').split('/').reduce((n: Json, k: string) => n[k], spec));
  if (schema['allOf']) return { ...schema, properties: Object.assign({}, ...(schema['allOf'] as Json[]).map((s) => resolve(spec, s)['properties'] ?? {}), schema['properties'] ?? {}) };
  const union = (schema['oneOf'] ?? schema['anyOf']) as Json[] | undefined;
  return union ? resolve(spec, union[0]!) : schema;
};
const typeOf = (s: Json): string => (Array.isArray(s['type']) ? (s['type'] as string[]).find((t) => t !== 'null')! : (s['type'] as string));
const nullable = (s: Json): boolean => Array.isArray(s['type']) && (s['type'] as string[]).includes('null');

/** A body with EVERY property of the schema present, built only from the schema. */
function sample(spec: Json, schema: Json): unknown {
  const s = resolve(spec, schema);
  if (s['enum']) return (s['enum'] as unknown[])[0];
  switch (typeOf(s)) {
    case 'object':
      return Object.fromEntries(Object.entries((s['properties'] ?? {}) as Record<string, Json>).map(([k, v]) => [k, sample(spec, v)]));
    case 'array':
      return [sample(spec, s['items'] as Json)];
    case 'integer':
    case 'number':
      return 1_780_000_000_000;
    case 'boolean':
      return true;
    default:
      return 'x';
  }
}

interface Mutation {
  readonly label: string;
  readonly required: boolean;
  readonly top: string | null;
  readonly apply: (body: Json) => void;
  readonly kind: 'delete' | 'null' | 'badEnum';
}

/** Every single-property mutation of a body, found by walking schema and sample together. */
function mutations(spec: Json, schema: Json, path: (string | number)[] = []): Mutation[] {
  const s = resolve(spec, schema);
  const out: Mutation[] = [];
  const at = (body: Json): Json => path.reduce((n: Json, k) => n[k as never], body);
  if (typeOf(s) === 'array') return mutations(spec, s['items'] as Json, [...path, 0]);
  if (typeOf(s) !== 'object') return out;
  const required = new Set((s['required'] ?? []) as string[]);
  for (const [key, def] of Object.entries((s['properties'] ?? {}) as Record<string, Json>)) {
    const label = [...path, key].join('.');
    const top = path.length === 0 ? key : String(path[0]);
    const isReq = required.has(key);
    out.push({ label, required: isReq, top, kind: 'delete', apply: (b) => delete at(b)[key] });
    if (nullable(def) && !isReq) out.push({ label, required: false, top, kind: 'null', apply: (b) => (at(b)[key] = null) });
    const resolved = resolve(spec, def);
    if (resolved['enum']) out.push({ label, required: isReq, top, kind: 'badEnum', apply: (b) => (at(b)[key] = 'NOT-A-VALUE') });
    out.push(...mutations(spec, def, [...path, key]));
  }
  return out;
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const accepts = (parse: (b: unknown) => unknown, body: unknown): boolean => {
  try {
    parse(body);
    return true;
  } catch {
    return false;
  }
};

describe.each(CASES)('$schema validator vs the Node OpenAPI document', ({ schema, parse, unread }) => {
  const schemaDef = nodeSpec['components']['schemas'][schema] as Json;
  const base = sample(nodeSpec, schemaDef) as Json;

  it('accepts a body generated from the spec (every optional field present)', () => {
    expect(accepts(parse, base)).toBe(true);
  });

  it('agrees with the spec on required, optional, nullable and enum properties at every level', () => {
    const disagreements: string[] = [];
    for (const m of mutations(nodeSpec, schemaDef)) {
      const body = clone(base);
      m.apply(body);
      const ok = accepts(parse, body);
      const intentionallyUnread = m.top !== null && (unread ?? []).includes(m.top);
      if (m.kind === 'delete') {
        const mustReject = m.required && !intentionallyUnread;
        if (ok === mustReject) disagreements.push(`${m.label}: ${m.required ? 'required' : 'optional'} in the spec but the validator ${ok ? 'accepts' : 'rejects'} its absence`);
      } else if (m.kind === 'null') {
        if (!ok) disagreements.push(`${m.label}: nullable and optional in the spec but the validator rejects null`);
      } else if (ok && !intentionallyUnread) {
        disagreements.push(`${m.label}: the spec lists an enum but the validator accepts a value outside it`);
      }
    }
    expect(disagreements).toEqual([]);
  });
});

describe.each(Object.entries(SPRING_NAMES))('%s validator vs the generated Spring document', (name) => {
  it('accepts a body generated from the Spring schema', () => {
    const springSchema = springSpec['components']['schemas'][name] as Json;
    const body = sample(springSpec, springSchema) as Json;
    // Spring cannot say which `status`/`type` values are legal (they are Strings), so use the Node spec's enum value where it has one.
    const fixed = clone(body);
    const nodeBody = sample(nodeSpec, nodeSpec['components']['schemas'][name] as Json) as Json;
    for (const key of ['status', 'mode']) if (key in fixed && key in nodeBody) fixed[key] = nodeBody[key];
    const parse = CASES.find((c) => c.schema === name)!.parse;
    const toFix = (obj: Json, ref: Json): void => {
      for (const [k, v] of Object.entries(obj)) {
        if (k === 'type' && typeof v === 'string' && v === 'x') obj[k] = 'single';
        if (Array.isArray(v) && Array.isArray(ref[k])) v.forEach((item, i) => item && typeof item === 'object' && toFix(item as Json, (ref[k] as Json[])[i] ?? {}));
        else if (v && typeof v === 'object') toFix(v as Json, (ref[k] as Json) ?? {});
        if (k === 'mode' && v === 'x') obj[k] = 'custom';
      }
    };
    toFix(fixed, nodeBody);
    expect(accepts(parse, fixed)).toBe(true);
  });
});
