import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountUpDirective } from './count-up.directive';

@Component({
  standalone: true,
  imports: [CountUpDirective],
  template: `
    <span
      class="n"
      [aqpCountUp]="value"
      [countUpDelay]="0"
    ></span>
  `
})
class HostComponent {
  value = 20;
}

/**
 * Regression guard for the "negative number before counting up" bug.
 *
 * The old code anchored `start` to performance.now() taken just before the first
 * requestAnimationFrame. The frame timestamp handed to rAF can PREDATE that, so
 * the first frame's progress went slightly negative → easeOutCubic(<0) < 0 → a
 * one-frame negative value. The directive now anchors `start` to the first rAF
 * timestamp and clamps progress to [0, 1], so the text is always 0…target.
 */
describe('CountUpDirective', () => {
  let rafCallbacks: FrameRequestCallback[];
  let realRaf: typeof window.requestAnimationFrame;
  const tick = () => new Promise((r) => setTimeout(r, 0));

  beforeEach(() => {
    rafCallbacks = [];
    realRaf = window.requestAnimationFrame;
    // Capture rAF callbacks so the test drives the frame timeline deterministically.
    (window as any).requestAnimationFrame = (
      cb: FrameRequestCallback
    ): number => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    };
    window.matchMedia = jest
      .fn()
      .mockReturnValue({ matches: false } as MediaQueryList);
  });

  afterEach(() => {
    window.requestAnimationFrame = realRaf;
    TestBed.resetTestingModule();
  });

  // Build, flush afterNextRender + the (delay 0) setTimeout, so the first rAF is
  // pending in rafCallbacks.
  async function build(value: number): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const fixture: ComponentFixture<HostComponent> =
      TestBed.createComponent(HostComponent);
    fixture.componentInstance.value = value;
    fixture.detectChanges();
    await fixture.whenStable(); // runs afterNextRender → animate() → setTimeout
    await tick(); // fire the delay-0 setTimeout → requests first frame
    return fixture.nativeElement.querySelector('.n') as HTMLElement;
  }

  /** Deliver a frame timestamp to the pending rAF tick, like the browser would. */
  const frame = (ts: number) => rafCallbacks.shift()?.(ts);

  it('never renders a negative number across the whole animation', async () => {
    const span = await build(20);
    const seen: number[] = [Number(span.textContent)];

    // The first timestamp (1000) is the anchor. Advance to completion; capture
    // every rendered value.
    for (const ts of [1000, 1200, 1400, 1600, 1800]) {
      frame(ts);
      seen.push(Number(span.textContent));
    }

    expect(seen.every((n) => Number.isFinite(n) && n >= 0)).toBe(true);
  });

  it('clamps an early/decreasing frame timestamp to 0 instead of going negative', async () => {
    const span = await build(50);
    frame(5000); // anchor
    frame(4990); // pathological earlier timestamp
    expect(Number(span.textContent)).toBeGreaterThanOrEqual(0);
  });

  it('lands exactly on the target value and pops', async () => {
    const span = await build(185);
    frame(2000); // anchor → progress 0
    frame(2000 + 800); // full 800ms duration → progress 1
    expect(span.textContent).toBe('185');
    expect(span.classList.contains('count-up-pop')).toBe(true);
  });

  it('sets a non-positive target immediately with no animation', async () => {
    const span = await build(0);
    expect(span.textContent).toBe('0');
    expect(rafCallbacks.length).toBe(0);
  });
});

@Component({
  standalone: true,
  imports: [CountUpDirective],
  template: `
    <div class="stat">
      <span
        class="n"
        [aqpCountUp]="value()"
        countUpFollows=".stat"
        [countUpDelay]="extra()"
      ></span>
    </div>
  `
})
class FollowHostComponent {
  readonly value = signal(20);
  readonly extra = signal(0);
}

/** A counter with nothing to follow (the selector matches no ancestor). */
@Component({
  standalone: true,
  imports: [CountUpDirective],
  template: `
    <span
      class="solo"
      [aqpCountUp]="value()"
      countUpFollows=".nothing-matches-this"
    ></span>
  `
})
class SoloHostComponent {
  readonly value = signal(20);
}

/**
 * TODO #10: the hero numbers finished counting while their stats were still invisible (the counters started at first render, the stats
 * fade in 700-1020 ms later), and a changed target was ignored. The directive now waits for the CSS entrance delay of the ancestor it
 * follows, follows its input, and cleans up after itself.
 */
