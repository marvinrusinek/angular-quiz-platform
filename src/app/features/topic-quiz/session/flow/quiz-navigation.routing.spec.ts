import type { ActivatedRouteSnapshot } from '@angular/router';

import {
  landedQuestionIndex,
  offsetTargetIndex,
  questionRouteUrl,
  readQuestionNumberFromRoute,
  readQuizIdFromRoute,
  resolveQuizId,
  resultsRouteUrl
} from './quiz-navigation.routing';

/** A route-snapshot node with the given params and an optional first child. */
function node(
  params: Record<string, string | null>,
  firstChild: ActivatedRouteSnapshot | null = null
): ActivatedRouteSnapshot {
  return {
    paramMap: { get: (name: string) => params[name] ?? null },
    firstChild
  } as unknown as ActivatedRouteSnapshot;
}

describe('quiz-navigation.routing', () => {
  describe('URL construction', () => {
    it('builds the question URL from a 0-based index', () => {
      expect(questionRouteUrl('typescript', 0)).toBe(
        '/quiz/question/typescript/1'
      );
      expect(questionRouteUrl('typescript', 19)).toBe(
        '/quiz/question/typescript/20'
      );
    });

    it('builds the Results URL', () => {
      expect(resultsRouteUrl('typescript')).toBe('/quiz/results/typescript');
    });

    it('does not encode or alter the quiz id', () => {
      expect(questionRouteUrl('a-b_c', 2)).toBe('/quiz/question/a-b_c/3');
      expect(resultsRouteUrl('a-b_c')).toBe('/quiz/results/a-b_c');
    });
  });

  describe('readQuizIdFromRoute', () => {
    it('prefers the active route and never reads the tree then', () => {
      const root = jest.fn(() => node({ quizId: 'tree' }));

      expect(readQuizIdFromRoute(node({ quizId: 'active' }), root)).toBe(
        'active'
      );
      expect(root).not.toHaveBeenCalled();
    });

    it('walks the tree from the root through firstChild, first hit wins', () => {
      const tree = node({}, node({ quizId: 'near' }, node({ quizId: 'far' })));

      expect(readQuizIdFromRoute(node({}), () => tree)).toBe('near');
    });

    it('treats an empty string like a missing value and keeps walking', () => {
      const tree = node({ quizId: '' }, node({ quizId: 'next' }));

      expect(readQuizIdFromRoute(node({ quizId: '' }), () => tree)).toBe(
        'next'
      );
    });

    it('returns null for an empty tree, a null root, or a tree with none', () => {
      expect(readQuizIdFromRoute(node({}), () => null)).toBeNull();
      expect(
        readQuizIdFromRoute(node({}), () => node({}, node({})))
      ).toBeNull();
    });

    it('tolerates a node without a paramMap', () => {
      const bare = { firstChild: node({ quizId: 'below' }) } as never;

      expect(readQuizIdFromRoute(node({}), () => bare)).toBe('below');
    });
  });

  describe('readQuestionNumberFromRoute', () => {
    it('prefers the active route and never reads the tree then', () => {
      const root = jest.fn(() => node({ questionIndex: '9' }));

      expect(
        readQuestionNumberFromRoute(node({ questionIndex: '4' }), root)
      ).toBe(4);
      expect(root).not.toHaveBeenCalled();
    });

    it('walks the tree when the active route has no usable value', () => {
      const tree = node({}, node({ questionIndex: '3' }));

      expect(readQuestionNumberFromRoute(node({}), () => tree)).toBe(3);
    });

    it('skips non-numeric, zero and negative values and keeps walking', () => {
      const tree = node(
        { questionIndex: '0' },
        node({ questionIndex: '-2' }, node({ questionIndex: '6' }))
      );

      expect(
        readQuestionNumberFromRoute(node({ questionIndex: 'abc' }), () => tree)
      ).toBe(6);
    });

    it('parses like parseInt: a leading number counts, a fraction truncates', () => {
      expect(
        readQuestionNumberFromRoute(node({ questionIndex: '3x' }), () => null)
      ).toBe(3);
      expect(
        readQuestionNumberFromRoute(node({ questionIndex: '2.9' }), () => null)
      ).toBe(2);
    });

    it('returns null (the caller supplies the fallback) when none is valid', () => {
      expect(readQuestionNumberFromRoute(node({}), () => null)).toBeNull();
      expect(
        readQuestionNumberFromRoute(
          node({ questionIndex: '0' }),
          () => node({ questionIndex: 'x' })
        )
      ).toBeNull();
    });
  });

  describe('offsetTargetIndex', () => {
    it('is the 0-based index of the route question moved by the offset', () => {
      expect(offsetTargetIndex(3, 1)).toBe(3); // question 4
      expect(offsetTargetIndex(3, -1)).toBe(1); // question 2
      expect(offsetTargetIndex(2, -1)).toBe(0); // question 1
    });

    it('is null before the first question', () => {
      expect(offsetTargetIndex(1, -1)).toBeNull();
      expect(offsetTargetIndex(1, -5)).toBeNull();
    });

    it('checks only the lower bound (no upper limit here)', () => {
      expect(offsetTargetIndex(20, 1)).toBe(20);
      expect(offsetTargetIndex(1, 0)).toBe(0);
    });
  });

  describe('landedQuestionIndex', () => {
    it('is the index the URL names, ignoring query and fragment', () => {
      expect(landedQuestionIndex('/quiz/question/q/4', 1)).toBe(3);
      expect(landedQuestionIndex('/quiz/question/q/4?tab=1#x', 1)).toBe(3);
      expect(landedQuestionIndex('/quiz/question/my-quiz/12', 0)).toBe(11);
    });

    it('is the requested index when the URL names no usable question', () => {
      for (const url of [
        '/quiz/question/q/0',
        '/quiz/question/q/abc',
        '/quiz/question/q/',
        '/quiz/results/q',
        '/',
        '',
        null,
        undefined
      ]) {
        expect(landedQuestionIndex(url, 7)).toBe(7);
      }
    });

    it('reflects a guard redirect (asked for 5, landed on 2)', () => {
      expect(landedQuestionIndex('/quiz/question/q/2', 4)).toBe(1);
    });
  });

  describe('resolveQuizId', () => {
    const sources = (over: Partial<Parameters<typeof resolveQuizId>[0]> = {}) => ({
      service: '',
      cached: '',
      fromRoute: jest.fn((): string | null => null),
      fromStorage: jest.fn((): string | null => null),
      ...over
    });

    it('takes the override first, and consults nothing else', () => {
      const s = sources({ override: 'o', service: 's', cached: 'c' });

      expect(resolveQuizId(s)).toEqual({ quizId: 'o', source: 'override' });
      expect(s.fromRoute).not.toHaveBeenCalled();
      expect(s.fromStorage).not.toHaveBeenCalled();
    });

    it('then the service id, then the cached id', () => {
      expect(resolveQuizId(sources({ service: 's', cached: 'c' }))).toEqual({
        quizId: 's',
        source: 'service'
      });
      expect(resolveQuizId(sources({ cached: 'c' }))).toEqual({
        quizId: 'c',
        source: 'cache'
      });
    });

    it('reads the route only when nothing earlier has an id, and storage only after that', () => {
      const s = sources({ fromRoute: jest.fn(() => 'r') });

      expect(resolveQuizId(s)).toEqual({ quizId: 'r', source: 'route' });
      expect(s.fromStorage).not.toHaveBeenCalled();

      const t = sources({ fromStorage: jest.fn(() => 'st') });
      expect(resolveQuizId(t)).toEqual({ quizId: 'st', source: 'storage' });
      expect(t.fromRoute).toHaveBeenCalledTimes(1);
    });

    it('treats empty strings, null and undefined as no id', () => {
      expect(
        resolveQuizId(
          sources({ override: '', service: undefined, cached: '' })
        )
      ).toBeNull();
      expect(resolveQuizId(sources({ service: null }))).toBeNull();
    });

    it('returns null when every source is empty', () => {
      const s = sources();

      expect(resolveQuizId(s)).toBeNull();
      expect(s.fromRoute).toHaveBeenCalledTimes(1);
      expect(s.fromStorage).toHaveBeenCalledTimes(1);
    });
  });
});
