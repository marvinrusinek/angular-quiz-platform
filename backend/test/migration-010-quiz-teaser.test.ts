import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fromPool } from '../src/db/database';
import { migrate, migrationsDirectory } from '../src/db/migrate';
import { loadQuizBankFromDatabase } from '../src/quiz/quiz.db-source';
import { makeTempDir, removeTempDir } from './helpers/db';
import { createTestPool } from './helpers/pg-mem-pool';

/**
 * Migration 010 (quizzes.teaser) against a DISPOSABLE, LOCAL, in-memory Postgres (pg-mem), never the real Neon database.
 *
 * Applies 001-009 first, seeds rows the way the real bank already has them, THEN applies 010, so the backfill runs against
 * real matching rows. Also pins the teaser wording to the first-paint catalog the Angular app ships, so the database and the
 * frontend cannot drift apart.
 */
const CLOCK = () => 1_700_000_000_000;

/** The 20 approved teasers: [quiz_id, teaser]. */
const EXPECTED: ReadonlyArray<readonly [string, string]> = [
  [
    "typescript",
    "Put your TypeScript skills to the test and write safer code."
  ],
  [
    "create-first-app",
    "Ready to build your first Angular application?"
  ],
  [
    "templates",
    "Shape what appears on screen: how fluent are you in Angular templates?"
  ],
  [
    "dependency-injection",
    "Find out how confidently you can wire up your Angular services."
  ],
  [
    "component-tree",
    "Keep every branch of your component tree tidy and connected."
  ],
  [
    "router",
    "Navigate your way through Angular's routing challenges."
  ],
  [
    "material",
    "Check your eye for polished, accessible Material interfaces."
  ],
  [
    "forms",
    "Craft forms that guide users smoothly and catch mistakes early."
  ],
  [
    "angular-cli",
    "Master the Angular CLI and streamline your development workflow."
  ],
  [
    "change-detection",
    "Do you know exactly when and why Angular updates the screen?"
  ],
  [
    "http",
    "Connect your Angular app to the outside world, the right way."
  ],
  [
    "testing",
    "How confident are you in testing your Angular applications?"
  ],
  [
    "performance",
    "Give your Angular apps a speed boost and see what you know."
  ],
  [
    "rxjs",
    "Challenge yourself to think reactively with RxJS."
  ],
  [
    "signals",
    "Think in signals: how far can your reactive skills go?"
  ],
  [
    "component-architecture",
    "Design Angular apps that stay clean as they grow."
  ],
  [
    "dependency-injection-advanced",
    "Take your dependency injection knowledge to the next level."
  ],
  [
    "directives",
    "Show you can make your templates smart and dynamic."
  ],
  [
    "pipes",
    "Present data exactly the way your users need to see it."
  ],
  [
    "design-patterns",
    "Apply time-tested patterns to write Angular code that lasts."
  ]
];

let tempDir: string;
beforeEach(() => { tempDir = makeTempDir(); });
afterEach(() => removeTempDir(tempDir));

function copyMigrations(destDir: string, include: (version: number) => boolean): void {
  mkdirSync(destDir, { recursive: true });
  const real = migrationsDirectory();
  for (const file of readdirSync(real)) {
    const match = /^(\d+)_/.exec(file);
    if (match && include(Number(match[1]))) copyFileSync(resolve(real, file), resolve(destDir, file));
  }
}

const freshDb = () => fromPool(createTestPool().pool, "pg-mem");

async function seed(
  db: ReturnType<typeof freshDb>,
  quizId: string,
  order: number,
  summary = `summary of ${quizId}`
): Promise<void> {
  await db.query(
    `INSERT INTO quizzes (quiz_id, milestone, summary, image, difficulty, facts_json, display_order, status)
     VALUES ($1, $2, $3, $4, 'beginner', '["fact"]', $5, 'active')`,
    [quizId, `Title ${quizId}`, summary, `assets/images/${quizId}.webp`, order]
  );
}

