import { loadNodeSpec, loadSpringSpec, type Json } from './helpers/openapi';

/**
 * T12: semantic cross-runtime contract check. Both backends serve the same wire shapes, so every schema that exists in BOTH documents
 * must have the same properties with the same JSON types, and every route both runtimes serve must answer with the same schema. A field
 * added to one backend and not the other fails here before it can ship.
 *
 * Compared: property names and JSON types (nullability is ignored: Spring omits nulls). Not compared: `required` (the Spring document is
 * generated from records without validation annotations), descriptions, and the per-runtime extras listed below.
 */

const node = loadNodeSpec();
const spring = loadSpringSpec();
const nodeSchemas = node['components']['schemas'] as Record<string, Json>;
const springSchemas = spring['components']['schemas'] as Record<string, Json>;

const typeOf = (def: Json): string => {
  if (def['$ref']) return `ref:${String(def['$ref']).split('/').pop()}`;
  const t = Array.isArray(def['type']) ? (def['type'] as string[]).find((x) => x !== 'null') : def['type'];
  if (t === 'array') return `array<${def['items'] ? typeOf(def['items'] as Json) : '?'}>`;
  return String(t ?? '?');
};
/** Properties of a schema, merging `allOf` parts (springdoc renders a sealed interface's implementations as allOf of the parent and the record). */
const shape = (schema: Json): Record<string, string> => {
  const own = Object.entries((schema['properties'] ?? {}) as Record<string, Json>).map(([k, v]) => [k, typeOf(v)] as const);
  const inherited = ((schema['allOf'] ?? []) as Json[]).flatMap((part) => Object.entries(shape(part)));
  return Object.fromEntries([...inherited, ...own]);
};

/**
 * Documented, deliberate differences between the runtimes: properties only one side sends. Add an entry (with the reason) rather than
 * weakening the check. The Angular client ignores unknown fields, so these do not break either runtime's clients.
 */
const KNOWN_DIFFERENCES: Record<string, { readonly nodeOnly: readonly string[]; readonly reason: string }> = {
  IncompleteCheckOutcome: { nodeOnly: ['finalizationProof'], reason: 'The Topic Quiz finalization proof exists on the Node flow only' },
  ResolvedCheckOutcome: { nodeOnly: ['finalizationProof'], reason: 'The Topic Quiz finalization proof exists on the Node flow only' },
  ExpiredCheckOutcome: { nodeOnly: ['finalizationProof'], reason: 'The Topic Quiz finalization proof exists on the Node flow only' }
};

describe('schemas present in both documents have the same shape', () => {
  const shared = Object.keys(nodeSchemas).filter((name) => springSchemas[name] && Object.keys(shape(springSchemas[name]!)).length > 0);

  it('shares a meaningful set of schemas (the comparison is not vacuous)', () => {
    expect(shared).toEqual(
      expect.arrayContaining(['ActiveInterviewSessionDto', 'InterviewResultDto', 'InterviewReviewQuestionDto', 'QuizMetadataDto', 'TopicQuizQuestionsDto', 'AttemptIssuedDto', 'QuestionStartedDto', 'HealthResponse'])
    );
    expect(shared.length).toBeGreaterThanOrEqual(20);
  });

  it.each(shared)('%s', (name) => {
    const ignored = new Set(KNOWN_DIFFERENCES[name]?.nodeOnly ?? []);
    const nodeShape = Object.fromEntries(Object.entries(shape(nodeSchemas[name]!)).filter(([k]) => !ignored.has(k)));
    expect(nodeShape).toEqual(shape(springSchemas[name]!));
  });
});

describe('routes present in both documents answer with the same schema', () => {
  /** The leaf schema names a response can be (a $ref, or a oneOf/anyOf of refs, expanded through component schemas), sorted. */
  const leaves = (schema: Json | undefined, schemas: Record<string, Json>): string[] => {
    if (!schema) return [];
    if (schema['$ref']) {
      const name = String(schema['$ref']).split('/').pop()!;
      const target = schemas[name];
      const union = (target?.['oneOf'] ?? target?.['anyOf']) as Json[] | undefined;
      return union ? union.flatMap((s) => leaves(s, schemas)) : [name];
    }
    const union = (schema['oneOf'] ?? schema['anyOf']) as Json[] | undefined;
    return union ? union.flatMap((s) => leaves(s, schemas)) : [];
  };
  const successRef = (op: Json, schemas: Record<string, Json>): string | undefined => {
    const [status, response] = Object.entries<Json>(op['responses'] ?? {}).find(([code]) => /^2/.test(code)) ?? [];
    const content = (response?.['content'] ?? {}) as Record<string, Json>;
    const media = content['application/json'] ?? content['*/*'];
    const names = leaves(media?.['schema'], schemas).sort();
    return names.length ? `${status}:${names.join('|')}` : undefined;
  };

  const pairs: [string, string, string, string][] = [];
  for (const [path, item] of Object.entries<Json>(node['paths'])) {
    for (const method of ['get', 'post', 'put']) {
      const springOp = (spring['paths'] as Json)[path]?.[method];
      if (item[method] && springOp) pairs.push([`${method.toUpperCase()} ${path}`, successRef(item[method], nodeSchemas) ?? '', successRef(springOp, springSchemas) ?? '', method]);
    }
  }

  it('shares the Interview routes and the health route', () => {
    const names = pairs.map(([n]) => n);
    expect(names).toEqual(
      expect.arrayContaining([
        'POST /api/interview-sessions',
        'GET /api/interview-sessions/{sessionId}',
        'GET /api/interview-sessions/{sessionId}/result',
        'POST /api/interview-sessions/{sessionId}/submit',
        'GET /api/health',
        'GET /api/quizzes'
      ])
    );
  });

  it.each(pairs)('%s', (_name, nodeRef, springRef) => {
    // The success status code and the response schema name must match, so the same client code works against either runtime.
    expect(nodeRef).not.toBe('');
    expect(springRef).toBe(nodeRef);
  });
});
