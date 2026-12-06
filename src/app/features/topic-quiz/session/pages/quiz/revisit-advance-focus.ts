import type { QuestionVerdictPhase } from '../../services/verdict/question-verdict.types';

/** Everything the revisit-focus rule reads. All of it already exists in the Topic Quiz page; nothing new is stored. */
export interface RevisitAdvanceFocusInput {
  /** The arrival focus (the header logo) has been placed for THIS question. */
  arrived: boolean;
  /**
   * The announcement count just before this arrival's own announcement was queued; null for the initial arrival (a cold start, a
   * reload, "back to the last question"), which has no arrival announcement.
   */
  arrivalAnnouncementBaseline: number | null;
  /** The announcement count now. */
  announced: number;
  /** Focus already moved to Next / Show Results for this arrival. */
  alreadyFocusedThisArrival: boolean;
  /** The backend verdict of the current question. */
  phase: QuestionVerdictPhase | null | undefined;
  isResolvedCorrect: boolean | null | undefined;
  /** The user answered this question on THIS visit (focusAdvanceOnCorrectResolution owns that). */
  answeredThisVisit: boolean;
  /** A LIVE timer expiry of this visit (its explanation and announcement own that). */
  liveTimerExpiry: boolean;
  /** Next is enabled, or Show Results is shown and allowed on the final question. */
  destinationEnabled: boolean;
}

/**
 * Should Next (or Show Results on the final question) take focus because the user has come BACK to a resolved question?
 *
 * Resolved is what the backend says: a confirmed correct resolution, or an `expired` verdict (a timed-out question). It is a
 * revisit by in-quiz navigation only: the arrival focus is in place and the arrival announcement has been delivered (so the button
 * name is neither talked over nor repeated), and it is neither an answer given on this visit nor this visit's live expiry. At most
 * once per arrival.
 */
export function shouldFocusAdvanceOnRevisit(
  i: RevisitAdvanceFocusInput
): boolean {
  if (!i.arrived || i.alreadyFocusedThisArrival) return false;
  if (i.arrivalAnnouncementBaseline === null) return false; // the initial arrival has no arrival announcement
  if (i.announced <= i.arrivalAnnouncementBaseline) return false; // not delivered yet
  const resolvedCorrect = i.phase === 'resolved' && i.isResolvedCorrect === true;
  const timedOut = i.phase === 'expired';
  if (!resolvedCorrect && !timedOut) return false;
  if (i.answeredThisVisit || i.liveTimerExpiry) return false;
  return i.destinationEnabled;
}

/** Everything the arrival-focus choice reads. */
export interface ArrivalFocusInput {
  /** The first arrival of this page (a cold start, a reload, "back to the last question"): no in-quiz navigation. */
  isInitialArrival: boolean;
  /** The page was loaded by a browser reload (its restored verdict arrives later and is focused by the reload rule). */
  reloaded: boolean;
  phase: QuestionVerdictPhase | null | undefined;
  isResolvedCorrect: boolean | null | undefined;
  answeredThisVisit: boolean;
  liveTimerExpiry: boolean;
}

/**
 * Where does a question's arrival focus go? The QUESTION TEXT, except where the existing, approved behaviour must stay exactly as it
 * is, because Next / Show Results takes focus after it: a revisit of a RESOLVED question (a confirmed correct resolution or a timed-out
 * one, not answered or expired on this visit), and a browser reload. Those keep the header-logo arrival focus (and its arrival
 * announcement) so the question text is never focused just before the button that moves on.
 */
export function arrivalFocusTarget(i: ArrivalFocusInput): 'question-text' | 'header-logo' {
  if (i.reloaded) return 'header-logo';
  if (i.isInitialArrival) return 'question-text';
  const resolved =
    (i.phase === 'resolved' && i.isResolvedCorrect === true) || i.phase === 'expired';
  if (resolved && !i.answeredThisVisit && !i.liveTimerExpiry) return 'header-logo';
  return 'question-text';
}
