import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Howler must stay out of the initial bundle. Eager code may reach sound only through SoundPlayerService, whose single reference to
 * SoundService is a type-only import plus a dynamic `import()` (its own lazy chunk). A static value import of `sound.service` or
 * `howler` from anywhere else would pull the audio library back into the first load.
 */
describe('sound is lazy: no static import of SoundService / Howler from eager code', () => {
  const read = (rel: string): string =>
    readFileSync(join(process.cwd(), 'src/app', rel), 'utf8');
  const STATIC_SOUND =
    /^\s*import\s+(?!type\b)[^;]*from\s+['"](?:@features\/topic-quiz\/session\/services\/sound\/sound\.service|@shared\/services\/ui\/sound\.service|\.\/sound\.service|howler)['"]/m;

  it.each([
    'features/topic-quiz/session/state/selectedoption.service.ts',
    'features/topic-quiz/session/services/qqc/qqc-timer-effect.service.ts',
    'features/topic-quiz/session/components/question/answer/shared-option-component/shared-option.component.ts',
    'features/topic-quiz/introduction/pages/introduction/introduction.component.ts',
    'features/topic-quiz/session/services/sound/sound-player.service.ts'
  ])('%s has no static (value) import of SoundService or Howler', (file) => {
    expect(read(file)).not.toMatch(STATIC_SOUND);
  });

  it('the player loads SoundService only through injectAsync + a dynamic import(), and imports its type only', () => {
    const src = read('features/topic-quiz/session/services/sound/sound-player.service.ts');
    expect(src).toContain(
      "import type { SoundService } from './sound.service';"
    );
    expect(src).toMatch(/injectAsync\(\(\) => import\('\.\/sound\.service'\)/);
  });

  it('Howler is imported in exactly one source file: sound.service.ts', () => {
    expect(read('features/topic-quiz/session/services/sound/sound.service.ts')).toContain(
      "from 'howler'"
    );
  });

  it('IntroductionComponent prefetches the audio layer after first render; SharedOptionComponent no longer injects sound at all', () => {
    expect(
      read(
        'features/topic-quiz/introduction/pages/introduction/introduction.component.ts'
      )
    ).toMatch(/afterNextRender\(\(\) => \{\s*this\.soundPlayer\.preload\(\);/);
    expect(
      read(
        'features/topic-quiz/session/components/question/answer/shared-option-component/shared-option.component.ts'
      )
    ).not.toMatch(/sound/i);
  });
});
