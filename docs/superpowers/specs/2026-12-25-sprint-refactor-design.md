# Kraken Habits: cleanup, correct days, and an easier sprint

Status: waiting for approval
Date: 2026-12-25

## Why

Planning tomorrow across eight pillars is what makes Kraken Habits different, and it is also too hard to keep up for 31 days. The app should keep the identity and lose the friction. The code also carries leftovers and one oversized screen that make changes risky.

## Goals

1. A person can close a normal day in under a minute.
2. "Today", "Day X / 31" and streaks are right in every timezone.
3. One bad or missed day does not end a sprint.
4. The repo holds only what the app uses, and server tests run on every change.

## Non-goals

- Reminders, social features, choosing or renaming pillars, more than one goal per pillar per day.
- A visual redesign. `DESIGN.md` still applies.
- Removing or renaming any existing API route. Installed apps (0.1.1) keep calling them.
- A uniqueness constraint on daily logs. It would mean merging any existing duplicates in production data.

## What would make this a failure

- Any existing sprint, goal or streak history is lost.
- The installed Android or Linux app stops working against the new server.
- The daily screen looks busier than it does today.

## Decided by the project owner

- **Pillar rule:** 3 planned pillars are enough to close a day. All 8 earn a "perfect day".
- **Repeat:** one tap repeats today's goals for tomorrow.
- **Scope:** all four waves, without reminders.

## Approaches considered

| Approach | Trade-off | Result |
|---|---|---|
| 3 to close, 8 is perfect | Bad days survive and 8 stays the goal. Softer rule than today. | **Picked** |
| Build up from 3 to 8 over the weeks | Keeps the challenge, but the last two weeks are as hard as today. | Rejected |
| Choose pillars per sprint | Most personal, but changes database, stats and every screen. | Rejected |
| Keep all 8 required | Strongest identity, but one hard day still blocks people. | Rejected |

For running the work: **waves with owned files** was picked over one agent doing everything (slow) and all agents at once (they would collide in the daily screen, the API client and the translations).

## Behavior

### Days (Wave 2)

- The client sends its timezone name with every request in an `X-Timezone` header, for example `America/New_York`. The server checks it is a real timezone. Missing or invalid means UTC, which is how installed apps behave today.
- A **day key** is a calendar date. For stored records it is the UTC date of the existing `DailyLog.date` or `Cycle.startDate`. New records are stored as midnight UTC of the user's local date. Old and new records therefore read the same way, with **no database migration**.
- Day number = days between the sprint's start key and today's key, plus 1. A sprint is active for exactly 31 keys. If today's key is before the start key (an old sprint started in the evening, or travel), treat today as the start key.
- One shared server module owns this. No controller does its own date math.
- The client uses the `todayLog` and `tomorrowLog` the server returns and drops its own UTC lookup. Stored dates are shown with `timeZone: 'UTC'`, otherwise they appear one day early in the Americas. Activity timestamps stay in local time.
- The "drafts were started on another day" notice stays, using local dates and without the word "UTC".

### Streaks (Wave 2)

- A day counts if it was closed or has at least one completed goal. This is today's rule.
- The current streak runs back from today. If today does not count yet, it runs back from yesterday, so mornings no longer show 0.
- A past calendar day with no record breaks the streak.
- Pillar streaks count completions in a row on days that pillar was planned. An unfinished goal today does not break one.

### Closing and perfect days (Wave 2 server, Wave 3 screen)

- Closing needs 3 different pillars planned for the next day. Day 31 needs none, as today.
- The threshold is one server constant, returned in `stats` as `requiredPillars`. The screen never hardcodes it.
- A **perfect day** is a closed day whose own plan covered all 8 pillars. It is worked out from existing data, so nothing new is stored and day 31 can qualify.
- Progress data gains `isPerfect` per day and `perfectDays` in `stats`.
- All wording that says all 8 are required changes in both languages.

### Fast planning (Wave 3)

- **Repeat today's goals** sits with tomorrow's plan and appears when today has a goal for a pillar tomorrow lacks. It never overwrites a planned pillar and copies goals as not done.
- It is one request, `POST /api/days/repeat`, applied all together or not at all. Pressing it twice adds nothing twice.
- Each unplanned pillar for tomorrow shows its existing suggestions as small buttons. Tapping one saves it, and it can still be edited. They disappear once the pillar is planned.

