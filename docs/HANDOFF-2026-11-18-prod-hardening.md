# Handoff: production hardening (branch `fix/prod-hardening`)

Date: 2026-11-18 · Base: `main` @ 4a8bcc7, which already matched `origin/main`, so no pull was needed · Status: **all work is uncommitted on the branch**

## What was done

### 1. Email / auth sync bugs (backend + admin)
- **Deleting a student removes all of its auth logins.** That covers the PRN login (`<prn>@student.unique`), the profile/Google email login and the linked `auth_user_id`.
  - All three go in one `DELETE` inside a `SAVEPOINT`, so a failure no longer aborts the transaction silently.
  - Email-matched logins are skipped if the email belongs to an admin, to another student profile, or to another student's linked login.
  - Code: `backend/src/modules/students/student.repository.js` (`cleanupAuthUsers`).
- **Creating a student no longer adopts a stale leftover auth user by email.** The login is linked on first sign-in instead.
- **Clearing a student's email now saves `null`.**
  - Files: the update schema (`student.schema.js`) and `admin/src/components/EditStudentModal.jsx`.
  - When the email changes or is cleared, the old email's auth user is removed. The PRN login is kept.
- **Deleting an admin now also deletes their Supabase auth user.** The same guards apply. Code: `backend/src/modules/admins/admin-management.routes.js`.

### 2. In-app updates (Android, direct APK)
- **Backend:** public `GET /api/v1/app/version` returns `{latest, min, apkUrl, notes}`. The values come from the `APP_LATEST_VERSION`, `APP_MIN_VERSION`, `APP_APK_URL` and `APP_RELEASE_NOTES` env vars.
- **App:** `students_app/lib/core/update/update_checker.dart` runs after the first frame. Behaviour by installed version:
  - **Below `min`:** a blocking screen layered via `MaterialApp.builder`, so navigation can't dismiss it.
  - **Below `latest`:** a dismissible dialog, remembered per version.
  - **Any error:** stays silent.
- The app version is bumped to **1.0.2+3**, and `package_info_plus` was added.

### 3. Security / API hardening (backend)
- **Study-material file download.** `GET /study-materials/files/*` was unauthenticated and allowed path traversal. It is now admin-only, with path containment in `utils/storage.js`. No client used this route.
- **CORS/CSRF origins.** These no longer trust every `*.vercel.app` / `*.onrender.com` origin. They accept only the exact origins in `CORS_ORIGINS`, plus localhost.
- **Leaderboard.** It ignores a `batchId` that doesn't match the student's own batch.
- **FCM token.** Requests are Zod-validated, and delete is scoped to the token's owner.
- **Question bank.**
  - Filters now combine correctly, and the count uses the same filters.
  - Limit is clamped to 1–200.
  - Bodies and params are Zod-validated.
- **`/admin-push` and broadcast `:id` routes** are validated.
- **Uploads.** If every storage target fails, the request now returns an error instead of a fake success.
- **Auth errors.** An outage in identity or admin lookup now returns 503 instead of silently dropping roles. Invalid tokens still return 401.
- **Notifications.** Notification rows are bulk-inserted in chunks of 500.
- **Tooling.**
  - Lint is clean; 15 old errors were fixed.
  - `npm test` sets dummy env via `backend/test-env.js`, so suites that import config now load.

### 4. UX fixes
- **Admin console:**
  - An expired session redirects to login.
  - `restoreSession` signs out only on 401/403.
  - Broadcast publish: confirm step, no duplicate drafts on retry, error shown inside the modal.
  - Question bank: error state, debounced search, paging, and an explicit warning before replace-all.
  - Student list: page size 20, windowed pager, loading state, export follows the active filter.
  - The fake device IDs on the auth-request page are removed, and approve/reject asks for confirmation.
  - The CSV import uses the XLSX parser.
