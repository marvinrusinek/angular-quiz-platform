import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  input,
  untracked
} from '@angular/core';

type Gsap = typeof import('gsap').gsap;
type Tween = ReturnType<Gsap['fromTo']>;

export const ENTRANCE_DURATION = 0.6; // 600 ms
export const ENTRANCE_STAGGER = 0.1; // 100 ms between the tiles that enter together
export const ENTRANCE_DISTANCE = 12; // px
export const ENTRANCE_EASE = 'power2.out';
/** A tile starts its entrance when about this much of it is in the viewport. */
export const ENTRANCE_THRESHOLD = 0.15;
/** Set on the tiles waiting below the fold (the stylesheet holds them at opacity 0). */
export const ENTRANCE_HIDDEN_CLASS = 'tile-entrance-hidden';
const TILE = ':scope > .quiz-tile';
const CLEAR = 'opacity,transform';

/**
 * TODO #20: the Quiz Selection tiles fade and rise in (GSAP: opacity 0 to 1, 12 px up to 0, 600 ms, a 100 ms stagger between the tiles that enter together, power2.out) as they scroll into view.
 * Put on the tile grid with `[aqpTileEntrance]="tilesAreReady"`.
 *
 * - An IntersectionObserver (no scroll listener, no layout reads) watches the tiles that exist when the grid is first ready. Every tile eligible is animated,
 *   once per page visit: the interview tile and all topic tiles, with no cap. Tiles that enter the viewport in the same callback are staggered in displayed order.
 * - Tiles that are already in the viewport when first observed (the first row or two) are left exactly as they are: nothing that is on screen at load is ever
 *   hidden, so nothing visible flashes and no LCP candidate is delayed. Only tiles below the fold are held at opacity 0 (a class on the tile), never the grid.
 * - Scrolling back up, searching, sorting, filtering, theme changes and the image preview dialog never replay it: a revealed tile is no longer observed, and tiles
 *   created later (search / filter results) are never observed or hidden, so they appear at once. A newly created page gets a fresh entrance.
 * - Nothing is hidden unless GSAP and IntersectionObserver are both available (GSAP is awaited before any tile is hidden), so if either is missing, or
 *   `prefers-reduced-motion` is set, every tile is simply visible.
 * - Accessibility: no aria-hidden, inert, tabindex or focus change, no extra nodes; opacity and a transform are not part of the accessibility tree, and both are
 *   cleared at the end of each tile's entrance. A tile that receives keyboard focus while hidden or animating is fully visible and still at once.
 * - While a tile animates its CSS transition is switched off (it would smooth every GSAP frame), then restored. GSAP is a lazily loaded chunk. The observer is
 *   disconnected and the tweens killed when the grid is destroyed.
 */
@Directive({
  selector: '[aqpTileEntrance]',
  standalone: true,
  host: { '(focusin)': 'onFocusIn($event)' }
})
export class TileEntranceDirective {
  /** True once the tiles to animate are in the list. */
  readonly aqpTileEntrance = input.required<boolean>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  private gsapPromise: Promise<Gsap | null> | null = null;
  private gsap: Gsap | null = null;
  private observer: IntersectionObserver | null = null;
  private started = false;
  private destroyed = false;
  /** The tiles that were on the page when the grid was first ready, in displayed order (the only ones ever hidden or animated). */
  private tiles: HTMLElement[] = [];
  /** Tiles not yet in view at the first observation: candidates to hide. */
  private waiting = new Set<HTMLElement>();
  /** Tiles currently held at opacity 0. */
  private hidden = new Set<HTMLElement>();
  /** One tween per animated tile (the stagger is each tile's own delay), so a single tile can be stopped without touching the rest of its group. */
  private tweens = new Map<HTMLElement, Tween>();
  private touched = new Set<HTMLElement>();

  constructor() {
    if (this.canAnimate()) {
      this.gsapPromise = import('gsap').then((m) => m.gsap).catch(() => null);
    }
    effect(() => {
      if (!this.aqpTileEntrance()) return;
      untracked(() => this.start());
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.observer?.disconnect();
      this.observer = null;
      for (const t of this.tweens.values()) t.kill();
      this.tweens.clear();
      for (const tile of this.touched) this.settle(tile);
      this.touched.clear();
      this.hidden.clear();
      this.waiting.clear();
    });
  }