### Missed days (Wave 3)

- If yesterday is still open and in this sprint, a notice offers **Finish yesterday**. The person can check off goals and close it.
- Closing yesterday needs 3 pillars planned for today, the same rule as any other day.
- Older days stay read-only on screen.
- After a sprint ends, the start screen shows the last sprint's completion and closed days above "Start sprint", with a link to its stats. It uses the existing history request.
- Known limit: day 31 cannot be closed after the sprint ends. The summary still appears.

### Account (Wave 3)

- A new Account page, linked from the menu on phone and desktop, holds export and deletion.
- **Export:** `GET /api/account/export` returns CSV with one row per goal: sprint start, day number, date, pillar, goal, done, day closed. Values are quoted, and text a spreadsheet would run as a formula is neutralized. The website downloads a file. Installed apps cannot reliably download, so they copy the CSV to the clipboard and say so.
- **Delete:** `DELETE /api/account` requires the current password and removes the user and everything they own in one transaction, including any pending email verification. A wrong password returns 403, because the client signs out on 401. Attempts are rate limited per account.

## Cleanup (Wave 1)

Nothing here changes what users see.

- Delete `.agents/`, `PROJECT.md`, `ROADMAP.md`, `TEST_INFRA.md`, `TEST_READY.md` and `frontend/GEMINI.md`. Git history keeps them.
- Delete `HabitCard`, `PlanningModal`, unused exports, `frontend/tailwind.config.js`, and the `recharts`, `autoprefixer` and `postcss` packages. Confirm each is unused before deleting.
- Correct the README's outdated setup steps.
- Split `HabitGrid.tsx` into a write hook and separate parts for the header, close-day card, day inspector and pillar row. Its five near-identical write handlers become one.
- Remove repeated sign-in checks and error handling from the controllers. Status codes and messages stay the same.
- `cycle-progress` currently sends its whole payload twice. Send it once, under `data`, which is where every client reads it.
- Run server typecheck and tests against PostgreSQL on every pull request and on pushes to `main` and `dev`.

## The swarm

| Wave | Agents | Owns | Must pass before the next wave |
|---|---|---|---|
| 0. Baseline | Lead | Nothing | Existing tests, lint and builds recorded |
| 1. Clean up | A: leftovers and packages. B: server code and automatic tests. C: daily screen | A: root docs and frontend manifests. B: `backend/`, `.github/`. C: `HabitGrid` and its new parts | All checks. The daily screen behaves the same |
| 2. Foundation | D, alone | Dates, streaks, close rule, API types | New tests for timezones, streaks and closing |
| 3. Features | E: fast planning and closing. F: missed days. G: account | Separate files, set in the plan | Each feature's tests, then all checks merged |
| 4. Review | H: bugs. I: real use on phone and desktop sizes, both languages, plain wording | H reports only. I: wording | No open serious findings |

- Each agent works in its own checkout. The lead merges one at a time and runs every check after each merge.
- Shared files (`catalog.ts`, `api.ts`, `App.tsx`) have one owner, the lead. Agents hand over the lines they need.
- Agents write a failing test before changing behavior.
- Nothing is pushed or deployed without the owner's approval.

## Testing

- Server: days either side of local midnight in zones behind and ahead of UTC, a daylight-saving change, an invalid timezone, old records with a time of day, a gap in a streak, an untouched morning, closing with 2, 3 and 8 pillars, repeating twice, closing yesterday, and export and deletion never touching another user.
- Screen: write behavior and translation tests as they exist now, plus tests for new logic.
- By hand: plan, repeat, close, finish yesterday, export and delete, in English and Spanish.

## Release

Deploy the server before the website, because the new screen reads new fields. Installed apps keep working on UTC days until updated, so someone using an old app and the new website can see different days for a few hours around midnight.

## Calls made by the author, open to correction

- A perfect day is about planning all 8, not completing all 8.
- The streak rule keeps accepting one completed goal without closing the day.
- Suggestions save on tap instead of filling the input.
- Export is CSV, not JSON.
- `ROADMAP.md` is deleted because its implementation tasks are finished.

## Left to the builder

File and component names, exact wording within `DESIGN.md`, and how the controllers share error handling.
