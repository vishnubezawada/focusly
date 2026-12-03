# Focusly

A minimalist Pomodoro timer and daily task planner. Plan your day, pick a task, focus in
pomodoros, and see where your time went.

## Features

- **Timer**: focus, short break and long break with start, pause, resume, reset and skip.
  Long break after every N focus sessions. Optional auto-start for breaks and focus.
  Chime and optional desktop notification when a session ends. The countdown shows in the
  browser tab. `Space` starts or pauses.
- **Tasks**: add, edit, delete, complete. Priority (high / medium / low), estimated pomodoros,
  manual ordering and one-click sort by priority. To do and Done sections.
- **Daily planning**: every task belongs to a day. Browse to tomorrow to plan ahead, or back
  to past days. Unfinished tasks from earlier days can be moved to today with one click.
- **Focus on a task**: select a task and every focus session is credited to it
  (pomodoros and minutes show on the task).
- **Stats**: daily summary, focus time, pomodoros vs. daily goal, tasks done,
  time per task, last 7 days chart, completed and pending lists.
- **Saved automatically** in your browser (localStorage). Timer keeps correct time across
  refreshes, background tabs and sleep. Export / import a backup from Settings.
- Responsive (phone, tablet, desktop) with light and dark mode following your system.

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| UI | React 19 + TypeScript | Component model, type safety |
| Build | Vite | Fast dev server, simple static build |
| Styling | Tailwind CSS 4 | Consistent spacing and colours without separate CSS files |
| Storage | Browser localStorage | No server or database needed, free hosting |
| Tests | Vitest | Unit tests for timer, task and stats logic |

There is no backend: the build output is plain HTML/CSS/JS that any static host can serve.

## Run it locally

Requires [Node.js](https://nodejs.org) 20 or newer (LTS recommended).

```bash
npm install      # once, downloads dependencies
npm run dev      # starts http://localhost:5173
```

Other commands:

```bash
npm test         # run unit tests
npm run build    # production build into dist/
npm run preview  # serve the production build at http://localhost:4173
```

## Deploy

### GitHub Pages (automatic on every push)

1. Create an empty repository on GitHub, e.g. `focusly` (no README).
2. In this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Focusly"
   git branch -M main
   git remote add origin https://github.com/<your-username>/focusly.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Open the **Actions** tab and wait for "Deploy to GitHub Pages" to go green
   (re-run it once if it ran before step 3).
   The site is at `https://<your-username>.github.io/focusly/`.

The workflow is in `.github/workflows/deploy.yml`. Every later `git push` redeploys.

### Netlify or Vercel (alternative)

- Netlify: "Add new site → Import from Git", pick the repo. Build command `npm run build`,
  publish directory `dist`.
- Vercel: "Add New → Project", import the repo. It detects Vite automatically.
- Quickest test without Git: run `npm run build` and drag the `dist` folder onto
  <https://app.netlify.com/drop>.

## Your data

Everything lives in the browser you use (per device, per browser, per site address).
Clearing site data deletes it. To move data between devices or from localhost to the
hosted site, use **Settings → Export backup**, then **Import backup** on the other one.

## Project structure

```
src/
  lib/          Pure logic, no React (easy to test)
    timer.ts      timer state machine (end-time based, survives refresh)
    tasks.ts      task list operations (add, move, sort, carry over)
    stats.ts      daily stats and history
    date.ts       local-date keys and formatting
    storage.ts    localStorage wrapper with in-memory fallback
    validate.ts   validates saved data and settings
    sound.ts      Web Audio chime
    notify.ts     desktop notifications
  hooks/        React state: useAppData (tasks, sessions, settings), usePomodoro, useToday
  components/   UI: TimerPanel, TaskPanel, TaskItem, StatsView, SettingsDialog, …
  App.tsx       Page layout, wires hooks to components
```
