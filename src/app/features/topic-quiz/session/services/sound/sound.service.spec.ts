import { SoundService } from './sound.service';

/** Howler is replaced by a recorder: the real library needs an audio device and the network. */
const mockPlays: string[] = [];
jest.mock('howler', () => ({
  Howl: class {
    private readonly name: string;
    constructor(options: { src: string[] }) {
      this.name = options.src[0].includes('incorrect')
        ? 'incorrect'
        : 'correct';
    }
    play(): void {
      mockPlays.push(this.name);
    }
  }
}));

beforeEach(() => {
  mockPlays.length = 0;
});

describe('SoundService — authorized-verdict cues (behaviour kept by the lazy-loading change)', () => {
  it('plays the correct / incorrect cue for an authorized verdict', () => {
    const sound = new SoundService();
    sound.playAuthorizedVerdict('quiz::q1::a', true);
    sound.playAuthorizedVerdict('quiz::q1::b', false);
    expect(mockPlays).toEqual(['correct', 'incorrect']);
  });

  it('plays exactly ONCE per selection key, however often the same verdict is re-delivered', () => {
    const sound = new SoundService();
    sound.playAuthorizedVerdict('quiz::q1::a', true);
    sound.playAuthorizedVerdict('quiz::q1::a', true);
    sound.playAuthorizedVerdict('quiz::q1::a', false);
    expect(mockPlays).toEqual(['correct']);
  });

  it('ignores an empty key', () => {
    const sound = new SoundService();
    sound.playAuthorizedVerdict('', true);
    expect(mockPlays).toEqual([]);
  });

  it('a reset lets a new run hear the same answers again', () => {
    const sound = new SoundService();
    sound.playAuthorizedVerdict('quiz::q1::a', true);
    sound.resetAuthorizedVerdictSounds();
    sound.playAuthorizedVerdict('quiz::q1::a', true);
    expect(mockPlays).toEqual(['correct', 'correct']);
  });

  it('play() with an unknown name is silent and harmless', () => {
    const sound = new SoundService();
    expect(() => sound.play('nope')).not.toThrow();
    expect(mockPlays).toEqual([]);
  });
});
