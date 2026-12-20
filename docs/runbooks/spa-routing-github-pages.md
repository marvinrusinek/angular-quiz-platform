# SPA routing and deep links on GitHub Pages (TODO #63): findings 2026-12-20

**Status of TODO #63 (owner-approved 2026-12-20): investigation COMPLETE. Accepted GitHub Pages hosting limitation; no application defect identified. No application, build or deployment change was made.**
**The initial HTTP 404 itself is NOT fixed and cannot be on this host:** a first document load that the service worker does not control receives HTTP 404 from GitHub Pages, with the SPA shell (`404.html`, byte-identical to `index.html`) as its body, and the app then boots correctly (the SPA fallback works). Once the service worker controls the page, direct URLs, refreshes and new tabs are served 200 by it, and all in-app navigation, Back and Forward are Router-only (verified: zero document requests).

**Verdict: no application navigation bug. The 404 is GitHub Pages' inherent behaviour for a document load the service worker does not control.**

## How it is built (all verified)
- Production `baseHref` is `/angular-quiz-platform/` (angular.json); the built `index.html` carries `<base href="/angular-quiz-platform/">`; `src/index.html` uses `/` for dev. `manifest.webmanifest`: `start_url` `./`, `scope` `./` (relative, so correct under the project path).
- GitHub Pages cannot rewrite unknown paths to `index.html`. The deploy therefore stages `404.html` as a byte copy of `index.html` (`scripts/stage-ghpages.js`, which also asserts `404.html == index.html` and that all 180 `ngsw.json` hashes match the staged blobs). Pages serves that file, with HTTP status **404**, for any path that is not a real file.
- `ngsw.json` uses Angular's default `navigationUrls` (every URL except ones containing a file extension or `__`), `index` = `/angular-quiz-platform/index.html`. All route parameters in the app are dot-free (quiz ids, UUIDs, `is_...` session ids), so no route is mistaken for a file.

## Measured on the live site (headless Chrome, `a11y-patches/spa-deeplink-probe.js`)
| Case | Result |
|---|---|
| First-ever load of `/quiz` (no service worker controlling yet) | **HTTP 404**, app shell as the body, app boots, base URL correct. The only 404 seen. |
| Same URL once the service worker controls the page: `/quiz`, `/interview`, `/quiz/question/<id>/1` | **HTTP 200, served by the service worker** |
| Refresh on a deep URL, new tab on `/interview` (service worker controlling) | 200, from the service worker |
| In-app navigation (tile click), browser Back, browser Forward | **0 document requests** (Angular Router only, History API) |

## What causes the 404 the owner sees
A full document load that the service worker does not handle: the very first visit, a first visit in a private window, after clearing site data, and DevTools "Disable cache / Update on reload" or a hard reload (these bypass the service worker). A static host has no way to return 200 for an arbitrary path, so this cannot be removed without changing hosting or routing strategy.
The only full-page loads the app triggers itself are `window.location.reload()` in the PWA update flow and the Results "retry a failed section" button; with the service worker controlling they are served 200.

## Options considered
1. **Accept and document (recommended, no code change).** The service worker already gives 200 for every direct URL, refresh and new tab after the first visit; the first visit still renders correctly. Existing guards, quiz state, interview session restoration, PWA behaviour and focus handling are untouched.
2. Real `index.html` copies for the static top-level routes (`quiz/`, `interview/`, ...): would give 200 on a first visit to those few URLs only (parameterised routes such as `/quiz/question/:id/:n` stay 404), needs the staging gate's "exactly build + 404.html + .nojekyll" rule changed, and adds trailing-slash redirects. Not recommended.
3. The 404.html redirect trick (`/?/path` + `history.replaceState`): still answers the first request with 404, adds a redirect and breaks the byte-identical 404.html == index.html gate. Not recommended.
4. Hash routing or another host: requires the owner's approval and is not needed.

No further 404 noise should be filed against the application; if a 404 is reported, first check whether the service worker was bypassed.
