import { Component } from '@angular/core';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TileEntranceDirective } from './tile-entrance.directive';

// GSAP cannot be loaded: the lazy import() rejects
jest.mock('gsap', () => {
  throw new Error('chunk failed to load');
});

@Component({
  standalone: true,
  imports: [TileEntranceDirective],
  template: `
    <div class="quiz-grid" [aqpTileEntrance]="true">
      <div class="quiz-tile"><button type="button">a</button></div>
      <div class="quiz-tile"><button type="button">b</button></div>
    </div>
  `
})
class HostComponent {}

describe('TileEntranceDirective when GSAP fails to load (TODO #20)', () => {
  it('hides nothing and leaves every tile visible and functional, even below the fold', async () => {
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    let observer: { cb: (e: unknown[]) => void; disconnected: boolean } | null = null;
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = class {
      disconnected = false;
      constructor(public cb: (e: unknown[]) => void) {
        observer = this;
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {
        this.disconnected = true;
      }
    };
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    const grid = fixture.nativeElement.querySelector('.quiz-grid') as HTMLElement;
    const tiles = Array.from(grid.querySelectorAll<HTMLElement>('.quiz-tile'));
    // the first observation: every tile is below the fold
    const start = Date.now();
    while (!observer && Date.now() - start < 2000) await new Promise((r) => setTimeout(r, 5));
    observer!.cb(tiles.map((target) => ({ target, isIntersecting: false, intersectionRatio: 0 })));
    await new Promise((r) => setTimeout(r, 50));
    expect(tiles.every((t) => !t.className.includes('tile-entrance-hidden') && t.getAttribute('style') === null)).toBe(true);
    expect(observer!.disconnected).toBe(true); // nothing left to do
    let clicked = false;
    tiles[1].querySelector('button')!.addEventListener('click', () => (clicked = true));
    tiles[1].querySelector('button')!.click();
    expect(clicked).toBe(true);
  });
});