- **std_web:**
  - The exam no longer unmounts on a network blip during tab refocus.
  - Double submit is guarded.
  - The timer is based on a deadline and survives a reload.
  - Flagged and cleared answers are persisted.
  - The question bank syncs from the backend.
  - Sign-out keeps unsynced results.
  - Results stuck in SYNCING or FAILED are retried.
  - A failed login keeps the form input.
  - The result detail screen shows a loading state and lists unanswered questions.
- **students_app:**
  - Results are cached **per signed-in user**: key `student_app_test_results_v1_<authUserId>`, with a one-time migration of the legacy key. This means unsynced results survive sign-out without leaking to the next student on a shared device.
  - The timer is deadline-based and re-syncs on app resume.
  - Submit is guarded, and a save failure reverts with a message.
  - Stuck `syncing` results are retried, and sync runs again on resume.
  - Study materials, broadcasts and bookmarks have error/offline states.
  - About 40 hardcoded English strings moved to en/mr/hi localization.

## Verification (all run 2026-11-18)
| Area | Command | Result |
|---|---|---|
| backend | `npm test` | 189 pass, 2 fail. Both failures are PDF parser tests that need Python `pdfplumber`; this is environmental and also fails on `main`. |
| backend | `npm run lint` | 0 errors |
| admin | `npm run lint` / `npm run build` | no errors (warnings only) / build ok |
| std_web | `npm run lint` / `npm run build` / `tsx --test resultsSync.test.ts` | ok / ok / 4 of 4 |
| students_app | `flutter analyze` | 0 errors, 3 non-errors (2 unused-code warnings in `dashboard_tab.dart`, 1 const hint) |
| students_app | `flutter test` | 75 pass, 2 skipped. The skipped tests are dashboard stats tests: that card was removed earlier, so they are skipped with a stated reason. |
| students_app | `flutter build apk --release` | see "Release APK" below |

Flutter analyze, test and build ran in an off-OneDrive copy at `%LOCALAPPDATA%\Temp\opencode\sa_check`, because analyze hangs on the OneDrive path.

## Must do before deploying
1. **`CORS_ORIGINS` on Render** must list the exact production admin and std_web URLs, for example `https://<admin>.vercel.app,https://<student>.vercel.app`. Without them, the web apps get CORS/CSRF 403s.
2. **Add the update env vars on Render:** `APP_LATEST_VERSION=1.0.2`, `APP_MIN_VERSION`, `APP_APK_URL` (where the APK is hosted, e.g. GitHub Releases) and `APP_RELEASE_NOTES`. Also add these keys to `backend/.env.example`; a permission rule blocked the agent from editing it.
3. **Install Python with `pdfplumber` in the Render image**, otherwise PDF question import fails.
4. **Upload the 1.0.2+3 APK**, then set `APP_APK_URL`. Only raise `APP_MIN_VERSION` when you want to force older installs to update.

## Manual end-to-end checks not yet done (need a dev/prod DB)
- Create a student with an email, sign in, delete them. Both auth users should be gone, and re-adding the same email should work.
- Clear a student's email in admin. It should save as empty.
- Delete an admin. That login should then fail.
- Set `APP_MIN_VERSION` above the installed version. The app should show the blocking update screen.
- Run an exam on a shared device, sign out and sign in as a different student. The second student must not see the first student's results.

## Known leftovers
- Some drawer subtitles in `home_shell.dart` are still English. The new Marathi and Hindi strings were spot-checked, not fully reviewed.
- `dashboard_tab.dart` has an unused `_buildProgressSection`. Either reconnect the stats card or delete it, then un-skip its tests.
- The admin list endpoints are still unpaginated. Adding a server cap would silently truncate what clients see, so they need client-side paging first.
- The std_web sync payload omits `studentAnswers` and `timeTakenSeconds`, because the backend `createResultSchema` doesn't accept them yet.
- The Windows plugin registrant files and `pubspec.lock` were regenerated by `flutter pub get`. Commit them with the rest.

## Next steps
1. Review the diff with `git diff main...` plus the untracked files, then commit on `fix/prod-hardening`.
2. Push and open a PR. Nothing has been pushed yet.
3. Do the "Must do before deploying" items, then run the manual end-to-end checks against the deployed backend.
