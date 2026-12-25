# Sprint Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clean up Kraken Habits, make its days and streaks correct in every timezone, and make a sprint easy enough to finish.

**Architecture:** One server module turns a timezone and a stored date into a calendar day, and every controller uses it. The daily screen is split into parts before anyone adds features to it. Agents work in parallel only where they own different files.

**Tech Stack:** Node 24, Express 5, Prisma 6, PostgreSQL 17, Zod 4, React 19, Vite 8, Tailwind 4, Zustand, Tauri 2. Tests use `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-25-sprint-refactor-design.md`. Read it with this plan.

## Global Constraints

- Closing a day needs **3** different pillars planned for the next day. Day 31 needs none.
- A **perfect day** is a closed day whose own plan covered all **8** pillars.
- No database migration. No new dependency. No API route removed or renamed.
- Installed apps (0.1.1) send no `X-Timezone` and must keep working on UTC days.
- `DESIGN.md` applies: no drop shadows, stadium pills, existing color tokens, light and dark.
- Every visible string is in `frontend/src/i18n/catalog.ts` in English and Spanish.
- Goal text never appears in server logs.
- Conventional Commits. Nothing is pushed or deployed without the owner's approval.

## Review Focus

1. A sprint started in the evening by the old version, opened west of UTC: it shows Day 1 and one "today". (Task 4)
2. Two quick taps on **Repeat today's goals**: each pillar is copied once. (Task 6)
3. Yesterday closed on day 31: it still needs 3 pillars planned for day 31. (Task 4)
4. Goals containing commas, quotes, line breaks, accents or a leading `=`: the export stays intact and nothing runs as a formula. (Task 8)
5. The app left open past midnight with a half-typed goal: the draft survives and the person chooses the new day. (Tasks 5 and 10)

## Who does what

| Wave | Task | Agent | Files owned |
|---|---|---|---|
| 0 | 0 Baseline | Lead | none |
| 1, parallel | 1 Leftovers | A | root docs, `frontend/package*.json`, unused frontend files and exports |
| 1, parallel | 2 Server cleanup and CI | B | `backend/`, `.github/workflows/server-ci.yml`, `docs/endpoints.md` |
| 1, parallel | 3 Split the daily screen | C | `HabitGrid.tsx`, `components/tracker/` |
| 2, in order | 4 Server days, 5 Client days | D | Task 4: `backend/`, `docs/`. Task 5: `frontend/` |
| 3, parallel | 6 Fast planning | E | `day.controller.ts`, `day.routes.ts`, `api.ts`, `HabitContext.tsx`, `useHabits.ts`, `CloseDayCard.tsx`, `PillarRow.tsx` |
| 3, parallel | 7 Missed days | F | `HabitGrid.tsx`, `StartSprintScreen.tsx`, `AnalyticsDashboard.tsx`, new `FinishYesterday.tsx` and `LastSprintCard.tsx` |
| 3, parallel | 8 Account | G | new account files, `index.ts`, `authRateLimit.ts`, `validate.ts`, `App.tsx`, `AppLayout.tsx` |
| 4, in order | 9 Bug review, 10 Real use and wording | H, I | H: none. I: `catalog.ts` and visible text |

Rules for the lead:

- Branch each agent's worktree from the integration branch at the start of its wave, as `swarm/<task number>`. The integration branch is this worktree's branch.
- Merge one task at a time in number order. Read the diff, then run **All checks**. A failure goes back to its owner.
- An agent that needs a file it doesn't own stops and asks the lead.
- Give each agent its own database (Task 0), because the server tests delete test users by email prefix.

**All checks:**

```bash
npm --prefix backend run typecheck && npm --prefix backend test && npm --prefix backend run build
npm --prefix frontend run lint && npm --prefix frontend test && npm --prefix frontend run build
```

---

## Wave 0

### Task 0: Baseline

**Produces:** a PostgreSQL container `habits-swarm-db` on port 55432 with databases `habits_lead` and `habits_a` to `habits_i`.

- [ ] **Step 1:** Start the container, wait for `pg_isready`, and create the databases.

```bash
docker run -d --name habits-swarm-db -e POSTGRES_PASSWORD=swarm -p 127.0.0.1:55432:5432 postgres:17-alpine
```

