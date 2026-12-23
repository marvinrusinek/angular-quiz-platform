import { OptionBindings } from '@features/topic-quiz/session/models/OptionBindings.model';
import type { QuizQuestion } from '@shared/models';
import { selectionForSubmission } from '@shared/utils/question-type-authority';
import { norm } from '@shared/utils/text-norm';

/** True when the binding carries a user selection (not just a highlight). */
function isExplicitlySelected(b: OptionBindings): boolean {
  return b.isSelected === true || b.option?.selected === true;
}

/**
 * Whether the bindings on screen are this question's own options.
 *
 * optionBindingsQuestionIndex records which question the bindings were BUILT
 * for, but bindings can also be installed by other paths (a revisit, a parent
 * input) without re-stamping it, leaving a stale stamp from an earlier visit.
 * That let one question's selection be published under another question's
 * identity, which POST /check rejects (400). The option texts are the
 * identity that cannot go stale: every binding must be one of the question's
 * options. With no question or no options to compare against, there is
 * nothing to contradict the bindings, so they are accepted.
 */
export function bindingsBelongToQuestion(
  bindings: readonly OptionBindings[],
  question: QuizQuestion | null | undefined
): boolean {
  const options = question?.options;
  if (!options?.length) return true;

  const own = new Set(options.map((o) => norm(o?.text ?? '')));
  return bindings.every((b) => {
    const text = b?.option?.text;
    return !text || own.has(norm(text));
  });
}

/**
 * The option texts the user has selected, for submission to POST /check.
 *
 * `declaredMulti` is the question's DECLARED cardinality (`false` single,
 * `true` multiple, `null` nobody has said). `revisitTexts` is the first-visit
 * snapshot. Pure: no state is read or written here.
 */
export function selectedTextsForSubmission(
  bindings: readonly OptionBindings[],
  declaredMulti: boolean | null,
  revisitTexts: Iterable<string> | null | undefined
): string[] {
  const texts: string[] = [];
  for (const b of bindings) {
    const opt = b?.option;
    if (!opt?.text) continue;

    // AUTO-REVEAL IS DISPLAY, NOT AN ANSWER.
    //
    // When every incorrect option has been picked, auto-reveal paints the
    // correct ones — `highlight`/`showIcon`/`active` — but deliberately
    // leaves `selected`/`isSelected` set only for the option the user
    // actually clicked (applyAutoRevealBindings). Reading `highlight` as
    // selection therefore turned a reveal into an answer: this set is
    // submitted to POST /check, so the app was telling the server the user
    // had selected options it had revealed to them, and the server —
    // correctly — called the question resolved.
    //
    // `highlight` still counts for everything else, because a
    // previously-clicked option keeps it after the bindings are rebuilt.
    const revealed =
      b._autoRevealedCorrect === true || opt._autoRevealedCorrect === true;
    const userSelected =
      b.isSelected === true ||
      opt.selected === true ||
      (!revealed && opt.highlight === true);

    if (userSelected) texts.push(opt.text);
  }

  // A SINGLE-ANSWER QUESTION HAS EXACTLY ONE SELECTION.
  //
  // The union above is right for multi-answer: `highlight` keeps a
  // previously-clicked option counted after the bindings are rebuilt, and
  // the revisit snapshot is what lets a partial multi-answer be COMPLETED on
  // a later visit. On a single-answer question both of those are wrong,
  // because picking a second option REPLACES the first rather than adding
  // to it.
  //
  // The consequence was not cosmetic. Answering wrongly and then correctly
  // published {wrong, correct}, which went to POST /check as two selections
  // for a single-answer question — the server rejected it with 400, and
  // that error overwrote the `resolved correct:true` verdict the correct
  // pick had just earned. The user saw a red box with no feedback text on a
  // right answer.
  //
  // ONLY ON A POSITIVE DECLARATION. `declaredIsMultiAnswer` returns `false`
  // when the question is declared single-answer and `null` when nobody has
  // said — and those must not be conflated. Treating unknown as single
  // would truncate a genuine multi-answer selection set the moment the
  // declared type were slow or absent, which is the same "absence is not a
  // claim" error this migration exists to remove.
  //
  // Prefer an EXPLICIT selection over a highlight-only leftover on a
  // single-answer question (after picking a second option the first still
  // carries highlight, though only one is selected); the shared rule then
  // keeps only the newest pick, and for multi-answer / undeclared types
  // unions in the revisit snapshot.
  const explicit: string[] = [];
  if (declaredMulti === false) {
    for (const b of bindings) {
      const opt = b?.option;
      if (!opt?.text) continue;
      if (isExplicitlySelected(b)) explicit.push(opt.text);
    }
  }

  return selectionForSubmission(
    declaredMulti,
    declaredMulti === false && explicit.length > 0 ? explicit : texts,
    revisitTexts
  );
}
