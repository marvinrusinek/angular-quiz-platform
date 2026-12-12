import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * The hero statistics each carry an icon from the app's Material Icons font (layers, help_outline, eco, trending_up). The fifth,
 * `local_fire_department` (Advanced), is NOT in the self-hosted, subsetted `material-icons.woff2` (checked: its ligature renders as the
 * plain word, 504px wide, where the others are one 24px glyph). Re-subsetting the font binary is not attempted here; as the theme toggle
 * does for the same reason (see components/theme-toggle/theme-icons.ts), this one icon is a locally bundled SVG registered once with
 * `MatIconRegistry`, so it is used exactly like the others (`<mat-icon>`), needs no library, and does not depend on font coverage.
 *
 * Drawn by hand as one outer flame with an inner flame cut out of it (`fill-rule="evenodd"`), filled with `currentColor` so it takes the
 * colour of its `<mat-icon>` like a font glyph does.
 */
export const HERO_STAT_ICON_FIRE = 'hero-stat-fire';

const FIRE_SVG = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" focusable="false">
  <path
    fill-rule="evenodd"
    fill="currentColor"
    d="M12 2.2 C12.7 5 11.7 6.7 10.3 8.3 C8.6 10.3 6 12.4 6 16 C6 19.4 8.7 21.8 12 21.8 C15.3 21.8 18 19.4 18 16 C18 13.2 16.7 11.3 15.6 9.9 C15.4 11.3 14.6 12.4 13.6 12.9 C14.1 9.5 13.5 5.5 12 2.2 Z
       M12 19.8 C10.3 19.8 9 18.6 9 17 C9 15.4 10.2 14.6 11.1 13.2 C11.5 12.6 11.8 12 12 11.3 C12.9 12.4 15 13.8 15 17 C15 18.6 13.7 19.8 12 19.8 Z"
  />
</svg>`.trim();

// Keyed on the registry INSTANCE (see theme-icons.ts): each Jest TestBed builds its own registry, so a module-level boolean would leave
// every later spec's registry without the icon.
const registeredOn = new WeakSet<MatIconRegistry>();

/** Idempotent per registry instance. */
export function registerHeroStatIcons(
  iconRegistry: MatIconRegistry,
  sanitizer: DomSanitizer
): void {
  if (registeredOn.has(iconRegistry)) return;
  registeredOn.add(iconRegistry);
  iconRegistry.addSvgIconLiteral(
    HERO_STAT_ICON_FIRE,
    sanitizer.bypassSecurityTrustHtml(FIRE_SVG)
  );
}