- [ ] **Step 2:** In `backend/`, run `npm ci`, then with `DATABASE_URL=postgresql://postgres:swarm@127.0.0.1:55432/habits_lead` and a 32-character `JWT_SECRET`: `npx prisma generate`, `npx prisma migrate deploy`, `npx prisma db seed`. Run `npm ci` in `frontend/`. Repeat migrate and seed for each database.
- [ ] **Step 3:** Run **All checks** and record the results. If anything already fails, fix that first in its own commit before Wave 1.

---

## Wave 1

### Task 1: Remove leftovers

**Files:**
- Delete: `.agents/`, `PROJECT.md`, `ROADMAP.md`, `TEST_INFRA.md`, `TEST_READY.md`, `frontend/GEMINI.md`, `frontend/tailwind.config.js`, `frontend/src/components/HabitCard.tsx`, `frontend/src/components/PlanningModal.tsx`
- Modify: `README.md`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/services/api.ts`, `frontend/src/context/HabitContext.tsx`, `frontend/src/context/useHabits.ts`, `frontend/src/components/ui/avatar.tsx`, `frontend/src/components/ui/card.tsx`, `frontend/src/lib/pillars.ts`

- [ ] **Step 1:** For every name below, run `git grep -nw <name> -- . ':!.agents' ':!docs/superpowers'` and confirm the only hits are its own definition. Leave anything still used and report it.
- [ ] **Step 2:** Delete the files above, then the unused `fetchDays`, `toggleActionStatus`, `refreshCycle`, `AvatarImage`, `CardFooter`, and the `tagline` and `accentColor` pillar fields.
- [ ] **Step 3:** Run `npm --prefix frontend uninstall recharts autoprefixer postcss`.
- [ ] **Step 4:** Correct the README: Node 24, clone URL `https://github.com/GeorgeDeveloperJ/habits-tracker.git`, and `npx prisma migrate deploy` in place of `migrate dev --name init`. Remove any link to a deleted file.
- [ ] **Step 5:** Run the frontend lint, tests, `build`, and `VITE_API_URL=https://example.test/api npm --prefix frontend run build:app`. All pass.
- [ ] **Step 6:** Commit `chore: remove unused files, exports and packages`.

### Task 2: Server cleanup and automatic tests

**Files:**
- Create: `backend/src/lib/authed.ts`, `backend/tests/helpers.ts`, `.github/workflows/server-ci.yml`
- Modify: the action, cycle, cycle progress, day and habit controllers, `backend/package.json`, `backend/tests/e2e.test.ts`, `docs/endpoints.md`

**Interfaces, produces:**
- `authed(failure: string, run: (req: Request, res: Response, userId: string) => Promise<unknown>): RequestHandler`. Returns 401 `Unauthorized` without a `req.userId`. On a throw it logs `failure` with the Prisma error code or `unexpected`, and returns 500 `{ success: false, message: failure }`.
- `tests/helpers.ts`: `startTestServer()`, `stopTestServer()`, `apiRequest(path, { method?, token?, body?, headers? })`, `registerTestUser(label, password?, email?)`, `getCategories()`, plus the mailbox helpers now at the top of `e2e.test.ts`.

- [ ] **Step 1:** Move the helpers out of `e2e.test.ts` and add the `headers` option. Change the test script to `node --import tsx --test --test-concurrency=1 tests/*.test.ts`. Tests pass unchanged.
- [ ] **Step 2:** In `T4-SCEN-06`, replace the check that both copies match with the failing check below. Change every other progress read in the tests from `body.stats`, `body.todayLog` and so on to `body.data.…`.

```ts
assert.equal('stats' in progRes.body, false);
assert.ok(progRes.body.data.stats);
```

- [ ] **Step 3:** Run it. Expected: `T4-SCEN-06` fails.
- [ ] **Step 4:** Return only `{ success: true, data: payload }` from `getCycleProgress`. Tests pass.
- [ ] **Step 5:** Wrap the listed controllers in `authed`, using each one's current 500 message as `failure`, and delete their repeated 401 and catch blocks. Keep the 409 handling in `startCycle`. Remove the `toggleActionStatus` alias if unused. No other test changes.
- [ ] **Step 6:** Add `server-ci.yml`: on pull requests and pushes to `main` and `dev` that touch `backend/**` or the workflow, plus manual runs. Use a `postgres:17-alpine` service with a health check, Node 24, and the same pinned action versions as `android-ci.yml`. Run `npm ci`, `prisma generate`, `migrate deploy`, `db seed`, typecheck, test and build. Permissions are `contents: read`.
- [ ] **Step 7:** Update the progress response in `docs/endpoints.md`. Run the backend checks and commit `refactor(api): share error handling and test the server in CI`.

