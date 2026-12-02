# Habit Tracker — Product Plan (draft v0.1)

Status: brainstorm / planning. Nothing is built yet.

## 1. Goal

A personal habit tracker that is:
- **Useful first**: check today's habits in one tap, see the last days at a glance.
- **Beautiful**: soft, Pinterest-like look (rounded cards, pastel accents, emoji/icon per habit).
- **An installable app on the phone**, and the same app usable on the laptop.
- **Owned data**: export / import at any time, optional cloud backup with a Google account.

## 2. Reference apps (what to borrow)

| App | Borrow | Avoid |
|---|---|---|
| Loop Habit Tracker | Grid of last N days per habit, habit "strength" score, flexible frequency (X times per Y days), offline + no account | Dated Android-only UI |
| Habitica / Streaks | Streaks, satisfying check animation, icon per habit | Gamification overload |
| Todoist | Fast "add" flow, natural recurrence ("every 3 days"), priority levels (P1–P4) | Task-manager complexity |
| TickTick | Habit + reminder in one place, monthly heatmap | Too many tabs |

## 3. Core features (MVP)

1. **Today view** — list of habits due today; tap to check, long-press for options. Header shows a strip of the last 4–7 days so each row reads like Loop's grid (✓ / ✗ / — not due).
2. **Habits CRUD** — add, edit, archive, delete, reorder (drag).
3. **Per-habit look** — emoji *or* icon, color, optional cover style.
4. **Frequency rules**
   - every day
   - every N days (every 3 days, every 10 days …)
   - X times per week / specific weekdays (once a week = 1×/week)
   - multiple times per day (twice a day → counter 0/2)
5. **Priority / rank** — P1–P4 (sort + color tag).
6. **Notes** — a habit-level note (why / how) and an optional note on a single day's check-in ("ran 5 km").
7. **Reminders** — one or more times per habit; snooze; quiet days.
8. **History & stats** — per-habit calendar heatmap, current / best streak, completion %.
9. **Export / Import** — JSON (full backup, round-trips perfectly) + CSV (for Excel/Sheets).
10. **Settings** — theme (light/dark), week start (Saturday/Monday), language (FA/EN, RTL ready).

### Later (v2+)
- Google sign-in + backup/sync to the user's Google Drive (hidden app folder). "Gmail sync" = this.
- Home-screen widget (needs native shell).
- Categories / tags, archived habits view, yearly review.

## 4. Platform & tech options

The phone needs an *installed app* with *reliable reminders*; the laptop needs the same thing in a browser.

| Option | Phone install | Laptop | Reminders | Effort |
|---|---|---|---|---|
| **A. PWA only** (web app, "Add to Home screen") | Yes (Android very good, iOS OK) | Yes | Weak: scheduled local notifications are not reliable in PWAs without a push server | Low |
| **B. PWA + Capacitor Android APK** (same code) | Real APK | Same web build on Vercel | **Reliable local notifications** via native plugin | Low–Medium |
| C. React Native / Expo | Real app | Only via Expo web (weaker) | Reliable | Medium–High |

**Recommendation: B.** One React codebase:
- Web build deployed to **Vercel** → open on laptop, installable as PWA.
- Same build wrapped with **Capacitor** → Android APK installed on the phone, with native local notifications for reminders.

Proposed stack: React + TypeScript + Vite, Tailwind CSS, Dexie (IndexedDB) for local-first storage, vite-plugin-pwa, Capacitor + `@capacitor/local-notifications`, Framer Motion for the check animation.

Data is **local-first**: works fully offline, no account required. Cloud backup is an opt-in add-on.

## 5. Data model (sketch)

```
Habit {
  id, name, emoji | icon, color,
  priority: 1..4,
  schedule: { type: 'daily' | 'everyNDays' | 'weekly' | 'weekdays',
              n?, timesPerWeek?, weekdays?[], timesPerDay: 1.. },
  startDate, note, reminders: [{ time: 'HH:mm', days?[] }],
  order, archivedAt?
}
CheckIn { id, habitId, date: 'YYYY-MM-DD', count, note? }
Settings { theme, weekStart, locale }
```
Export file = `{ version, exportedAt, habits[], checkIns[], settings }`.

## 6. Screens

1. Today (home) — habits due today + 4-day strip
2. Habit detail — heatmap, streaks, notes, edit
3. Add / Edit habit — name, emoji/icon picker, color, frequency, priority, reminders, note
4. Overview grid — all habits × last 7–30 days (Loop style)
5. Settings — export/import, backup, theme, language

## 7. Milestones

| # | Milestone | Done when |
|---|---|---|
| 0 | UI direction chosen | One of the mockups in `mockups/` picked and refined |
| 1 | Local MVP (web) | Add/edit habits, check-ins, 4-day strip, frequencies, notes, works offline |
| 2 | Export / import | JSON round-trip + CSV export tested |
| 3 | Deploy | Live on Vercel, installable as PWA on laptop + phone |
| 4 | Android app | Capacitor APK with working reminders installed on the phone |
| 5 | Stats & polish | Heatmap, streaks, animations, dark mode |
| 6 | Google backup (optional) | Sign in with Google, backup/restore to Drive |

## 8. Open questions

- ~~Phone: Android or iPhone?~~ **Android** (decided 2026-12-02) → option B (PWA + Capacitor APK) confirmed.
- UI language: Persian (RTL), English, or both?
- Which mockup direction (see `mockups/index.html`)?
- Week starts on Saturday or Monday?
