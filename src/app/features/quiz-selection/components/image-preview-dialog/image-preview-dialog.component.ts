import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';

type Gsap = typeof import('gsap').gsap;

export interface ImagePreviewDialogData {
  /** Shown in the header and used as the dialog's accessible name, e.g. "Dependency Injection". */
  title: string;
  /** The ORIGINAL (full-resolution) image, requested only when the dialog opens. */
  imageUrl: string;
  /** Alternative text; defaults to "<title> illustration". */
  imageAlt?: string;
}

/** The zoom presets, as percentages of the image's NATIVE size (100 % = actual pixels). */
export const ZOOM_PRESETS: readonly number[] = [25, 50, 75, 100, 125, 150, 200, 300, 400, 500, 600, 800];
export const ZOOM_MIN = ZOOM_PRESETS[0];
export const ZOOM_MAX = ZOOM_PRESETS[ZOOM_PRESETS.length - 1];
/** Every animation: 250 ms, power2.out. */
export const PREVIEW_DURATION = 0.25;
export const PREVIEW_EASE = 'power2.out';
/** The backdrop class the opener sets, so the exit animation can fade it with the panel. */
export const IMAGE_PREVIEW_BACKDROP_CLASS = 'image-preview-backdrop';
/** The viewport's padding (px, each side; see the stylesheet): the fitted image is contained in what is left. */
const VIEWPORT_PADDING = 8;
const EPSILON = 0.0005;

/**
 * A reusable, GSAP-animated image preview dialog (TODO #19). Opened with MatDialog by `openImagePreview()`, which loads this component, Material's dialog
 * and GSAP lazily.
 *
 * SIZE MODEL. The zoom is a scale of the image's NATIVE pixels: 100 % = "Actual size" (one image pixel per CSS pixel); the presets are 25-800 %.
 * "Fit to window" is a separate state: the image contained in the viewport and never enlarged past its own pixels (so usually below 100 %); it is where
 * the dialog opens and what "Reset" returns to. It is shown as "Fit (NN%)", so the fitted size and the native size are never confused. Custom width /
 * height (in px) set the same single scale, so the aspect ratio is always the original one and the percentage, the dropdown and both fields stay in step.
 *
 * - Zoom in / out step through the presets. A zoomed image scrolls (wheel, touch, arrow keys on the focusable viewport) and can be dragged with the mouse;
 *   the header and toolbar stay put, the image never leaves the viewport.
 * - GSAP drives the entrance (opacity 0 to 1, scale 0.9 to 1), the exit (the reverse; closing waits for it) and every zoom transition, 250 ms power2.out.
 *   Material's own enter / exit animation is off (the opener passes durations of 0), so the two never compete. Escape, the backdrop and the close
 *   button all go through `close()`, so every dismissal plays the exit (the opener sets `disableClose`).
 * - A zoom step is a FLIP: the layer takes its new layout size at once and animates its transform from the old visual size; one tween at a time (a new
 *   step kills the running one), so rapid clicks never fight.
 * - `prefers-reduced-motion`: no animation, the state changes at once.
 * - Accessibility: MatDialog's semantics and focus trap; the title is the dialog's name and takes the initial focus; focus returns to the opener.
 *   Intermediate values are never announced: the percentage is a plain label, and one polite message is written only after an animation has finished.
 */