### Task 3: Split the daily screen

**Files:**
- Modify: `frontend/src/components/HabitGrid.tsx` (becomes composition only, under 200 lines)
- Create in `frontend/src/components/tracker/`: `useTrackerWrites.ts`, `TrackerNotices.tsx`, `TrackerHeader.tsx`, `CloseDayCard.tsx`, `DayInspector.tsx`, `PillarRow.tsx`, `GoalItem.tsx`

**Interfaces, produces:**

```ts
export interface TrackerWrites {
  busy: boolean;
  closing: boolean;
  startingSprint: boolean;
  run(job: {
    write: () => Promise<unknown>;
    matches: (snapshot: CycleProgressResponse) => boolean;
    errorMessage: Message;
    onSaved?: () => void;
  }): Promise<void>;
  notify(type: 'success' | 'error', message: Message, ...values: (string | number)[]): void;
  saveGoal(categoryId: string, targetDate: 'today' | 'tomorrow', text: string): Promise<void>;
  toggle(action: PlannedAction): Promise<void>;
  edit(action: PlannedAction, text: string): Promise<boolean>; // true when editing should end
  remove(actionId: string): Promise<void>;
  closeDay(): Promise<void>;
  startNextSprint(): Promise<void>;
}
```

- `CloseDayCard` takes `{ writes: TrackerWrites }`. `PillarRow` takes `{ category, displayedAction, tomorrowAction, writes, drafts }` and the current view flags. `GoalItem` renders one saved goal with edit and delete, for both today and tomorrow.

- [ ] **Step 1:** Create `useTrackerWrites`. `run` holds the shared lock, `runTrackerWrite`, pending state and error message. All five goal and day writes go through it.
- [ ] **Step 2:** Move each section of markup into its component without changing class names, ids, labels or text.
- [ ] **Step 3:** Compare against the original and confirm these still hold: one write at a time, a draft clears only if unchanged since saving, Escape cancels an edit, Enter and blur save once, unknown saves offer **Refresh status**, past days are read-only, and Day 31 shows the celebration.
- [ ] **Step 4:** Run the frontend checks. Commit `refactor(tracker): split the daily screen into focused parts`.

---

## Wave 2

### Task 4: Correct days, streaks and closing on the server

**Files:**
- Create: `backend/src/lib/days.ts`, `backend/src/lib/streaks.ts`, `backend/src/lib/activeCycle.ts`, `backend/tests/days.test.ts`, `backend/tests/sprintDays.test.ts`
- Modify: the action, cycle, cycle progress and day controllers, `backend/tests/e2e.test.ts`, `docs/endpoints.md`, `docs/DATABASE.md`

**Interfaces, produces:**

```ts
// days.ts. A DayKey is 'YYYY-MM-DD'.
export type DayKey = string;
export const SPRINT_DAYS = 31;
export const REQUIRED_PILLARS = 3;
export function resolveTimeZone(value: unknown): string;               // invalid or missing: 'UTC'
export function localDayKey(timeZone: string, now?: Date): DayKey;
export function storedDayKey(stored: Date): DayKey;                    // UTC date
export function dayKeyToDate(key: DayKey): Date;                       // midnight UTC
export function addDays(key: DayKey, days: number): DayKey;
export function dayNumber(startKey: DayKey, key: DayKey): number;      // start is 1, not clamped
export function dayRange(key: DayKey): { gte: Date; lt: Date };
export function sprintToday(startDate: Date, timeZone: string, now?: Date): DayKey; // never before start

// streaks.ts
export function countStreaks(counted: ReadonlySet<DayKey>, startKey: DayKey, todayKey: DayKey): { current: number; best: number };

// activeCycle.ts. Null once today's day number is over 31.
export function findActiveCycle(userId: string, timeZone: string): Promise<{ cycle: Cycle; todayKey: DayKey } | null>;
```

