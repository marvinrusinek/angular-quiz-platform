import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AchievementService } from '@features/progress/services/achievements/achievement.service';
import { AchievementsPageComponent } from './achievements-page.component';
import { FEATURE_EPOCH_ISO } from './achievement-celebration';

describe('AchievementsPageComponent', () => {
  let fixture: ComponentFixture<AchievementsPageComponent>;
  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [AchievementsPageComponent],
      providers: [provideRouter([])]
    });
    fixture = TestBed.createComponent(AchievementsPageComponent);
    fixture.detectChanges();
  });

  it('has one h1 and reuses the Results catalog', () => {
    expect(host().querySelectorAll('h1').length).toBe(1);
    expect(host().querySelector('h1')?.textContent?.trim()).toBe(
      'Achievements'
    );
    expect(host().querySelector('aqp-achievements-catalog')).not.toBeNull();
  });

  it('shows every achievement the service defines, locked on a fresh profile', () => {
    const catalog = TestBed.inject(AchievementService).catalog();
    expect(catalog.length).toBeGreaterThan(0);
    expect(host().querySelectorAll('.achievements-catalog__item').length).toBe(
      catalog.length
    );
    expect(host().querySelector('h2')?.textContent).toContain(
      `0 of ${catalog.length}`
    );
  });

  it('is read-only: visiting earns nothing and writes no achievement storage', () => {
    expect(TestBed.inject(AchievementService).earnedIds().size).toBe(0);
    expect(
      Object.keys(localStorage).filter((key) =>
        key.toLowerCase().includes('achiev')
      )
    ).toEqual([]);
  });

  it('links onward to real pages', () => {
    const hrefs = Array.from(host().querySelectorAll('a')).map((a) =>
      a.getAttribute('href')
    );
    expect(hrefs).toEqual(['/quiz', '/progress']);
  });
});

describe('AchievementsPageComponent celebration (TODO #78)', () => {
  const create = () => {
    const f = TestBed.createComponent(AchievementsPageComponent);
    f.detectChanges();
    return f;
  };
  const AFTER_RELEASE = (): string => new Date(Math.max(Date.now(), Date.parse(FEATURE_EPOCH_ISO)) + 1000).toISOString();
  const seedEarned = (id: string, earnedAt: string) =>
    localStorage.setItem('quizAchievements', JSON.stringify([{ id, earnedAt }]));
  const el = (f: ComponentFixture<AchievementsPageComponent>) => f.nativeElement as HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [AchievementsPageComponent], providers: [provideRouter([])] });
  });

  it('celebrates a newly unlocked achievement: the image (decorative) and ONE status line naming it, no focus taken', () => {
    seedEarned('perfect-score', AFTER_RELEASE());
    const f = create();
    const box = el(f).querySelector('.achievements-page__celebration')!;
    expect(box).not.toBeNull();
    const img = box.querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('aria-hidden')).toBe('true');
    const status = box.querySelector('[role="status"]')!;
    expect(status.textContent).toContain('Achievement unlocked');
    expect(el(f).querySelectorAll('[role="status"]').length).toBe(1);
    expect(box.querySelector('a, button, [tabindex]')).toBeNull(); // nothing focusable: no focus change
  });

  it('does not replay: a refresh or a later visit (a new page instance) shows no celebration', () => {
    seedEarned('perfect-score', AFTER_RELEASE());
    expect(el(create()).querySelector('.achievements-page__celebration')).not.toBeNull();
    expect(el(create()).querySelector('.achievements-page__celebration')).toBeNull();
    expect(localStorage.getItem('celebratedUpTo')).toBeTruthy();
  });

  it('never celebrates previously earned achievements (earned long ago, no watermark yet)', () => {
    seedEarned('perfect-score', new Date(Date.parse(FEATURE_EPOCH_ISO) - 3 * 24 * 3600 * 1000).toISOString()); // before the release: history
    expect(el(create()).querySelector('.achievements-page__celebration')).toBeNull();
  });

  it('celebrates only what is NEW since the last celebration', () => {
    seedEarned('perfect-score', AFTER_RELEASE());
    create(); // celebrates and advances the watermark
    localStorage.setItem(
      'quizAchievements',
      JSON.stringify([
        { id: 'perfect-score', earnedAt: new Date(Date.parse(FEATURE_EPOCH_ISO) + 1000).toISOString() }, // already celebrated
        { id: 'beginner-complete', earnedAt: new Date(Date.parse(AFTER_RELEASE()) + 60_000).toISOString() }
      ])
    );
    const text = el(create()).querySelector('.achievements-page__celebration-text')?.textContent ?? '';
    expect(text).toContain('Beginner'); // the new one
    expect(text).not.toContain('Perfect'); // not the one already celebrated
  });

  it('with nothing earned nothing is shown and nothing is written (the page stays read-only)', () => {
    const f = create();
    expect(el(f).querySelector('.achievements-page__celebration')).toBeNull();
    expect(Object.keys(localStorage).filter((k) => /achiev|celebrat/i.test(k))).toEqual([]); // (the theme toggle keeps its own key)
  });
});
