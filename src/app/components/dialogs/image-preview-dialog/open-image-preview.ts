import { Injector } from '@angular/core';

import type { ImagePreviewDialogData } from './image-preview-dialog.component';

let opening = false;

/**
 * Opens the image preview dialog (TODO #19). The dialog component, Angular Material's dialog and GSAP are all loaded by dynamic `import()` on the first
 * call, so a page that only offers a preview button (Quiz Selection) carries none of them in its initial bundle, and the full-resolution image is requested
 * only now. Focus returns to `trigger` when the dialog closes. A second call while one is opening or open is ignored.
 */
export async function openImagePreview(
  injector: Injector,
  data: ImagePreviewDialogData,
  trigger: HTMLElement | null
): Promise<void> {
  if (opening) return;
  opening = true;
  try {
    const [{ ImagePreviewDialogComponent, IMAGE_PREVIEW_BACKDROP_CLASS }, { MatDialog }] = await Promise.all([
      import('./image-preview-dialog.component'),
      import('@angular/material/dialog'),
      import('gsap') // fetched with the dialog, so the entrance animation can start at once
    ]);
    const dialog = injector.get(MatDialog);
    const ref = dialog.open(ImagePreviewDialogComponent, {
      data,
      // Narrator / keyboard: the CDK focuses the dialog title (first heading); closing returns focus to the button that opened it.
      autoFocus: 'first-heading',
      restoreFocus: trigger ?? true,
      // every dismissal (Escape, backdrop, close button) goes through the component, which plays its GSAP exit animation first
      disableClose: true,
      // Material's own enter / exit animation is off: GSAP is the only animation, so the two never compete
      enterAnimationDuration: 0,
      exitAnimationDuration: 0,
      maxWidth: '90vw',
      maxHeight: '90vh',
      panelClass: 'image-preview-panel',
      backdropClass: ['cdk-overlay-dark-backdrop', IMAGE_PREVIEW_BACKDROP_CLASS] // keep Material's scrim, plus our class so the exit can fade it
    });
    ref.afterClosed().subscribe(() => (opening = false));
  } catch {
    opening = false;
  }
}