Progress `data` gains `stats.requiredPillars: number`, `stats.perfectDays: number`, `dailySeries[].isPerfect: boolean` and `yesterdayLog: DailyLog | null` (null on day 1).

- [ ] **Step 1: Write failing unit tests** in `days.test.ts`:

```ts
const at = (iso: string) => new Date(iso);
assert.equal(localDayKey('America/New_York', at('2026-01-02T04:59:00Z')), '2026-01-01');
assert.equal(localDayKey('America/New_York', at('2026-01-02T05:00:00Z')), '2026-01-02');
assert.equal(localDayKey('Asia/Tokyo', at('2026-01-01T15:00:00Z')), '2026-01-02');
for (const bad of [undefined, '', 'Not/AZone', ['UTC', 'UTC']]) assert.equal(resolveTimeZone(bad), 'UTC');
assert.equal(storedDayKey(at('2026-01-01T23:30:00Z')), '2026-01-01');
// Clocks change in New York on 2026-03-08.
assert.equal(dayNumber('2026-03-07', localDayKey('America/New_York', at('2026-03-09T04:30:00Z'))), 3);
// Review Focus 1: started 9 PM on Jan 1 in New York by the old version.
assert.equal(sprintToday(at('2026-01-02T02:00:00Z'), 'America/New_York', at('2026-01-02T02:30:00Z')), '2026-01-02');

const days = (...keys: string[]) => new Set(keys);
// Untouched this morning: keep yesterday's streak.
assert.deepEqual(countStreaks(days('2026-01-01', '2026-01-02'), '2026-01-01', '2026-01-03'), { current: 2, best: 2 });
// Today counts.
assert.deepEqual(countStreaks(days('2026-01-01', '2026-01-02', '2026-01-03'), '2026-01-01', '2026-01-03'), { current: 3, best: 3 });
// A missing day breaks it.
assert.deepEqual(countStreaks(days('2026-01-01', '2026-01-02', '2026-01-04'), '2026-01-01', '2026-01-04'), { current: 1, best: 2 });
// Two missed days.
assert.deepEqual(countStreaks(days('2026-01-01'), '2026-01-01', '2026-01-03'), { current: 0, best: 1 });
```

- [ ] **Step 2:** Run `npm --prefix backend test`. Expected: fails, modules missing. Implement `days.ts` with `Intl.DateTimeFormat` and `streaks.ts`. Unit tests pass.
- [ ] **Step 3: Write failing API tests** in `sprintDays.test.ts`. `Pacific/Kiritimati` and `Etc/GMT+12` are 26 hours apart, so their dates always differ.
  - A sprint started with each zone stores `startDate` and its first log as midnight UTC of that zone's date.
  - An invalid `X-Timezone` gives 200 and the UTC day. So does no header.
  - Opening one sprint from the later zone, then the earlier one, returns 200 both times and never a day below 1.
  - Closing with 2 planned pillars gives 400, `data` of `{ plannedPillarsCount: 2, requiredPillars: 3 }`, and `Plan at least 3 pillars for the next day before closing this one.` With 3 it gives 200.
  - Closing yesterday needs 3 pillars on today, including when today is day 31 (Review Focus 3).
  - A closed day with 8 planned has `isPerfect: true` and `perfectDays: 1`. With 7 planned, or 8 planned and still open, it is `false`.
  - Logs on days 1, 2 and 4 with activity give `currentStreak: 1` on day 4.
  - A sprint that started 31 days ago is not returned as current. Its progress by ID still reports the streak it ended with.
- [ ] **Step 4:** Move every controller to these modules and delete `getUtcDayBounds` and `resolveTargetDate`. New logs and sprints store `dayKeyToDate(...)`, and a new sprint's `endDate` is its start plus 31 days. For an ended sprint, use its last day as today when counting streaks. The final-day exception depends only on the closed day's own number. A pillar streak ignores today's unfinished goal. `forceClose` keeps working.
- [ ] **Step 5:** Update `T1-DAY-05`, `T2-DAY-04` and `T4-SCEN-02` to the 3-pillar rule: 2 is blocked, 3 closes. Change no other expectation without telling the lead.
- [ ] **Step 6:** Document the header, day rules and new fields. Run the backend checks and commit `fix(api): use local calendar days and ease the close-day rule`.

