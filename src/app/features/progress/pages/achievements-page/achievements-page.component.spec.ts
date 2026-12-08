import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AchievementService } from '@features/progress/services/achievements/achievement.service';
import { AchievementsPageComponent } from './achievements-page.component';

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
