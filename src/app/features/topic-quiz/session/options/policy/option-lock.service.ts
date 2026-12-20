import { Service, inject } from '@angular/core';

import { OptionBindings } from '@features/topic-quiz/session/models/OptionBindings.model';

import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';

@Service()
export class OptionLockService {
  // ── injects ─────────────────────────────────────────────────────
  private selectedOptionService = inject(SelectedOptionService);

  // ── public methods ──────────────────────────────────────────────
  isLocked(
    binding: OptionBindings,
    displayIndex: number,
    questionIndex: number
  ): boolean {
    try {
      // Prefer stable optionId; fallback to display index
      const id = binding.option.optionId ?? displayIndex;
      return this.selectedOptionService.isOptionLocked(questionIndex, id);
    } catch {
      return false;
    }
  }
}
