import type { Lang } from '../types'

const fa = {
  appTitle: 'عادت‌ها',
  greetNight: 'شب بخیر', greetMorning: 'صبح بخیر', greetNoon: 'ظهر بخیر', greetEvening: 'عصر بخیر',
  of: '{a} از {b}', todayProgress: 'پیشرفت امروز', greetIconPick: 'آیکن کنار سلام', greetIconAuto: 'خودکار', greetIconHint: 'اولین گزینه آیکن خودکار بر اساس ساعت روزه.', allDoneMsg: 'همه‌ی عادت‌های امروز انجام شد 🎉', leftMsg: '{n} عادت دیگه مونده', nothingDue: 'امروز عادتی برنامه‌ریزی نشده',
  myHabits: 'عادت‌های من', add: 'افزودن', today: 'امروز', settings: 'تنظیمات', newHabit: 'عادت جدید',
  empty: 'هنوز عادتی نساختی. از دکمهٔ + شروع کن',
  dragHint: 'برای جابه‌جایی، کارت رو نگه دار و بکش',
  details: 'جزئیات عادت', back: 'بازگشت', edit: 'ویرایش',
  streak: 'روز پیوسته', best: 'بهترین رکورد', last30: '۳۰ روز اخیر',
  legendDue: 'روز برنامه‌ریزی‌شده', legendPart: 'نیمه', legendFull: 'کامل',
  note: 'یادداشت', noNote: 'یادداشتی ننوشتی. از دکمهٔ ویرایش اضافه کن.',
  reminders: 'یادآورها', noReminders: 'یادآوری تنظیم نشده.',
  editHabit: 'ویرایش عادت', name: 'نام عادت', namePh: 'مثلاً: ورزش، مطالعه، مدیتیشن…',
  icon: 'آیکون', icons: 'آیکون‌ها', emojis: 'ایموجی', color: 'رنگ', repeat: 'تکرار',
  pEveryDay: 'هر روز', pTwice: 'روزی دو بار', pEvery3: 'هر ۳ روز', pEvery10: 'هر ۱۰ روز', pWeekly: 'هفته‌ای یک بار',
  custom: 'سفارشی…', everyNDays: 'هر چند روز', weekdays: 'روزهای هفته',
  every: 'هر', daysOnce: 'روز یک بار', perDay: 'در هر روز', times: 'بار',
  priority: 'اولویت', reminder: 'یادآور', noteOpt: 'یادداشت (اختیاری)', notePh: 'چرا این عادت برات مهمه؟ یا هر نکته‌ای…',
  save: 'ذخیرهٔ عادت', saveChanges: 'ذخیرهٔ تغییرات', delete: 'حذف این عادت', deleteSure: 'مطمئنی؟ حذف برای همیشه',
  language: 'زبان', calendar: 'تقویم', jalali: 'شمسی', gregorian: 'میلادی', both: 'هر دو', todayIs: 'امروز: {d}',
  backup: 'پشتیبان‌گیری', exportJson: 'خروجی کامل (JSON)', exportCsv: 'خروجی برای اکسل (CSV)', importFile: 'وارد کردن فایل پشتیبان',
  imported: '{n} عادت وارد شد.', badFile: 'این فایل پشتیبان معتبر نیست.',
  googleSync: 'همگام‌سازی با گوگل', googleSoon: 'به‌زودی: پشتیبان خودکار روی گوگل‌درایو با حساب جیمیل.',
  demo: 'دادهٔ نمونه', demoReset: 'بازسازی دادهٔ نمونه', demoDone: 'دادهٔ نمونه دوباره ساخته شد.',
  sEveryDay: 'هر روز', sEveryN: 'هر {n} روز', sWeeklyOn: 'هفته‌ای یک بار ({d})', sWeeklyN: 'هفته‌ای {n} بار', sTimes: '{n} بار',
  seedWater: 'نوشیدن آب', seedWorkout: 'ورزش', seedRead: 'مطالعه', seedMeditate: 'Meditation', seedPlants: 'آب دادن گلدان‌ها',
  seedWorkoutNote: 'حداقل ۲۰ دقیقه پیاده‌روی تند.',
  seedSkin: 'Skin care', seedTeeth: 'Brush teeth', seedJournal: 'Journaling', seedLearn: 'LinkedIn Learning',
  seedMorningNight: 'صبح و شب', seedJournalNote: 'شب‌ها قبل از خواب', seedLearnNote: 'روزی نیم ساعت',
  noPriority: 'بدون اولویت',
  remTab: 'یادآورها', newReminder: 'یادآور جدید', editReminder: 'ویرایش یادآور',
  remTitle: 'عنوان', remTitlePh: 'مثلاً: تمدید بیمه، تماس با دکتر…', date: 'تاریخ', time: 'ساعت',
  dToday: 'امروز', dTomorrow: 'فردا', dPick: 'انتخاب تاریخ',
  rOnce: 'یک بار', rDaily: 'هر روز', rWeekly: 'هر هفته', rEveryN: 'هر چند روز',
  remToday: 'امروز', remOverdue: 'عقب‌افتاده', remUpcoming: 'پیش رو', remDone: 'انجام‌شده',
  remEmpty: 'یادآوری نداری. با دکمهٔ + یکی بساز',
  remSave: 'ذخیرهٔ یادآور', remDelete: 'حذف یادآور',
  seedRem1: 'تمدید بیمهٔ ماشین', seedRem2: 'زنگ زدن به مامان', seedRem2Note: 'حال بابا رو هم بپرس 🙂',
  remNotifBody: 'یادآور ⏰',
  viewDay: 'روزانه', view4: '۴ روزه', viewWeek: 'هفتگی', viewGrid: 'شبکه‌ای',
  calTab: 'تقویم', dayEmpty: 'برای این روز چیزی نیست. یه چیزی اضافه کن +', habitsH: 'عادت‌ها',
  addForDay: 'افزودن برای {d}', chooseRemHint: 'یه کار یا قرار برای این روز', chooseHabitHint: 'از این روز شروع می‌شه',
  addTime: 'افزودن {t}',
  pixelArt: 'پیکسلی', theme: 'ظاهر', themeLight: 'روشن', themeDark: 'تیره', themeSystem: 'خودکار',
  notifEnable: 'فعال کردن اعلان‌ها', notifOn: 'اعلان‌ها فعاله ✓', notifDenied: 'اعلان‌ها مسدود شده. از تنظیمات مرورگر یا گوشی اجازه بده.',
  notifUnsupported: 'این مرورگر اعلان پشتیبانی نمی‌کنه.', notifTest: 'ارسال اعلان آزمایشی',
  notifHint: 'فعلاً یادآورها وقتی اپ باز یا در پس‌زمینه باشه میان. در نسخهٔ اندروید (APK) حتی با اپ بسته هم میان.',
  notifTitle: 'وقت {name}ه ⏰', notifBody: 'هنوز امروز ثبتش نکردی. یه تیک بزن 🌱', notifTestBody: 'یادآورها درست کار می‌کنن 🎉',
  nextReminder: 'یادآور بعدی: {name} ساعت {time}',
}

