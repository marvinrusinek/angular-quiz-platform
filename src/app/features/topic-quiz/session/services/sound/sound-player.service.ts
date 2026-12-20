import {
  inject,
  injectAsync,
  Injector,
  runInInjectionContext,
  Service
} from '@angular/core';

import type { SoundService } from './sound.service';

import { swallow } from '@shared/utils/error-logging';

/** One try plus one retry. Sound is a nicety: after that the quiz simply stays silent (a reload tries again). */
const MAX_LOAD_ATTEMPTS = 2;

/**
 * The ONLY thing eager code may depend on for sound.
 *
 * `SoundService` pulls in the Howler audio library, so it must stay out of the initial bundle: it is imported here with a type-only
 * import and loaded on demand through Angular's `injectAsync()` (its own lazy chunk). Everything below is fire-and-forget: a sound can
 * never throw into, delay or block the quiz, its timers, navigation or answer selection.
 *
 *  - One loading operation is shared by every caller (`loading`); once loaded, cues play synchronously on the same tick as before.
 *  - A failed load is swallowed and retried once, on a later request; after that the quiz stays silent.
 *  - A cue that had to wait for the chunk is DROPPED if it is no longer relevant when the chunk arrives: a reset (new attempt) bumps
 *    `generation`, and the caller can pass `stillCurrent` (for example "still on the same question") for navigation.
 */
@Service()
export class SoundPlayerService {
  private readonly injector = inject(Injector);

  private resolveSound = this.createResolver();
  private service: SoundService | null = null;
  private loading: Promise<SoundService | null> | null = null;
  private attempts = 0;
  /** Bumped by every reset; a cue queued before it belongs to a previous attempt and is never played. */
  private generation = 0;

  /** Start loading (and so initialising) the audio layer ahead of the first cue. Safe to call any number of times. */
  preload(): void {
    void this.load();
  }

  play(soundName: string, stillCurrent?: () => boolean): void {
    this.enqueue((sound) => sound.play(soundName), stillCurrent);
  }

  playAuthorizedVerdict(
    key: string,
    isCorrect: boolean,
    stillCurrent?: () => boolean
  ): void {
    this.enqueue(
      (sound) => sound.playAuthorizedVerdict(key, isCorrect),
      stillCurrent
    );
  }

  /** A new run must be able to hear its answers again; cues still waiting for the audio layer belong to the old run and are dropped. */
  resetAuthorizedVerdictSounds(): void {
    this.generation++;
    try {
      this.service?.resetAuthorizedVerdictSounds();
    } catch (err: unknown) {
      swallow('sound-player.service#reset', err);
    }
  }

  private enqueue(
    action: (sound: SoundService) => void,
    stillCurrent?: () => boolean
  ): void {
    const generation = this.generation;
    const run = (sound: SoundService): void => {
      try {
        if (generation !== this.generation) return; // a reset happened while this cue was waiting
        if (stillCurrent && !stillCurrent()) return; // the user has moved on
        action(sound);
      } catch (err: unknown) {
        swallow('sound-player.service#play', err);
      }
    };

    if (this.service) {
      run(this.service);
      return;
    }
    void this.load().then((sound) => {
      if (sound) run(sound);
    });
  }

  private load(): Promise<SoundService | null> {
    if (this.service) return Promise.resolve(this.service);
    if (this.loading) return this.loading; // concurrent requests share ONE loading operation
    if (this.attempts >= MAX_LOAD_ATTEMPTS) return Promise.resolve(null);

    this.attempts++;
    this.loading = this.resolveSound()
      .then((sound) => {
        this.service = sound;
        return sound;
      })
      .catch((err: unknown) => {
        swallow('sound-player.service#load', err);
        this.loading = null;
        // injectAsync caches a rejected import for good, so a retry needs a fresh loader.
        this.resolveSound = this.createResolver();
        return null;
      });
    return this.loading;
  }

  private createResolver(): () => Promise<SoundService> {
    return runInInjectionContext(this.injector, () =>
      injectAsync(() => import('./sound.service').then((m) => m.SoundService))
    );
  }
}