### Task 5: Correct days in the client, and shared text

**Files:**
- Create: `frontend/src/lib/dates.ts`, `frontend/tests/dates.test.mjs`
- Modify: `frontend/src/api/client.ts`, `services/api.ts`, `context/HabitContext.tsx`, `context/useHabits.ts`, `components/tracker/*`, `StartSprintScreen.tsx`, `AnalyticsDashboard.tsx`, `icons/MilestoneBadges.tsx`, `i18n/catalog.ts`

**Interfaces, produces:**
- `dates.ts`: `localDayKey(now?: Date): string`, `formatStoredDay(iso: string, locale: string, options?: Intl.DateTimeFormatOptions): string` (always UTC), `sprintLastDay(startIso: string): string` (start plus 30 days).
- Context: `closeToday` becomes `closeDay(logId: string): Promise<void>`, and `yesterdayLog: DailyLog | null` is added.
- `TrackerWrites.closeDay` becomes `closeDay(log: DailyLog, savedMessage: Message, ...values)`.
- The types in `api.ts` match Task 4's new fields.
- All catalog entries in the Copy section, so Wave 3 never edits `catalog.ts`.

- [ ] **Step 1: Write the failing test:**

```js
process.env.TZ = 'America/New_York';
const { formatStoredDay, localDayKey, sprintLastDay } = await import('../src/lib/dates.ts');
assert.equal(localDayKey(new Date('2026-01-02T04:59:00Z')), '2026-01-01');
assert.equal(formatStoredDay('2026-01-02T00:00:00.000Z', 'en-US'), '1/2/2026');
assert.equal(sprintLastDay('2026-01-01T00:00:00.000Z').slice(0, 10), '2026-01-31');
```

- [ ] **Step 2:** Run it, see it fail, implement `dates.ts`, see it pass.
- [ ] **Step 3:** Send `X-Timezone` from the request interceptor, read on each request so travel is picked up.
- [ ] **Step 4:** Delete `findLogForUtcOffset` and use the server's logs. In `saveGoal`, compare drafts by `localDayKey()`, and match saved goals in the snapshot's `todayLog` or `tomorrowLog`. Keep the notice that protects drafts across midnight (Review Focus 5).
- [ ] **Step 5:** Show stored sprint dates with `formatStoredDay` and sprint ends with `sprintLastDay`. Leave activity timestamps in local time.
- [ ] **Step 6:** Show the new close rule from `stats.requiredPillars` in `CloseDayCard` and Analytics. Show **Perfect day** in the closed-day card and day inspector. The 8-pillar milestone unlocks at `perfectDays >= 1`.
- [ ] **Step 7:** Add the Copy entries and remove those they replace. Run **All checks** and commit `fix(tracker): follow the person's local day`.

---

## Wave 3

### Task 6: Fast planning

**Files:** those owned by E, plus `backend/tests/repeat.test.ts`.

**Interfaces, produces:** `POST /api/days/repeat`, no body, returns `{ success: true, data: { copied: number } }`. `api.ts` gets `repeatToday(): Promise<number>`, also exposed by the context.

- [ ] **Step 1: Write failing tests:**
  - Today has 8 goals and one is done, tomorrow has 1: `copied` is 7, the existing goal is unchanged, and every copy has `isCompleted: false`.
  - Two requests sent together: the `copied` values add up to 8, and tomorrow has 8 goals and one log (Review Focus 2).
  - Day 31 gives 400 `This sprint ends today, so there is nothing to plan for tomorrow.`
  - No active sprint gives 400, no token gives 401, and another user's goals are never copied.
- [ ] **Step 2:** Run them, see them fail, then add `repeatToday` to the day controller. Do it in one transaction that first locks the user's row with `FOR UPDATE`. Tests pass.
- [ ] **Step 3:** Add **Repeat today's goals** to `CloseDayCard`. Show it only when today has a goal for a pillar tomorrow lacks, it isn't day 31, and today is on screen. Save through `writes.run`, matching when tomorrow covers every pillar planned today.
- [ ] **Step 4:** In `PillarRow`, show the pillar's translated suggestions under an empty tomorrow field, in a group labelled `Suggestions for {0}`. Tapping calls `writes.saveGoal(category.id, 'tomorrow', label)`. Hide them while a draft is typed. Buttons are at least 32px tall and wrap on small screens.
- [ ] **Step 5:** Run **All checks**. Commit `feat(tracker): repeat goals and suggest plans for tomorrow`.

