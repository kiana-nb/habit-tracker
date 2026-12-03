# Architecture

## Stack

Expo SDK 58, React Native 0.88, React 19, TypeScript. Expo Router for navigation, `@gorhom/bottom-sheet`
for sheets, Gesture Handler and Reanimated for gestures, FlashList for long lists,
`react-native-draggable-flatlist` for reordering, AsyncStorage for data, `expo-notifications` for reminders.

## Layout

```
src/
  app/                 screens (Expo Router: every file here is a route)
    _layout.tsx        fonts, loading, providers, keyboard avoidance
    (tabs)/            Today (index), calendar, library, tasks, more, and the custom tab bar
    habit/[id].tsx     habit details
    item/[id].tsx      library item details
    journal/[date].tsx journal editor
    settings/[section].tsx   one page per settings group
  sheets.tsx           all forms: habit, task, library item, progress log, categories, add chooser
  ui/                  shared components (see DESIGN.md)
  lib/                 logic without UI
assets/                app icons and pixel sprites (assets/px)
```

| `lib/` file | Responsibility |
|---|---|
| `types.ts` | The data model |
| `store.tsx` | State, every mutation, loading, saving, migrations, import parsing |
| `date.ts`, `jalali.ts` | Date keys, Jalali conversion, schedules and "is it due" rules |
| `reminderItems.ts` | When a task occurs, repeats and is done |
| `library.ts` | Item kinds, units, progress, guessing the kind from a link |
| `notifications.ts` | Scheduling local notifications |
| `backup.ts` | JSON and CSV export, JSON import |
| `i18n.ts` | All UI text in `fa` and `en`, digits, current language |
| `direction.ts` | Switching right-to-left, which restarts the app |
| `icons.ts`, `sprites.ts` | Icon ids and sprite images |
| `hapticsSetting.ts` | The vibration setting, readable outside React |

## Navigation

- Five tab routes. The bottom bar shows Today, two pages the user chooses from Calendar, Library and
  Tasks, and Me, with an add button in the middle. The third page is reached from Me.
- The add button depends on the screen: a new library item on Library, a new task on Tasks, otherwise a
  chooser for the current day.
- `ui/uiState.ts` holds the small state shared between tabs (selected calendar day, category filter).
- Sheets are opened from anywhere with `useOpenSheet()(Component, props)`. The Android back button closes
  the newest sheet first.

## Data

One JSON object (`AppData` in `lib/types.ts`) stored under the AsyncStorage key `habit-tracker:v1`, the
same key and shape as the web app, so backups move between the two. The app starts empty.

| Field | Content |
|---|---|
| `habits` | Name, icon, colour, schedule, reminder times, priority, category, journal link |
| `checkIns` | `checkIns[habitId][dateKey] = count` |
| `reminders` | Tasks. An empty `date` means no date (never overdue); an empty `time` means no reminder |
| `journal` | One entry and mood per date |
| `items`, `progress` | Library items and their progress logs |
| `categories`, `notes`, `settings` | Categories, per-habit daily notes, preferences |

Dates are local `YYYY-MM-DD` keys and times are `HH:mm`.

When the shape changes, keep old data readable: make new fields optional or add a step to `migrate` in
`lib/store.tsx`. Import goes through `parseImport` and replaces all data after a confirmation.

## Behaviour worth knowing

- A day is done when the check-in count reaches `timesPerDay`. Tapping again past it resets to zero.
- Rest days and one-off skips are not expected and do not break a streak.
- A non-empty journal entry ticks habits that have "tick from journal" on.
- Finishing a habit or task linked to a library item offers to log progress on it.
- Notifications are scheduled for the next seven days and rescheduled shortly after data changes.
  Turning them off in settings cancels all of them.

## Text and direction

Add every string to both `fa` and `en` in `lib/i18n.ts` and read it with `t()`. Format numbers with
`num()` and times with `digits()` so Persian shows Persian digits. Use `start`/`end` style properties, and
check direction-dependent icons and gestures with `isRtl()`.

## Habits and content

- A habit is either yes/no or **measurable**. A measurable habit has a `unit`; its daily target is
  `schedule.timesPerDay` and `checkIns` hold the amount for the day. Checking it in opens `HabitLogSheet`.
- Books, courses and the rest are library items ("Content" in the UI). They exist on their own and may be
  linked to habits (`habitIds`). Content is never a child habit: it has no schedule or streak.
- A habit can have several items in progress. Logging asks which one advances; only items counted in the
  habit's unit are offered.
- Course steps can carry a note (`Part.note`) about what was learned, offered when a step is ticked.
- Content in progress shows under its habit on Today; the separate section lists only unlinked content.
- Choosing which content a habit has happens on the habit page. By default Content is not pinned to the
  bottom bar and is reached from Me.

## Profile and photos

- The `more` route is the personal page ("Me"). `settings/index` lists the settings pages.
- `settings.profile` holds name, bio, avatar and cover; items have an optional `photo`.
- A journal entry appears on the profile wall only when pinned (`pinned`).
- Photos are copied into the app's document folder (`lib/photo.ts`). **Backups store only their paths**,
  so photos do not move to another device.
- Choosing photos needs `expo-image-picker`; a build without it shows a message instead.
