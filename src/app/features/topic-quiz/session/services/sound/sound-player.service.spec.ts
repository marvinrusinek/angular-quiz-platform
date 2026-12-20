import { TestBed } from '@angular/core/testing';

import { SoundPlayerService } from './sound-player.service';

/**
 * The audio layer (`./sound.service`, which imports Howler) is replaced by a controllable fake, so these tests observe exactly WHEN the
 * lazy chunk is requested (`loads`), WHEN the service is built (`constructed`), what is played (`calls`), and can make the import fail.
 */
const mockState = {
  loads: 0,
  constructed: 0,
  resets: 0,
  failLoads: 0,
  throwOnPlay: false,
  calls: [] as unknown[][]
};

jest.mock('./sound.service', () => {
  const { Service } = jest.requireActual('@angular/core');
  class FakeSoundService {
    constructor() {
      mockState.constructed++;
    }
    play(name: string): void {
      if (mockState.throwOnPlay) throw new Error('audio exploded');
      mockState.calls.push(['play', name]);
    }
    playAuthorizedVerdict(key: string, isCorrect: boolean): void {
      mockState.calls.push(['verdict', key, isCorrect]);
    }
    resetAuthorizedVerdictSounds(): void {
      mockState.resets++;
    }
  }
  Service()(FakeSoundService);
  return {
    get SoundService() {
      mockState.loads++;
      if (mockState.failLoads > 0) {
        mockState.failLoads--;
        throw new Error('chunk failed to load');
      }
      return FakeSoundService;
    }
  };
});

/** Let the dynamic import and every promise continuation settle. */
const settle = async (): Promise<void> => {
  for (let i = 0; i < 6; i++)
    await new Promise((resolve) => setTimeout(resolve, 0));
};

function player(): SoundPlayerService {
  TestBed.resetTestingModule();
  return TestBed.inject(SoundPlayerService);
}

beforeEach(() => {
  Object.assign(mockState, {
    loads: 0,
    constructed: 0,
    resets: 0,
    failLoads: 0,
    throwOnPlay: false,
    calls: []
  });
});

describe('SoundPlayerService — lazy initialization', () => {
  it('loads nothing and builds no audio until the first request', async () => {
    player();
    await settle();
    expect(mockState.loads).toBe(0);
    expect(mockState.constructed).toBe(0);
  });

  it('the first cue loads the audio layer, builds it once and plays', async () => {
    const p = player();
    p.play('correct');
    await settle();
    expect(mockState.loads).toBe(1);
    expect(mockState.constructed).toBe(1);
    expect(mockState.calls).toEqual([['play', 'correct']]);
  });

  it('once loaded, a cue plays synchronously on the same tick (no extra delay after the first)', async () => {
    const p = player();
    p.preload();
    await settle();
    p.play('incorrect');
    expect(mockState.calls).toEqual([['play', 'incorrect']]); // no await in between
    expect(mockState.loads).toBe(1);
  });
});

describe('SoundPlayerService — prefetch (preload)', () => {
  it('preload loads and builds the audio layer ahead of any cue, without playing anything', async () => {
    const p = player();
    p.preload();
    await settle();
    expect(mockState.loads).toBe(1);
    expect(mockState.constructed).toBe(1);
    expect(mockState.calls).toEqual([]);
  });

  it('preloading repeatedly (and then playing) still loads ONE time', async () => {
    const p = player();
    p.preload();
    p.preload();
    await settle();
    p.preload();
    p.play('correct');
    await settle();
    expect(mockState.loads).toBe(1);
    expect(mockState.constructed).toBe(1);
  });
});

describe('SoundPlayerService — concurrent requests', () => {
  it('requests made while the chunk is loading share ONE loading operation and all play, in arrival order', async () => {
    const p = player();
    p.preload();
    p.play('correct');
    p.playAuthorizedVerdict('quiz::q1::a', true);
    p.playAuthorizedVerdict('quiz::q1::b', false);
    await settle();
    expect(mockState.loads).toBe(1);
    expect(mockState.constructed).toBe(1);
    expect(mockState.calls).toEqual([
      ['play', 'correct'],
      ['verdict', 'quiz::q1::a', true],
      ['verdict', 'quiz::q1::b', false]
    ]);
  });
});

describe('SoundPlayerService — failed loading and bounded retry', () => {
  it('a failed load never throws into the caller and plays nothing', async () => {
    mockState.failLoads = 1;
    const p = player();
    expect(() => p.play('correct')).not.toThrow();
    await settle();
    expect(mockState.calls).toEqual([]);
    expect(mockState.loads).toBe(1);
  });

  it('the NEXT request retries with a fresh loader and, when it succeeds, plays (a cue that hit the failure is not replayed)', async () => {
    mockState.failLoads = 1;
    const p = player();
    p.play('correct'); // fails
    await settle();
    p.play('incorrect'); // retry succeeds
    await settle();
    expect(mockState.loads).toBe(2);
    expect(mockState.constructed).toBe(1);
    expect(mockState.calls).toEqual([['play', 'incorrect']]);
  });

  it('retry is bounded: after two failed attempts it stops trying and stays silent', async () => {
    mockState.failLoads = 99;
    const p = player();
    for (let i = 0; i < 6; i++) {
      p.play('correct');
      await settle();
    }
    expect(mockState.loads).toBe(2);
    expect(mockState.calls).toEqual([]);
  });

  it('a failure while only preloading is harmless, and the first real cue retries', async () => {
    mockState.failLoads = 1;
    const p = player();
    p.preload();
    await settle();
    p.play('correct');
    await settle();
    expect(mockState.calls).toEqual([['play', 'correct']]);
  });

  it('a cue whose playback throws is swallowed (never reaches the quiz)', async () => {
    const p = player();
    p.preload();
    await settle();
    mockState.throwOnPlay = true;
    expect(() => p.play('correct')).not.toThrow();
  });
});

describe('SoundPlayerService — reset and stale pending sounds', () => {
  it("a reset clears the audio layer's dedupe once it exists", async () => {
    const p = player();
    p.preload();
    await settle();
    p.resetAuthorizedVerdictSounds();
    expect(mockState.resets).toBe(1);
  });

  it('a reset before the audio layer exists is a harmless no-op (and does not load it)', async () => {
    const p = player();
    expect(() => p.resetAuthorizedVerdictSounds()).not.toThrow();
    await settle();
    expect(mockState.loads).toBe(0);
    expect(mockState.resets).toBe(0);
  });

  it('a cue still waiting for the chunk when a NEW ATTEMPT begins (reset) is dropped; later cues play', async () => {
    const p = player();
    p.playAuthorizedVerdict('quiz::q1::a', true); // queued for attempt 1
    p.resetAuthorizedVerdictSounds(); // attempt 2 begins before the chunk arrived
    p.playAuthorizedVerdict('quiz::q1::a', false); // attempt 2's cue
    await settle();
    expect(mockState.calls).toEqual([['verdict', 'quiz::q1::a', false]]);
  });

  it('a cue still waiting when the player has moved to another question is dropped', async () => {
    const p = player();
    let onQuestion = 1;
    p.playAuthorizedVerdict('quiz::q1::a', true, () => onQuestion === 1);
    p.play('correct', () => onQuestion === 1);
    onQuestion = 2; // navigation happened while the chunk was downloading
    await settle();
    expect(mockState.calls).toEqual([]);
  });

  it('a cue that is still current when the chunk arrives plays', async () => {
    const p = player();
    p.play('correct', () => true);
    await settle();
    expect(mockState.calls).toEqual([['play', 'correct']]);
  });
});
