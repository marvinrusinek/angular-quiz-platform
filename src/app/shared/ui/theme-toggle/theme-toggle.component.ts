import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject
} from '@angular/core';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer } from '@angular/platform-browser';

import { ThemeService } from '@shared/services/ui/theme.service';
import { registerThemeIcons } from '@shared/ui/theme-toggle/theme-icons';

@Component({
  selector: 'aqp-theme-toggle',
  standalone: true,
  imports: [MatIconModule, MatTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="theme-toggle-btn"
      (click)="themeService.toggle()"
      [matTooltip]="label()"
      matTooltipPosition="below"
      [attr.aria-label]="label()"
    >
      <mat-icon
        [svgIcon]="themeService.icon()"
        aria-hidden="true"
      ></mat-icon>
      <!-- The button's name as real text, like the hamburger menu's trigger. An aria-label alone leaves the button with no text of its own,
           and Narrator's Scan Mode reads by text-range line, so it said only the first character: "Button S". -->
      <span class="theme-toggle-btn__text">{{ label() }}</span>
    </button>
  `,
  styles: [
    `
      :host {
        /* Flows inline within its parent (e.g. the header actions row).
         The parent is responsible for positioning. */
        display: inline-flex;
      }

      .theme-toggle-btn {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border: 1px solid var(--border-color, #e0e0e0);
        border-radius: 50%;
        background: var(--theme-toggle-bg);
        color: var(--theme-toggle-color);
        cursor: pointer;
        transition:
          background 0.3s ease,
          color 0.3s ease,
          transform 0.2s ease;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
      }

      .theme-toggle-btn:hover {
        transform: scale(1.1);
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2);
      }

      /* The button's text: the hamburger menu's trigger-label rule (.qd-menu__trigger-label: 1px, clipped, selectable, one line), so Narrator
         treats this button the way it treats Menu and Star on GitHub. The icon is the visible control; the text is its accessible name.
         It is small and starts at the button's left edge, so the whole text range ("Light Mode" is the longer) lies inside the 36px circle:
         an unpositioned label starts at the centre and its range runs out of the button, and Narrator's rectangle followed it. */
      .theme-toggle-btn__text {
        position: absolute;
        top: 50%;
        left: 0;
        width: 1px;
        height: 1px;
        margin-top: -4px;
        overflow: hidden;
        clip-path: inset(50%);
        font-size: 6.8px;
        line-height: normal;
        white-space: nowrap;
      }

      .theme-toggle-btn mat-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        width: 20px;
        height: 20px;
        line-height: 20px;
        margin: 0;
      }
    `
  ]
})
export class ThemeToggleComponent {
  // ── injects ─────────────────────────────────────────────────────
  public readonly themeService = inject(ThemeService);

  /**
   * The mode the button switches TO ("Dark Mode" in the light theme, "Light Mode" in the dark theme), the same label the hamburger menu's
   * theme entry uses. It is the button's name, its tooltip and its text: Material's tooltip adds an aria-describedby for its message unless
   * that message equals the host's aria-label, so one string for all three keeps the announcement from repeating.
   */
  readonly label = computed(() =>
    this.themeService.isDark() ? $localize`Light Mode` : $localize`Dark Mode`
  );

  constructor() {
    registerThemeIcons(inject(MatIconRegistry), inject(DomSanitizer));
  }
}