type Dict = typeof fa
export type TKey = keyof Dict

const en: Dict = {
  appTitle: 'Habits',
  greetNight: 'Good night', greetMorning: 'Good morning', greetNoon: 'Good afternoon', greetEvening: 'Good evening',
  of: '{a} of {b}', todayProgress: "Today's progress", greetIconPick: 'Greeting icon', greetIconAuto: 'Automatic', greetIconHint: 'The first option follows the time of day.', allDoneMsg: 'All done for today 🎉', leftMsg: '{n} left to go', nothingDue: 'Nothing scheduled today',
  myHabits: 'My habits', add: 'Add', today: 'Today', settings: 'Settings', newHabit: 'New habit',
  empty: 'No habits yet. Tap + to start',
  dragHint: 'Press and hold a card, then drag to reorder',
  details: 'Habit details', back: 'Back', edit: 'Edit',
  streak: 'Day streak', best: 'Best streak', last30: 'Last 30 days',
  legendDue: 'Scheduled', legendPart: 'Partial', legendFull: 'Done',
  note: 'Note', noNote: 'No note yet. Add one with the edit button.',
  reminders: 'Reminders', noReminders: 'No reminders set.',
  editHabit: 'Edit habit', name: 'Habit name', namePh: 'e.g. Workout, Reading, Meditation…',
  icon: 'Icon', icons: 'Icons', emojis: 'Emoji', color: 'Color', repeat: 'Repeat',
  pEveryDay: 'Every day', pTwice: 'Twice a day', pEvery3: 'Every 3 days', pEvery10: 'Every 10 days', pWeekly: 'Once a week',
  custom: 'Custom…', everyNDays: 'Every N days', weekdays: 'Weekdays',
  every: 'Every', daysOnce: 'days', perDay: 'Per day', times: 'times',
  priority: 'Priority', reminder: 'Reminder', noteOpt: 'Note (optional)', notePh: 'Why does this habit matter to you?',
  save: 'Save habit', saveChanges: 'Save changes', delete: 'Delete this habit', deleteSure: 'Sure? Delete forever',
  language: 'Language', calendar: 'Calendar', jalali: 'Persian', gregorian: 'Gregorian', both: 'Both', todayIs: 'Today: {d}',
  backup: 'Backup', exportJson: 'Full export (JSON)', exportCsv: 'Export for Excel (CSV)', importFile: 'Import a backup file',
  imported: '{n} habits imported.', badFile: 'This is not a valid backup file.',
  googleSync: 'Google sync', googleSoon: 'Coming soon: automatic backup to Google Drive with your Gmail account.',
  demo: 'Sample data', demoReset: 'Rebuild sample data', demoDone: 'Sample data rebuilt.',
  sEveryDay: 'Every day', sEveryN: 'Every {n} days', sWeeklyOn: 'Once a week ({d})', sWeeklyN: '{n}× a week', sTimes: '{n}×',
  seedWater: 'Drink water', seedWorkout: 'Workout', seedRead: 'Reading', seedMeditate: 'Meditation', seedPlants: 'Water the plants',
  seedWorkoutNote: 'At least 20 minutes of brisk walking.',
  seedSkin: 'Skin care', seedTeeth: 'Brush teeth', seedJournal: 'Journaling', seedLearn: 'LinkedIn Learning',
  seedMorningNight: 'Morning and night', seedJournalNote: 'Every night before bed', seedLearnNote: '30 minutes a day',
  noPriority: 'None',
  remTab: 'Reminders', newReminder: 'New reminder', editReminder: 'Edit reminder',
  remTitle: 'Title', remTitlePh: 'e.g. Renew insurance, call the doctor…', date: 'Date', time: 'Time',
  dToday: 'Today', dTomorrow: 'Tomorrow', dPick: 'Pick a date',
  rOnce: 'Once', rDaily: 'Every day', rWeekly: 'Every week', rEveryN: 'Every N days',
  remToday: 'Today', remOverdue: 'Overdue', remUpcoming: 'Upcoming', remDone: 'Done',
  remEmpty: 'No reminders yet. Tap + to add one',
  remSave: 'Save reminder', remDelete: 'Delete reminder',
  seedRem1: 'Renew car insurance', seedRem2: 'Call mom', seedRem2Note: 'Ask how dad is doing too 🙂',
  remNotifBody: 'Reminder ⏰',
  viewDay: 'Day', view4: '4 days', viewWeek: 'Week', viewGrid: 'Grid',
  calTab: 'Calendar', dayEmpty: 'Nothing on this day yet. Tap + to add', habitsH: 'Habits',
  addForDay: 'Add for {d}', chooseRemHint: 'A task or appointment on this day', chooseHabitHint: 'Starts on this day',
  addTime: 'Add {t}',
  pixelArt: 'Pixel', theme: 'Appearance', themeLight: 'Light', themeDark: 'Dark', themeSystem: 'Auto',
  notifEnable: 'Turn on notifications', notifOn: 'Notifications are on ✓', notifDenied: 'Notifications are blocked. Allow them in your browser or phone settings.',
  notifUnsupported: 'This browser does not support notifications.', notifTest: 'Send a test notification',
  notifHint: 'For now reminders arrive while the app is open or in the background. In the Android app (APK) they arrive even when it is closed.',
  notifTitle: 'Time for {name} ⏰', notifBody: 'Not checked in yet today. Tap to log it 🌱', notifTestBody: 'Reminders are working 🎉',
  nextReminder: 'Next reminder: {name} at {time}',
}

const DICTS: Record<Lang, Dict> = { fa, en }

/** Current UI language. Set once per render by the App from saved settings. */
let current: Lang = 'fa'

export function setLang(l: Lang) {
  current = l
  document.documentElement.lang = l
  document.documentElement.dir = l === 'fa' ? 'rtl' : 'ltr'
  document.title = DICTS[l].appTitle
}

export const getLang = () => current
export const isRtl = () => current === 'fa'

export function t(key: TKey, vars?: Record<string, string | number>) {
  let s = DICTS[current][key]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, typeof v === 'number' ? num(v) : v)
  return s
}

/** Formats a number with the current language's digits. */
export const num = (n: number | string) =>
  Number(n).toLocaleString(current === 'fa' ? 'fa-IR' : 'en-US', { useGrouping: false })

/** Replaces Latin digits inside a string (e.g. "09:00") with the current language's digits. */
export const digits = (s: string) => (current === 'fa' ? s.replace(/\d/g, (x) => num(x)) : s)
