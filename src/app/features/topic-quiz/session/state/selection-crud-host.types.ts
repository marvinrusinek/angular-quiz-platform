import type { Option, SelectedOption } from '@shared/models';
import type { WritableSignal } from '@angular/core';

/**
 * What the extracted services use of SelectedOptionService (the typed host pattern). It exists so the extracted service depends on this contract and not on the
 * class that imports it: which removes a type-only import cycle. SelectedOptionService is assignable to it, and adding a member the
 * services need is a one-line change here.
 */
export interface SelectionCrudHost {
  _selectionHistory: Map<number, SelectedOption[]>;
  commitSelections: (questionIndex: number, selections: SelectedOption[]) => SelectedOption[];
  ensureBucket: (questionIndex: number) => SelectedOption[];
  getFallbackQuestionIndex: () => number;
  isAnsweredSig: WritableSignal<boolean>;
  isMultiAnswerQuestion: (questionIndex: number) => boolean;
  isOptionSelectedSig: WritableSignal<boolean>;
  lastClickedOption: SelectedOption | null;
  optionSnapshotByQuestion: Map<number, Option[]>;
  persistAnswerForResults: (questionIndex: number, selections: { optionId: number; text: string; }[]) => void;
  rawSelectionsMap: Map<number, { optionId: number; text: string; }[]>;
  saveState: () => void;
  selectedOption: SelectedOption[];
  selectedOptionIndices: { [key: number]: number[]; };
  selectedOptionSig: WritableSignal<SelectedOption[]>;
  selectedOptionsMap: Map<number, SelectedOption[]>;
  selectedOptionsMapSig: WritableSignal<Map<number, SelectedOption[]>>;
  setAnswered: (isAnswered: boolean, force?: boolean) => void;
  setNextButtonEnabled: (enabled: boolean) => void;
  updateAnsweredState: (questionOptions?: Option[], questionIndex?: number) => void;
}
