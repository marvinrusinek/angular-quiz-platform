import { ApplicationRef, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { gsap } from 'gsap';

import {
  ENTRANCE_DISTANCE,
  ENTRANCE_DURATION,
  ENTRANCE_EASE,
  ENTRANCE_HIDDEN_CLASS,
  ENTRANCE_STAGGER,
  ENTRANCE_THRESHOLD,
  TileEntranceDirective
} from './tile-entrance.directive';

@Component({
  standalone: true,
  imports: [TileEntranceDirective],
  template: `
    <div class="quiz-grid" [aqpTileEntrance]="tiles().length > 0">
      <div class="quiz-tile interview-tile" data-id="interview"><button class="quiz-tile__activate" type="button">interview</button></div>
      @for (id of tiles(); track id) {
        <div class="quiz-tile" [attr.data-id]="id">
          <button class="quiz-tile__activate" type="button">tile {{ id }}</button>
          <button class="quiz-tile__zoom" type="button">image</button>
        </div>
      }
    </div>
  `
})
class HostComponent {
  readonly tiles = signal<string[]>(Array.from({ length: 20 }, (_, i) => 't' + i));
}

/** A controllable IntersectionObserver. */
class FakeObserver {
  static instances: FakeObserver[] = [];
  observed = new Set<Element>();
  disconnected = false;
  constructor(public cb: (entries: IntersectionObserverEntry[]) => void, public options?: IntersectionObserverInit) {
    FakeObserver.instances.push(this);
  }
  observe(el: Element): void {
    this.observed.add(el);
  }
  unobserve(el: Element): void {
    this.observed.delete(el);
  }
  disconnect(): void {
    this.disconnected = true;
    this.observed.clear();
  }
  fire(list: Array<[Element, number]>): void {
    this.cb(list.map(([target, ratio]) => ({ target, isIntersecting: ratio > 0, intersectionRatio: ratio }) as IntersectionObserverEntry));
  }
}

function mockMedia(reduced: boolean): void {
  window.matchMedia = ((q: string) => ({
    matches: q.includes('prefers-reduced-motion') ? reduced : false,
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    onchange: null,
    dispatchEvent: () => false
  })) as unknown as typeof window.matchMedia;
}

const until = async (cond: () => boolean, ms = 3000): Promise<void> => {
  const start = Date.now();
  while (!cond() && Date.now() - start < ms) await new Promise((r) => setTimeout(r, 5));
};

describe('TileEntranceDirective: viewport-triggered entrance (TODO #20)', () => {
  const realMatchMedia = window.matchMedia;
  const realIO = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
  let fromTo: jest.SpyInstance;

  /** Renders the grid and plays the first observation: the first `visible` tiles are in the viewport, the rest are below the fold. */
  const render = async (opts: { reduced?: boolean; visible?: number } = {}) => {
    mockMedia(opts.reduced ?? false);
    FakeObserver.instances = [];
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = FakeObserver;
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    const grid = fixture.nativeElement.querySelector('.quiz-grid') as HTMLElement;
    const all = () => Array.from(grid.querySelectorAll<HTMLElement>(':scope > .quiz-tile'));
    const io = () => FakeObserver.instances[0];
    await until(() => !!io());
    const visible = opts.visible ?? 3;
    if (io()) {
      io().fire(all().map((t, i): [Element, number] => [t, i < visible ? 1 : 0]));
      await new Promise((r) => setTimeout(r, 30)); // GSAP is awaited before any tile is hidden
    }
    return { fixture, grid, all, io, tile: (id: string) => grid.querySelector<HTMLElement>(`[data-id="${id}"]`)! };
  };

  beforeEach(() => {
    fromTo = jest.spyOn(gsap, 'fromTo');
  });
  afterEach(() => {
    jest.restoreAllMocks();
    gsap.globalTimeline.clear();
    window.matchMedia = realMatchMedia;
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = realIO;
  });

  it('observes every tile (the interview tile and all 20 topics, no cap) with a 15 % threshold, and holds only the tiles below the fold', async () => {
    const { grid, all, io } = await render({ visible: 3 });
    expect(all()).toHaveLength(21);
    expect(io().options).toEqual({ threshold: ENTRANCE_THRESHOLD });
    expect(ENTRANCE_THRESHOLD).toBe(0.15);
    const held = all().filter((t) => t.classList.contains(ENTRANCE_HIDDEN_CLASS));
    expect(held).toHaveLength(18); // the 3 tiles already in view stay exactly as they are; the other 18 wait to scroll in
    expect(grid.classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(false); // the grid itself is never hidden
    expect(all().slice(0, 3).every((t) => !t.classList.contains(ENTRANCE_HIDDEN_CLASS) && t.getAttribute('style') === null)).toBe(true);
    expect(fromTo).not.toHaveBeenCalled(); // nothing animates at load: everything on screen is left alone
    expect(io().observed.size).toBe(18); // the visible ones are no longer observed
  });

  it('animates tiles as they scroll in: opacity 0 to 1, 12 px up to 0, 600 ms, 100 ms apart, power2.out, in displayed order', async () => {
    const { all, io } = await render({ visible: 3 });
    const tiles = all();
    // tiles 5, 3 and 4 reach 15 % together, delivered out of order
    io().fire([[tiles[5], 0.2], [tiles[3], 0.4], [tiles[4], 0.2]]);
    expect(fromTo).toHaveBeenCalledTimes(3); // one tween per tile
    expect(fromTo.mock.calls.map((c) => c[0])).toEqual([tiles[3], tiles[4], tiles[5]]); // displayed order
    for (const [i, call] of fromTo.mock.calls.entries()) {
      expect(call[1]).toEqual({ opacity: 0, y: ENTRANCE_DISTANCE });
      expect(call[2]).toMatchObject({ opacity: 1, y: 0, duration: ENTRANCE_DURATION, ease: ENTRANCE_EASE });
      expect(call[2].delay).toBeCloseTo(i * ENTRANCE_STAGGER, 5); // staggered 100 ms apart within the group
    }
    expect([ENTRANCE_DISTANCE, ENTRANCE_DURATION, ENTRANCE_STAGGER, ENTRANCE_EASE]).toEqual([12, 0.6, 0.1, 'power2.out']);
    for (const t of [tiles[3], tiles[4], tiles[5]]) {
      expect(t.classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(false); // released once GSAP holds the starting state inline
      expect(t.style.transition).toBe('none'); // no CSS transition smoothing every GSAP frame
    }
    expect(tiles[5].style.opacity).toBe('0'); // the last of the group has not started
    expect(tiles[6].classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(true); // the next ones still wait
    // a later group is its own staggered batch
    io().fire([[tiles[6], 0.5], [tiles[7], 0.5]]);
    expect(fromTo).toHaveBeenCalledTimes(5);
    expect(fromTo.mock.calls.slice(3).map((c) => c[0])).toEqual([tiles[6], tiles[7]]);
    expect(fromTo.mock.calls[3][2].delay).toBe(0); // its own group starts from zero
  });

  it('waits for about 15 %: a tile with less in view is not revealed yet', async () => {
    const { all, io } = await render({ visible: 3 });
    io().fire([[all()[5], 0.1]]);
    expect(fromTo).not.toHaveBeenCalled();
    expect(all()[5].classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(true);
  });

  it('animates each tile once: scrolling back up and down never replays it', async () => {
    const { all, io } = await render({ visible: 3 });
    const tile = all()[5];
    io().fire([[tile, 0.3]]);
    expect(fromTo).toHaveBeenCalledTimes(1);
    expect(io().observed.has(tile)).toBe(false); // no longer watched
    io().fire([[tile, 0], [tile, 0.6]]); // out of view and back in (a stale or repeated callback)
    expect(fromTo).toHaveBeenCalledTimes(1);
    expect(tile.classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(false);
  });

  it('never replays or re-hides for search, sort, filter or theme changes, and tiles that search or filter bring in appear at once', async () => {
    const { fixture, grid, all, io } = await render({ visible: 3 });
    io().fire([[all()[4], 0.5]]);
    fromTo.mockClear();
    const observedBefore = io().observed.size;
    fixture.componentInstance.tiles.set(['t3', 't1']); // a search or filter
    fixture.detectChanges();
    fixture.componentInstance.tiles.set(['zz1', 'zz2', 'zz3']); // results that are new elements
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    document.documentElement.setAttribute('data-theme', 'dark'); // a theme switch
    document.documentElement.setAttribute('data-theme', 'light');
    await new Promise((r) => setTimeout(r, 30));
    const fresh = Array.from(grid.querySelectorAll<HTMLElement>('[data-id^="zz"]'));
    expect(fresh).toHaveLength(3);
    expect(fresh.every((t) => !t.classList.contains(ENTRANCE_HIDDEN_CLASS) && t.getAttribute('style') === null)).toBe(true); // visible at once
    expect(io().observed.size).toBeLessThanOrEqual(observedBefore); // none of them was observed
    expect(FakeObserver.instances).toHaveLength(1); // no second observer
    expect(fromTo).not.toHaveBeenCalled();
  });

  it('reduced motion: nothing is observed, hidden or animated', async () => {
    const { grid, all } = await render({ reduced: true });
    await new Promise((r) => setTimeout(r, 30));
    expect(FakeObserver.instances).toHaveLength(0);
    expect(grid.querySelector(`.${ENTRANCE_HIDDEN_CLASS}`)).toBeNull();
    expect(all().every((t) => t.getAttribute('style') === null)).toBe(true);
    expect(fromTo).not.toHaveBeenCalled();
  });

  it('without IntersectionObserver every tile simply stays visible', async () => {
    mockMedia(false);
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = undefined;
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    await new Promise((r) => setTimeout(r, 30));
    const grid = fixture.nativeElement as HTMLElement;
    expect(grid.querySelector(`.${ENTRANCE_HIDDEN_CLASS}`)).toBeNull();
    expect(fromTo).not.toHaveBeenCalled();
  });

  it('a tile that receives keyboard focus while it is waiting is fully visible and still at once, and the others keep waiting', async () => {
    const { grid, all, io } = await render({ visible: 3 });
    const tile = all()[9];
    expect(tile.classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(true);
    tile.querySelector('button')!.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(tile.classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(false);
    expect(tile.getAttribute('style') ?? '').not.toContain('opacity');
    expect(io().observed.has(tile)).toBe(false);
    expect(all()[10].classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(true);
    expect(grid.querySelector('[tabindex], [aria-hidden], [inert], [role]')).toBeNull(); // nothing added for the animation
  });

  it('a tile that receives keyboard focus mid-entrance is settled at once without stopping the rest of its group', async () => {
    const { all, io } = await render({ visible: 3 });
    const tiles = all();
    io().fire([[tiles[5], 0.5], [tiles[6], 0.5], [tiles[7], 0.5]]);
    expect(tiles[6].style.opacity).toBe('0');
    tiles[6].querySelector('button')!.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(tiles[6].style.opacity).toBe('');
    expect(tiles[6].style.transform).toBe('');
    expect(tiles[6].style.transition).toBe('');
    expect(tiles[7].style.transition).toBe('none'); // still being animated
    expect(gsap.getTweensOf(tiles[7]).length).toBeGreaterThan(0);
    await new Promise((r) => setTimeout(r, 120)); // the group keeps running, but the focused tile is no longer driven by it
    expect(tiles[6].style.opacity).toBe('');
    expect(tiles[6].style.transform).toBe('');
  });

  it('leaves nothing on a tile when its entrance completes', async () => {
    const { all, io } = await render({ visible: 3 });
    const tiles = all();
    io().fire([[tiles[5], 0.5], [tiles[6], 0.5]]);
    for (const call of fromTo.mock.calls) (call[2] as { onComplete: () => void }).onComplete();
    for (const t of [tiles[5], tiles[6]]) {
      expect(t.style.opacity).toBe('');
      expect(t.style.transform).toBe('');
      expect(t.style.transition).toBe('');
      expect(t.classList.contains(ENTRANCE_HIDDEN_CLASS)).toBe(false);
    }
  });

  it('disconnects the observer, kills the tweens and clears every tile when the grid is destroyed', async () => {
    const { fixture, all, io } = await render({ visible: 3 });
    const tiles = all();
    io().fire([[tiles[5], 0.5], [tiles[6], 0.5]]);
    expect(gsap.getTweensOf(tiles[5])).toHaveLength(1);
    fixture.destroy();
    expect(io().disconnected).toBe(true);
    expect(gsap.getTweensOf(tiles[5])).toHaveLength(0);
    expect(tiles.every((t) => !t.classList.contains(ENTRANCE_HIDDEN_CLASS) && !(t.getAttribute('style') ?? '').match(/opacity|transform|transition/))).toBe(true);
  });

  it('a newly created grid gets a fresh entrance', async () => {
    const first = await render({ visible: 3 });
    first.fixture.destroy();
    const second = await render({ visible: 3 });
    expect(FakeObserver.instances).toHaveLength(1);
    expect(second.all().filter((t) => t.classList.contains(ENTRANCE_HIDDEN_CLASS))).toHaveLength(18);
  });
});
