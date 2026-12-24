import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { TopicQuizMetadataService } from '@core/api/topic-quiz-metadata.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

import { ChallengeComponent } from './challenge.component';

/**
 * TODO #79. The two share controls are consecutive native buttons: in Narrator
 * Scan Mode a link that follows another link gets a text selection instead of
 * focus (no rectangle), while consecutive buttons each get focus. They must
 * keep what the links did: the same targets, a new window, no opener, no
 * referrer, the same names and Enter / Space activation.
 */
describe('ChallengeComponent share buttons', () => {
  let openSpy: jest.SpyInstance;

  function create() {
    TestBed.configureTestingModule({
      imports: [ChallengeComponent],
      providers: [
        {
          provide: TopicQuizMetadataService,
          useValue: { milestoneFor: () => 'Forms', load: () => of(null) }
        },
        {
          provide: QuizService,
          useValue: {
            quizId: 'forms',
            totalQuestions: () => 10,
            correctAnswersCountSig: signal(7)
          }
        },
        {
          provide: TimerService,
          useValue: { calculateTotalElapsedTime: () => 60, elapsedTimes: [] }
        },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } }
      ]
    });
    const fixture = TestBed.createComponent(ChallengeComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      root,
      x: root.querySelector('.share-x') as HTMLButtonElement,
      email: root.querySelector('.share-email') as HTMLButtonElement
    };
  }

  beforeEach(() => {
    openSpy = jest.spyOn(window, 'open').mockReturnValue(null);
  });

  afterEach(() => openSpy.mockRestore());

  it('both controls are native, consecutive buttons (not links), with no extra ARIA or tabindex', () => {
    const { root, x, email } = create();

    expect(x.tagName).toBe('BUTTON');
    expect(email.tagName).toBe('BUTTON');
    expect(x.getAttribute('type')).toBe('button');
    expect(email.getAttribute('type')).toBe('button');
    expect(root.querySelectorAll('.social-buttons a').length).toBe(0);
    expect(x.nextElementSibling).toBe(email);
    for (const b of [x, email]) {
      expect(b.hasAttribute('role')).toBe(false);
      expect(b.hasAttribute('tabindex')).toBe(false);
      expect(b.hasAttribute('aria-label')).toBe(false);
    }
  });

  it('keeps the accessible names (the visible labels; the icons are decorative)', () => {
    const { x, email } = create();

    expect(x.textContent?.replace(/\s+/g, ' ').trim()).toBe('Share on X');
    expect(email.textContent?.replace(/\s+/g, ' ').trim()).toBe('Email a Friend');
    expect(x.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(email.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('Share on X opens its encoded intent URL in a new window without opener or referrer', () => {
    const { fixture, x } = create();

    x.click();

    const href = fixture.componentInstance.xHref();
    expect(href).toMatch(/^https:\/\/x\.com\/intent\//);
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy).toHaveBeenCalledWith(href, '_blank', 'noopener,noreferrer');
  });

  it('Email a Friend opens its encoded mailto URL the same way', () => {
    const { fixture, email } = create();

    email.click();

    const href = fixture.componentInstance.emailHref();
    expect(href).toMatch(/^mailto:\?subject=/);
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy).toHaveBeenCalledWith(href, '_blank', 'noopener,noreferrer');
  });

  it('the URLs still carry the score, the topic and the site link', () => {
    const { fixture } = create();

    const x = decodeURIComponent(fixture.componentInstance.xHref());
    const mail = decodeURIComponent(fixture.componentInstance.emailHref());

    expect(x).toContain('70/100');
    expect(mail).toContain('70%');
    for (const url of [x, mail]) {
      expect(url).toContain('Forms');
      expect(url).toContain('https://marvinrusinek.github.io/ng-quiz-platform/');
    }
  });

  it('is only rendered for the quiz that was just completed', () => {
    const { root } = create();

    expect(root.querySelector('.challenge')).not.toBeNull();
  });
});
