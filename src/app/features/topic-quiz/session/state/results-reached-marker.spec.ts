import { SK_RESULTS_REACHED_ATTEMPT } from '@shared/constants/session-keys';
import {
  hasResultsReachedMarker,
  writeResultsReachedMarker
} from './results-reached-marker';

describe('Results round-trip marker', () => {
  beforeEach(() => {
    sessionStorage.removeItem(SK_RESULTS_REACHED_ATTEMPT);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    sessionStorage.removeItem(SK_RESULTS_REACHED_ATTEMPT);
  });

  it('writes the existing quiz|attempt format and recognizes it on return', () => {
    writeResultsReachedMarker('quizA', () => 'attempt1');
    expect(sessionStorage.getItem(SK_RESULTS_REACHED_ATTEMPT))
      .toBe('quizA|attempt1');
    expect(hasResultsReachedMarker('quizA', () => 'attempt1')).toBe(true);
  });

  it('accepts a marker persisted before this refactor without rewriting it', () => {
    sessionStorage.setItem(SK_RESULTS_REACHED_ATTEMPT, 'quizA|attempt1');
    const write = jest.spyOn(Storage.prototype, 'setItem');
    expect(hasResultsReachedMarker('quizA', () => 'attempt1')).toBe(true);
    expect(write).not.toHaveBeenCalled();
  });

  it('does not recognize another quiz or a restarted attempt', () => {
    writeResultsReachedMarker('quizA', () => 'attempt1');
    expect(hasResultsReachedMarker('quizB', () => 'attempt1')).toBe(false);
    expect(hasResultsReachedMarker('quizA', () => 'attempt2')).toBe(false);
  });

  it('does not read storage or resolve an attempt without a quiz id', () => {
    const read = jest.spyOn(Storage.prototype, 'getItem');
    const getAttemptId = jest.fn(() => 'attempt1');
    expect(hasResultsReachedMarker('', getAttemptId)).toBe(false);
    expect(read).not.toHaveBeenCalled();
    expect(getAttemptId).not.toHaveBeenCalled();
  });

  it('does not resolve an attempt when the marker is absent or empty', () => {
    const getAttemptId = jest.fn(() => 'attempt1');
    expect(hasResultsReachedMarker('quizA', getAttemptId)).toBe(false);
    sessionStorage.setItem(SK_RESULTS_REACHED_ATTEMPT, '');
    expect(hasResultsReachedMarker('quizA', getAttemptId)).toBe(false);
    expect(getAttemptId).not.toHaveBeenCalled();
  });

  it('preserves unrelated session storage data', () => {
    const key = 'results-marker-test-unrelated';
    sessionStorage.setItem(key, 'untouched');
    try {
      writeResultsReachedMarker('quizA', () => 'attempt1');
      expect(sessionStorage.getItem(key)).toBe('untouched');
    } finally {
      sessionStorage.removeItem(key);
    }
  });

  it('returns false if storage reads fail', () => {
    const getAttemptId = jest.fn(() => 'attempt1');
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    expect(hasResultsReachedMarker('quizA', getAttemptId)).toBe(false);
    expect(getAttemptId).not.toHaveBeenCalled();
  });

  it('does not interrupt navigation when storage writes fail', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    expect(() => writeResultsReachedMarker('quizA', () => 'attempt1'))
      .not.toThrow();
  });

  it('recovers if attempt resolution throws during a read or write', () => {
    sessionStorage.setItem(SK_RESULTS_REACHED_ATTEMPT, 'quizA|attempt1');
    const getAttemptId = () => {
      throw new Error('attempt unavailable');
    };
    expect(hasResultsReachedMarker('quizA', getAttemptId)).toBe(false);
    expect(() => writeResultsReachedMarker('quizA', getAttemptId)).not.toThrow();
    expect(sessionStorage.getItem(SK_RESULTS_REACHED_ATTEMPT))
      .toBe('quizA|attempt1');
  });

  it('preserves the component’s legacy empty-attempt comparison', () => {
    // QuizService.hasValidResultFor independently rejects an empty attempt id.
    // Changing that distinction is outside this behavior-preserving extraction.
    writeResultsReachedMarker('quizA', () => '');
    expect(hasResultsReachedMarker('quizA', () => '')).toBe(true);
  });
});
