# Circular dependency baseline and the pending audit (2026-12-20)

## Pending TODO: Project-wide Circular Dependency Audit and CI Enforcement
**Status: PENDING. Not started; the remaining cycles were deliberately NOT investigated or fixed on 2026-12-20.** (Numbering is the owner's; this item is unnumbered here.)

Scope when it is picked up:
1. **Separate runtime cycles from type-only cycles.** The analyser below counts every import edge, including `import type` and interface-only imports. A cycle made only of type edges costs nothing at runtime (it was the case for QCL) and is fixed by extracting shared types; a cycle with a runtime edge (a service that injects another that injects it back, `injector.get` workarounds, circular `import` of classes) is a real design problem.
2. **Identify the dependency chain of each group**: which edges close the loop, which are type-only, which are runtime.
3. **Recommend incremental fixes** per group (extract types, invert a dependency, move a shared helper down a layer), smallest first. The largest groups are the Quiz Question Component orchestrator (11 files) and the quiz.service / selected-option / scoring group (10 files, with about 22 `injector.get` workarounds noted in the 2026-12-19 audit).
4. **Introduce CI enforcement** once the baseline is at or near zero: a check that fails on any NEW cycle (and, until then, on any cycle group larger than the recorded baseline), alongside the existing architecture boundary specs in `src/architecture`.

## Tool (kept for reproducibility)
`node scripts/analyze-import-cycles.js` (add `--md` for Markdown or `--json out.json`). It reads `src/app` non-spec `.ts` files, resolves relative imports and the `@core/*`, `@features/*`, `@shared/*` aliases, and reports every strongly connected component of more than one file. It only reports (exit code 0); it enforces nothing.

## Resolved
- **QCL type-only cycle** (2026-12-20, commit `059fce0d`): `quiz-content-loader.service.ts` and its three `qcl-*` helpers formed a four-file cycle through five result interfaces; they now live in `qcl.types.ts`. The loader re-exports them (public API unchanged) and the emitted JavaScript is byte-identical. Before: 8 groups, 44 files. After: 7 groups, 40 files.

## Current baseline (2026-12-20, after the QCL fix, main `059fce0d`)
**Files analysed: 402. Import cycles (groups of more than one file that import each other): 7. Files in cycles: 40.**


### Cycle group 1: 11 files

- `features/topic-quiz/session/components/question/quiz-question/quiz-question.component.ts`
- `features/topic-quiz/session/services/qqc/qqc-component-orchestrator.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-click.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-display.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-explanation.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-lifecycle.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-question-load.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-reset.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-selection.service.ts`
- `features/topic-quiz/session/services/qqc/qqc-orch-timer.service.ts`
- `features/topic-quiz/session/services/qqc/quiz-question-facade.service.ts`

### Cycle group 2: 10 files

- `features/topic-quiz/session/data/quiz-scoring.service.ts`
- `features/topic-quiz/session/data/quiz-session-manager.service.ts`
- `features/topic-quiz/session/data/quiz.service.ts`
- `features/topic-quiz/session/flow/quiz-progression.service.ts`
- `features/topic-quiz/session/services/verdict/authorized-correctness.ts`
- `features/topic-quiz/session/state/answer-evaluation.service.ts`
- `features/topic-quiz/session/state/option-feedback-state.service.ts`
- `features/topic-quiz/session/state/option-id-resolver.service.ts`
- `features/topic-quiz/session/state/selectedoption.service.ts`
- `features/topic-quiz/session/state/selection-crud.service.ts`

### Cycle group 3: 6 files

- `features/topic-quiz/session/components/question/answer/shared-option-component/shared-option.component.ts`
- `features/topic-quiz/session/services/shared-option/option-feedback-display.service.ts`
- `features/topic-quiz/session/services/shared-option/option-feedback-effects.service.ts`
- `features/topic-quiz/session/services/shared-option/option-interaction-effects.service.ts`
- `features/topic-quiz/session/services/shared-option/option-ui-sync-effects.service.ts`
- `features/topic-quiz/session/services/shared-option/shared-option-orchestrator.service.ts`

### Cycle group 4: 4 files

- `features/topic-quiz/session/flow/quiz-setup-data.service.ts`
- `features/topic-quiz/session/flow/quiz-setup-route.service.ts`
- `features/topic-quiz/session/flow/quiz-setup.service.ts`
- `features/topic-quiz/session/pages/quiz/quiz.component.ts`

### Cycle group 5: 4 files

- `features/topic-quiz/session/pages/quiz/quiz-content/quiz-content.component.ts`
- `features/topic-quiz/session/services/quiz-content/cqc-fet-guard.service.ts`
- `features/topic-quiz/session/services/quiz-content/cqc-orchestrator.service.ts`
- `features/topic-quiz/session/services/quiz-content/cqc-question-nav.service.ts`

### Cycle group 6: 3 files

- `features/topic-quiz/session/services/verdict/api-verdict.adapter.ts`
- `features/topic-quiz/session/services/verdict/local-verdict.adapter.service.ts`
- `features/topic-quiz/session/services/verdict/verdict-adapter.ts`

### Cycle group 7: 2 files

- `features/topic-quiz/session/directives/highlight-option.directive.ts`
- `features/topic-quiz/session/models/OptionBindings.model.ts`
