export type ScheduleType = 'daily' | 'interval' | 'weekdays'

export interface Schedule {
  type: ScheduleType
  /** For 'interval': repeat every N days, counted from the habit's start date. */
  everyDays?: number
  /** For 'weekdays': JS weekday numbers (0 = Sunday … 6 = Saturday). */
  weekdays?: number[]
  /** How many check-ins make a day "done" (e.g. 2 = twice a day). */
  timesPerDay: number
  /** For 'daily' and 'interval': JS weekdays with no check-in expected (rest days). */
  restDays?: number[]
}

export type Priority = 1 | 2 | 3 | 4

export interface Habit {
  id: string
  name: string
  icon: string
  color: string
  /** Optional: a habit can have no priority. */
  priority?: Priority
  schedule: Schedule
  /** Local date key YYYY-MM-DD. */
  startDate: string
  note: string
  /** Reminder times as HH:mm. */
  reminders: string[]
  /** When in the day the habit happens (HH:mm); unset means any time. */
  time?: string
  /** How long it takes, in minutes. */
  duration?: number
  createdAt: number
  /** Manual position in the list (set by long-press drag). */
  order?: number
  /** One-off rest days (date keys): not expected, and they don't break the streak. */
  skips?: string[]
  categoryId?: string
  /** Writing a journal entry for a day checks this habit off for that day. */
  linkJournal?: boolean
  /** Parked for later since this date key: not expected and not shown on Today. */
  later?: string
  /** Optional date key on which a parked habit starts by itself. */
  startOn?: string
  /** Set for a measurable habit (pages, minutes…); its daily target is schedule.timesPerDay and check-ins hold amounts. */
  unit?: ItemUnit
}

export interface Category {
  id: string
  name: string
  color: string
}

export type Mood = 1 | 2 | 3 | 4 | 5

export interface JournalEntry {
  /** A built-in cover ("c:<name>") or a photo above the entry. */
  cover?: string
  icon?: string
  text: string
  mood?: Mood
  updatedAt: number
  /** Shown on the profile wall only when the user pins it. */
  pinned?: boolean
}

/** checkIns[habitId][dateKey] = count */
export type CheckIns = Record<string, Record<string, number>>

export type CalendarMode = 'jalali' | 'gregorian' | 'both'
export type Theme = 'light' | 'dark' | 'system'
export type AccentName = 'sage' | 'blue' | 'teal' | 'purple' | 'pink' | 'orange' | 'mono'

export type Lang = 'fa' | 'en'

export type HomeView = 'day' | '3d' | 'week' | 'grid'

export interface Settings {
  calendar: CalendarMode
  lang: Lang
  homeView: HomeView
  theme: Theme
  /** Pixel sprite name shown next to the greeting; the time-of-day line icon when unset. */
  greetIcon?: string
  /** Order of the sections on Today, top to bottom. Missing sections are added at the end. */
  homeOrder?: HomeSection[]
  /** Sections left off Today. */
  homeHidden?: HomeSection[]
  /** The two tabs shown in the bottom bar next to Today; the others are reached from More. */
  navTabs?: NavTab[]
  /** Vibration on taps; on unless set to false. */
  haptics?: boolean
  /** Off only when the user turned notifications off in the app. */
  notifications?: boolean
  profile?: Profile
  /** Main colour of the app; sage when unset. */
  accent?: AccentName
  /** Own and edited content types. */
  types?: ItemType[]
  /** The user's order of content types (ids). */
  typeOrder?: string[]
  /** Built-in types the user deleted. */
  removedTypes?: string[]
}

/** The personal page. Photos are file URIs on this device. */
export interface Profile {
  name?: string
  bio?: string
  avatar?: string
  cover?: string
}

export type NavTab = 'calendar' | 'library' | 'reminders'

export type HomeSection = 'habits' | 'journal' | 'continue' | 'tasks'

export type ReminderRepeat = 'none' | 'daily' | 'weekly' | 'everyN'

/** A standalone reminder (not a habit): something to be reminded of at a date and time. */
export interface Reminder {
  id: string
  title: string
  note: string
  /** First occurrence, local date key YYYY-MM-DD, or '' for a task with no date (never overdue). */
  date: string
  /** HH:mm, or '' for a task with no reminder time. */
  time: string
  /** How long the task takes, in minutes; with a time it gives the task an end. */
  duration?: number
  categoryId?: string
  /** Optional icon, same format as a habit icon. */
  icon?: string
  repeat: ReminderRepeat
  /** For 'everyN'. */
  everyDays?: number
  /** One-off reminders: completed flag. */
  done?: boolean
  /** Repeating reminders: occurrence dates marked done. */
  doneDates?: string[]
  createdAt: number
}

export interface AppData {
  version: 1
  habits: Habit[]
  checkIns: CheckIns
  reminders: Reminder[]
  settings: Settings
  categories: Category[]
  /** journal[dateKey] */
  journal: Record<string, JournalEntry>
  /** Library: books, courses, series, films, trips and bookmarks. */
  items: LibItem[]
  progress: ProgressLog[]
  /** notes[habitId][dateKey]: a note about one habit on one day. */
  notes: Record<string, Record<string, string>>
}

/** A built-in type, or the id of one the user made. */
export type ItemKind = 'book' | 'course' | 'series' | 'movie' | 'video' | 'trip' | 'link' | 'custom' | (string & {})

/** The user's own type, or their edits to a built-in one. Unset fields keep the built-in value; unit '' means no unit. */
export interface ItemType {
  id: string
  name?: string
  /** A pixel, line or emoji icon; '' means none, so the type is just its colour. */
  icon?: string
  color?: string
  unit?: ItemUnit
}
export type ItemStatus = 'someday' | 'doing' | 'done'
/** A built-in unit, or any word the user typed. */
export type ItemUnit = 'page' | 'minute' | 'episode' | 'section' | (string & {})

/** One step of a course or series. A season holds episodes as children. */
export interface Part {
  id: string
  title: string
  done?: boolean
  /** What the user learned from this step. */
  note?: string
  children?: Part[]
}

/** Something in the library: a book, course, series, film, trip or bookmark. */
export interface LibItem {
  id: string
  kind: ItemKind
  title: string
  url?: string
  note?: string
  status: ItemStatus
  /** Progress target for items tracked by amount (pages, minutes…). */
  total?: number
  unit?: ItemUnit
  /** The word for one group of steps ("Season", "Module"…); unset means Season for a series, else Part. */
  groupName?: string
  /** Items tracked by steps (episodes, sections) use this instead of a total. An empty list is still step tracking. */
  parts?: Part[]
  /** Habits that go with this item: finishing one offers to log progress here. */
  habitIds?: string[]
  /** Tasks that go with this item, the same way. */
  taskIds?: string[]
  /** Pixel icon id (same format as habit icons) and optional category for colour. */
  icon?: string
  categoryId?: string
  /** Optional "by when" date for someday items (YYYY-MM-DD). */
  dueDate?: string
  /** The user's own colour; unset follows the category, then the type. */
  color?: string
  /** A picture of the user's own, as a file URI on this device. */
  photo?: string
  createdAt: number
  doneAt?: number
}

/** One logged chunk of progress, e.g. 20 pages on a day. */
export interface ProgressLog {
  id: string
  itemId: string
  /** Local date key YYYY-MM-DD. */
  date: string
  amount: number
  note?: string
  at: number
}