### Task 7: Missed days

**Files:** those owned by F, plus `frontend/src/lib/lastSprint.ts` and `frontend/tests/lastSprint.test.mjs`.

**Interfaces, consumes:** `yesterdayLog`, `closeDay` and `stats.requiredPillars` from Task 5, plus `fetchCycleHistory`. **Produces:** `pickLastSprint(cycles: CycleHistoryItem[]): CycleHistoryItem | null`.

- [ ] **Step 1: Write the failing test:** an empty list gives `null`. Otherwise it gives the first item with `summary.daysLogged > 0`, since history is newest first.
- [ ] **Step 2:** Run it, see it fail, implement it, see it pass.
- [ ] **Step 3:** Add `FinishYesterday`, shown in `HabitGrid` above the pillars when `yesterdayLog` exists and is open. **Finish yesterday** expands a checklist of its goals. **Close yesterday** is disabled until today has `requiredPillars` planned, with the reason shown. If yesterday was day 30, the rule is the same.
- [ ] **Step 4:** Add `LastSprintCard` above the start form. If history fails to load, show nothing and leave starting a sprint unaffected. **See its stats** links to `/analytics?cycle=<id>`.
- [ ] **Step 5:** Make Analytics read its first selection from `?cycle=`. An unknown ID shows the existing empty state.
- [ ] **Step 6:** Run **All checks**. Commit `feat(tracker): finish yesterday and review the last sprint`.

### Task 8: Account page

**Files:**
- Create: `backend/src/lib/csv.ts`, `controllers/account.controller.ts`, `routes/account.routes.ts`, `backend/tests/account.test.ts`, `frontend/src/services/account.ts`, `frontend/src/pages/Account.tsx`
- Modify: the existing files owned by G, plus `docs/endpoints.md`

**Interfaces, produces:** `csvRow(values: (string | number | boolean)[]): string`, `exportAccountCsv(): Promise<Blob>`, `deleteAccount(password: string): Promise<void>`.

- [ ] **Step 1: Write failing tests:**

```ts
assert.equal(csvRow(['a,b', 'say "hi"', 'two\nlines', 'añil', 3, true]), '"a,b","say ""hi""","two\nlines","añil","3","true"');
for (const risky of ['=1+1', '+1', '-1', '@x', '\tx', '\rx']) assert.equal(csvRow([risky]), `"'${risky}"`);
```

  - The export is `text/csv; charset=utf-8`, starts with a byte order mark, has the header `sprint_start,day_number,date,pillar,goal,done,day_closed`, is ordered by date, and holds only the caller's goals. With no goals it is just the header.
  - Deleting with a wrong password gives 403 `Incorrect password.` and changes nothing. A missing password gives 400.
  - Deleting with the right password gives 200. The user's sprints, logs, goals, reset tokens and pending verification are gone, the old token gives 401, and a second user's data is untouched.
  - The 11th delete attempt within 15 minutes gives 429.
- [ ] **Step 2:** Run them and see them fail. Implement `GET /api/account/export` and `DELETE /api/account`. Delete inside one transaction. Add a `delete-account` action to `authRateLimit`, keyed on `req.userId`, with the login account limit.
- [ ] **Step 3:** Build `/account`, load it on demand like Analytics, and link it from both menus. On the web, **Download CSV** saves `kraken-habits.csv`. In app builds, **Show CSV** fills a read-only text box with a **Copy** button, so the text can still be selected if copying is blocked.
- [ ] **Step 4:** The delete form has a labelled password field and a danger button. After success, sign out and go to `/login`. A wrong password keeps the person signed in and shows the message.
- [ ] **Step 5:** Document both routes. Run **All checks** and commit `feat(account): export data and delete an account`.

---

## Wave 4

### Task 9: Bug review

- [ ] **Step 1:** Agent H reads the full diff from `c3e24da` against the spec, without editing. It covers data loss, access to another user's data, date math, installed-app compatibility, and Review Focus. Each finding needs a way to reproduce it.
- [ ] **Step 2:** The lead reproduces each finding. Real ones get a failing test and a fix from the task's owner.
- [ ] **Step 3:** Run **All checks**.

