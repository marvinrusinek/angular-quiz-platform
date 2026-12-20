import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { gsap } from 'gsap';
import { Subject } from 'rxjs';

import {
  IMAGE_PREVIEW_BACKDROP_CLASS,
  ImagePreviewDialogComponent,
  ImagePreviewDialogData,
  PREVIEW_DURATION,
  PREVIEW_EASE,
  ZOOM_PRESETS
} from './image-preview-dialog.component';

const DATA: ImagePreviewDialogData = { title: 'Dependency Injection', imageUrl: 'assets/images/dependency-injection.webp' };

function mockMatchMedia(reduced: boolean): void {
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

describe('ImagePreviewDialogComponent (TODO #19)', () => {
  const realMatchMedia = window.matchMedia;
  const realRO = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
  let keydown: Subject<KeyboardEvent>;
  let backdrop: Subject<MouseEvent>;
  let close: jest.Mock;
  let observers: Array<{ disconnect: jest.Mock }>;

  const flush = async (): Promise<void> => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
    await new Promise((r) => setTimeout(r, 80)); // the lazy import('gsap') and the two frames the entrance waits for (the title is measured first)
  };

  /** Waits for a condition (polling), instead of a fixed delay that a loaded machine can outrun. */
  const until = async (condition: () => boolean, timeoutMs = 3000): Promise<void> => {
    const start = Date.now();
    while (!condition() && Date.now() - start < timeoutMs) await new Promise((r) => setTimeout(r, 5));
  };

  const setup = async (reduced = true, data: ImagePreviewDialogData = DATA) => {
    mockMatchMedia(reduced);
    keydown = new Subject<KeyboardEvent>();
    backdrop = new Subject<MouseEvent>();
    close = jest.fn();
    observers = [];
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
      disconnect = jest.fn();
      observe = jest.fn();
      constructor() {
        observers.push(this as unknown as { disconnect: jest.Mock });
      }
    };
    // a 1000 x 600 viewport (984 x 584 inside its 8 px padding)
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    TestBed.configureTestingModule({
      imports: [ImagePreviewDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close, keydownEvents: () => keydown, backdropClick: () => backdrop } }
      ]
    });
    const fixture = TestBed.createComponent(ImagePreviewDialogComponent);
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick(); // the render hooks (viewport measuring, the lazy GSAP load)
    await flush();
    // the entrance (or its reduced-motion equivalent) has started once GSAP has written the panel's opacity
    await until(() => (fixture.nativeElement as HTMLElement).style.opacity !== '');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector('img') as HTMLImageElement;
    return { fixture, el, img, comp: fixture.componentInstance };
  };

  const loadImage = (fixture: ComponentFixture<ImagePreviewDialogComponent>, img: HTMLImageElement, w = 880, h = 467): void => {
    Object.defineProperty(img, 'naturalWidth', { value: w, configurable: true });
    Object.defineProperty(img, 'naturalHeight', { value: h, configurable: true });
    img.dispatchEvent(new Event('load'));
    fixture.detectChanges();
  };

  const q = (el: HTMLElement, sel: string) => el.querySelector(sel) as HTMLElement;
  const button = (el: HTMLElement, label: string) => el.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
  const select = (el: HTMLElement) => q(el, '[data-testid="zoom-select"]') as HTMLSelectElement;
  const label = (el: HTMLElement) => select(el).selectedOptions[0].textContent!.trim();
  const dims = (el: HTMLElement) => [(q(el, '[data-testid="width-input"]') as HTMLInputElement).value, (q(el, '[data-testid="height-input"]') as HTMLInputElement).value];

  afterEach(() => {
    jest.restoreAllMocks();
    gsap.globalTimeline.clear();
    window.matchMedia = realMatchMedia;
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = realRO;
  });

  describe('content', () => {
    it('shows the quiz title as the dialog heading (the dialog name) and requests the ORIGINAL image', async () => {
      const { el, img } = await setup();
      const h = q(el, 'h2');
      expect(h.querySelector('.intro-exposed-text')!.textContent).toBe('Dependency Injection'); // the heading's text (the visible copy is aria-hidden)
      expect(h.hasAttribute('mat-dialog-title')).toBe(true);
      expect(h.getAttribute('tabindex')).toBe('-1'); // the programmatic first-heading focus target, not a Tab stop
      expect(img.getAttribute('src')).toBe(DATA.imageUrl);
      expect(img.getAttribute('alt')).toBe('Dependency Injection illustration');
    });

    it('names every control', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      for (const l of ['Close Dependency Injection image preview', 'Zoom out', 'Zoom in', 'Fit to window', 'Reset zoom']) {
        expect(button(el, l)).not.toBeNull();
      }
      expect(el.querySelector('button[aria-label^="Actual size"]')).not.toBeNull();
      expect(q(el, '[data-testid="width-input"]').getAttribute('aria-label')).toBe('Displayed width in pixels');
      expect(q(el, '[data-testid="height-input"]').getAttribute('aria-label')).toBe('Displayed height in pixels');
    });

    it('the zoom dropdown is ONE navigation stop: it carries its own name, with no separate "Zoom level" text or label beside it', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      const sel = select(el);
      expect(sel.tagName).toBe('SELECT'); // native dropdown semantics and keyboard behaviour
      expect(sel.getAttribute('aria-label')).toBe('Zoom level');
      expect(sel.labels?.length ?? 0).toBe(0); // no <label> association that would add its own text node
      const wrapper = sel.parentElement as HTMLElement;
      expect(wrapper.tagName).toBe('SPAN');
      expect(wrapper.querySelector('.ipd__visually-hidden')).toBeNull();
      // the wrapper holds nothing but the select: no text of its own outside the options
      const ownText = Array.from(wrapper.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
      expect(ownText).toHaveLength(0);
      expect(Array.from(el.querySelectorAll('*')).filter((n) => n.children.length === 0 && n.textContent?.trim() === 'Zoom level')).toHaveLength(0);
      // the selected value is still what is announced after the name
      expect(label(el)).toBe('Fit (100%)');
    });

    it('shows a readable error and no image when the image fails to load', async () => {
      const { fixture, el, img } = await setup();
      img.dispatchEvent(new Event('error'));
      fixture.detectChanges();
      expect(q(el, '.ipd__error').getAttribute('role')).toBe('alert');
      expect(el.querySelector('img')).toBeNull();
      expect(select(el).disabled).toBe(true);
    });
  });

  describe('initial focus: the title (TODO #19, Narrator)', () => {
    it('the title is a native h2 heading with tabindex -1 (focusable by MatDialog autoFocus, never a Tab stop) that names the dialog', async () => {
      const { el } = await setup();
      const h = q(el, 'h2');
      expect(h.tagName).toBe('H2');
      expect(h.getAttribute('tabindex')).toBe('-1');
      expect(h.hasAttribute('mat-dialog-title')).toBe(true); // MatDialog's aria-labelledby naming
      // nothing else in the dialog is positively tabbable before the viewport / controls, and the title is not among them
      const tabStops = Array.from(el.querySelectorAll<HTMLElement>('[tabindex]')).filter((e) => e.getAttribute('tabindex') === '0');
      expect(tabStops).not.toContain(h);
    });

    it('exposes the WHOLE title as one phrase: the visible copy is aria-hidden and ONE exposed text node holds the complete title', async () => {
      const { el } = await setup(true, { ...DATA, title: 'Dependency Injection Advanced' });
      const h = q(el, 'h2');
      const visible = h.querySelector('[data-intro-visible]') as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.textContent!.trim()).toBe('Dependency Injection Advanced');
      const exposed = h.querySelector('.intro-exposed-text') as HTMLElement;
      expect(exposed.childNodes).toHaveLength(1);
      expect(exposed.firstChild!.nodeType).toBe(Node.TEXT_NODE);
      expect(exposed.textContent).toBe('Dependency Injection Advanced');
      // the heading's accessible text is exactly the title (the visible copy is excluded, the exposed node is the only text)
      const accessible = Array.from(h.childNodes)
        .filter((n) => !(n instanceof HTMLElement && n.getAttribute('aria-hidden') === 'true'))
        .map((n) => n.textContent)
        .join('')
        .trim();
      expect(accessible).toBe('Dependency Injection Advanced');
    });

    it('the component never moves focus itself (MatDialog autoFocus does it once, on the title), not on open and not around the animation', async () => {
      const focus = jest.spyOn(HTMLElement.prototype, 'focus');
      const { fixture, el, img, comp } = await setup(false);
      loadImage(fixture, img);
      button(el, 'Zoom in').click();
      fixture.detectChanges();
      comp.close();
      expect(focus).not.toHaveBeenCalled();
    });

    it('the entrance starts only after the title has been measured at full size, so the scale cannot skew its rectangle', async () => {
      const fromTo = jest.spyOn(gsap, 'fromTo');
      mockMatchMedia(false);
      keydown = new Subject<KeyboardEvent>();
      backdrop = new Subject<MouseEvent>();
      close = jest.fn();
      (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
        disconnect = jest.fn();
        observe = jest.fn();
      };
      TestBed.configureTestingModule({
        imports: [ImagePreviewDialogComponent],
        providers: [
          { provide: MAT_DIALOG_DATA, useValue: DATA },
          { provide: MatDialogRef, useValue: { close, keydownEvents: () => keydown, backdropClick: () => backdrop } }
        ]
      });
      const fixture = TestBed.createComponent(ImagePreviewDialogComponent);
      fixture.detectChanges();
      TestBed.inject(ApplicationRef).tick();
      await Promise.resolve();
      expect(fromTo).not.toHaveBeenCalled(); // not in the first render, where the title is fitted
      await until(() => fromTo.mock.calls.length > 0);
      expect(fromTo).toHaveBeenCalledTimes(1); // after the frames the directive needs for its fits
    });
  });

  describe('dismissal', () => {
    it('the close button, Escape and the backdrop each close the dialog (once, even if repeated)', async () => {
      const a = await setup();
      button(a.el, 'Close Dependency Injection image preview').click();
      expect(close).toHaveBeenCalledTimes(1);
      a.comp.close();
      expect(close).toHaveBeenCalledTimes(1);
      TestBed.resetTestingModule();

      await setup();
      const esc = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
      keydown.next(esc);
      expect(esc.defaultPrevented).toBe(true);
      expect(close).toHaveBeenCalledTimes(1);
      TestBed.resetTestingModule();

      await setup();
      backdrop.next(new MouseEvent('click'));
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('other keys do nothing', async () => {
      await setup();
      keydown.next(new KeyboardEvent('keydown', { key: 'Enter' }));
      expect(close).not.toHaveBeenCalled();
    });
  });

  describe('zoom model', () => {
    it('opens fitted ("Fit (NN%)"), never above native size, and shows the original dimensions separately', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      expect(label(el)).toBe('Fit (100%)'); // 880x467 fits the 984x584 viewport, so the fit is capped at native size
      expect(q(el, '[data-testid="native-size"]').textContent!.trim()).toBe('Original 880 × 467 px');
      expect(dims(el)).toEqual(['880', '467']);
    });

    it('fits a large image into the viewport, below 100 %', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img, 3000, 2000);
      expect(label(el)).toBe('Fit (29%)'); // min(984/3000, 584/2000)
      expect(Number(dims(el)[0])).toBeLessThanOrEqual(984);
      expect(Number(dims(el)[1])).toBeLessThanOrEqual(584);
    });

    it('lists the 12 presets: 25-800 %', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      expect(ZOOM_PRESETS).toEqual([25, 50, 75, 100, 125, 150, 200, 300, 400, 500, 600, 800]);
      const options = Array.from(select(el).options).map((o) => o.textContent!.trim());
      expect(options.slice(-12)).toEqual(ZOOM_PRESETS.map((p) => `${p}%`));
    });

    it('zoom in / out step through the presets and disable at the limits', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      const seen: string[] = [];
      while (!button(el, 'Zoom in').disabled) {
        button(el, 'Zoom in').click();
        fixture.detectChanges();
        seen.push(label(el));
      }
      expect(seen).toEqual(['125%', '150%', '200%', '300%', '400%', '500%', '600%', '800%']);
      expect(dims(el)).toEqual(['7040', '3736']);
      const down: string[] = [];
      while (!button(el, 'Zoom out').disabled) {
        button(el, 'Zoom out').click();
        fixture.detectChanges();
        down.push(label(el));
      }
      expect(down[0]).toBe('600%');
      expect(down[down.length - 1]).toBe('25%');
      expect(button(el, 'Zoom out').disabled).toBe(true);
    });

    it('zoom out from the 100 % fit steps to 75 %, and zoom in from a fit below 100 % goes to the next preset above', async () => {
      const a = await setup();
      loadImage(a.fixture, a.img);
      button(a.el, 'Zoom out').click();
      a.fixture.detectChanges();
      expect(label(a.el)).toBe('75%');
      TestBed.resetTestingModule();

      const b = await setup();
      loadImage(b.fixture, b.img, 3000, 2000); // fit 29 %
      button(b.el, 'Zoom in').click();
      b.fixture.detectChanges();
      expect(label(b.el)).toBe('50%');
    });

    it('the dropdown sets a preset; Fit, Actual size and Reset move between fitted and native size', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img, 3000, 2000); // fit 29 %
      select(el).value = '300';
      select(el).dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(label(el)).toBe('300%');
      expect(dims(el)).toEqual(['9000', '6000'].map((v, i) => String([Math.round(3000 * 3), Math.round(2000 * 3)][i])));
      (el.querySelector('button[aria-label^="Actual size"]') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(label(el)).toBe('100%');
      expect(dims(el)).toEqual(['3000', '2000']);
      button(el, 'Fit to window').click();
      fixture.detectChanges();
      expect(label(el)).toBe('Fit (29%)');
      button(el, 'Zoom in').click();
      button(el, 'Zoom in').click();
      fixture.detectChanges();
      expect(button(el, 'Reset zoom').disabled).toBe(false);
      button(el, 'Reset zoom').click();
      fixture.detectChanges();
      expect(label(el)).toBe('Fit (29%)');
      expect(button(el, 'Reset zoom').disabled).toBe(true);
      expect(button(el, 'Fit to window').disabled).toBe(true);
    });
  });

  describe('custom dimensions', () => {
    const type = (fixture: ComponentFixture<ImagePreviewDialogComponent>, el: HTMLElement, which: 'width' | 'height', value: string): void => {
      const input = q(el, `[data-testid="${which}-input"]`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };

    it('a custom width sets the height from the original aspect ratio, and the zoom becomes "Custom"', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      type(fixture, el, 'width', '1000');
      expect(dims(el)).toEqual(['1000', '531']);
      expect(label(el)).toBe('Custom (114%)');
      expect(Math.abs(1000 / 531 - 880 / 467)).toBeLessThan(0.01);
    });

    it('a custom height sets the width', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      type(fixture, el, 'height', '934');
      expect(dims(el)).toEqual(['1760', '934']);
      expect(label(el)).toBe('200%');
    });

    it('rejects values outside 25-800 %, empty and non-integer input, keeps the size and explains', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      const err = () => q(el, '[data-testid="dimension-error"]').textContent!.trim();
      type(fixture, el, 'width', '99999');
      expect(err()).toBe('Enter a whole width between 220 and 7040 px.');
      expect(dims(el)).toEqual(['880', '467']);
      type(fixture, el, 'width', '10');
      expect(err()).toContain('between 220 and 7040');
      type(fixture, el, 'height', '');
      expect(err()).toBe('Enter a whole height between 117 and 3736 px.');
      type(fixture, el, 'width', '300.5');
      expect(err()).toContain('whole width');
      type(fixture, el, 'width', '440');
      expect(err()).toBe('');
      expect(dims(el)).toEqual(['440', '234']);
      expect(q(el, '[data-testid="width-input"]').getAttribute('aria-invalid')).toBeNull();
    });

    it('keeps the percentage, dropdown, width and height in step', async () => {
      const { fixture, el, img } = await setup();
      loadImage(fixture, img);
      type(fixture, el, 'width', '440');
      expect(label(el)).toBe('50%');
      select(el).value = '200';
      select(el).dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(dims(el)).toEqual(['1760', '934']);
    });
  });

  describe('motion', () => {
    it('reduced motion: no GSAP tween for the entrance, a zoom or the exit; the state changes at once', async () => {
      const to = jest.spyOn(gsap, 'to');
      const fromTo = jest.spyOn(gsap, 'fromTo');
      const { fixture, el, img, comp } = await setup(true);
      loadImage(fixture, img);
      button(el, 'Zoom in').click();
      fixture.detectChanges();
      expect(label(el)).toBe('125%');
      comp.close();
      expect(close).toHaveBeenCalledTimes(1);
      expect(to).not.toHaveBeenCalled();
      expect(fromTo).not.toHaveBeenCalled();
    });

    it('plays the entrance (opacity 0 to 1, scale 0.9 to 1, 250 ms power2.out) and the exit, and closes only when the exit has finished', async () => {
      const fromTo = jest.spyOn(gsap, 'fromTo');
      const to = jest.spyOn(gsap, 'to');
      const { comp } = await setup(false);
      expect(fromTo).toHaveBeenCalledTimes(1);
      expect(fromTo.mock.calls[0][1]).toMatchObject({ opacity: 0, scale: 0.9 });
      expect(fromTo.mock.calls[0][2]).toMatchObject({ opacity: 1, scale: 1, duration: PREVIEW_DURATION, ease: PREVIEW_EASE });
      expect(PREVIEW_DURATION).toBe(0.25);
      expect(PREVIEW_EASE).toBe('power2.out');

      comp.close();
      expect(close).not.toHaveBeenCalled(); // waiting for the exit animation
      const exit = to.mock.calls.find((c) => (c[1] as unknown as gsap.TweenVars).scale === 0.9)![1] as unknown as gsap.TweenVars;
      expect(exit).toMatchObject({ opacity: 0, scale: 0.9, duration: PREVIEW_DURATION, ease: PREVIEW_EASE });
      (exit.onComplete as () => void)();
      expect(close).toHaveBeenCalledTimes(1);
      comp.close(); // a second dismissal during / after the exit is ignored
      expect(to.mock.calls.filter((c) => (c[1] as unknown as gsap.TweenVars).scale === 0.9)).toHaveLength(1);
    });

    it('a zoom is one 250 ms power2.out tween; the polite message is written only after it finishes', async () => {
      const fromTo = jest.spyOn(gsap, 'fromTo');
      const { fixture, el, img } = await setup(false);
      loadImage(fixture, img);
      fromTo.mockClear();
      button(el, 'Zoom in').click();
      fixture.detectChanges();
      TestBed.inject(ApplicationRef).tick(); // runs the after-render step that starts the tween
      await until(() => fromTo.mock.calls.some((c) => (c[2] as unknown as gsap.TweenVars).scale === 1 && (c[1] as unknown as gsap.TweenVars).scale !== 0.9));
      fixture.detectChanges();
      const zoomTween = fromTo.mock.calls.find((c) => (c[2] as unknown as gsap.TweenVars).scale === 1 && (c[1] as unknown as gsap.TweenVars).scale !== 0.9);
      expect(zoomTween).toBeDefined();
      expect(zoomTween![2]).toMatchObject({ duration: 0.25, ease: 'power2.out', overwrite: true });
      expect(q(el, '.ipd__status').textContent!.trim()).toBe(''); // nothing announced mid-animation
      (zoomTween![2] as unknown as gsap.TweenVars).onComplete!();
      fixture.detectChanges();
      expect(q(el, '.ipd__status').textContent!.trim()).toBe('Zoom 125%, 1100 by 584 pixels');
    });

    it('the visible zoom value is not a live region', async () => {
      const { el } = await setup();
      expect(q(el, '.ipd__zoom').closest('[aria-live]')).toBeNull();
      expect(q(el, '.ipd__status').getAttribute('aria-live')).toBe('polite');
    });
  });

  describe('cleanup', () => {
    it('disconnects the viewport observer and kills any running GSAP tween when destroyed', async () => {
      const killTweensOf = jest.spyOn(gsap, 'killTweensOf');
      const { fixture } = await setup(false);
      fixture.destroy();
      expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
      expect(killTweensOf).toHaveBeenCalled();
    });

    it('exports the backdrop class the opener sets', () => {
      expect(IMAGE_PREVIEW_BACKDROP_CLASS).toBe('image-preview-backdrop');
    });
  });

  describe('keyboard', () => {
    it('the scrollable viewport is a Tab stop (arrow keys scroll a zoomed image) and the toolbar controls are native buttons / inputs', async () => {
      const { el } = await setup();
      expect(q(el, '.ipd__viewport').getAttribute('tabindex')).toBe('0');
      for (const b of Array.from(el.querySelectorAll('.ipd__toolbar button'))) expect(b.tagName).toBe('BUTTON');
      expect(el.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])')).toHaveLength(0);
    });
  });
});
