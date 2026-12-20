import { loadNodeSpec, loadSpringSpec, walk, type Json } from './helpers/openapi';

/**
 * T12: the API documents must never carry sensitive data. Token-related FIELD NAMES are legitimate (`sessionToken`, `retrievalToken`,
 * `questionReceipt`); what is forbidden is an actual credential or personal value, any example payload, and correctness or explanation
 * fields on the schemas that are served BEFORE an answer is submitted.
 */

const specs: [string, Json][] = [
  ['node-openapi.yaml', loadNodeSpec()],
  ['spring-openapi.json', loadSpringSpec()]
];

/** Schemas served before submission or to anyone: they may not carry which option is right, nor an explanation. */
const PRE_ANSWER_SCHEMAS = [
  'ActiveInterviewSessionDto',
  'ActiveInterviewQuestionDto',
  'ActiveInterviewOptionDto',
  'ActiveInterviewAnswerDto',
  'TopicQuizQuestionsDto',
  'TopicQuizQuestionDto',
  'TopicQuizOptionDto',
  'QuizMetadataDto',
  'QuizzesListBody',
  'QuizResourcesBody',
  'QuestionStartedDto',
  'AttemptIssuedDto'
];
const ANSWER_KEY_NAME = /correct|explanation|answerKey|isRight|solution/i;
/** `correctCount` is a COUNT of how many options are right (the UI needs it for multi-answer questions), never which ones. */
const ALLOWED_PRE_ANSWER = new Set(['correctCount']);

describe.each(specs)('%s carries no sensitive data', (_name, spec) => {
  it('has no example payloads at all', () => {
    const found: string[] = [];
    walk(spec, (key, _v, path) => {
      if (key === 'example' || key === 'examples') found.push(path);
    });
    expect(found).toEqual([]);
  });

  it('has no credential-, email- or token-shaped VALUE anywhere', () => {
    const text = JSON.stringify(spec);
    const patterns: [string, RegExp][] = [
      ['a JWT', /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
      ['an email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
      ['a long hex or base64 secret', /"[A-Za-z0-9+/_=-]{40,}"/],
      ['a bearer credential value', /Bearer\s+[A-Za-z0-9._~+/-]{12,}/],
      ['a private key', /BEGIN [A-Z ]*PRIVATE KEY/],
      ['an Authorization value', /"Authorization"\s*:\s*"[^"]{8,}"/]
    ];
    const hits = patterns.filter(([, re]) => re.test(text)).map(([label]) => label);
    expect(hits).toEqual([]);
  });

  it('exposes no correctness or explanation field on a schema served before an answer is submitted', () => {
    const schemas = (spec['components']?.['schemas'] ?? {}) as Record<string, Json>;
    const problems: string[] = [];
    for (const name of PRE_ANSWER_SCHEMAS) {
      const schema = schemas[name];
      if (!schema) continue;
      for (const prop of Object.keys(schema['properties'] ?? {})) {
        if (ANSWER_KEY_NAME.test(prop) && !ALLOWED_PRE_ANSWER.has(prop)) problems.push(`${name}.${prop}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('proves the guard works: the post-submission schemas DO carry them', () => {
    const schemas = (spec['components']?.['schemas'] ?? {}) as Record<string, Json>;
    const review = schemas['InterviewReviewQuestionDto'];
    expect(Object.keys(review?.['properties'] ?? {})).toEqual(expect.arrayContaining(['correctOptionIds', 'explanation']));
  });

  it('documents credentials only as header or security-scheme names, never with a default or enum value', () => {
    const offenders: string[] = [];
    walk(spec, (key, value, path) => {
      if ((key === 'default' || key === 'enum') && /token|receipt|authorization|secret|password/i.test(path)) offenders.push(`${path}: ${JSON.stringify(value)}`);
    });
    expect(offenders).toEqual([]);
  });
});
