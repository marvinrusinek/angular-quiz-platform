# PWA updates: the stale-session finding (TODO #9) and TODO #71

## What happened (TODO #9, 2026-12-12)

The Review Answers scroll fix (`d1de4961`, gh-pages `5f62a05`) was deployed, but on the owner's phone Review Answers still opened
mid-screen in the normal Chrome session. In Chrome **Incognito** on the same phone it opened at the top, correctly. Headless checks of the
deployed site (iPhone WebKit, iPhone SE, Pixel 5 Chromium, light and dark) all measured the heading 12 px from the top at 30 ms through 4 s
with a single scroll event.

**Confirmed by the owner:** after fully restarting Chrome on the phone, Review Answers also opened at the top in the REGULAR Chrome session, not only in Incognito. So the explanation below is confirmed in effect (a restart fixed it), although it was never instrumented directly.

**Conclusion:** the normal session was still running the previous version of the app from the service worker /
a long-lived tab or installed app, and Incognito (no cached version) loaded the new one. The fix itself is correct and verified on the
phone. TODO #9 is completed, deployed and manually verified on mobile.

## Why a normal session can stay on an old version

- `manifest.webmanifest` has `display: standalone`, so the app can be installed or kept alive for a long time on a phone.
- `PwaUpdateService` (`src/app/shared/services/pwa-update.service.ts`) asks the service worker for an update **once at app start** and
  then **every hour** (`CHECK_INTERVAL_MS`, a `setInterval`). On `VERSION_READY` it activates the new version and **silently reloads**.
- It never checks when the app returns to the foreground. A tab or installed app that is resumed from the background is not started
  again, so no startup check runs, and phone browsers suspend timers while the page is in the background, so the hourly poll may not fire
  for a long time. The old JavaScript keeps running, and the lazy chunks it already has keep coming from the old cached version.
- `registrationStrategy: 'registerWhenStable:30000'` (`src/main.ts`) only delays the first registration.

**How to get the new version right now:** fully close the app or tab and open it again (twice if needed), or test in a private tab.

## TODO #71 — PWA Update Detection on Foreground Resume (evaluation only; NOT implemented)

Goal: pick up a new deploy when the user returns to a backgrounded app, without relying only on startup and the hourly poll, and
without ever interrupting an active quiz or a timed interview.

### The existing risk this must not make worse

`activateAndReload()` calls `document.location.reload()` the moment a new version is ready, wherever the user is. Today that already can
happen in the middle of a Topic Quiz question, Weak Areas practice, or a timed Interview session (a refresh restores most state since
the refresh-restore work in TODO #1 and #2, and Interview sessions resume from the server, but an unsaved selection, an open dialog or a
running per-question timer can still be lost or reset). Checking more often makes that more likely, so #71 has to make the reload
**safe**, not only more frequent.

### Recommended design (to evaluate and test before building)

1. **Check on resume.** On `visibilitychange` to `visible` (and `pageshow` with `persisted`), call `checkForUpdate()`, with a minimum gap
   (for example 5 minutes since the last check) so rapid tab switches do not cause repeated network checks. Keep the startup and hourly
   checks.
2. **Never reload in the middle of an active session.** Define "busy" once, as a small service that the update service asks: a Topic
   Quiz question route (`/quiz/question/...`), Weak Areas practice (`/practice/weak-areas`), an Interview session (`/interview/session/...`)
   with its timer running, and any open confirmation dialog (for example the Submit Assessment dialog).
3. **Defer instead of reloading.** If a new version is ready while busy, activate nothing and remember it ("update pending"). Apply it at
   the first safe moment: the next navigation to a non-session route (Quiz Selection, Introduction, Results, Interview Results, History,
   and so on), or the next foreground resume on a safe page. Optionally show a small non-blocking "Update available, it will apply when
   you finish" note, but never a forced reload.
4. **Reload only when safe, and only once.** The reload itself stays the existing `activateUpdate()` then `location.reload()`, taken
   at a safe route, with a guard so one pending update never loops.
5. **Out of scope for #71:** changing the cache strategy, adding a visible version stamp (worth considering separately, it would make
   this kind of report diagnosable without guessing), or any change to how a refresh restores a quiz.

### Proposed tests

- The resume check fires on `visibilitychange` to visible, is throttled by the minimum gap, and does nothing when the service worker is
  disabled.
- A ready version while a Topic Quiz question, Weak Areas practice or a running Interview session is active does not reload, and sets the
  pending flag.
- The pending update applies on the next navigation to a non-session route, exactly once, and not while a dialog is open.
- A ready version on a safe page reloads as before.
- Playwright: with the SW enabled and a simulated newer version, an active quiz is not interrupted; Back to Quiz Selection then picks
  the update up.

### Needed before building

Confirm the busy-route list with the owner (including whether the Interview Builder and Review Answers count as busy), and decide whether
a visible "update pending" note is wanted.