describe('CountUpDirective — follows its entrance, its input and its lifetime', () => {
  let rafCallbacks: FrameRequestCallback[];
  let rafIds: number[];
  let nextFrameId: number;
  let realRaf: typeof window.requestAnimationFrame;
  let realCancel: typeof window.cancelAnimationFrame;
  let cancelled: number[];
  let timeoutSpy: jest.SpyInstance;
  let reduced: boolean;
  let ancestorStyle: { animationName: string; animationDelay: string };
  const realGetComputedStyle = window.getComputedStyle;
  const tick = () => new Promise((r) => setTimeout(r, 0));

  beforeEach(() => {
    rafCallbacks = [];
    rafIds = [];
    nextFrameId = 0;
    cancelled = [];
    reduced = false;
    ancestorStyle = { animationName: 'qd-hero-fade', animationDelay: '700ms' };
    realRaf = window.requestAnimationFrame;
    realCancel = window.cancelAnimationFrame;
    // Capture ONLY the directive's own frames (its callback is named 'tick'): the zoneless scheduler asks for frames too. A cancelled
    // frame is removed, as in a browser, so a stale callback can never be delivered.
    (window as any).requestAnimationFrame = (cb: FrameRequestCallback): number => {
      if (cb.name !== 'tick') return realRaf.call(window, cb);
      const id = ++nextFrameId;
      rafCallbacks.push(cb);
      rafIds.push(id);
      return id;
    };
    (window as any).cancelAnimationFrame = (id: number): void => {
      const at = rafIds.indexOf(id);
      if (at < 0) return realCancel.call(window, id); // not the directive's frame (e.g. the scheduler's)
      cancelled.push(id);
      rafIds.splice(at, 1);
      rafCallbacks.splice(at, 1);
    };
    window.matchMedia = jest
      .fn()
      .mockImplementation(() => ({ matches: reduced }) as MediaQueryList);
    // jsdom does not resolve CSS animations: answer for the followed ancestor only.
    jest.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) =>
      el.classList.contains('stat')
        ? (ancestorStyle as unknown as CSSStyleDeclaration)
        : realGetComputedStyle(el)
    );
    timeoutSpy = jest.spyOn(window, 'setTimeout');
  });

  afterEach(() => {
    window.requestAnimationFrame = realRaf;
    window.cancelAnimationFrame = realCancel;
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  const frame = (ts: number) => {
    rafIds.shift();
    rafCallbacks.shift()?.(ts);
  };

  async function buildFollow(value = 20, extra = 0) {
    TestBed.configureTestingModule({ imports: [FollowHostComponent] });
    const fixture = TestBed.createComponent(FollowHostComponent);
    fixture.componentInstance.value.set(value);
    fixture.componentInstance.extra.set(extra);
    fixture.detectChanges();
    await fixture.whenStable();
    await tick();
    return {
      fixture,
      n: (fixture.nativeElement as HTMLElement).querySelector('.n') as HTMLElement
    };
  }

  async function buildSolo(value = 20) {
    TestBed.configureTestingModule({ imports: [SoloHostComponent] });
    const fixture = TestBed.createComponent(SoloHostComponent);
    fixture.componentInstance.value.set(value);
    fixture.detectChanges();
    await fixture.whenStable();
    await tick();
    return {
      fixture,
      solo: (fixture.nativeElement as HTMLElement).querySelector('.solo') as HTMLElement
    };
  }

  const changeSolo = async (
    fixture: ComponentFixture<SoloHostComponent>,
    value: number
  ): Promise<void> => {
    fixture.componentInstance.value.set(value);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  /** The directive's own start of the first count: a timer whose callback calls animate() (other code's timers are ignored). */
  const startCalls = () =>
    timeoutSpy.mock.calls.filter(
      (c) => typeof c[0] === 'function' && String(c[0]).includes('animate')
    );

  /** The waits the directive scheduled its first count with. */
  const waits = (): number[] => startCalls().map((c) => c[1] as number);

  /** Fire the scheduled start of the first count (the real timer is 700 ms; the test does not sleep). */
  const fireStart = (delay: number): void => {
    const call = startCalls().find((c) => c[1] === delay);
    expect(call).toBeDefined();
    (call![0] as () => void)();
  };

  it('waits for the followed ancestor\'s CSS animation-delay before it starts counting (plus its own delay)', async () => {
    const { n } = await buildFollow(20, 140);
    expect(waits()).toContain(700 + 140);
    expect(n.textContent).toBe('0'); // shows the starting number while it waits
    expect(rafCallbacks.length).toBe(0); // nothing counts before the delay has passed
    fireStart(840);
    expect(rafCallbacks.length).toBe(1); // now it counts
    frame(1000);
    frame(1800);
    expect(n.textContent).toBe('20');
    expect(n.classList.contains('count-up-pop')).toBe(true);
  });

  it('reads the delay in seconds too, and takes the first of a list', async () => {
    ancestorStyle.animationDelay = '0.86s, 2s';
    await buildFollow(20);
    expect(waits()).toContain(860);
  });

  it('starts at once, with no extra wait, when there is no ancestor to follow', async () => {
    const { solo } = await buildSolo(20);
    expect(solo.textContent).toBe('0');
    expect(waits()).toEqual([]);
    expect(rafCallbacks.length).toBe(1); // its first frame is already requested
    frame(1000);
    frame(1800);
    expect(solo.textContent).toBe('20');
  });

  it('does not wait when the followed ancestor is not animating (animation-name none)', async () => {
    ancestorStyle = { animationName: 'none', animationDelay: '700ms' };
    await buildFollow(20);
    expect(waits()).toEqual([]);
    expect(rafCallbacks.length).toBe(1);
  });

  it('a later change counts FROM the number on screen to the new target (no restart from 0)', async () => {
    const { fixture, solo } = await buildSolo(20);
    frame(1000);
    frame(1300); // part way: a value between 0 and 20
    const mid = Number(solo.textContent);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(20);
    await changeSolo(fixture, 40);
    expect(cancelled.length).toBeGreaterThan(0); // the running animation was cancelled
    frame(2000); // anchor of the new count
    expect(Number(solo.textContent)).toBe(mid); // starts from where it was
    frame(2800);
    expect(solo.textContent).toBe('40');
    expect(solo.classList.contains('count-up-pop')).toBe(true);
  });

  it('does not restart when the rounded target is unchanged', async () => {
    const { fixture, solo } = await buildSolo(20);
    frame(1000);
    frame(1800);
    expect(solo.textContent).toBe('20');
    rafCallbacks.length = 0;
    rafIds.length = 0;
    cancelled.length = 0;
    await changeSolo(fixture, 20);
    await changeSolo(fixture, 20.3); // rounds to 20
    expect(rafCallbacks.length).toBe(0);
    expect(cancelled.length).toBe(0);
    expect(solo.textContent).toBe('20');
  });

  it('shows an initial zero at once, then animates when a real value arrives', async () => {
    const { fixture, solo } = await buildSolo(0);
    expect(solo.textContent).toBe('0');
    expect(rafCallbacks.length).toBe(0);
    await changeSolo(fixture, 30);
    frame(1000);
    expect(solo.textContent).toBe('0');
    frame(1800);
    expect(solo.textContent).toBe('30');
    expect(solo.classList.contains('count-up-pop')).toBe(true);
  });

  it('with prefers-reduced-motion it shows the value immediately and follows changes immediately', async () => {
    reduced = true;
    const { fixture, solo } = await buildSolo(20);
    expect(solo.textContent).toBe('20');
    expect(rafCallbacks.length).toBe(0);
    expect(waits()).toEqual([]);
    await changeSolo(fixture, 35);
    expect(solo.textContent).toBe('35');
    expect(rafCallbacks.length).toBe(0);
  });

  it('destroying the host clears a counter that is still waiting for its turn', async () => {
    const { fixture } = await buildFollow(20);
    const clearSpy = jest.spyOn(window, 'clearTimeout');
    fixture.destroy();
    expect(clearSpy).toHaveBeenCalled();
  });

  it('destroying the host cancels the running frame, and a frame that was already queued changes nothing', async () => {
    const { fixture, n } = await buildFollow(20);
    fireStart(700);
    frame(1000); // running: the next frame is pending
    const late = rafCallbacks[0];
    expect(late).toBeDefined();
    fixture.destroy();
    expect(cancelled.length).toBeGreaterThan(0);
    const before = n.textContent;
    late?.(1500);
    expect(n.textContent).toBe(before);
  });
});

/**
 * Forced-reflow guard. The first run used to WRITE (`show(0)`) and then READ (`getComputedStyle` for the entrance delay), once per counter, so
 * each counter's read followed the previous counter's write and forced a synchronous style recalculation during the first render. The reads
 * now all happen (earlyRead phase) before any counter writes.
 */
@Component({
  standalone: true,
  imports: [CountUpDirective],
  template: `
    <div class="stat"><span class="n" [aqpCountUp]="12" countUpFollows=".stat"></span></div>
    <div class="stat"><span class="n" [aqpCountUp]="34" countUpFollows=".stat"></span></div>
    <div class="stat"><span class="n" [aqpCountUp]="56" countUpFollows=".stat"></span></div>
  `
})
class ThreeCountersHost {}

describe('CountUpDirective: no read after a write on the first render', () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: false } as MediaQueryList);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('every entrance-delay read (getComputedStyle) happens before any counter has been written', async () => {
    TestBed.configureTestingModule({ imports: [ThreeCountersHost] });
    const fixture = TestBed.createComponent(ThreeCountersHost);
    const counters = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('.n'));
    const writtenAtRead: boolean[] = [];
    const real = window.getComputedStyle.bind(window);
    jest.spyOn(window, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
      if ((el as HTMLElement).classList?.contains('stat')) {
        writtenAtRead.push(counters().some((c) => c.textContent !== ''));
      }
      return real(el, pseudo);
    });

    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));

    expect(writtenAtRead.length).toBe(3); // one read per counter
    expect(writtenAtRead).toEqual([false, false, false]); // none of them after a write
    expect(counters().map((c) => c.textContent)).toEqual(['0', '0', '0']); // and the counters still start from 0
  });

  it('reduced motion still shows the final values at once, with no entrance-delay read', async () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true } as MediaQueryList);
    TestBed.configureTestingModule({ imports: [ThreeCountersHost] });
    const fixture = TestBed.createComponent(ThreeCountersHost);
    const spy = jest.spyOn(window, 'getComputedStyle');
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
    const stats = Array.from(fixture.nativeElement.querySelectorAll('.n')) as HTMLElement[];
    expect(stats.map((c) => c.textContent)).toEqual(['12', '34', '56']);
    expect(spy.mock.calls.filter(([el]) => (el as HTMLElement).classList?.contains('stat')).length).toBe(0);
  });
});