### Task 10: Real use and plain wording

- [ ] **Step 1:** Agent I runs the server and website against its own database. At 390px and 1280px wide, in English and Spanish, light and dark: register, start a sprint, check goals off, repeat, use a suggestion, close with 3, close with 8, finish yesterday, view stats, export and delete. Change log dates in the test database to reach yesterday and day 31.
- [ ] **Step 2:** Leave a draft open while the browser's clock passes midnight. The draft stays and the notice appears (Review Focus 5).
- [ ] **Step 3:** Replace the wording below everywhere in both languages. Remove catalog entries nothing uses.

| Now | Becomes |
|---|---|
| Telemetry, Hardware | Progress or stats |
| Gatekeeper | Close the day |
| Command Center | Today |
| Launchpad | Start a sprint |
| Capsule ribbon, cadence inspector | Your 31 days |
| Lock tomorrow | Plan tomorrow |

- [ ] **Step 4:** Update the README's description of the close rule, and the text in `fastlane/` and `packaging/flatpak/` only where it describes the old rule.
- [ ] **Step 5:** Run **All checks** and commit `feat(copy): use plain words across the app`.
- [ ] **Step 6:** The lead removes `habits-swarm-db` and the agents' worktrees, then reports results, open limits and screenshots to the owner, and asks before pushing.

---

## Copy

Added in Task 5.

| English key | Spanish |
|---|---|
| Plan at least 3 pillars for the next day before closing this one. | Planifica al menos 3 pilares del día siguiente antes de cerrar este. |
| Plan {0} more to close the day | Planifica {0} más para cerrar el día |
| Ready to close. Plan {0} more for a perfect day. | Listo para cerrar. Planifica {0} más para un día perfecto. |
| Ready to close. Tomorrow has all 8 pillars. | Listo para cerrar. Mañana tienes los 8 pilares. |
| Perfect day | Día perfecto |
| Perfect days | Días perfectos |
| Close a day with all 8 pillars planned | Cierra un día con los 8 pilares planificados |
| Your drafts were started on {0}. Today is now {1}. | Iniciaste tus borradores el {0}. Hoy es {1}. |
| Repeat today's goals | Repetir las metas de hoy |
| Goals repeated for tomorrow. | Metas repetidas para mañana. |
| Unable to repeat today's goals. | No se pudieron repetir las metas de hoy. |
| Suggestions for {0} | Sugerencias para {0} |
| This sprint ends today, so there is nothing to plan for tomorrow. | Este ciclo termina hoy; no hay nada que planificar para mañana. |
| Yesterday is still open | Ayer sigue abierto |
| Check off what you did, then close the day. | Marca lo que hiciste y cierra el día. |
| Finish yesterday | Terminar ayer |
| Close yesterday | Cerrar ayer |
| Yesterday is closed. | Ayer quedó cerrado. |
| Plan {0} more for today to close yesterday | Planifica {0} más para hoy y podrás cerrar ayer |
| Your last sprint | Tu último ciclo |
| {0} complete · {1} of 31 days closed | {0} completado · {1} de 31 días cerrados |
| See its stats | Ver sus estadísticas |
| Account | Cuenta |
| Export your data | Exportar tus datos |
| Every goal from every sprint, ready for a spreadsheet. | Todas las metas de tus ciclos, listas para una hoja de cálculo. |
| Download CSV | Descargar CSV |
| Show CSV | Mostrar CSV |
| Copy | Copiar |
| Copied. | Copiado. |
| Select the text and copy it. | Selecciona el texto y cópialo. |
| Unable to export your data. | No se pudieron exportar tus datos. |
| Delete your account | Eliminar tu cuenta |
| This permanently deletes your account, sprints and goals. It cannot be undone. | Esto elimina tu cuenta, tus ciclos y tus metas para siempre. No se puede deshacer. |
| Enter your password to confirm | Escribe tu contraseña para confirmar |
| Delete account permanently | Eliminar cuenta para siempre |
| Incorrect password. | Contraseña incorrecta. |
| Unable to delete your account. | No se pudo eliminar tu cuenta. |
