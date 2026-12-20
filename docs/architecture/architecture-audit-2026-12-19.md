# Angular Quiz Platform — architecture audit (2026-12-19)

Read-only audit of the repository at main `73b4e237` (Angular 22.1.0, `@ngrx/signals` 22.0.x, RxJS 7.8, TypeScript 6, Jest 30, Playwright 1.60, GSAP 3.15). Counts are grep- or script-based and approximate unless stated. Findings were gathered by five parallel inspectors and one spot-check (see "Method and limits"). No source, dependency, database or deployment was changed.

Status legend: **Implemented**, **Partially implemented**, **Recommended**, **Not applicable**. Priority H/M/L. Effort S (< 1 day), M (1–3 days), L (> 3 days).

## 1. Executive summary

The application is already modern. Signals, standalone components, explicit OnPush, zoneless change detection, signal inputs/outputs and the new template control flow are complete. Remaining work is structural and about enforcement:

- Folder layout (stray top-level `components/`, `directives/`, `animations/`, `router/`; near-empty `core/`; feature and infrastructure code inside `shared/`).
- Boundary enforcement (an architecture spec exists, but it does not cover non-UI `shared` importing features, and there is no lint-based enforcement).
- A few subscription teardown candidates, and the QQC `loading`-flag defect (TODO #87).
- Router modernisation (scroll restoration, input binding, titles).
- API contracts (no OpenAPI, no runtime DTO validation).
- Five very large services/components.

Not worth doing: `exhaustMap` for submissions, a blanket Signal Forms migration for the quiz option forms, a microservice split, further `@defer`/`injectAsync` work (negligible measured benefit), and removing the explicit `standalone: true` declarations.

## 2. Audit areas

### 2.1 Folder structure and modular architecture — Partially implemented
Current top level of `src/app`: `animations/` (1 file), `components/` (code-snippet, 4 dialogs, google-spinner, scroll-down-indicator, theme-toggle), `core/` (only `feedback/feedback-policy.service` and `routing/quiz-session-prefetch`), `directives/` (5), `features/` (6: certificates, interview, progress, quiz-selection, topic-quiz, weak-areas-practice), `router/` (`quiz-routing.routes.ts` + 9 specs), `shared/`, plus `app.component.*`. Path aliases `@core/*`, `@features/*`, `@shared/*` exist in `tsconfig.json`.

Import graph (1726 production edges):
- shared → features: 4 edges, all into `features/topic-quiz` (`shared/utils/question-attempt.ts` → verdict services and `authorized-correctness.ts`; `shared/utils/verdict-notice.ts` → `question-verdict.types.ts`; `shared/utils/heading-inputs.ts` → `authorized-correctness.ts`). shared → core: 0. core → features: 0.
- Feature → feature: 15 pairs (largest: quiz-selection → progress 8; certificates → interview 4; progress → interview 4; quiz-selection → certificates 4; topic-quiz → progress 4).
- Folder-level cycles: certificates ↔ interview, progress ↔ interview, progress ↔ topic-quiz, weak-areas-practice ↔ progress, shared ↔ topic-quiz, shared ↔ directives/components.
- File-level cycles: 15 found (e.g. `shared/models/OptionBindings.model.ts` ↔ `directives/highlight-option.directive.ts`; `quiz.service` ↔ `quiz-scoring.service`; verdict adapters). One `shared/models/index.ts` self-loop may be a script artifact and must be verified.
- Misplaced: `shared/services/features/assessment`, `shared/data/quiz-catalog-metadata.ts` (feature content), and infrastructure sitting in `shared` (`shared/http`, `shared/tokens`, `shared/services/api`, `shared/services/ui/pwa-update`).
- Enforcement: `src/architecture/dependency-boundaries.spec.ts` and `path-aliases.spec.ts` exist. The first classifies files into areas (core, shared-ui, shared, app-shell and 8 feature areas), forbids `core` and `shared/ui` from importing a feature area, allows feature-to-feature imports only along documented dependencies, and checks no documented dependency is stale. It does **not** forbid non-UI `shared` → features. `interview-backend-boundary.spec.ts` guards Interview-mode imports. There is no ESLint, madge or dependency-cruiser configuration. (One inspector initially missed these specs; this was corrected by direct inspection.)

Recommendation: extend the spec (T2), then restructure (T8/T9, plan in `architecture-migration-plan-2026-12-19.md` once approved). Priority H (spec) / M (moves). Risk: lazy-route chunking, Jest `moduleNameMapper` and tsconfig alias sync, SCSS relative `@use` paths.

### 2.2 Standalone architecture — Implemented (COMPLETE, no change required)
84 decorators: 76 `@Component`, 8 `@Directive`, 0 `@Pipe`. 83 concrete declarations carry an explicit `standalone: true`; 0 use `standalone: false`; no `NgModule`s (grep hits are comments only). `tsconfig.json` sets `strictStandalone`, `strictTemplates`, `strictInputAccessModifiers`.

**Intentional exception:** `BaseQuestion` (`features/topic-quiz/session/components/question/base/base-question.ts:39-40`, `@Directive() export abstract class BaseQuestion<T extends OptionClickEvent = OptionClickEvent>`) is an abstract, selector-less base class that carries no `standalone` key. It is never declared or imported itself; its concrete subclasses (`AnswerComponent`, `QuizQuestionComponent`) are components that declare `standalone: true`. The bare `@Directive()` stays unchanged. Count therefore reads **83/83 concrete declarations plus one abstract base class**. (Whether adding `standalone: true` to an abstract base would be rejected by the compiler was NOT verified against the installed compiler and is not claimed.) The explicit `standalone: true` style is the owner's preference and stays.

### 2.3 Change detection — Implemented
76 of 76 `@Component`s use `ChangeDetectionStrategy.OnPush`; no `Default`. `src/main.ts` calls `provideZonelessChangeDetection()`. Generic zoneless + OnPush risk (state mutated outside signals does not re-render) was not found in a specific case.

### 2.4 Signals — Implemented
319 `signal()`, 432 `computed()`, ~62 `effect()` call sites, 6 `linkedSignal`, 8 `toSignal`, 60 `toObservable`. One `@ngrx/signals` store (`InterviewHistoryStore`, component-scoped).
- Input-mirroring effects that could be `linkedSignal`: `statistics.component.ts:59-60,221-229` and `summary-report.component.ts:54-55,75-82` (the `initComponent()` side effect must stay).
- Legitimate effects: storage persistence in `quiz-selection.component.ts:314,323`; `introduction.component.ts:322` service sync.
- `option-ui-sync-effects.service.ts` (8 mirror/sync effects) is tangled with the load-bearing verdict and flash logic: leave alone without characterization tests.
- Template method calls inside `@for`: `interview-topic-trends.component.html:145-146,188,228,238,290`, `interview-history.component.html:138,155,156`, `interview-review.component.html:15`, `performance-trends.component.html:131,167`. Precompute into the existing `computed` rows. 79 `get` accessors exist; which are read by templates was not audited.
Recommendation: L–M, S per component, low risk. Do not touch the three load-bearing BehaviorSubjects. No blanket conversion.

### 2.5 RxJS subscriptions — Partially implemented
130 `.subscribe(` (about 55 files), 100 `takeUntilDestroyed`, 92 `DestroyRef`, 100 `firstValueFrom`, 7 `ngOnDestroy`. GSAP tweens all have `kill()`/`revert()`; timers and listeners are mostly cleaned. The no-teardown list came from a crude heuristic: **candidates, not confirmed leaks**.
- `quiz-setup.service.ts:309,320` (`selectedOption$`, `currentQuestion$`) not added to `host.subscriptions`, while `:284,:290` are.
- `timer.service.ts:88,106,412`: `stopTimer$` subscribed in two methods and assigned to the same field; a second call would orphan the first (possible duplicate handler).
- `scoreboard.component.ts:184` streams without visible teardown; `quiz.component.ts:1446` click listener on an element appended to `document.body` (verify removal on destroy).
- Constructor subscriptions in root services (`quiz.service.ts:451`, `selectedoption.service.ts:554,560`) are bounded by app lifetime.
- Nested-subscribe candidates to review manually: `quiz-setup-data.service.ts:324-394`, `qqc-explanation-display.service.ts:1055`.
Recommendation: verify, then fix the two `quiz-setup`/`timer` items (M, S, medium risk: load-bearing path). Tests: route leave/re-enter subscription counts and a timer double-init test.

### 2.6 `@defer` — Partially implemented
Existing: `results.component.html` lines 151, 162, 176, 191, 204 (`on viewport`, placeholder `aria-busy` div and shared `@error`) and 228 (`on idle`, challenge); `quiz-selection.component.html:491` (`on idle`, scroll indicator). Certificate and interview pages are route-lazy; the image preview is dynamically imported with gsap; Learning Resources is already deferred. Remaining candidate: the achievements catalog only (about 5–20 KB; keep the unlocked announcement eager). Accessibility notes: a static `aria-busy="true"` placeholder announces nothing and is never cleared; placeholders should reserve the content's height.
Measured: `main-*.js` 455,599 B plus about 495 KB of statically imported shared chunks, roughly 950 KB raw initial JS (a stats build was not run). Recommendation: L, S.

### 2.7 Router — Partially implemented
`provideRouter(routes, withPreloading(QuizSessionPrefetchStrategy))`. Not used: `withComponentInputBinding`, `withInMemoryScrolling`, `withViewTransitions`, `withRouterConfig`, a `TitleStrategy`; 0 per-route `title` in the route files (but a `topic-quiz-document-title` e2e spec exists, so titles may be managed elsewhere: verify first). 25 lazy `loadComponent`/`loadChildren`. Guards: 6 class `canActivate` guards plus 1 functional; no `canMatch`/`canDeactivate`. One resolver (`QuizResolverService`). About 30 files read `ActivatedRoute` snapshot/params (mostly services/guards; input binding applies only to page components). Scroll is manual (10 files). GitHub Pages: `baseHref: /angular-quiz-platform/`, `stage-ghpages.js` copies `index.html` to `404.html` and checks they are identical.
Recommendation: M, S–M, medium risk (manual scroll code and guards read snapshots). Defer view transitions (GSAP/Material animation interaction).

### 2.8 Signal and model inputs — Implemented
161 `input()`, 23 `input.required()`, 54 `output()`, about 20 `model()`, 74 `viewChild/contentChild`. 0 legacy `@Input`/`@Output`/`EventEmitter`/`@ViewChild`/`@HostBinding`; 0 `[( )]` bindings. 3 `@HostListener` remain (`scroll-down-indicator` ×2, `interview-session` keydown). `model()` is used in `base-question.ts:72-81`, `answer.component.ts:79-80`, `quiz-question.component.ts:125,134` as writable inputs: model() is justified only where a child writes and a parent listens to the `xChange` output; otherwise use `input()` + local signal/`linkedSignal`. Recommendation: audit each `model()` (L, S).

### 2.9 Template control flow — Implemented
266 `@if`, 61 `@for`, 8 `@switch`, 10 `@defer`; no `*ngIf/*ngFor/*ngSwitch`. `@for` tracking is by stable ids except two read-only sparkline loops using `track $index`. Only 1 `@empty` across about 54 loops. Recommendation: add `@empty`/empty-state handling where a list can be empty (interview history, topic performance, performance insights, quiz-selection search results, nav menu), each with an a11y test (L–M, S, low risk, screen-reader sensitive).

### 2.10 Dependency injection and guards — Mostly implemented
855 `inject()`; 1 root `@Injectable` still using constructor injection (`answer-evaluation.service.ts:47`); services mostly `@Service()` (164). Guards: convert the 6 class guards to `CanActivateFn` (L, S, low). About 22 lazy `injector.get(...)` calls break DI cycles (`quiz-scoring.service`, `quiz.service`, `option-lock-policy.service`, `explanation-display-state.service`, `score-analysis.service`): a real smell, high risk to untangle while load-bearing — leave. 4 `InjectionToken`s. No auth/role guards recommended.

### 2.11 Duplicate submission — Partially implemented (well covered)
- Topic Quiz `/check`: generation counter drops stale responses, settled/expired/identical verdicts served locally, `timeout(...)`, full-selection resend (idempotent). `exhaustMap` would be wrong (a later selection must go through). `switchMap` per question key would only add cancellation of superseded requests (L).
- Interview final submit: `submitStarted` flag and `_submitting` guard returning the cached result. Answer saves serialized.
- Certificate claim: `_busy` signal with disabled button; an optional early `if (_busy()) return` second layer (L).
- Backend: unique idempotency keys (Node migrations 007 and 009, Spring mirror), email-pending unique index, one certificate per email. Not verified: server-side idempotency of interview `/submit` finalize.
No `exhaustMap` work required.

### 2.12 Forms — Partially implemented
Interview Builder uses Signal Forms (`build-your-interview.component.ts:16-22,326-356`, manual wiring, no `Field` directive because of custom chips): preserve. The Topic Quiz introduction uses `form(this.preferences)`. Reactive Forms remain only in the quiz session option forms (`base-question.ts`, `quiz-question`, `shared-option`, `answer`, `option-item`, qqc services); 0 `NonNullableFormBuilder`, 0 `getRawValue`. Do not migrate these now (coupled to lock/feedback services, high risk); optionally type controls (L).

### 2.13 HTTP architecture — Partially implemented
`provideHttpClient(withFetch(), withInterceptors([apiErrorInterceptor]))`; one functional dev-logging interceptor selecting by `req.url.startsWith(API_BASE_URL | INTERVIEW_API_BASE_URL)`; 0 `HttpContextToken`; no retry operators; per-call timeouts only (60 s session create, 45 s question load); no `AbortSignal`. Cold-start resilience is good (`interview-warmup-coordinator.service.ts`, `warmUp()`, health checks in `render.yaml`). Recommendation: `HttpContextToken` (`API_TARGET`) set by the two API services (M, S, low), keeping destination checks for anything security-related; keep POST/PUT retries off.

### 2.14 Large components and services — Recommended
19 non-spec `.ts` files exceed 1000 lines. Largest: `soc-answer-processing.service` 2001, `shared-option-binding.service` 1817, `quiz.service` 1633, `option-item.component` 1613, `quiz-dot-status.service` 1516, `quiz-selection.component.ts` 1491 (plus `.scss` 1706 and `.html` 494), `quiz.component` 1475, `selectedoption.service` 1459, `option-interaction.service` 1371, `explanation-formatter.service` 1330.
| File | Lines | `inject()` | Notes |
|---|---|---|---|
| QuizService | 1633 | 11 (+8 ctor params) | ~82 methods |
| QuizComponent | 1475 | 27 | god host, 62 lines over 120 chars |
| QuizNavigationService | 913 | 14 | 9 very long methods |
| SharedOptionComponent | 887 | 24 (+15 private params) | ~70 methods |
| QqcQuestionLoaderService | 933 | 11 | ~58 methods; `qqc-ql-stream` 1010 |
Extraction boundaries (cohesive, public names kept): QuizService → question access/index mapping, persistence keys, score bookkeeping (shuffle/fetch into `quiz-data-loader`); QuizComponent → route/param, timer/expiry, dot/progress helpers (signals and template stay); QuizNavigationService → next/previous, jump/refresh-restore, end-of-quiz flows; SharedOptionComponent → click/feedback/explanation glue into the orchestrator; `quiz-selection` → hero and tile-grid child components and per-child SCSS.

**TODO #87 — QQC loading-state restoration.** The label `#87` is not present in the repository. Facts from the code: `QqcOrchLifecycleService.setupFirstQuestionData` (`qqc-orch-lifecycle.service.ts:183`) calls `setLoading(true)` unconditionally, synchronously, before `initializeQuiz()`; `runLoadQuestion`'s `finally` (`qqc-orch-question-load.service.ts:150-153`) and the loader (`qqc-question-loader.service.ts:559,715`) call `setLoading(false)`; `:260` sets it true again on a non-preserved load. The flag has several writers and no ownership. See the implementation record below for the evidence-based result.

### 2.15 Angular Resource API — Available, not adopted
Installed `@angular/core` 22.1.0 exports `resource` (core.d.ts:7420), `rxResource` (rxjs-interop.d.ts:189) and `httpResource` (common http.d.ts:2534); all `@publicApi 22.0`. `httpResource` is HttpClient-backed (interceptors apply). Only suitable read-only GET: `topic-quiz-resources.service.ts:78`; `topic-quiz-questions.service.ts:168` and the health/warm-up pings are not suitable. Optional pilot only (L, S, low–medium). Do not touch `/check`, submit or claim flows.

### 2.16 Lazy services (`injectAsync`) — Available, negligible benefit
`injectAsync` is declared in `core.d.ts:802-803` (`@publicApi 22.0`, stable); requires a root-provided service; 0 uses. GSAP is already lazy (72 KB chunk), prism sits only in lazy routes, no PDF/canvas libraries. Candidate services are already inside lazy route chunks (under 10 KB real benefit). Defer.

### 2.17 API Model-Adapter pattern — Partially implemented
DTOs in `shared/models/api/interview-api.dto.ts`; view models in `models/interview/interview-view-models.ts`; field-by-field mappers in `interview-api.mappers.ts`, `interview-builder-request.mapper.ts`, `interview-result-history.adapter.ts`, `api-verdict.adapter.ts`. No runtime validation (no zod/valibot); error bodies cast at `interview-api.errors.ts:50`; the one `any` at an HTTP boundary is `quiz-data-loader.service.ts:540,547`. Node and Spring implement the same `/api/interview-sessions` surface and `cross-runtime-parity.yml` + `scripts/parity/run.js` compare them. Recommendation: type guards or a light schema parse on session/result DTOs, failing closed (M, M, low–medium).

### 2.18 Swagger/OpenAPI — Recommended
Nothing exists (no springdoc, swagger, openapi files, zod). Strategy: Spring `springdoc-openapi` enabled in dev/test only (disabled in production); Node hand-written `openapi.yaml` for the shared surface; Spectral lint plus a Node-vs-Spring spec diff in the parity workflow; optional `openapi-typescript` generation with a drift check. Protect private content: schema-only for question/option/answer fields, no `example:` values from the bank; do not publish `/quizzes/:id/check`, review endpoints or `/certificate-claims*`/`/certificates/me` token mechanics; document tokens as opaque; never include `TOPIC_QUIZ_RECEIPT_SECRET`; do not reference `backend/private`, seeds or data. (M, M, low.)

### 2.19 Microservices — Assessed (do not split)
Service-based architecture with a shared Neon PostgreSQL, not true microservices. Node (`backend/`) owns the quiz bank, resources, attempts/receipts, certificate claims and the migrations (`backend/src/db/migrate.ts`, `001`–`010`); Spring (`backend-spring/`) owns the Interview session lifecycle in production with `ddl-auto=validate` and duplicates the interview routes for parity. Risks: a Node migration can break Spring's startup validation; shared `TOPIC_QUIZ_RECEIPT_SECRET`; two implementations of builder/scoring logic; shared Neon connection limits. Independent Dockerfiles and `render.yaml` services exist (Spring `autoDeploy: false`). No request ids, structured logging or metrics. Recommendation: keep both services and the one database; document an expand-only migration rule and migration-first deploy order; add request-id header and structured logging on both (L–M, S); do not extract certificate/notification until it is enabled with real traffic.

### 2.20 Code quality and maintainability — Partially implemented
- `tsc --noUnusedLocals --noUnusedParameters`: 63 TS6133 and 1 TS6192 (top: `quiz-selection.component.ts` 7, `cqc-orchestrator.service.ts` 6, `selection-message.service.ts` 4, `qqc-orch-click.service.ts` 4, `option-ui-sync.service.ts` 4). Intentional `_`-prefixed parameters must be kept. (L, S.)
- Short identifiers: `idx` 521 lines, `q` 131, `opt` 183: rename only in touched code.
- Line length: 2525 lines over 100 characters and 1408 over 120 (many are comments; top files `quiz-catalog-metadata.ts`, `quiz.component.ts`, `quiz-selection.component.scss/.html`). Do not reformat screen-reader-sensitive templates; no hard lint rule.
- Comments: highest ratios in `heading-model.ts` (0.66), `api-base-url.token.ts` (0.61); 92 `TODO #` markers; stale candidates: `hero-parallax.ts:10` (TEMPORARY, TODO #66), `shared-option-explanation.service.ts:429`, `answer-evaluation.service.ts:122`. Narrator-experiment comments record real-device decisions: keep.
- Inline templates/styles: 7 and 6 components (not opened): extract only if over about 30 lines.
- Duplicates: only the two shuffle implementations (`quiz-data-loader.service.ts:417`, `assessment-builder.service.ts:291`) are a likely shared-helper candidate.
- Test coverage: 374 spec files in `src`; architecture specs above; 12 Playwright a11y specs; Jest a11y specs by name (interview history, results hamburger); `docs/accessibility` has 21 notes. Gap: no spec maps each accessibility doc to a test.
- `any`: about 953 lines in 111 non-spec files (crude); 0 `@ts-ignore`/`@ts-expect-error`; no stray `console.log`.

## 3. Consolidated prioritised task table

| ID | Task | Pri | Effort | Risk | Target |
|---|---|---|---|---|---|
| T1 | TODO #87 loading-flag fix and regression tests | H | S | Medium | Dec 19–20 |
| T2 | Extend architecture spec: non-UI `shared` may not import features; record the 4 existing violations as explicit temporary exceptions | H | S | Low | Dec 19–20 |
| T3 | `HttpContextToken` for the interceptor, with test | M | S | Low | by Dec 31 |
| T4 | Verify, then fix `quiz-setup` and timer subscription candidates | M | S | Medium | by Dec 31 |
| T5 | Remove 63 unused locals; convert 6 class guards to functional guards | L | S | Low | by Dec 31 |
| T6 | `@empty` states and computed labels in interview lists, with a11y tests | L–M | S | Low | by Dec 31 |
| T7 | Request-id and structured logging on both backends | L–M | S | Low | by Dec 31 if time allows |
| T8 | Resolve the 4 shared→feature violations by correct ownership; verify Achievements ownership | M–H | M | Medium | pending migration-plan approval |
| T9 | Folder restructure to `core/`, `features/`, `shared/` (+ root files) | M | M | Medium | pending migration-plan approval |
| T10 | Router: scroll restoration, input binding, titles | M | S–M | Medium | January |
| T11 | DTO runtime validation | M | M | Low–Med | January |
| T12 | OpenAPI (Spring dev-only, Node hand-written, CI diff) | M | M | Low | January |
| T13 | Decompose QuizService, QuizComponent, QuizNavigationService, SharedOption and the 1000+ line services (one concern per release) | M | L | High | start in January; not all deferred to February |
| T14 | `any` burn-down; `httpResource` pilot | L | L / S | Med / Low | later |

Do not do: remove `standalone: true`, add `exhaustMap`, migrate the quiz option forms to Signal Forms, split into microservices, add view transitions, adopt `injectAsync`, break the `injector.get` cycles.

### Status reconciliation, 2026-12-20 (assessed or documented, NOT implemented)

Vocabulary: **assessed** (findings only), **implemented**, **verified** (automated tests), **deployed**. Reuse the findings named here and go straight to implementation; do not repeat the audit.

| Item | Status | Remaining code change | Findings | Priority |
|---|---|---|---|---|
| #79 Email a Friend Narrator rectangle (Results) | Assessed only, no fix. Tab works; Scan-Mode Down Arrow fails; experiments A-D, rounds 1-3 and hiding the Scroll-down button all failed | A markup/structure that Narrator frames in Scan Mode (none found); next idea is to test the share links as a different native structure, with manual Narrator checks | `docs/accessibility/results-share-email-narrator-rectangle.md` | Medium (one control) |
| Pages not opening from the top (Interview pages, Topic Quiz Introduction) | Assessed only; not reproduced | Reproduce first, then fix (candidate: T10 router scroll restoration); no scrolling code changed | `docs/runbooks/known-issues/scroll-position-on-navigation-2026-12-20.md` | Medium, blocked on a reproduction |
| #63 SPA deep-link 404 on GitHub Pages | Closed as an accepted hosting limitation; the HTTP 404 itself is NOT fixed | None, unless hosting changes (Netlify/Cloudflare Pages rewrites) | `docs/runbooks/spa-routing-github-pages.md` | Low |
| Project-wide circular-dependency audit and CI gate (unnumbered) | Baseline and checker committed; the QCL type-only cycle is FIXED (implemented, deployed) | The other 7 groups / 40 files, then a CI check that fails on a new cycle | `docs/architecture/circular-dependencies-baseline-2026-12-20.md`, `scripts/analyze-import-cycles.js` | Medium |
| CI maintenance | Noted only: `actions/checkout@v4.2.2` targets Node 20; cause of the one failed Docker job unconfirmed | Upgrade the workflow actions; no cause to fix unless it recurs | audit log, 2026-12-20 CI entry | Low |
| T5 remainder | Safe cleanup implemented; functional-guard conversion NOT started (optional) | Convert 6 class guards | T5 entry | Low |
| T6 `@empty` states, T10 router work, T13 decomposition, T14 `any` burn-down | Not started | As in the table above | audit sections 2-3 | T13 later, rest Low |
| `injectAsync()` | Assessed and DECLINED (no measurable benefit; candidates are needed synchronously on the home page) | None | audit log (2026-12-20 assessment; summary in the httpResource entry) | n/a |

Implemented today (for contrast): T3, T5 (safe part), QCL cycle, T7 and the `httpResource()` rollout (2 migrations) are implemented, verified and deployed or committed as the log states; **T11** is implemented and verified (not deployed); **T12** is in progress (slice 1 only). Still owed after deployment: Narrator and mobile checks of the hamburger bar, Topic Trends and the History pages, and a look at the Render log lines for T7. Older open items kept in the project notes (not today's work): #71 PWA foreground update (evaluated, not implemented), #8/#69 StackBlitz, #72 hero Narrator rectangle.

## 4. Proposed folder structure (subject to the migration plan)

```
src/
  main.ts
  app/
    app.component.* app.config / app.routes
    core/        http/ tokens/ api/ pwa-update/ routing/ feedback/
    shared/
      ui/        components/ dialogs/ directives/ animations/   (only feature-independent UI)
      models/  utils/  constants/  styles/  testing/
    features/
      quiz-selection/  topic-quiz/  weak-areas-practice/
      interview/  certificates/  progress/
```
The target is refined by the migration plan: ownership is verified per file, feature-specific code does not enter `shared/ui`, one routing directory only (no `core/router` plus `core/routing`), Achievements ownership is verified, and the 4 shared→feature edges are fixed by moving code to its owner, not by barrel files.

## 5. Phased roadmap

- **Phase 1 (Dec 19–20):** T1, T2 (independent changes) and the migration plan for T8/T9.
- **Phase 2 (Dec 20–31):** T8/T9 after plan approval, then T3–T7.
- **Phase 3 (January, deadline Jan 31):** T10–T13 (start decomposition with the least risky service), then T14 items as time allows.

## 6. Method and limits
Five parallel read-only inspectors plus direct checks (architecture specs, `BaseQuestion`). Counts are approximate. Unverified: where page titles are set, server-side idempotency of interview `/submit`, the consumers of `shared/services/ui`, the writers of each `model()`, a bundle stats build, and the leak candidates (not confirmed leaks).

## 7. Progress log
- **2026-12-20, T5 (safe part) complete** (commit `b0c7c8a3`): 26 unused import statements and 4 unused `const` locals removed (emitted JavaScript identical for 22 of 25 files; the other 3 differ only by the uncalled arrow functions). The remaining `--noUnusedLocals` hits (43 class members, 3 parameters, 3 others: injected dependencies, private effect handles) are intentionally left. The "convert 6 class guards to functional guards" half of T5 stays optional.
- **2026-12-20, QCL type-only cycle complete** (commit `059fce0d`): see [circular-dependencies-baseline-2026-12-20.md](circular-dependencies-baseline-2026-12-20.md). That file also records the new pending item "Project-wide Circular Dependency Audit and CI Enforcement" and the remaining baseline (7 groups, 40 files).
- **2026-12-20, T3 `HttpContextToken` complete** (commit `c096db20`): `API_TARGET` (`'node' | 'spring'`) and `apiContext()` in `core/http/api-target.ts`; all 25 `HttpClient` request sites in the nine API services are tagged; the api-error interceptor validates the real URL with `matchBackendUrl()` (parsed origin plus path-boundary matching) and treats the tag only as a hint (a mismatched tag, an unrelated or deceptive URL or an unset base is not observed, never blocked or modified; untagged requests keep a strict URL fallback). No retries, request IDs or new logging. An architecture spec fails if a request is untagged or tagged for the wrong backend. tsc (app and spec) clean; 220 related suites / 3,508 tests pass; two mutation checks (raw `startsWith`, trusting the tag) are caught.
- **2026-12-20, T7 request IDs and structured logging: implementation and automated verification complete; production deployment and live verification PENDING** (Node, Spring and Angular commits on `main`; see [request-ids-and-structured-logging.md](../runbooks/request-ids-and-structured-logging.md)). Server-generated UUID `X-Request-Id` on every response of both backends (an inbound one is ignored; no new request header, no extra preflight; exposed through CORS without changing the allowed origins or request headers); one structured access line per request with the same fields on both runtimes (`timestamp`, `level`, `message`, `requestId`, `method`, `route` template, `status`, `durationMs`; successful health checks skipped); sanitized exception logging on Node; Spring JSON logging switched on in production only (Oracle `compose.yaml`); Angular's interceptor reads the ID from failed responses. Results: Node `tsc` clean, new test 27/27 and the whole backend suite 1,288 passed / 18 skipped / 0 failed; Spring 68/68 targeted tests (11 new plus the existing CORS, security-header, size-limit and response-policy suites); Angular `tsc` (app and spec) clean and 89 tests passed (`core/http` plus architecture specs); a real Node line and a real Spring line match on all 8 shared fields in name and type. Found and fixed during verification: Express `req.baseUrl` reset after `next(err)` (route template lost `/api`), the Spring response-policy guard's `reset()` dropping `X-Request-Id`, and the `@timestamp` rename needing bracket syntax. Next in the roadmap: T11 (DTO runtime validation), T12 (OpenAPI), then T13.
- **2026-12-20, CI for the T7 commits (`4b5058e1`):** Frontend CI and Cross-Runtime Parity passed; Backend Spring CI passed `mvnw -B verify` (unit and Testcontainers tests, including the 11 new tests), but its "Docker image build (not pushed)" job failed once, after only 13 s (it takes about 47 s when it passes), with only "exit code 1" visible (job logs need repository admin access). Re-running only that failed job passed, so CI is green. **The root cause of the original failure is NOT confirmed**: the Dockerfile's Maven step (`./mvnw -B clean package -DskipTests`) passes locally and in the `verify` job, and the job fails before it could have compiled, which points to a transient infrastructure problem, but that is an inference. **Deferred CI maintenance:** the workflows' `actions/checkout@v4.2.2` targets Node.js 20, which GitHub is deprecating (an annotation warning only; the action is already forced onto Node.js 24); upgrade it with the other workflow actions in a later CI maintenance pass.
- **2026-12-20, `httpResource()` pilot (TopicQuizResourcesService): implemented and automatically verified; deployment PENDING.** `TopicQuizResourcesService.loadResources(quizId: () => string | undefined)` now returns an `httpResource` (Angular 22.1, `@publicApi 22.0`) built in the service, which keeps the URL, `encodeURIComponent`, the `apiContext('node')` tag and a never-throwing `parseResources()` (field-by-field mapping, server order, malformed items dropped). `StatisticsComponent` creates it as a field and maps `resolved`, `error` and the rest to ready, failed and loading; the Resources view, template and styling are unchanged. The Observable `loadResources()`/`loadResourcesResult()` and the `ResourcesResult` type were removed (the statistics component was the only consumer). **Net production code: 32 lines fewer** (55 added, 87 removed across the service and component). **Preserved:** an HTTP failure is `error` (alert with Try again), while an empty or unexpected body is a RESOLVED empty list (empty state); cancellation on an id change, stale-response protection, retry and reload gating (the existing `statistics-resources-lifecycle.spec.ts` and the other statistics specs pass UNCHANGED); the local bank is never read. **Service spec rewritten with equivalent coverage:** 19 tests (the old 18 plus interceptor execution with the `node` tag and idle-for-no-id). **T3 architecture guard extended, nothing weakened:** a second scan requires every `httpResource()`/`httpResource.*()` call to carry `apiContext('node'|'spring')` matching the backend the file injects (mutation-checked: removing the tag fails it); the HttpClient scan's sanity floor went 25 to 24 because the migrated site moved to the new scan (24 + 1 = 25). Results: `tsc` app and spec clean; service spec 19/19; statistics + lifecycle suites and the architecture guard pass. Next: `injectAsync()` read-only assessment, then T11 and T12.
- **2026-12-20, `httpResource()` rollout complete (Learning Resources + Interview History Detail); project-wide suitability audit COMPLETE; deployment PENDING.** (1) Learning Resources (`TopicQuizResourcesService`, commit 5c3d78e7) migrated earlier. (2) **Interview History Detail past review:** `InterviewApiService.resultResource(reference)` returns an `httpResource` for `GET /interview-sessions/:id/result` (same URL and encoding, bearer header, `apiContext('spring')`, `toResultViewModel` as `parse`, interceptors run; no request without a reference or without a configured Spring origin, so the old `notConfigured()` outcome is the same silent summary-only page; `getResult()` stays for `backend-interview-result.service`). `InterviewHistoryDetailComponent` replaces `_pastResult`, `_reviewLoading` and the `loadPastReview()` try/finally with the resource (`pastResult`, `reviewLoading` derived from its status; the developer-only `swallow` log kept on `error`); template, styling and Narrator markup untouched. Net production code +21 lines (service +29/-1 for the documented resource, component +32/-39 = 7 shorter). **Stale-response protection (verified by tests):** choosing another attempt cancels the previous request, `value()` is empty while the next loads, and a late response of the previous attempt is never shown; this also fixes a latent bug of the old code (no cancellation, id not re-checked after the await). **Limitation (verified):** when the request parameters become `undefined` (no matching session reference) the runtime does NOT abort an in-flight request, but it never applies its response (resource stays `idle` with no value); only a changed non-undefined request, or destroying the owner, cancels it. **Verification:** `tsc` app and spec both clean; 117/117 tests (architecture specs, the 73 existing History Detail and API specs unchanged, 7 new `resultResource` tests, 8 new component tests: single request with bearer header, no reference, other-session reference, no origin, silent HTTP failure, previous attempt never shown, late response ignored, cancellation on destroy); the T3 guard's `httpResource` scan now requires >= 2 sites and both targets (node, spring). **Audit outcome (24 call sites, 7 read-only GETs):** migrated the two good fits; NOT migrated by decision: the quiz catalog `load()` (shared single-flight `shareReplay`, awaited by guards and resolvers, bundled first-paint seed), `InterviewCatalogService`'s metadata call, `resumeSession`, the certificate `refresh()` (side effect into persisted state), the warm-up health probe, and everything excluded (mutations, verdicts, question loading, interview submissions, certificate claims). No further `httpResource()` migrations planned. `injectAsync()` was assessed earlier today and is NOT adopted (no measurable benefit; the candidates are needed synchronously on the home page). Next: T11 (DTO runtime validation), then T12 (OpenAPI).
- **2026-12-20, T11 DTO runtime validation: implemented and automatically verified in three slices; deployment PENDING.** No new dependency: `core/http/dto-guards.ts` (`dtoReaders(dtoName)`: record, string, finite number, boolean, literal, array, optional; `DtoShapeError` carries the DTO name, the path such as `result.review[2].options[0].text` and the expected type, NEVER the received value). Rules for every validator: bodies are typed `unknown` until validated; required fields are checked at every nesting level; optional fields may be absent or null (Spring `@JsonInclude(NON_NULL)`, Node omits absent fields) but are typed when present; unknown extras are ignored and never copied; a failure is rejected BEFORE any mapper or application state, and becomes the flow's EXISTING typed error (so user-visible behavior is unchanged) with a dev-only `swallow` log of DTO name and path. **Slice A (c35d463f):** Interview session (create, resume), result (submit, getResult and `resultResource` share one `toValidatedResult`), answer-save and review-flag responses, about 60 validator cases plus service tests; `InterviewApiError('UNKNOWN')`. **Slice B (f0b0a228):** `/questions/start` (non-empty receipt, finite `startedAt`/`expiresAt`) and `/review` (`quizId`, nested questions), replacing the old partial review check; `QuestionVerdictError('Invalid submission')`. Finding: several specs flushed an incomplete start body (`{ questionReceipt }` only, which the old code turned into a `NaN` deadline); their fixtures now carry the real contract fields (no assertion changed). **Slice C:** certificate preview, confirm and retrieval (`/certificates/me`) responses (non-empty certificate id and retrieval token, `issuedAt` epoch ms that must be a real date); `CertificateClaimApiError('UNKNOWN')`; `submitClaim`/`resendClaim` still ignore their bodies by design. **Intentionally NOT changed:** the lenient Learning Resources and metadata parsers, the existing `/check` validator, and the question loader's normalizer. Results: `tsc` app and spec clean after each slice; slice A 1,282 tests (interview, architecture, core/http); slice B 2,748 (topic-quiz, core/api, weak-areas); slice C 136 (certificates). Next: T12 OpenAPI assessment.
- **2026-12-20, T12 OpenAPI: implemented and automatically verified (5 slices); deployment PENDING.** Spring: springdoc 3.3.0 runs on Boot 4.1.1 with Jackson 3; TEST scope only (absent from the production jar), `docs/api/spring-openapi.json` generated and compared by `OpenApiExportTest`; docs and UI default off and proven so. Node: hand-written `docs/api/node-openapi.yaml` (21 routes) with validity, route-coverage (both directions) and real-response schema tests, no docs route. Safety: no examples or credential-shaped values, no correctness or explanation field on pre-answer schemas (mutation-checked), Caddy denies docs paths. Parity: shared schemas and shared routes compared across runtimes; the first run caught a real omission (the check outcomes' `status` field was missing from the Node spec) and one documented Node-only field (`finalizationProof`). New `backend-node-ci.yml` runs the Node backend tests in CI for the first time (full suite locally: 1,348 passed, 18 skipped); the Spring CI path filter now includes the spec file.
