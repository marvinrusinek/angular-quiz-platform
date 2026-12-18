import { SelectedOptionService } from './selectedoption.service';
import { SelectionPersistenceService } from './selection-persistence.service';

/**
 * TODO #80: a typed / pasted URL (or Back/Forward) is a full page load of type `navigate`, which the selection persistence treated as a FRESH start and wiped
 * (dot_confirmed_*, sel_Q*, selection maps), so answered questions lost their red/green dots. The attempt that is still in progress in this tab is identified by the
 * existing validated progression record (quiz + attempt id); such a load restores exactly like a refresh. Anything else (new tab, other quiz, no record, a
 * completed attempt, a non-question URL, a Restart/Start that cleared the record) is still a fresh start.
 */
describe('SelectedOptionService.isExistingAttemptLoad (TODO #80)', () => {
  let originalNav: unknown;
  const nav = (type: string) => { (performance as any).getEntriesByType = () => [{ type }]; };
  beforeEach(() => { originalNav = (performance as any).getEntriesByType; });
  afterEach(() => { (performance as any).getEntriesByType = originalNav; });

  function build(opts: { hasRecord?: boolean; completed?: boolean } = {}) {
    const svc = Object.create(SelectedOptionService.prototype) as any;
    svc.progression = { hasValidRecord: jest.fn(() => opts.hasRecord ?? true) };
    svc.quizService = { hasValidResultFor: jest.fn(() => opts.completed ?? false) };
    return svc;
  }
  const at = (path: string) => (globalThis as any).history.replaceState(null, '', path);

  it.each([
    ['/quiz/question/forms/5', 'forms'],
    ['/angular-quiz-platform/quiz/question/forms/5', 'forms'] // the GitHub Pages base href
  ])('navigate to %s with a valid attempt record: an existing-attempt load, asked for quiz "%s"', (path, quiz) => {
    nav('navigate'); at(path);
    const svc = build();
    expect(svc.isExistingAttemptLoad()).toBe(true);
    expect(svc.progression.hasValidRecord).toHaveBeenCalledWith(quiz);
  });

  it('back_forward counts too', () => {
    nav('back_forward'); at('/quiz/question/forms/2');
    expect(build().isExistingAttemptLoad()).toBe(true);
  });

  it.each([
    ['no valid attempt record (new tab, other quiz, after Start/Restart)', { hasRecord: false }, '/quiz/question/forms/5'],
    ['a COMPLETED attempt (results reached): the existing behaviour is kept', { completed: true }, '/quiz/question/forms/5'],
    ['not a question URL', {}, '/quiz'],
    ['an intro URL', {}, '/quiz/intro/forms']
  ])('%s -> not an existing-attempt load', (_n, o, path) => {
    nav('navigate'); at(path);
    expect(build(o as any).isExistingAttemptLoad()).toBe(false);
  });

  it('a reload is left to the existing reload handling (false here)', () => {
    nav('reload'); at('/quiz/question/forms/5');
    expect(build().isExistingAttemptLoad()).toBe(false);
  });
});

describe('SelectionPersistenceService.loadState with an existing attempt (TODO #80)', () => {
  let originalNav: unknown;
  beforeEach(() => { originalNav = (performance as any).getEntriesByType; sessionStorage.clear(); (performance as any).getEntriesByType = () => [{ type: 'navigate' }]; });
  afterEach(() => { (performance as any).getEntriesByType = originalNav; sessionStorage.clear(); });

  const ctx = () => ({
    rawSelectionsMap: new Map(), selectedOptionsMap: new Map(), selectedOptionsMapSig: { set: jest.fn() },
    clickConfirmedDotStatus: new Map<number, 'correct' | 'wrong'>(), _selectionHistory: new Map(), _refreshBackup: new Map()
  });
  const seed = () => {
    sessionStorage.setItem('dot_confirmed_1', 'wrong');
    sessionStorage.setItem('dot_confirmed_2', 'correct');
    sessionStorage.setItem('sel_Q1', JSON.stringify([{ optionId: 1, text: 'a', highlight: true, showIcon: true, selected: true }]));
  };

  it('existing attempt on a navigate load: the dot statuses are restored and the session keys survive', () => {
    seed();
    const c = ctx();
    new SelectionPersistenceService().loadState(c as any, true);
    expect(c.clickConfirmedDotStatus.get(1)).toBe('wrong');
    expect(c.clickConfirmedDotStatus.get(2)).toBe('correct');
    expect(sessionStorage.getItem('dot_confirmed_1')).toBe('wrong');
  });

  it('a navigate load with NO existing attempt is a fresh start exactly as before (keys wiped, nothing restored)', () => {
    seed();
    const c = ctx();
    new SelectionPersistenceService().loadState(c as any, false);
    expect(c.clickConfirmedDotStatus.size).toBe(0);
    expect(sessionStorage.getItem('dot_confirmed_1')).toBeNull();
    expect(sessionStorage.getItem('sel_Q1')).toBeNull();
  });

  it('the default (no argument) keeps the old behaviour', () => {
    seed();
    const c = ctx();
    new SelectionPersistenceService().loadState(c as any);
    expect(c.clickConfirmedDotStatus.size).toBe(0);
  });
});