  private canAnimate(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia || typeof IntersectionObserver === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Once, when the tiles first become available. */
  private start(): void {
    if (this.started || this.destroyed || !this.gsapPromise) return;
    this.started = true;
    afterNextRender(
      () => {
        this.tiles = Array.from(this.host.querySelectorAll<HTMLElement>(TILE));
        if (!this.tiles.length) return;
        const initial = new Set<HTMLElement>();
        let first = true;
        this.observer = new IntersectionObserver((entries) => this.onIntersect(entries, first ? ((first = false), initial) : null), {
          threshold: ENTRANCE_THRESHOLD
        });
        for (const tile of this.tiles) this.observer.observe(tile);
      },
      { injector: this.injector }
    );
  }

  private onIntersect(entries: IntersectionObserverEntry[], initial: Set<HTMLElement> | null): void {
    if (this.destroyed) return;
    if (initial) {
      // the first observation: what is on screen now stays untouched; what is below the fold is held until it scrolls in (once GSAP is here)
      for (const e of entries) {
        const tile = e.target as HTMLElement;
        if (e.isIntersecting) this.observer?.unobserve(tile);
        else this.waiting.add(tile);
      }
      void this.gsapPromise!.then((gsap) => {
        if (this.destroyed) return;
        if (!gsap) {
          this.observer?.disconnect(); // GSAP unavailable: nothing was hidden, every tile stays as it is
          return;
        }
        this.gsap = gsap;
        for (const tile of this.waiting) {
          if (!tile.isConnected) continue;
          tile.classList.add(ENTRANCE_HIDDEN_CLASS);
          this.hidden.add(tile);
          this.touched.add(tile);
        }
        this.waiting.clear();
      });
      return;
    }
    // tiles that have scrolled in (about 15 % visible): reveal the hidden ones together, staggered in displayed order
    const entering = entries
      .filter((e) => e.isIntersecting && e.intersectionRatio >= ENTRANCE_THRESHOLD - 0.001)
      .map((e) => e.target as HTMLElement);
    for (const tile of entries.map((e) => e.target as HTMLElement)) {
      if (entering.includes(tile)) this.observer?.unobserve(tile); // once per page visit: scrolling back never replays
    }
    const batch = entering.filter((t) => this.hidden.has(t)).sort((a, b) => this.tiles.indexOf(a) - this.tiles.indexOf(b));
    for (const tile of entering) this.waiting.delete(tile); // in view before it was hidden: stays as it is
    if (batch.length) this.reveal(batch);
  }

  private reveal(batch: HTMLElement[]): void {
    const gsap = this.gsap;
    if (!gsap) return;
    batch.forEach((tile, i) => {
      tile.style.transition = 'none';
      this.tweens.set(
        tile,
        gsap.fromTo(
          tile,
          { opacity: 0, y: ENTRANCE_DISTANCE },
          {
            opacity: 1,
            y: 0,
            duration: ENTRANCE_DURATION,
            delay: i * ENTRANCE_STAGGER, // the stagger: each tile of the group starts 100 ms after the one before
            ease: ENTRANCE_EASE,
            overwrite: true,
            onComplete: () => {
              this.tweens.delete(tile);
              this.settle(tile);
            }
          }
        )
      );
      // GSAP has written the starting state inline, so the holding class can go
      tile.classList.remove(ENTRANCE_HIDDEN_CLASS);
      this.hidden.delete(tile);
    });
  }

  protected onFocusIn(e: FocusEvent): void {
    const tile = (e.target as HTMLElement | null)?.closest<HTMLElement>('.quiz-tile') ?? null;
    if (!tile || !this.touched.has(tile)) return;
    // keyboard focus on a tile that is waiting or mid-entrance: fully visible and still at once
    this.tweens.get(tile)?.kill();
    this.tweens.delete(tile);
    this.observer?.unobserve(tile);
    this.waiting.delete(tile);
    this.hidden.delete(tile);
    this.settle(tile);
    this.touched.delete(tile);
  }

  /** Nothing is left on the tile. */
  private settle(tile: HTMLElement): void {
    tile.classList.remove(ENTRANCE_HIDDEN_CLASS);
    this.gsap?.set(tile, { clearProps: CLEAR });
    tile.style.transition = '';
  }
}