@Component({
  selector: 'aqp-image-preview-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, IntroExposedTextDirective],
  templateUrl: './image-preview-dialog.component.html',
  styleUrl: './image-preview-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ImagePreviewDialogComponent {
  readonly data = inject<ImagePreviewDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<ImagePreviewDialogComponent>>(MatDialogRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly layer = viewChild<ElementRef<HTMLElement>>('layer');

  readonly presets = ZOOM_PRESETS;
  readonly loadState = signal<'loading' | 'loaded' | 'error'>('loading');
  /** The image's native size in px (0 until it has loaded). */
  readonly natural = signal({ w: 0, h: 0 });
  private readonly viewportSize = signal({ w: 0, h: 0 });

  /** "Fit to window": contained in the viewport, never enlarged past native size. */
  readonly fitScale = computed(() => {
    const { w: nw, h: nh } = this.natural();
    const { w: vw, h: vh } = this.viewportSize();
    if (!nw || !nh || !vw || !vh) return 1;
    return Math.min(vw / nw, vh / nh, 1);
  });
  /** A custom scale; null = follow "Fit to window" (also when the window is resized). */
  private readonly customScale = signal<number | null>(null);
  /** The current scale of the native size (1 = actual size). */
  readonly scale = computed(() => this.customScale() ?? this.fitScale());
  readonly percent = computed(() => Math.round(this.scale() * 100));

  /** The displayed size in px (the layer's layout size). */
  readonly layerSize = computed(() => {
    const { w, h } = this.natural();
    const s = this.scale();
    return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
  });

  readonly isFit = computed(() => this.customScale() === null);
  /** The preset the scale equals, if any. */
  readonly activePreset = computed(() => (this.isFit() ? null : this.presets.find((p) => Math.abs(p / 100 - this.scale()) < EPSILON) ?? null));
  /** The dropdown's value: a preset, "fit", or "custom". */
  readonly selectValue = computed(() => (this.isFit() ? 'fit' : this.activePreset() !== null ? String(this.activePreset()) : 'custom'));
  /** Text for the non-preset dropdown entry: tells the fitted size apart from a custom one. */
  readonly stateLabel = computed(() => (this.isFit() ? `Fit (${this.percent()}%)` : `Custom (${this.percent()}%)`));
  readonly zoomLabel = computed(() => (this.isFit() ? `Fit ${this.percent()}%` : `${this.percent()}%`));

  readonly canZoomIn = computed(() => this.nextPreset(1) !== null);
  readonly canZoomOut = computed(() => this.nextPreset(-1) !== null);
  readonly canReset = computed(() => !this.isFit());
  readonly canActualSize = computed(() => Math.abs(this.scale() - 1) >= EPSILON);

  /** Custom width / height limits in px (25-800 % of the native size). */
  readonly widthRange = computed(() => ({ min: Math.ceil(this.natural().w * ZOOM_MIN / 100), max: Math.floor(this.natural().w * ZOOM_MAX / 100) }));
  readonly heightRange = computed(() => ({ min: Math.ceil(this.natural().h * ZOOM_MIN / 100), max: Math.floor(this.natural().h * ZOOM_MAX / 100) }));
  readonly dimensionError = signal('');

  /** True when the image is larger than the viewport, i.e. it can be dragged. */
  readonly pannable = signal(false);
  readonly panning = signal(false);

  /** Written once a zoom animation has finished (never during it). */
  readonly announcement = signal('');

  private gsap: Gsap | null = null;
  private tween: ReturnType<Gsap['to']> | null = null;
  private closing = false;
  private destroyed = false;
  private pan: { x: number; y: number; left: number; top: number; id: number } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef); // captured here: inside the render callback below inject() would resolve the ROOT injector
    const ref = this.dialogRef;
    // The opener sets disableClose so that every dismissal comes through here (and plays the exit animation).
    ref.keydownEvents().subscribe((e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });
    ref.backdropClick().subscribe(() => this.close());

    afterNextRender(() => {
      const vp = this.viewport().nativeElement;
      const measure = (): void => {
        this.viewportSize.set({ w: vp.clientWidth - VIEWPORT_PADDING * 2, h: vp.clientHeight - VIEWPORT_PADDING * 2 });
        this.updatePannable();
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(vp);
      destroyRef.onDestroy(() => observer.disconnect());
      void import('gsap')
        .then(async ({ gsap }) => {
          if (this.destroyed) return;
          this.gsap = gsap;
          await this.titleMeasured();
          if (!this.destroyed) this.enter(gsap);
        })
        .catch(() => {
          // GSAP could not be loaded: show the dialog without the animation
          this.panel.style.opacity = '1';
        });
    });

    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.killAnimations();
    });
  }

  private get reducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  }

  private get panel(): HTMLElement {
    return this.host.nativeElement;
  }

  private backdrop(): HTMLElement | null {
    return document.querySelector<HTMLElement>(`.${IMAGE_PREVIEW_BACKDROP_CLASS}`);
  }

  /**
   * Resolves once the exposed title has been measured at FULL size: its fonts are ready and two frames have passed (the directive fits in the first render and
   * again on its first ResizeObserver callback, which arrives a frame later). The entrance scales the panel from 0.9, and the directive measures with client
   * rectangles, which include transforms, so starting the scale earlier could freeze a 90 % title rectangle. This is not a focus delay: the CDK focuses the
   * title (autoFocus) on open, once, and this component never calls focus().
   */
  private async titleMeasured(): Promise<void> {
    await document.fonts?.ready;
    const frame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await frame();
    await frame();
  }

  private enter(gsap: Gsap): void {
    if (this.reducedMotion) {
      gsap.set(this.panel, { opacity: 1, scale: 1 });
      return;
    }
    gsap.fromTo(
      this.panel,
      { opacity: 0, scale: 0.9 }, // (the stylesheet already holds the panel at opacity 0 until now)
      { opacity: 1, scale: 1, duration: PREVIEW_DURATION, ease: PREVIEW_EASE, clearProps: 'transform' }
    );
  }

  /** Plays the exit animation, then closes. Safe to call repeatedly (Escape twice, a click during the exit). */
  close(): void {
    if (this.closing) return;
    this.closing = true;
    const gsap = this.gsap;
    if (!gsap || this.reducedMotion) {
      this.dialogRef.close();
      return;
    }
    this.tween?.kill();
    const backdrop = this.backdrop();
    if (backdrop) gsap.to(backdrop, { opacity: 0, duration: PREVIEW_DURATION, ease: PREVIEW_EASE });
    gsap.to(this.panel, {
      opacity: 0,
      scale: 0.9,
      duration: PREVIEW_DURATION,
      ease: PREVIEW_EASE,
      onComplete: () => this.dialogRef.close()
    });
  }

  // ── Zoom ──────────────────────────────────────────────────────────────────

  /** The nearest preset above (direction 1) or below (-1) the current scale, or null at the ends. */
  private nextPreset(direction: 1 | -1): number | null {
    const s = this.scale();
    if (this.loadState() !== 'loaded') return null;
    const candidates = direction === 1 ? this.presets.filter((p) => p / 100 > s + EPSILON) : this.presets.filter((p) => p / 100 < s - EPSILON);
    if (!candidates.length) return null;
    return direction === 1 ? candidates[0] : candidates[candidates.length - 1];
  }

  zoomIn(): void {
    const p = this.nextPreset(1);
    if (p !== null) this.setScale(p / 100);
  }
  zoomOut(): void {
    const p = this.nextPreset(-1);
    if (p !== null) this.setScale(p / 100);
  }
  /** "Fit to window" (also what Reset returns to). */
  fitToWindow(): void {
    this.setScale(null);
  }
  resetZoom(): void {
    this.setScale(null);
  }
  actualSize(): void {
    this.setScale(1);
  }

  onPresetChange(value: string): void {
    if (value === 'fit') this.setScale(null);
    else if (value !== 'custom') this.setScale(Number(value) / 100);
  }

  /** Width / height typed by the user: validated, then both fields follow from the single scale (the aspect ratio is kept). */
  commitDimension(which: 'w' | 'h', input: HTMLInputElement): void {
    const raw = input.value.trim();
    const range = which === 'w' ? this.widthRange() : this.heightRange();
    const label = which === 'w' ? 'width' : 'height';
    const n = Number(raw);
    if (raw === '' || !Number.isFinite(n) || !Number.isInteger(n) || n < range.min || n > range.max) {
      this.dimensionError.set(`Enter a whole ${label} between ${range.min} and ${range.max} px.`);
      input.value = String(which === 'w' ? this.layerSize().w : this.layerSize().h);
      return;
    }
    this.dimensionError.set('');
    const native = which === 'w' ? this.natural().w : this.natural().h;
    this.setScale(n / native);
  }

  /** `null` = fit to window. Everything else is clamped to the preset range. */
  private setScale(next: number | null): void {
    if (this.loadState() !== 'loaded') return;
    const prevScale = this.scale();
    const target = next === null ? this.fitScale() : Math.min(ZOOM_MAX / 100, Math.max(ZOOM_MIN / 100, next));
    if (Math.abs(target - prevScale) < EPSILON && (next === null) === this.isFit()) return;
    this.dimensionError.set('');

    const vp = this.viewport().nativeElement;
    const layerEl = this.layer()?.nativeElement;
    const before = this.layerSize();
    // the point of the image at the middle of the viewport, as a fraction of the layer, so the zoom stays centred on it
    const fx = before.w ? (vp.scrollLeft + vp.clientWidth / 2 - (layerEl?.offsetLeft ?? 0)) / before.w : 0.5;
    const fy = before.h ? (vp.scrollTop + vp.clientHeight / 2 - (layerEl?.offsetTop ?? 0)) / before.h : 0.5;

    this.customScale.set(next === null ? null : target);
    const after = this.layerSize();
    afterNextRender(
      () => {
        const el = this.layer()?.nativeElement;
        if (!el || this.destroyed) return;
        const cx = Math.min(1, Math.max(0, fx));
        const cy = Math.min(1, Math.max(0, fy));
        vp.scrollLeft = el.offsetLeft + cx * after.w - vp.clientWidth / 2;
        vp.scrollTop = el.offsetTop + cy * after.h - vp.clientHeight / 2;
        this.updatePannable();
        this.animateLayer(el, before.w && after.w ? before.w / after.w : 1, cx, cy);
      },
      { injector: this.injector }
    );
  }

  /** FLIP: the layer already has its new layout size; start it at the old visual size and animate to 1. One tween at a time. */
  private animateLayer(el: HTMLElement, from: number, cx: number, cy: number): void {
    const gsap = this.gsap;
    this.tween?.kill();
    this.tween = null;
    if (!gsap || this.reducedMotion || Math.abs(from - 1) < 0.001) {
      gsap?.set(el, { clearProps: 'transform' });
      this.announce();
      return;
    }
    this.tween = gsap.fromTo(
      el,
      { scale: from, transformOrigin: `${cx * 100}% ${cy * 100}%` },
      {
        scale: 1,
        duration: PREVIEW_DURATION,
        ease: PREVIEW_EASE,
        overwrite: true,
        onComplete: () => {
          this.tween = null;
          gsap.set(el, { clearProps: 'transform,transformOrigin' });
          this.announce();
        }
      }
    );
  }

  /** One polite message, only once the animation has settled. */
  private announce(): void {
    if (this.destroyed) return;
    const { w, h } = this.layerSize();
    this.announcement.set(`${this.isFit() ? 'Fit to window' : 'Zoom'} ${this.percent()}%, ${w} by ${h} pixels`);
  }

  // ── Panning (mouse drag; touch and keyboard scroll natively) ────────────────

  private updatePannable(): void {
    const vp = this.viewport().nativeElement;
    this.pannable.set(vp.scrollWidth > vp.clientWidth + 1 || vp.scrollHeight > vp.clientHeight + 1);
  }

  onPanStart(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !this.pannable()) return;
    const vp = this.viewport().nativeElement;
    // a press on the scrollbar is the scrollbar's, not a drag
    const r = vp.getBoundingClientRect();
    if (e.clientX - r.left > vp.clientWidth || e.clientY - r.top > vp.clientHeight) return;
    this.pan = { x: e.clientX, y: e.clientY, left: vp.scrollLeft, top: vp.scrollTop, id: e.pointerId };
    vp.setPointerCapture(e.pointerId);
    this.panning.set(true);
    e.preventDefault();
  }

  onPanMove(e: PointerEvent): void {
    const p = this.pan;
    if (!p || e.pointerId !== p.id) return;
    const vp = this.viewport().nativeElement;
    vp.scrollLeft = p.left - (e.clientX - p.x);
    vp.scrollTop = p.top - (e.clientY - p.y);
  }

  onPanEnd(e: PointerEvent): void {
    const p = this.pan;
    if (!p || e.pointerId !== p.id) return;
    this.pan = null;
    this.panning.set(false);
    this.viewport().nativeElement.releasePointerCapture?.(p.id);
  }

  // ── Image events ──────────────────────────────────────────────────────────

  onImageLoad(img: HTMLImageElement): void {
    this.natural.set({ w: img.naturalWidth, h: img.naturalHeight });
    this.loadState.set('loaded');
  }

  onImageError(): void {
    this.loadState.set('error');
  }

  private killAnimations(): void {
    this.tween?.kill();
    this.tween = null;
    const gsap = this.gsap;
    if (gsap) {
      gsap.killTweensOf(this.panel);
      const layer = this.layer()?.nativeElement;
      if (layer) gsap.killTweensOf(layer);
      const backdrop = this.backdrop();
      if (backdrop) gsap.killTweensOf(backdrop);
    }
  }
}