describe('010_quiz_teaser: against a disposable local (pg-mem) database only', () => {
  it('is the only migration numbered 010 and follows 001-009', () => {
    const files = readdirSync(migrationsDirectory());
    expect(files.filter((f) => f.startsWith('010_'))).toEqual(['010_quiz_teaser.sql']);
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      expect(files.some((f) => f.startsWith(String(n).padStart(3, '0') + '_'))).toBe(true);
    }
  });

  it('adds a NULLABLE teaser column and applies as version 10', async () => {
    const dir = resolve(tempDir, 'all');
    copyMigrations(dir, () => true);
    const db = freshDb();
    const applied = await migrate(db, { directory: dir, now: CLOCK });
    expect(applied[applied.length - 1]).toBe(10);
    await seed(db, 'no-teaser', 0);
    const { rows } = await db.query<{ teaser: string | null }>('SELECT teaser FROM quizzes WHERE quiz_id = $1', ['no-teaser']);
    expect(rows[0]!.teaser).toBeNull(); // nullable, no default
  });

  it('backfills exactly the 20 approved teasers and changes nothing else', async () => {
    const pre = resolve(tempDir, 'pre');
    copyMigrations(pre, (v) => v < 10);
    const db = freshDb();
    expect(await migrate(db, { directory: pre, now: CLOCK })).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    let order = 0;
    for (const [quizId] of EXPECTED) await seed(db, quizId, order++, `detailed summary of ${quizId}`);
    await seed(db, 'not-listed', order++);
    const before = (await db.query(
      'SELECT quiz_id, milestone, summary, image, difficulty, facts_json, display_order, status FROM quizzes ORDER BY quiz_id'
    )).rows;

    const all = resolve(tempDir, 'all');
    copyMigrations(all, () => true);
    expect(await migrate(db, { directory: all, now: CLOCK })).toEqual([10]);

    const after = (await db.query(
      'SELECT quiz_id, milestone, summary, image, difficulty, facts_json, display_order, status FROM quizzes ORDER BY quiz_id'
    )).rows;
    expect(after).toEqual(before); // summary, title, image, difficulty, facts, order, status: untouched

    const teasers = (await db.query<{ quiz_id: string; teaser: string | null }>('SELECT quiz_id, teaser FROM quizzes')).rows;
    const byId = new Map(teasers.map((r) => [r.quiz_id, r.teaser]));
    for (const [quizId, teaser] of EXPECTED) expect(byId.get(quizId)).toBe(teaser);
    expect(byId.get('not-listed')).toBeNull(); // an unlisted quiz is left alone
  });

  it('never overwrites a teaser that is already set, but fills a blank one', async () => {
    const pre = resolve(tempDir, 'pre');
    copyMigrations(pre, (v) => v < 10);
    const db = freshDb();
    await migrate(db, { directory: pre, now: CLOCK });
    await db.query("ALTER TABLE quizzes ADD COLUMN teaser TEXT"); // as migration 010 would, so the pre-set values can exist
    await seed(db, 'typescript', 0);
    await seed(db, 'rxjs', 1);
    await db.query("UPDATE quizzes SET teaser = 'Set by someone else.' WHERE quiz_id = 'typescript'");
    await db.query("UPDATE quizzes SET teaser = '   ' WHERE quiz_id = 'rxjs'");

    const sql = readFileSync(resolve(migrationsDirectory(), "010_quiz_teaser.sql"), "utf8");
    for (const statement of sql.split(";").map((s) => s.trim()).filter((s) => /^UPDATE/m.test(s))) await db.query(statement);

    const rows = (await db.query<{ quiz_id: string; teaser: string }>('SELECT quiz_id, teaser FROM quizzes')).rows;
    const byId = new Map(rows.map((r) => [r.quiz_id, r.teaser]));
    expect(byId.get('typescript')).toBe('Set by someone else.');
    expect(byId.get('rxjs')).toBe(EXPECTED.find(([id]) => id === 'rxjs')![1]);
  });

  it('is safe to run twice (ADD COLUMN IF NOT EXISTS, targeted UPDATEs)', async () => {
    const dir = resolve(tempDir, 'all');
    copyMigrations(dir, () => true);
    const db = freshDb();
    await migrate(db, { directory: dir, now: CLOCK });
    await seed(db, 'typescript', 0);
    const sql = readFileSync(resolve(migrationsDirectory(), "010_quiz_teaser.sql"), "utf8");
    const run = async () => { for (const statement of sql.split(";").map((s) => s.trim()).filter((s) => /^(ALTER|UPDATE)/m.test(s))) await db.query(statement); };
    await run();
    await run();
    const { rows } = await db.query<{ teaser: string }>('SELECT teaser FROM quizzes WHERE quiz_id = $1', ['typescript']);
    expect(rows[0]!.teaser).toBe(EXPECTED.find(([id]) => id === 'typescript')![1]);
  });

  it('every approved teaser is 45-85 characters, unique, and free of leading/trailing whitespace', () => {
    const texts = EXPECTED.map(([, text]) => text);
    expect(new Set(texts).size).toBe(20);
    for (const text of texts) {
      expect(text).toBe(text.trim());
      expect(text.length).toBeGreaterThanOrEqual(45);
      expect(text.length).toBeLessThanOrEqual(85);
    }
  });

  it('the migration file carries exactly these teasers (nothing else drifted in)', () => {
    const sql = readFileSync(resolve(migrationsDirectory(), "010_quiz_teaser.sql"), "utf8");
    const found = [...sql.matchAll(/SET teaser = '((?:[^']|'')*)' WHERE quiz_id = '([^']+)'/g)].map((m) => [m[2]!, m[1]!.split("''").join("'")]);
    expect(found).toEqual(EXPECTED.map(([id, text]) => [id, text]));
  });

  it('matches the first-paint catalog shipped with the Angular app, quiz by quiz', () => {
    const catalog = readFileSync(resolve(__dirname, '..', '..', 'src', 'app', 'shared', 'data', 'quiz-catalog-metadata.ts'), 'utf8');
    const entries = [...catalog.matchAll(/quizId:\s*'([^']+)'[\s\S]*?teaser:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)].map((m): [string, string] => [m[1]!, (m[2] ?? m[3] ?? "").split("\\'").join("'")]);
    expect(new Map(entries)).toEqual(new Map(EXPECTED.map(([id, text]): [string, string] => [id, text])));
  });
});

describe('the quiz source passes the teaser through unchanged (validation trims it)', () => {
  it('returns the stored teaser, NULL and blank values as stored', async () => {
    const dir = resolve(tempDir, 'all');
    copyMigrations(dir, () => true);
    const db = freshDb();
    await migrate(db, { directory: dir, now: CLOCK });
    await seed(db, 'with-teaser', 0);
    await seed(db, 'null-teaser', 1);
    await seed(db, 'blank-teaser', 2);
    await db.query("UPDATE quizzes SET teaser = 'A teaser.' WHERE quiz_id = 'with-teaser'");
    await db.query("UPDATE quizzes SET teaser = '  ' WHERE quiz_id = 'blank-teaser'");
    const source = await loadQuizBankFromDatabase(db);
    const quizzes = source.quizzes as ReadonlyArray<{ quizId: string; teaser: unknown }>;
    const byId = new Map(quizzes.map((q) => [q.quizId, q.teaser]));
    expect(byId.get('with-teaser')).toBe('A teaser.');
    expect(byId.get('null-teaser')).toBeNull();
    expect(byId.get('blank-teaser')).toBe('  '); // blank is normalized to null later, by validateAndNormalize
  });
});
