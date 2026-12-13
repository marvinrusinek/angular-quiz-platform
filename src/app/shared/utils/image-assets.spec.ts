import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * TODO #64: pins the markup and styles the image optimisation depends on. A thumbnail loader must never reach the Introduction page's
 * full-resolution topic images, and the Narrator-tuned logo attributes must not change.
 */
const APP = join(__dirname, '..', '..');
const read = (p: string): string => readFileSync(join(APP, p), 'utf8');

describe('image optimisation pins (TODO #64)', () => {
  describe('Introduction keeps its original full-resolution images', () => {
    const html = read('features/topic-quiz/introduction/pages/introduction/introduction.component.html');
    const ts = read('features/topic-quiz/introduction/pages/introduction/introduction.component.ts');

    it('the topic image opts out of the generated srcset (fill + priority + disableOptimizedSrcset): its src stays the original asset', () => {
      const at = html.indexOf('class="quiz-topic-image"');
      expect(at).toBeGreaterThan(-1);
      const tag = html.slice(html.lastIndexOf('<img', at), html.indexOf('/>', at));
      expect(tag).toContain('fill');
      expect(tag).toContain('priority');
      expect(tag).toContain('disableOptimizedSrcset');
      expect(tag).not.toContain('ngSrcset');
      expect(tag).not.toContain('thumbs');
    });

    it('only the logo is given the thumbnail loader srcset', () => {
      expect(ts).toContain('IMAGE_LOADER');
      expect(html).toContain('ngSrcset="330w, 495w"');
      expect(html.split('ngSrcset').length - 1).toBe(1);
    });
  });

  describe('the header logo (Narrator-tuned attributes untouched)', () => {
    it('quiz header: still aria-hidden with its alt, now with the 330 px srcset', () => {
      const html = read('features/topic-quiz/session/pages/quiz/quiz-header/quiz-header.component.html');
      const tag = html.slice(html.lastIndexOf('<img', html.indexOf('angular-quiz-platform-logo')), html.indexOf('/>', html.indexOf('angular-quiz-platform-logo')));
      expect(tag).toContain('aria-hidden="true"');
      expect(tag).toContain('alt="Angular Quiz Platform"');
      expect(tag).toContain('ngSrcset="330w, 495w"');
      expect(tag).not.toContain('priority');
    });

    it('results header: empty alt kept, 330 px srcset, no priority', () => {
      const html = read('features/topic-quiz/results/pages/results/results.component.html');
      const i = html.indexOf('angular-quiz-platform-logo');
      const tag = html.slice(html.lastIndexOf('<img', i), html.indexOf('/>', i));
      expect(tag).toContain('alt=""');
      expect(tag).toContain('ngSrcset="330w, 495w"');
      expect(tag).not.toContain('priority');
    });

    it('Quiz Selection header: a plain img with the 330/495 srcset, width/height and alt unchanged, no priority', () => {
      const html = read('features/quiz-selection/pages/quiz-selection/quiz-selection.component.html');
      const i = html.indexOf('class="qd-brand__img"');
      const tag = html.slice(html.lastIndexOf('<img', i), html.indexOf('/>', i));
      expect(tag).toContain('srcset="assets/images/angular-quiz-platform-logo-330.webp 330w, assets/images/angular-quiz-platform-logo.webp 495w"');
      expect(tag).toContain('width="495"');
      expect(tag).toContain('height="144"');
      expect(tag).toContain('alt="Angular Quiz Platform"');
      expect(tag).not.toContain('priority'); // the LCP element is the hero heading, not the logo (measured)
    });
  });

  describe('Results feedback photos are undistorted square crops', () => {
    const html = read('features/topic-quiz/results/pages/results/statistics/statistics.component.html');
    const scss = read('features/topic-quiz/results/pages/results/statistics/statistics.component.scss');

    it('each photo carries its 180x180 dimensions and a level class', () => {
      for (const lvl of ['excellent', 'good', 'try']) expect(html).toContain('feedback-img--' + lvl);
      expect(html.split('width="180"').length - 1).toBe(3);
      expect(html.split('height="180"').length - 1).toBe(3);
    });

    it('the circle crops instead of stretching and stays square where the global mobile height:auto applies', () => {
      const at = scss.indexOf('QUIZ FEEDBACK SECTION');
      const block = scss.slice(at, scss.indexOf('p {', at));
      expect(block).toContain('object-fit: cover;');
      expect(block).toContain('aspect-ratio: 1 / 1;');
      expect(block).toContain('border-radius: 50%;');
      expect(block).toContain('object-position: 100% 50%;'); // CONGRATULATIONS runs to the right edge
    });
  });

  describe('share icons are local', () => {
    const scss = read('features/topic-quiz/results/pages/results/challenge/challenge.component.scss');
    it('the Twitter and email icons are the bundled SVGs, not remote files', () => {
      expect(scss).toContain('assets/images/twitter.svg');
      expect(scss).toContain('assets/images/email.svg');
      expect(scss).not.toContain('twitter-path');
      expect(scss).not.toContain('email-path');
      expect(read('../_variables.scss')).not.toMatch(/twitter-path|email-path/);
    });
  });
});
