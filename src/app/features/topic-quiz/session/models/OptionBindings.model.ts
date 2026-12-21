import { MatCheckbox } from '@angular/material/checkbox';
import { MatRadioButton } from '@angular/material/radio';

import { Option } from '@shared/models/Option.model';


/** What the option-binding consumers can ask of the highlight directive. */
export interface OptionHighlightHandle {
  updateHighlight(): void;
}

export interface OptionBindings {
  aqpHighlightOption: boolean;
  index: number;
  option: Option;
  /**
   * Known correctness, or `null` when it has not been authorized yet.
   *
   * Tri-state on purpose. `false` means the verdict said this option is WRONG;
   * `null` means nobody has said anything — an unselected option on an
   * incomplete question, or a check still in flight. Collapsing those two into
   * `false` is how an unrevealed option ends up styled as incorrect, and once
   * options arrive from the API carrying no `correct` flag at all, `null` is
   * the honest state at construction time.
   *
   * Read it as `isCorrect === true` / `isCorrect === false`. A bare
   * `if (!binding.isCorrect)` treats unknown as wrong.
   */
  isCorrect: boolean | null;
  feedback: string;
  showFeedback: boolean;
  showFeedbackForOption: { [key: number]: boolean };
  highlightCorrectAfterIncorrect: boolean;
  highlightIncorrect: boolean;
  highlightCorrect: boolean;
  allOptions: Option[];
  type: 'single' | 'multiple';
  appHighlightInputType: 'checkbox' | 'radio';
  appHighlightReset: boolean;
  appResetBackground: boolean;
  optionsToDisplay: Option[];
  highlight?: boolean;
  isSelected: boolean;
  active: boolean;
  checked: boolean;
  change: (element: MatCheckbox | MatRadioButton) => void;
  styleClass?: string;
  disabled: boolean;
  ariaLabel: string;
  /** The highlight directive bound to this option. Only its `updateHighlight()` is ever called through here, so the model names that one capability instead of importing the directive class (which imports this model). */
  directiveInstance?: OptionHighlightHandle;
  cssClasses?: { [key: string]: boolean };
  optionIcon?: string;
  optionCursor?: string;
  _autoRevealedCorrect?: boolean;
  /**
   * Locked out by the multi-answer end state: the question is over and this
   * option is not one the user picked, so it greys out. Distinct from
   * `disabled`, which several pipelines write and clear on their own — this
   * one is owned by the auto-reveal lock and cleared only on navigation.
   */
  _autoRevealLocked?: boolean;
  _timerExpiredStamped?: boolean;
  _timerExpiredStampedForIndex?: number;
}
