import { useState, type ReactNode } from 'react'
import { Image, Pressable, View } from 'react-native'
import { router } from 'expo-router'
import {
  Bell, CalendarDays, Check, Clock, Flame, Library as LibraryIcon, ListTodo, Minus, Moon, NotebookPen, Play, Plus, Sparkles, Trash2, Trophy, X,
} from 'lucide-react-native'
import type { CalendarMode, Category, Habit, HomeView, ItemKind, ItemStatus, ItemUnit, LibItem, Part, Priority, Reminder, ReminderRepeat, Schedule } from './lib/types'
import { addDays, diffDays, fromKey, longDate, isParked, monthNames, monthStart, resume, scheduleLabel, shortDate, toKey, today, weekdayName, yearMonth } from './lib/date'
import { digits, isRtl, num, t, type TKey } from './lib/i18n'
import { HABIT_SPRITES, spriteId } from './lib/icons'
import { SPRITES } from './lib/sprites'
import { uid, useStore, type Store } from './lib/store'
import { KINDS, UNITS, groupTitle, groupWord, guessKind, hostOf, leaves, stepTitle, isStepUnit, looksLikeUrl, normUrl, progressOf, savedType, togglePart, typeIds, unitOf } from './lib/library'
import {
  Badge, Btn, CategoryPicker, Chip, Chips, Disclosure, Field, HabitIcon, FillGrid, Hint, IconPicker, Label, Row, Seg, Stepper, SwitchRow, Tap, Tile, Toggle, Txt, haptic,
} from './ui/kit'
import { Sheet, SheetHead, useCloseSheet, useFullSheet } from './ui/Sheet'
import { Group, NameField, OptionRow, PickRow, RowChevron, useRowBg } from './ui/rows'
import { useConfirm } from './ui/Confirm'
import { CoverImage, COVERS } from './ui/Cover'
import { DEFAULT_AVATAR, Avatar } from './ui/Avatar'
import { pickPhoto } from './lib/photo'
import { DatePicker, TimeChip } from './ui/DatePicker'
import { durationText, endOf, slotText, spanOf } from './lib/slot'
import { useTheme } from './ui/theme'
import { Bar, ItemTile, amountText, kindLabel, look, progressLabel, spriteOf, colorOf, trackOf, unitLabel } from './ui/libui'

// Muted, earthy colours that sit well next to the sage accent and the pixel sprites.
export const COLORS = ['#8fae84', '#6fa3a0', '#7f9cc2', '#a092c4', '#d4919c', '#d39b76', '#c9a85c', '#9a958c']
export const PRI_COLOR: Record<Priority, string> = { 1: '#b4553a', 2: '#a07226', 3: '#4a7598', 4: '#857a6e' }
const PRESETS: { key: TKey; s: Schedule }[] = [
  { key: 'pEveryDay', s: { type: 'daily', timesPerDay: 1 } },
  { key: 'pTwice', s: { type: 'daily', timesPerDay: 2 } },
  { key: 'pEvery3', s: { type: 'interval', everyDays: 3, timesPerDay: 1 } },
  { key: 'pEvery10', s: { type: 'interval', everyDays: 10, timesPerDay: 1 } },
  { key: 'pWeekly', s: { type: 'weekdays', weekdays: [6], timesPerDay: 1 } },
]
const SAT_FIRST = [6, 0, 1, 2, 3, 4, 5]

export const newCategory = (store: Store) => (name: string) =>
  store.upsertCategory({ name, color: COLORS[store.data.categories.length % COLORS.length] })

/** The category row shared by the forms. */
function CategoryRow({ value, onChange }: { value?: string; onChange: (id: string | undefined) => void }) {
  const store = useStore()
  const current = store.data.categories.find((x) => x.id === value)
  return (
    <PickRow label={t('category')} value={current?.name ?? t('noCategory')}>
      <View style={{ marginTop: 8 }}>
        <CategoryPicker categories={store.data.categories} value={value} onChange={onChange} onCreate={newCategory(store)} />
      </View>
    </PickRow>
  )
}

/* ------------------------------------------------------------ habit sheet */

/** The colour swatches shared by habits and list items. */
function ColorRow({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <>
      <Label>{t('color')}</Label>
      <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {COLORS.map((x) => (
          <Pressable key={x} onPress={() => onChange(x)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x, alignItems: 'center', justifyContent: 'center' }}>
            {value === x && <Check size={16} color="#fff" strokeWidth={3} />}
          </Pressable>
        ))}
      </Row>
    </>
  )
}

export function HabitSheet({ habit, preset, startDate, categoryId: defCat, forItem, time: atTime }: {
  habit?: Habit; preset?: Partial<Habit>; startDate?: string; categoryId?: string; forItem?: string; time?: string
}) {
  useFullSheet()
  const store = useStore()
  const [parked, setParked] = useState(!!habit && isParked(habit))
  const [startOn, setStartOn] = useState(habit && isParked(habit) ? habit.startOn : undefined)
  const close = useCloseSheet()
  const { c } = useTheme()
  const rowBg = useRowBg()
  const [name, setName] = useState(habit?.name ?? preset?.name ?? '')
  const [icon, setIcon] = useState(habit?.icon ?? preset?.icon ?? spriteId(HABIT_SPRITES[0]))
  const [color, setColor] = useState(habit?.color ?? COLORS[0])
  const [priority, setPriority] = useState<Priority | undefined>(habit?.priority)
  const [schedule, setSchedule] = useState<Schedule>(habit ? { ...habit.schedule, timesPerDay: habit.unit ? 1 : habit.schedule.timesPerDay } : PRESETS[0].s)
  const [note, setNote] = useState(habit?.note ?? '')
  const [reminders, setReminders] = useState<string[]>(habit?.reminders ?? [])
  const [newTime, setNewTime] = useState('08:00')
  const [slotOn, setSlotOn] = useState(!!(habit?.time ?? atTime))
  const [slotStart, setSlotStart] = useState(habit?.time ?? atTime ?? '08:00')
  const [slotLen, setSlotLen] = useState(habit?.duration ?? 0)
  const [categoryId, setCategoryId] = useState(habit ? habit.categoryId : defCat)
  const [linkJournal, setLinkJournal] = useState(!!habit?.linkJournal)
  const [ask, confirmSheet] = useConfirm()
  const [remOn, setRemOn] = useState((habit?.reminders.length ?? 0) > 0)
  const [measurable, setMeasurable] = useState(!!habit?.unit)
  const [unit, setUnit] = useState(habit?.unit ?? 'page')
  const [target, setTarget] = useState(String(habit?.unit ? habit.schedule.timesPerDay : 20))
  const same = (a: Schedule, b: Schedule) => JSON.stringify({ ...a, restDays: undefined }) === JSON.stringify({ ...b, restDays: undefined })
  const restDays = schedule.restDays ?? []
  const toggleRest = (d: number) => {
    const next = restDays.includes(d) ? restDays.filter((x) => x !== d) : [...restDays, d]
    if (next.length < 7) setSchedule({ ...schedule, restDays: next.length ? next : undefined })
  }
  const [custom, setCustom] = useState(!PRESETS.some((p) => same(p.s, schedule)))

  const preset_ = custom ? undefined : PRESETS.find((p) => same(p.s, schedule))
  const repeatText = preset_ ? t(preset_.key) : scheduleLabel({ schedule: { ...schedule, restDays: undefined } } as Habit)
  const setReminder = (on: boolean) => {
    setRemOn(on)
    if (on && !reminders.length) setReminders([newTime])
  }

  const save = () => {
    if (!name.trim()) return
    const id = store.upsertHabit({ id: habit?.id, name: name.trim(), icon, color, priority, note, unit: measurable ? unit.trim() || 'page' : undefined,
      ...(parked ? { later: habit && isParked(habit) ? habit.later : toKey(today()), startOn } : habit?.later && isParked(habit) ? resume(habit) : {}),
      // A measurable habit's target is its count per day.
      schedule: measurable ? { ...schedule, timesPerDay: Math.max(1, Math.round(Number(target)) || 1) } : schedule, reminders: remOn ? reminders : [], time: slotOn ? slotStart : undefined, duration: slotOn && slotLen ? slotLen : undefined, categoryId, linkJournal, ...(!habit && startDate ? { startDate } : {}) })
    if (forItem) store.toggleLink(forItem, 'habit', id, true)
    haptic('done')
    close()
  }

  const wdButton = (d: number, on: boolean, onPress: () => void, child?: React.ReactNode) => (
    <Pressable key={d} onPress={onPress} style={{ flex: 1, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : c.surface2 }}>
      {child ?? <Txt w={600} color={on ? c.onAccent : c.ink2}>{weekdayName(d, 'narrow')}</Txt>}
    </Pressable>
  )

  const lookBody = (
    <>
      <IconPicker value={icon} onChange={(i) => i && setIcon(i)} color={color} />
      <ColorRow value={color} onChange={setColor} />
    </>
  )

  return (
    <View>
      <SheetHead title={habit ? t('editHabit') : t('newHabit')} />
      <NameField autoFocus={!habit} value={name} onChangeText={setName} placeholder={t('namePh')} />
      <View style={{ marginTop: 14 }}>
        <Seg value={measurable ? 'amount' : 'check'} onChange={(v) => { setMeasurable(v === 'amount'); setSchedule({ ...schedule, timesPerDay: 1 }) }}
          options={[{ v: 'check', label: t('typeCheck') }, { v: 'amount', label: t('typeAmount') }]} />
      </View>
      {measurable && (
        <View style={{ gap: 10 }}>
          <Row gap={10}>
            <View style={{ flex: 1 }}><Label>{t('dailyTarget')}</Label><Field inSheet keyboardType="number-pad" value={target} onChangeText={setTarget} /></View>
            <View style={{ flex: 1 }}><Label>{t('libUnit')}</Label><Field inSheet selectTextOnFocus value={unitLabel(unit)} onChangeText={setUnit} placeholder={t('libUnitPh')} /></View>
          </Row>
          <Chips>{UNITS.map((u) => <Chip key={u} label={unitLabel(u)} on={unit === u} onPress={() => setUnit(u)} />)}</Chips>
        </View>
      )}

      <Group>
        <PickRow label={t('look')} end={<Badge habit={{ icon, color }} size={30} />}>{lookBody}</PickRow>
        <PickRow label={t('repeat')} value={repeatText}>
          <Group>
            {PRESETS.filter((p) => !measurable || p.s.timesPerDay === 1).map((p) => <OptionRow key={p.key} label={t(p.key)} on={!custom && same(p.s, schedule)} onPress={() => { setSchedule({ ...p.s, restDays: schedule.restDays }); setCustom(false) }} />)}
            <OptionRow stay label={t('custom')} on={custom} onPress={() => setCustom(true)} />
          </Group>
          {custom && (
            <View style={{ marginTop: 12, gap: 12, padding: 12, borderRadius: 12, backgroundColor: rowBg }}>
              <Seg value={schedule.type === 'weekdays' ? 'weekdays' : 'interval'} onChange={(ty) => setSchedule(ty === 'interval'
                ? { type: 'interval', everyDays: schedule.everyDays ?? 2, timesPerDay: schedule.timesPerDay, restDays: schedule.restDays }
                : { type: 'weekdays', weekdays: schedule.weekdays ?? [6], timesPerDay: schedule.timesPerDay })}
                options={[{ v: 'interval', label: t('everyNDays') }, { v: 'weekdays', label: t('weekdays') }]} />
              {schedule.type !== 'weekdays' ? (
                <Row><Txt>{t('every')}</Txt><Stepper value={schedule.everyDays ?? 1} min={1} max={60} onChange={(v) => setSchedule({ ...schedule, type: v === 1 ? 'daily' : 'interval', everyDays: v })} /><Txt>{t('daysOnce')}</Txt></Row>
              ) : (
                <Row gap={5}>
                  {SAT_FIRST.map((d) => {
                    const on = !!schedule.weekdays?.includes(d)
                    return wdButton(d, on, () => {
                      const w = new Set(schedule.weekdays ?? [])
                      if (on) w.delete(d); else w.add(d)
                      if (w.size) setSchedule({ ...schedule, weekdays: [...w] })
                    })
                  })}
                </Row>
              )}
              {!measurable && <Row><Txt>{t('perDay')}</Txt><Stepper value={schedule.timesPerDay} min={1} max={10} onChange={(v) => setSchedule({ ...schedule, timesPerDay: v })} /><Txt>{t('times')}</Txt></Row>}
            </View>
          )}
        </PickRow>
        <CategoryRow value={categoryId} onChange={setCategoryId} />
        <PickRow label={t('timeOfDay')} value={slotOn ? slotText(slotStart, slotLen) : t('rowOff')}>
          <SwitchRow icon={<Clock size={16} color={c.muted} />} label={t('timeOfDay')} value={slotOn} onChange={setSlotOn} />
          {slotOn && <TimeFields start={slotStart} duration={slotLen} onChange={(a, b) => { setSlotStart(a); setSlotLen(b) }} />}
        </PickRow>
        <PickRow label={t('reminder')} value={remOn && reminders.length ? reminders.map((r) => digits(r)).join('  ') : t('rowOff')}>
          <SwitchRow icon={<Bell size={16} color={c.muted} />} label={t('reminder')} value={remOn} onChange={setReminder} />
          {remOn && (
            <View style={{ marginTop: 10, gap: 8 }}>
              <Chips>
                {reminders.map((r) => <Chip key={r} on label={digits(r)} onPress={() => setReminders(reminders.filter((x) => x !== r))} icon={<X size={12} color={c.accentInk} />} />)}
              </Chips>
              <Row>
                <TimeChip value={newTime} onChange={setNewTime} />
                <Chip label={t('addTime', { t: digits(newTime) })} icon={<Plus size={13} color={c.muted} />}
                  onPress={() => !reminders.includes(newTime) && setReminders([...reminders, newTime].sort())} />
              </Row>
            </View>
          )}
        </PickRow>
      </Group>

      <Group>
        <Tap onPress={() => setParked(!parked)}>
          <Row style={{ minHeight: 48, paddingHorizontal: 14 }}>
            <Txt style={{ flex: 1 }}>{t('parkHabit')}</Txt>
            <Toggle value={parked} onChange={setParked} />
          </Row>
        </Tap>
        {parked && (
          <PickRow label={t('startDate')} value={startOn ? shortDate(fromKey(startOn), store.data.settings.calendar) : t('rowNone')}>
            <Group>
              <OptionRow label={t('rowNone')} on={!startOn} onPress={() => setStartOn(undefined)} />
            </Group>
            <PickDate value={startOn ?? toKey(addDays(today(), 1))} cal={store.data.settings.calendar} minDate={toKey(addDays(today(), 1))} onChange={setStartOn} />
          </PickRow>
        )}
        {schedule.type !== 'weekdays' && (
          <PickRow label={t('restDays')} value={restDays.length ? SAT_FIRST.filter((d) => restDays.includes(d)).map((d) => weekdayName(d, 'narrow')).join(' ') : t('rowNone')}>
            <Row gap={5} style={{ marginTop: 8 }}>{SAT_FIRST.map((d) => wdButton(d, restDays.includes(d), () => toggleRest(d), restDays.includes(d) ? <Moon size={14} color={c.onAccent} /> : undefined))}</Row>
            <Hint>{t('restDaysHint')}</Hint>
          </PickRow>
        )}
        <PickRow label={t('priority')} value={priority ? `P${priority}` : t('noPriority')}>
          <Group>
            <OptionRow label={t('noPriority')} on={priority === undefined} onPress={() => setPriority(undefined)} />
            {([1, 2, 3, 4] as Priority[]).map((p) => (
              <OptionRow key={p} label={`P${p}`} on={priority === p} onPress={() => setPriority(p)} icon={<Flame size={15} color={PRI_COLOR[p]} />} />
            ))}
          </Group>
        </PickRow>
        <PickRow label={t('rowNote')} value={note.trim() ? note.trim().split('\n')[0] : t('rowNone')}>
          <Field inSheet autoFocus multiline value={note} onChangeText={setNote} placeholder={t('notePh')} style={{ marginTop: 8 }} />
        </PickRow>
        <Tap onPress={() => setLinkJournal(!linkJournal)}>
          <Row style={{ minHeight: 48, paddingHorizontal: 14 }}>
            <Txt style={{ flex: 1 }}>{t('linkJournal')}</Txt>
            <Toggle value={linkJournal} onChange={setLinkJournal} />
          </Row>
        </Tap>
      </Group>
      <Hint style={{ marginHorizontal: 14 }}>{t('linkJournalHint')}</Hint>

      <View style={{ marginTop: 20, gap: 8 }}>
        <Btn label={habit ? t('saveChanges') : t('save')} disabled={!name.trim()} onPress={save} />
        {habit && <Btn kind="ghostDanger" label={t('delete')} onPress={() => ask({ title: habit.name, message: t('swipeWarn'), onConfirm: () => { store.deleteHabit(habit.id); close(); if (router.canGoBack()) router.back() } })} />}
        {confirmSheet}
      </View>
    </View>
  )
}

/* ------------------------------------------------------------- task sheet */

const REPEATS: { v: ReminderRepeat; k: TKey }[] = [{ v: 'none', k: 'rOnce' }, { v: 'daily', k: 'rDaily' }, { v: 'weekly', k: 'rWeekly' }, { v: 'everyN', k: 'rEveryN' }]

/** A month grid that closes its sheet once a day is picked. */
function PickDate({ onChange, ...p }: Parameters<typeof DatePicker>[0]) {
  const close = useCloseSheet()
  return <DatePicker {...p} onChange={(k) => { onChange(k); close() }} />
}

export function ReminderSheet({ reminder, presetTitle, date: initialDate, categoryId: defCat, forItem, time: atTime }: {
  reminder?: Reminder; presetTitle?: string; date?: string; categoryId?: string; forItem?: string; time?: string
}) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  const cal = store.data.settings.calendar
  const tKey = toKey(today())
  const tomorrow = toKey(addDays(today(), 1))
  const nextHour = `${String((new Date().getHours() + 1) % 24).padStart(2, '0')}:00`
  const [title, setTitle] = useState(reminder?.title ?? presetTitle ?? '')
  const [date, setDate] = useState(reminder ? reminder.date : initialDate ? (initialDate > tKey ? initialDate : tKey) : '')
  const [time, setTime] = useState(reminder?.time || atTime || nextHour)
  const [timed, setTimed] = useState(!!(reminder?.time || atTime))
  const [len, setLen] = useState(reminder?.duration ?? 0)
  const [categoryId, setCategoryId] = useState(reminder ? reminder.categoryId : defCat)
  const [icon, setIcon] = useState(reminder?.icon)
  const [repeat, setRepeat] = useState<ReminderRepeat>(reminder?.repeat ?? 'none')
  const [everyDays, setEveryDays] = useState(reminder?.everyDays ?? 2)
  const [note, setNote] = useState(reminder?.note ?? '')
  const [ask, confirmSheet] = useConfirm()

  const save = () => {
    if (!title.trim()) return
    const id = store.upsertReminder({ id: reminder?.id, title: title.trim(), date, time: date && timed ? time : '', duration: date && timed && len ? len : undefined, categoryId, icon, repeat: date ? repeat : 'none', everyDays: date && repeat === 'everyN' ? everyDays : undefined, note })
    if (forItem) store.toggleLink(forItem, 'task', id, true)
    haptic('done')
    close()
  }
  const dateText = !date ? t('dNone') : date === tKey ? t('dToday') : date === tomorrow ? t('dTomorrow') : shortDate(fromKey(date), cal)
  const taskIcon = icon ? <HabitIcon icon={icon} size={19} color={c.accentInk} /> : <ListTodo size={18} color={c.accentInk} />

  return (
    <View>
      <SheetHead title={reminder ? t('editReminder') : t('newReminder')} />
      <NameField autoFocus={!reminder} value={title} onChangeText={setTitle} placeholder={t('remTitlePh')} />

      <Group>
        <PickRow label={t('date')} value={dateText}>
          <Group>
            <OptionRow label={t('dNone')} on={!date} onPress={() => setDate('')} />
            <OptionRow label={t('dToday')} on={date === tKey} onPress={() => setDate(tKey)} />
            <OptionRow label={t('dTomorrow')} on={date === tomorrow} onPress={() => setDate(tomorrow)} />
          </Group>
          <PickDate value={date || tKey} cal={cal} minDate={reminder?.date && reminder.date < tKey ? reminder.date : tKey} onChange={setDate} />
          {!!date && <Hint>{longDate(fromKey(date), cal)}</Hint>}
        </PickRow>
        {!!date && (
          <PickRow label={t('remindAt')} value={timed ? slotText(time, len) : t('rowOff')}>
            <SwitchRow icon={<Bell size={16} color={c.muted} />} label={t('remindAt')} value={timed} onChange={setTimed} />
            {timed && <TimeFields start={time} duration={len} onChange={(a, b) => { setTime(a); setLen(b) }} />}
          </PickRow>
        )}
        {!!date && (
          <PickRow label={t('repeat')} value={t(REPEATS.find((x) => x.v === repeat)!.k)}>
            <Group>
              {REPEATS.map(({ v, k }) => <OptionRow key={v} stay={v === 'everyN'} label={t(k)} on={repeat === v} onPress={() => setRepeat(v)} />)}
            </Group>
            {repeat === 'everyN' && (
              <Row style={{ marginTop: 12 }}><Txt>{t('every')}</Txt><Stepper value={everyDays} min={2} max={90} onChange={setEveryDays} /><Txt>{t('daysOnce')}</Txt></Row>
            )}
          </PickRow>
        )}
      </Group>

      <Group>
        <PickRow label={t('icon')} end={<Tile color={c.accent} size={30} icon={taskIcon} />}>
          <IconPicker value={icon} onChange={setIcon} allowNone />
        </PickRow>
        <CategoryRow value={categoryId} onChange={setCategoryId} />
        <PickRow label={t('rowNote')} value={note.trim() ? note.trim().split('\n')[0] : t('rowNone')}>
          <Field inSheet autoFocus multiline value={note} onChangeText={setNote} style={{ marginTop: 8 }} />
        </PickRow>
      </Group>

      <View style={{ marginTop: 20, gap: 8 }}>
        <Btn label={reminder ? t('saveChanges') : t('remSave')} disabled={!title.trim()} onPress={save} />
        {reminder && <Btn kind="ghostDanger" label={t('remDelete')} onPress={() => ask({ title: reminder.title, message: t('swipeWarn'), onConfirm: () => { store.deleteReminder(reminder.id); close() } })} />}
        {confirmSheet}
      </View>
    </View>
  )
}

/* ---------------------------------------------------------- add chooser */

/** Asks what to add for a day: a habit, a task, a library item or the journal. */
export function AddChooser({ date, categoryId, time }: { date: string; categoryId?: string; time?: string }) {
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  // The chosen form replaces the list inside this same sheet: opening a second sheet while this one closes loses it.
  const [pick, setPick] = useState<'habit' | 'task' | 'library' | null>(null)
  const opt = (Icon: typeof Sparkles, color: string, title: string, hint: string, onPress: () => void) => (
    <Tap onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: c.surface, overflow: 'hidden' }}>
      <Tile color={color} size={44} icon={<Icon size={21} color={color} />} />
      <View style={{ flex: 1 }}><Txt w={700}>{title}</Txt><Txt size={12.5} color={c.muted}>{hint}</Txt></View>
    </Tap>
  )
  if (pick === 'habit') return <HabitSheet startDate={date} categoryId={categoryId} time={time} />
  if (pick === 'task') return <ReminderSheet date={date} categoryId={categoryId} time={time} />
  if (pick === 'library') return <ItemSheet />
  return (
    <View style={{ gap: 9 }}>
      <Txt w={600} color={c.muted} style={{ textAlign: 'center', marginBottom: 4 }}>{t('addForDay', { d: longDate(fromKey(date), store.data.settings.calendar) })}</Txt>
      {opt(Sparkles, '#8fae84', t('newHabit'), t('chooseHabitHint'), () => setPick('habit'))}
      {opt(ListTodo, '#7f9cc2', t('newReminder'), t('chooseRemHint'), () => setPick('task'))}
      {opt(LibraryIcon, '#c9a85c', t('libAdd'), t('chooseLibHint'), () => setPick('library'))}
      {date <= toKey(today()) && opt(NotebookPen, '#a092c4', t('newJournal'), t('chooseJournalHint'), () => { close(); router.push(`/journal/${date}`) })}
    </View>
  )
}

/* ------------------------------------------------------ categories sheet */

/** inSheet: the fields need the bottom sheet context only when shown inside one (More renders this on a plain screen). */
export function CategoriesPanel({ inSheet }: { inSheet?: boolean }) {
  const store = useStore()
  const { c } = useTheme()
  const close = useCloseSheet()
  const cats = store.data.categories
  const [name, setName] = useState('')
  const [ask, confirmSheet] = useConfirm()
  const [open, setOpen] = useState<string | null>(null)
  const [newColor, setNewColor] = useState(COLORS[cats.length % COLORS.length])
  const add = () => {
    if (!name.trim()) return
    store.upsertCategory({ name: name.trim(), color: newColor })
    setName('')
    setOpen(null)
    setNewColor(COLORS[(cats.length + 1) % COLORS.length])
  }
  const Palette = ({ value, onPick }: { value: string; onPick: (x: string) => void }) => (
    <Row gap={9} style={{ flexWrap: 'wrap', paddingVertical: 8 }}>
      {COLORS.map((x) => (
        <Pressable key={x} onPress={() => onPick(x)} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: x, alignItems: 'center', justifyContent: 'center' }}>
          {value === x && <Check size={14} color="#fff" strokeWidth={3} />}
        </Pressable>
      ))}
    </Row>
  )
  return (
    <View style={{ gap: 6 }}>
      <Hint style={{ marginBottom: 6 }}>{t('categoriesHint')}</Hint>
      {confirmSheet}
      {cats.map((x) => (
        <View key={x.id}>
          <Row>
            <Pressable onPress={() => setOpen(open === x.id ? null : x.id)} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: x.color }} />
            <Field inSheet={inSheet} value={x.name} onChangeText={(v) => store.upsertCategory({ id: x.id, name: v })} style={{ flex: 1, paddingVertical: 8 }} />
            <Tap onPress={() => ask({ title: x.name, message: t('swipeWarn'), onConfirm: () => store.removeCategory(x.id) })} style={{ padding: 8 }}><Trash2 size={17} color={c.muted} /></Tap>
          </Row>
          {open === x.id && <Palette value={x.color} onPick={(col) => store.upsertCategory({ id: x.id, name: x.name, color: col })} />}
        </View>
      ))}
      <Row>
        <Pressable onPress={() => name.trim() && setOpen(open === 'new' ? null : 'new')}
          style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: name.trim() ? newColor : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          {!name.trim() && <Plus size={14} color={c.muted} />}
        </Pressable>
        <Field inSheet={inSheet} value={name} onChangeText={setName} placeholder={t('newCategory')} onSubmitEditing={add} style={{ flex: 1, paddingVertical: 8 }} />
        {!!name.trim() && <Chip on label={t('add')} onPress={add} />}
      </Row>
      {open === 'new' && !!name.trim() && <Palette value={newColor} onPick={setNewColor} />}
      {cats.length > 1 && (
        <Tap onPress={() => { close(); router.push('/reorder?of=categories' as never) }} style={{ marginTop: 8 }}>
          <Row style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.card }}>
            <Txt style={{ flex: 1 }}>{t('reorderTitle')}</Txt><RowChevron />
          </Row>
        </Tap>
      )}
    </View>
  )
}

export function CategoriesSheet() {
  useFullSheet()
  return <View><SheetHead title={t('categories')} /><CategoriesPanel inSheet /></View>
}

/* ------------------------------------------------------------ small pickers */

const VIEWS: { v: HomeView; k: TKey }[] = [{ v: 'day', k: 'viewDay' }, { v: '3d', k: 'view3' }, { v: 'week', k: 'viewWeek' }, { v: 'grid', k: 'viewGrid' }]
export const viewLabel = (v: HomeView) => t(VIEWS.find((x) => x.v === v)!.k)

export function ViewSheet() {
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  const view = store.data.settings.homeView
  return (
    <View>
      <SheetHead title={t('myHabits')} />
      {VIEWS.map(({ v, k }) => (
        <Tap key={v} onPress={() => { haptic('select'); store.setSettings({ homeView: v }); close() }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: 0.5, borderColor: c.line }}>
          <Txt w={view === v ? 700 : 500} size={16}>{t(k)}</Txt>
          {view === v && <Check size={18} color={c.accent} />}
        </Tap>
      ))}
    </View>
  )
}

export function GreetIconSheet({ auto }: { auto: React.ReactNode }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  const value = store.data.settings.greetIcon
  const pick = (v?: string) => { store.setSettings({ greetIcon: v }); close() }
  const cell = { borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 1.5 }
  return (
    <View>
      <SheetHead title={t('greetIconPick')} />
      <FillGrid min={48} style={{ marginTop: 6 }}>{(side) => <>
        <Pressable onPress={() => pick(undefined)} style={[cell, { width: side, height: side, backgroundColor: c.surface, borderColor: !value ? c.accent : 'transparent' }]}>{auto}</Pressable>
        {HABIT_SPRITES.map((n) => (
          <Pressable key={n} onPress={() => pick(n)} style={[cell, { width: side, height: side, backgroundColor: c.surface, borderColor: value === n ? c.accent : 'transparent' }]}>
            <Image source={SPRITES[n]} resizeMode="contain" style={{ width: side * 0.68, height: side * 0.68 }} />
          </Pressable>
        ))}
      </>}</FillGrid>
      <Hint>{t('greetIconHint')}</Hint>
    </View>
  )
}

/* ------------------------------------------------------- library sheets */

/** Add or edit a library item: what it is, how progress is measured, and its look. */
export function ItemSheet({ item, forHabit, preset }: { item?: LibItem; forHabit?: string; preset?: { kind?: ItemKind; status?: ItemStatus } }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  const cal = store.data.settings.calendar
  const editing = !!item
  const [title, setTitle] = useState(item?.title ?? '')
  const [url, setUrl] = useState(item?.url ?? '')
  const [kind, setKind] = useState<ItemKind>(item?.kind ?? preset?.kind ?? (typeIds().includes('book') ? 'book' : typeIds()[0]))
  const [kindTouched, setKindTouched] = useState(editing)
  const habitUnit = store.data.habits.find((h) => h.id === forHabit)?.unit
  const [total, setTotal] = useState(item?.total ? String(item.total) : '')
  const [unit, setUnit] = useState<ItemUnit>(() => (item ? (trackOf(item) === 'none' ? '' : item.unit ?? (item.parts?.length ? 'section' : 'page')) : habitUnit ?? unitOf(preset?.kind ?? (typeIds().includes('book') ? 'book' : typeIds()[0])) ?? ''))
  // Steps can be grouped (seasons of a series, modules of a course). Both counts are optional: what is left
  // empty is added later on the item page, so nothing is invented for the user.
  const [groupsPicked, setGroups] = useState<number | undefined>()
  const [per, setPer] = useState('')
  const [groupName, setGroupName] = useState(item?.groupName ?? '')
  const [status, setStatus] = useState<ItemStatus>(item?.status ?? preset?.status ?? (forHabit ? 'doing' : 'someday'))
  const [icon, setIcon] = useState<string | undefined>(item?.photo ? 'p:' + item.photo : item?.icon)
  const [categoryId, setCategoryId] = useState<string | undefined>(item?.categoryId)
  const [due, setDue] = useState<string | undefined>(item?.dueDate)
  const [ask, confirmSheet] = useConfirm()
  const [color, setColor] = useState(item?.color)
  const shown = look({ kind, icon, color, categoryId }, store.data.categories)
  const hasParts = !!item?.parts
  // A unit the user typed is kept when the type changes.
  const custom = !!unit && !UNITS.includes(unit)

  const applyKind = (k: ItemKind) => {
    setKind(k)
    // A unit typed here is kept; a type with its own unit brings it along.
    if (!hasParts && !habitUnit && (!custom || savedType(k)?.unit)) setUnit(unitOf(k) ?? '')
  }
  const guess = (v: string) => { const g = guessKind(v); if (g && !kindTouched && typeIds().includes(g)) applyKind(g) }
  const onTitle = (v: string) => { if (looksLikeUrl(v)) { setUrl(normUrl(v)); setTitle(''); guess(v) } else setTitle(v) }
  // The unit alone decides how progress is counted. An amount already being counted stays an amount.
  const track = hasParts ? 'steps' : !unit ? 'none' : isStepUnit(unit) && !item?.total && !habitUnit ? 'steps' : 'amount'
  const finalTitle = title.trim() || hostOf(url)
  const groups = groupsPicked ?? (kind === 'series' ? 1 : 0)
  const grouped = groups > 0 || !!item?.parts?.some((x) => x.children)
  const naming = { kind, groupName: groupName.trim() || undefined }

  const save = () => {
    if (!finalTitle) return
    const base: Partial<LibItem> & Pick<LibItem, 'title'> = {
      id: item?.id, kind, title: finalTitle, url: url.trim() ? normUrl(url) : undefined, icon, color, categoryId, status, dueDate: status === 'someday' ? due : undefined, photo: undefined,
    }
    let it: Partial<LibItem> & Pick<LibItem, 'title'>
    if (track === 'amount') it = { ...base, total: Number(total) > 0 ? Math.round(Number(total)) : undefined, unit: unit.trim(), parts: undefined }
    else if (track === 'steps') {
      if (hasParts) it = { ...base, total: undefined, unit, groupName: naming.groupName }
      else {
        const count = Math.max(0, Math.min(500, Math.round(Number(per)) || 0))
        const steps = () => Array.from({ length: count }, (_, e) => ({ id: uid(), title: stepTitle(unit, e + 1) }))
        const parts: Part[] = groups > 0
          ? Array.from({ length: groups }, (_, s) => ({ id: uid(), title: groupTitle(naming, s + 1), children: steps() }))
          : steps()
        it = { ...base, parts, total: undefined, unit, groupName: naming.groupName }
      }
    } else it = { ...base, total: undefined, parts: undefined, unit: undefined }
    const id = store.upsertItem(it)
    if (forHabit) store.toggleLink(id, 'habit', forHabit, true)
    close()
    if (!editing && !forHabit) setTimeout(() => router.push(`/item/${id}`), 200)
  }

  const tday = today()
  const week = toKey(addDays(tday, 7))
  const month = toKey(addDays(tday, 30))
  const later = status === 'someday'
  const customDue = later && !!due && due !== week && due !== month
  const pickWhen = (s: ItemStatus, d?: string) => { setStatus(s); setDue(d) }
  const trackText = !unit ? t('libTrackNone') : track === 'amount' && Number(total) > 0 ? `${num(Number(total))} ${unitLabel(unit)}` : unitLabel(unit)
  const whenText = status === 'doing' ? t('libWhenNow') : !due ? t('sSomeday') : due === week ? t('libDueWeek') : due === month ? t('libDueMonth') : shortDate(fromKey(due), cal)

  return (
    <View>
      <SheetHead title={editing ? t('libEdit') : t('libAdd')} />
      <NameField autoFocus={!editing} value={title} onChangeText={onTitle} placeholder={t('libTitlePh')} />

      <Group>
        <PickRow label={t('rowType')} value={kindLabel(kind)}>
          <Group>
            {typeIds().map((k) => <OptionRow key={k} label={kindLabel(k)} on={kind === k} onPress={() => { setKindTouched(true); applyKind(k) }} icon={<HabitIcon icon={spriteOf(k)} size={18} color={colorOf(k)} />} />)}
            <PickRow label={t('newType')} icon={<Plus size={18} color={c.accentInk} />}>
              <TypeForm onSaved={(k) => { setKindTouched(true); applyKind(k) }} />
            </PickRow>
          </Group>
        </PickRow>
        <PickRow label={t('libTrack')} value={trackText}>
          <View style={{ marginTop: 8 }}>
          {!hasParts && (
            <>
              <Group>
                <OptionRow stay label={t('libTrackNone')} on={!unit} onPress={() => setUnit('')} />
                {UNITS.map((u) => <OptionRow stay key={u} label={unitLabel(u)} on={unit === u} onPress={() => setUnit(u)} />)}
              </Group>
              <Field inSheet value={custom ? unit : ''} onChangeText={setUnit} placeholder={t('libUnitPh')} style={{ marginTop: 10 }} />
            </>
          )}
          {track === 'amount' && (
            <View>
              <Label>{t('libTotal')}</Label>
              <Field inSheet keyboardType="number-pad" value={total} onChangeText={setTotal} placeholder="320" />
              <Hint>{t('libUnitHint')}</Hint>
            </View>
          )}
          {track === 'steps' && (
            <View style={{ gap: 10, marginTop: 10 }}>
              {hasParts
                ? <Hint>{t('libStepsOnPage')}</Hint>
                : (
                  <>
                    <Row style={{ justifyContent: 'space-between' }}><Txt>{t(kind === 'series' ? 'libSeasons' : 'libGroups')}</Txt><Stepper value={groups} min={0} max={30} onChange={setGroups} /></Row>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Txt style={{ flex: 1 }}>{groups > 0 ? t(kind === 'series' ? 'libEps' : 'libPerGroup') : t(kind === 'series' ? 'libEpsTotal' : 'libStepsCount')}</Txt>
                      <Field inSheet keyboardType="number-pad" value={per} onChangeText={(v) => setPer(v.replace(/\D/g, '').slice(0, 3))} placeholder="—" style={{ width: 84, textAlign: 'center', paddingVertical: 8 }} />
                    </Row>
                    <Hint>{t('libCountLater')}</Hint>
                  </>
                )}
              {grouped && (
                <View>
                  <Label>{t('libGroupName')}</Label>
                  <Field inSheet value={groupName} onChangeText={setGroupName} placeholder={groupWord({ kind, groupName: undefined })} />
                </View>
              )}
            </View>
          )}
          </View>
        </PickRow>
        {(!editing || item?.status === 'someday') && (
          <PickRow label={t('libWhen')} value={whenText}>
            <Group>
              <OptionRow label={t('libWhenNow')} on={status === 'doing'} onPress={() => pickWhen('doing')} />
              <OptionRow label={t('sSomeday')} on={later && !due} onPress={() => pickWhen('someday')} />
              <OptionRow label={t('libDueWeek')} on={later && due === week} onPress={() => pickWhen('someday', week)} />
              <OptionRow label={t('libDueMonth')} on={later && due === month} onPress={() => pickWhen('someday', month)} />
            </Group>
            <PickDate value={(customDue && due) || toKey(tday)} cal={cal} minDate={toKey(tday)} onChange={(k) => pickWhen('someday', k)} />
          </PickRow>
        )}
      </Group>

      <Group>
        <PickRow label={t('rowLink')} value={url.trim() ? hostOf(url) : t('rowNone')}>
          <Field inSheet autoFocus value={url} onChangeText={(v) => { setUrl(v); guess(v) }} placeholder={t('libLinkPh')} keyboardType="url" autoCapitalize="none" style={{ marginTop: 10, textAlign: 'left' }} />
        </PickRow>
        <PickRow label={t('look')} end={<ItemTile item={{ kind, icon, color, categoryId }} cats={store.data.categories} size={30} />}>
          <IconPicker value={shown.icon} onChange={(i) => i && setIcon(i)} color={shown.color} />
          <ColorRow value={shown.color} onChange={setColor} />
        </PickRow>
        <CategoryRow value={categoryId} onChange={setCategoryId} />
      </Group>

      <Btn style={{ marginTop: 20 }} label={editing ? t('saveChanges') : t('libSave')} disabled={!finalTitle} onPress={save} />
      {editing && <Btn kind="ghostDanger" label={t('swipeDelete')} onPress={() => ask({ title: item!.title, message: t('swipeWarn'), onConfirm: () => { close(); router.back(); store.deleteItem(item!.id) } })} />}
      {confirmSheet}
    </View>
  )
}

const QUICK: Record<string, number[]> = { page: [5, 10, 20, 50], minute: [10, 15, 30, 60], section: [1, 2, 3], episode: [1, 2, 3] }

/** Logging progress: an amount or a position, or ticking the next steps. Finishing shows a trophy. */
export function LogSheet({ itemId }: { itemId: string }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  const item = store.data.items.find((x) => x.id === itemId)
  const [mode, setMode] = useState<'add' | 'set'>('add')
  const [val, setVal] = useState('')
  const [note, setNote] = useState('')
  const [finished, setFinished] = useState(false)
  if (!item) return null
  const p = progressOf(item, store.data.progress)
  const lk = look(item, store.data.categories)
  const unit = item.unit ?? 'page'
  const n = Number(val) || 0
  const stepped = !!item.parts
  const steps = (item.parts ?? []).flatMap((x) => (x.children ? x.children.map((k) => ({ ...k, group: x.title })) : [{ ...x, group: '' }]))
  const remaining = item.total !== undefined ? Math.max(0, item.total - p.done) : undefined
  const after = mode === 'add' ? p.done + n : n
  const afterPct = item.total ? Math.min(1, after / item.total) : null

  if (finished) {
    return (
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 10 }}>
        <Trophy size={34} color="#c9a24a" />
        <ItemTile item={item} cats={store.data.categories} size={84} />
        <Txt w={700} size={22}>{t('libCongrats')}</Txt>
        <Txt color={c.muted}>{item.title}</Txt>
        <Btn style={{ alignSelf: 'stretch', marginTop: 10 }} label={t('libNice')} onPress={close} />
      </View>
    )
  }
  const save = () => {
    if (mode === 'add' ? n <= 0 : val === '') return
    store.logProgress(item.id, mode, n, { note })
    haptic('done')
    if (item.total && after >= item.total) setFinished(true)
    else close()
  }
  const tick = (id: string) => {
    const parts = togglePart(item.parts!, id)
    store.setParts(item.id, parts)
    haptic('tap')
    if (leaves(parts).every((x) => x.done)) setFinished(true)
  }
  return (
    <View>
      <SheetHead title={item.title} end={<ItemTile item={item} cats={store.data.categories} size={38} />} />
      <View style={{ marginTop: 8 }}>
        <Txt color={c.muted}>{amountText(item, p) || t('libLog')}</Txt>
        {p.pct !== null && <Bar pct={stepped ? p.pct : afterPct ?? p.pct} color={lk.color} thick />}
      </View>
      {stepped ? (
        <>
          <Label>{t('libParts')}</Label>
          {steps.map((x) => (
            <Tap key={x.id} onPress={() => tick(x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 }}>
              <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: x.done ? lk.color : c.surface2 }}>
                {x.done && <Check size={14} strokeWidth={3} color="#fff" />}
              </View>
              <Txt style={{ flex: 1, opacity: x.done ? 0.55 : 1 }}>{x.title}</Txt>
              {!!x.group && <Txt size={12} color={c.muted}>{x.group}</Txt>}
            </Tap>
          ))}
          <Btn style={{ marginTop: 14 }} label={t('libDoneBtn')} onPress={close} />
        </>
      ) : (
        <>
          <View style={{ marginTop: 12 }}>
            <Seg value={mode} onChange={(m) => { setMode(m); setVal(m === 'set' ? String(p.done) : '') }} options={[{ v: 'add', label: t('libLogAdd') }, { v: 'set', label: t('libLogSet') }]} />
          </View>
          <AmountInput value={val} onChange={setVal} unit={unit}
            quick={mode === 'add' && remaining ? <Chip label={t('libToEnd', { n: remaining })} onPress={() => setVal(String(remaining))} /> : null} />
          {mode === 'add' && n > 0 && item.total ? <Hint>{t('libAfter', { a: Math.min(after, item.total), b: item.total })}</Hint> : null}
          <Field inSheet value={note} onChangeText={setNote} placeholder={t('libNoteOpt')} style={{ marginTop: 10 }} />
          <Btn style={{ marginTop: 16 }} label={t('libSave')} disabled={mode === 'add' ? n <= 0 : val === ''} onPress={save} />
        </>
      )}
    </View>
  )
}

/** Pick which existing habits and tasks go with an item. */
export function LinkPicker({ itemId }: { itemId: string }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const { c } = useTheme()
  const item = store.data.items.find((x) => x.id === itemId)
  const [tab, setTab] = useState<'habits' | 'tasks'>('habits')
  if (!item) return null
  const tasks = store.data.reminders.filter((r) => !(r.repeat === 'none' && r.done) || item.taskIds?.includes(r.id))
  const row = (key: string, on: boolean, lead: React.ReactNode, title: string, onPress: () => void) => (
    <Tap key={key} onPress={() => { haptic('select'); onPress() }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
      {lead}
      <Txt style={{ flex: 1 }} numberOfLines={1}>{title}</Txt>
      <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : c.surface2 }}>
        {on && <Check size={14} strokeWidth={3} color={c.onAccent} />}
      </View>
    </Tap>
  )
  return (
    <View>
      <SheetHead title={t('libLinkPick')} />
      <View style={{ marginVertical: 10 }}>
        <Seg value={tab} onChange={setTab} options={[{ v: 'habits', label: `${t('habitsH')} ${num(item.habitIds?.length ?? 0)}` }, { v: 'tasks', label: `${t('remTab')} ${num(item.taskIds?.length ?? 0)}` }]} />
      </View>
      {tab === 'habits' && store.data.habits.map((h) => row(h.id, !!item.habitIds?.includes(h.id), <Badge habit={h} size={36} />, h.name, () => store.toggleLink(item.id, 'habit', h.id)))}
      {tab === 'tasks' && tasks.map((r) => row(r.id, !!item.taskIds?.includes(r.id),
        <Tile color={c.accent} size={36} icon={r.icon ? <HabitIcon icon={r.icon} size={17} /> : <ListTodo size={17} color={c.accentInk} />} />, r.title, () => store.toggleLink(item.id, 'task', r.id)))}
      {tab === 'tasks' && !tasks.length && <Hint>{t('remEmpty')}</Hint>}
      <Btn style={{ marginTop: 16 }} label={t('libDoneBtn')} onPress={close} />
    </View>
  )
}

export type { Category }

/** Picks which list items go with a habit; a new one is the last row. */
export function HabitItemsSheet({ habitId }: { habitId: string }) {
  useFullSheet()
  const store = useStore()
  const { data } = store
  const { c } = useTheme()
  const habit = data.habits.find((h) => h.id === habitId)
  const list = data.items.filter((i) => i.status !== 'done' || i.habitIds?.includes(habitId))
  const toggle = (i: LibItem) => {
    const on = !i.habitIds?.includes(habitId)
    store.toggleLink(i.id, 'habit', habitId, on)
    // Putting a habit on something saved for later means it has started.
    if (on && i.status === 'someday') store.upsertItem({ id: i.id, title: i.title, status: 'doing', dueDate: undefined })
  }
  return (
    <View>
      <SheetHead title={t('addContent')} />
      <Group>
        {list.map((i) => <OptionRow key={i.id} stay label={i.title} sub={progressLabel(i, data.progress)} on={!!i.habitIds?.includes(habitId)} onPress={() => toggle(i)} icon={<ItemTile item={i} cats={data.categories} size={30} />} />)}
        <PickRow label={t('libAdd')} icon={<Plus size={18} color={c.accentInk} />}>
          <ItemSheet forHabit={habitId} />
        </PickRow>
      </Group>
      {!!habit?.unit && <Hint>{t('sameUnitHint', { u: unitLabel(habit.unit) })}</Hint>}
    </View>
  )
}

/* ------------------------------------------------------------ time of day */

const DURATIONS = [15, 30, 45, 60, 90, 120]

/** Start, end and duration of something that happens at a time of day; changing one keeps the others consistent. */
export function TimeFields({ start, duration, onChange }: { start: string; duration: number; onChange: (start: string, duration: number) => void }) {
  const { c } = useTheme()
  return (
    <View style={{ marginTop: 10, gap: 12 }}>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        <Txt color={c.muted}>{t('timeStart')}</Txt>
        <TimeChip value={start} onChange={(v) => onChange(v, duration)} />
        <Txt color={c.muted}>{t('timeEnd')}</Txt>
        <TimeChip value={endOf(start, duration)} onChange={(v) => onChange(start, spanOf(start, v))} />
      </Row>
      <Chips scroll>
        <Chip label={t('timeNoDuration')} on={!duration} onPress={() => onChange(start, 0)} />
        {DURATIONS.map((m) => <Chip key={m} label={durationText(m)} on={duration === m} onPress={() => onChange(start, m)} />)}
        {!!duration && !DURATIONS.includes(duration) && <Chip on label={durationText(duration)} />}
      </Chips>
    </View>
  )
}

/* ----------------------------------------------------------- content types */

/** Name, icon and unit of a content type; editing a built-in one only stores what changed. */
export function TypeForm({ id, onSaved }: { id?: ItemKind; onSaved?: (id: ItemKind) => void }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const types = store.data.settings.types ?? []
  const [name, setName] = useState(id ? kindLabel(id) : '')
  // A new type starts as just a colour, like a category.
  const [icon, setIcon] = useState(id ? spriteOf(id) : '')
  const [color, setColor] = useState(id ? colorOf(id) : COLORS[types.length % COLORS.length])
  const [unit, setUnit] = useState<ItemUnit>(id ? unitOf(id) ?? '' : '')
  const builtIn = !!id && KINDS.includes(id)
  const [ask, confirmSheet] = useConfirm()
  // Its items stay in the list, under "Other".
  const remove = () => {
    store.data.items.filter((x) => x.kind === id).forEach((x) => store.upsertItem({ id: x.id, title: x.title, kind: 'custom' }))
    store.setSettings({ types: types.filter((x) => x.id !== id), removedTypes: builtIn ? [...(store.data.settings.removedTypes ?? []), id!] : store.data.settings.removedTypes })
    close()
  }
  const save = () => {
    if (!name.trim()) return
    const key = id ?? uid()
    const old = types.find((x) => x.id === key)
    const next = {
      id: key,
      // An untouched built-in name keeps following the app's language.
      name: builtIn && !old?.name && name.trim() === kindLabel(key) ? undefined : name.trim(),
      icon,
      color,
      unit: builtIn && old?.unit === undefined && unit === (unitOf(key) ?? '') ? undefined : unit.trim(),
    }
    store.setSettings({ types: old ? types.map((x) => (x.id === key ? next : x)) : [...types, next] })
    haptic('done')
    onSaved?.(key)
    close()
  }
  return (
    <View>
      <NameField autoFocus={!id} value={name} onChangeText={setName} placeholder={t('typeName')} />
      <Group>
        <PickRow label={t('color')} end={<View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: color }} />}>
          <Row gap={9} style={{ flexWrap: 'wrap', paddingVertical: 8 }}>
            {COLORS.map((x) => (
              <Pressable key={x} onPress={() => setColor(x)} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: x, alignItems: 'center', justifyContent: 'center' }}>
                {color === x && <Check size={14} color="#fff" strokeWidth={3} />}
              </Pressable>
            ))}
          </Row>
        </PickRow>
        <PickRow label={t('icon')} end={<HabitIcon icon={icon} size={22} color={color} />}>
          <IconPicker value={icon || undefined} onChange={(i) => setIcon(i ?? '')} color={color} allowNone />
        </PickRow>
        <PickRow label={t('libUnit')} value={unitLabel(unit) || t('noUnit')}>
          <Group>
            <OptionRow label={t('noUnit')} on={!unit} onPress={() => setUnit('')} />
            {UNITS.map((u) => <OptionRow key={u} label={unitLabel(u)} on={unit === u} onPress={() => setUnit(u)} />)}
          </Group>
          <Field inSheet value={UNITS.includes(unit) ? '' : unit} onChangeText={setUnit} placeholder={t('libUnitPh')} style={{ marginTop: 10 }} />
        </PickRow>
      </Group>
      <Btn style={{ marginTop: 20 }} label={t('libSave')} disabled={!name.trim()} onPress={save} />
      {!!id && id !== 'custom' && <Btn kind="ghostDanger" label={t('swipeDelete')} onPress={() => ask({ title: name, message: t('typeDeleteNote'), onConfirm: remove })} />}
      {confirmSheet}
    </View>
  )
}

/** Every content type, each opening its form, with a new one and reordering at the end. */
export function TypesList({ onReorder }: { onReorder: () => void }) {
  const store = useStore()
  const removedAny = !!store.data.settings.removedTypes?.length
  const { c } = useTheme()
  return (
    <>
      <Group>
        {typeIds().map((k) => (
          <PickRow key={k} icon={<HabitIcon icon={spriteOf(k)} size={20} color={colorOf(k)} />} label={kindLabel(k)} value={unitLabel(unitOf(k)) || t('noUnit')}>
            <TypeForm id={k} />
          </PickRow>
        ))}
      </Group>
      <Group>
        <PickRow label={t('newType')} icon={<Plus size={18} color={c.accentInk} />}><TypeForm /></PickRow>
        <Tap onPress={onReorder}>
          <Row style={{ minHeight: 48, paddingHorizontal: 14 }}><Txt style={{ flex: 1 }}>{t('reorderTitle')}</Txt><RowChevron /></Row>
        </Tap>
        {removedAny && (
          <Tap onPress={() => store.setSettings({ removedTypes: undefined })}>
            <Row style={{ minHeight: 48, paddingHorizontal: 14 }}><Txt style={{ flex: 1 }}>{t('typesRestore')}</Txt></Row>
          </Tap>
        )}
      </Group>
    </>
  )
}

export function TypesSheet() {
  useFullSheet()
  const close = useCloseSheet()
  return <View><SheetHead title={t('myTypes')} /><TypesList onReorder={() => { close(); router.push('/reorder?of=types' as never) }} /></View>
}

export function TypeSheet() {
  useFullSheet()
  return <View><SheetHead title={t('newType')} /><TypeForm /></View>
}

/** The one way to enter an amount: round minus and plus either side of a large number, unit under it, quick adds below. */
function AmountInput({ value, onChange, unit, quick }: { value: string; onChange: (v: string) => void; unit: string; quick?: ReactNode }) {
  const { c } = useTheme()
  const n = Math.round(Number(value)) || 0
  const round = (Icon: typeof Plus, off: boolean, to: number) => (
    <Tap disabled={off} onPress={() => { haptic('select'); onChange(String(to)) }} style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.accentSoft, opacity: off ? 0.4 : 1, marginBottom: 22 }}>
      <Icon size={22} color={c.accentInk} />
    </Tap>
  )
  return (
    <View>
      <Row gap={16} style={{ marginTop: 14 }}>
        {round(Minus, n <= 0, Math.max(0, n - 1))}
        <View style={{ flex: 1, gap: 4 }}>
          <Field inSheet keyboardType="number-pad" value={value} onChangeText={onChange} placeholder={num(0)} style={{ textAlign: 'center', fontSize: 34, paddingVertical: 8, borderWidth: 0 }} />
          <Txt size={12.5} color={c.muted} style={{ textAlign: 'center' }}>{unitLabel(unit)}</Txt>
        </View>
        {round(Plus, false, n + 1)}
      </Row>
      <View style={{ marginTop: 12, alignItems: 'center' }}>
        <Chips>
          {(QUICK[unit] ?? [1, 5, 10]).map((q) => <Chip key={q} label={`+${num(q)}`} onPress={() => onChange(String(n + q))} />)}
          {quick}
        </Chips>
      </View>
    </View>
  )
}

/* ------------------------------------------------------- measurable habit */

/** "How much today?": adds to a measurable habit and, if picked, moves one of its books along. */
export function HabitLogSheet({ habitId, date }: { habitId: string; date: string }) {
  useFullSheet()
  const store = useStore()
  const { c } = useTheme()
  const close = useCloseSheet()
  const { data } = store
  const habit = data.habits.find((h) => h.id === habitId)
  // Only things measured in the same unit can advance with the habit; linked ones come first.
  const isLinked = (i: LibItem) => !!i.habitIds?.includes(habitId)
  const [apart, setApart] = useState<string | null>(null)
  // Everything linked to the habit is listed, whatever its type; unlinked ones only when they share the unit.
  const advances = (i: LibItem) => !i.parts && (i.unit ? i.unit === habit?.unit : isLinked(i) || unitOf(i.kind) === habit?.unit)
  const content = data.items.filter((i) => i.status !== 'done' && (isLinked(i) || advances(i))).sort((a, b) => Number(isLinked(b)) - Number(isLinked(a)))
  const linked = content.filter((i) => isLinked(i) && advances(i))
  const last = [...data.progress].sort((a, b) => b.at - a.at).find((l) => linked.some((i) => i.id === l.itemId))
  const [itemId, setItemId] = useState<string | undefined>(last?.itemId ?? linked[0]?.id ?? content.find(advances)?.id)
  const [val, setVal] = useState('')
  if (!habit) return null
  const unit = habit.unit ?? ''
  const have = data.checkIns[habitId]?.[date] ?? 0
  const n = Math.round(Number(val)) || 0
  const target = content.find((i) => i.id === itemId)
  const save = () => {
    if (n <= 0) return
    store.addCount(habitId, date, n)
    if (itemId) {
      // Something saved without a unit takes the habit's once it is counted.
      if (target && !target.unit) store.upsertItem({ id: target.id, title: target.title, unit })
      store.logProgress(itemId, 'add', n, { date })
      store.toggleLink(itemId, 'habit', habitId, true)
    }
    haptic('done')
    close()
  }
  return (
    <View>
      <SheetHead title={habit.name} end={<Badge habit={habit} size={36} />} />
      <Hint style={{ textAlign: 'center' }}>{t('amountOf', { a: have, b: habit.schedule.timesPerDay, u: unitLabel(unit) })}</Hint>
      {content.length > 0 && (
        <>
          <Label>{t('whichContent')}</Label>
          <Group style={{ marginTop: 0 }}>
            {content.map((i) => {
              const p = progressOf(i, data.progress)
              const on = itemId === i.id
              const next = on && n > 0 ? p.done + n : p.done
              return (
                <Tap key={i.id} onPress={() => { haptic('select'); if (advances(i)) setItemId(i.id); else setApart(i.id) }} style={{ backgroundColor: on ? c.accentSoft : 'transparent' }}>
                  <Row gap={10} style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
                    <ItemTile item={i} cats={data.categories} size={36} />
                    <View style={{ flex: 1 }}>
                      <Txt w={on ? 700 : 400} numberOfLines={1}>{i.title}</Txt>
                      <Txt size={12} color={on ? c.accentInk : c.muted}>{next !== p.done ? `${num(p.done)} ${isRtl() ? '←' : '→'} ` : ''}{amountText(i, { ...p, done: next }) || `${num(0)} ${unitLabel(i.unit ?? unit)}`}{advances(i) ? '' : ` · ${t('logApart')}`}</Txt>
                      {!!p.total && <Bar pct={Math.min(1, next / p.total)} color={look(i, data.categories).color} />}
                    </View>
                    <View style={{ width: 20 }}>{on ? <Check size={20} color={c.accentInk} strokeWidth={2.6} /> : !advances(i) && <RowChevron />}</View>
                  </Row>
                </Tap>
              )
            })}
            <OptionRow stay label={t('noContent')} on={!itemId} onPress={() => setItemId(undefined)} />
          </Group>
        </>
      )}
      <AmountInput value={val} onChange={setVal} unit={unit} />
      {apart && <Sheet onGone={() => setApart(null)}><LogSheet itemId={apart} /></Sheet>}
      <Btn style={{ marginTop: 16 }} label={target ? t('saveTo', { name: target.title }) : t('libSave')} disabled={n <= 0} onPress={save} />
      {have > 0 && <Btn kind="ghostDanger" label={t('clearDay')} onPress={() => { store.addCount(habitId, date, -have); close() }} />}
    </View>
  )
}

/** Adds several steps to a group, or, with `groups`, several groups (seasons) to an item, numbered after the existing ones. */
export function AddPartsSheet({ itemId, groupId, groups }: { itemId: string; groupId?: string; groups?: boolean }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const item = store.data.items.find((x) => x.id === itemId)
  const [n, setN] = useState('1')
  if (!item) return null
  const count = Math.max(0, Math.min(200, Math.round(Number(n)) || 0))
  const make = (have: number, group: boolean): Part[] => Array.from({ length: count }, (_, i) => (
    group ? { id: uid(), title: groupTitle(item, have + i + 1), children: [] } : { id: uid(), title: stepTitle(item.unit, have + i + 1) }
  ))
  const save = () => {
    if (!count) return
    const list = item.parts ?? []
    store.setParts(itemId, groupId
      ? list.map((x) => (x.id === groupId ? { ...x, children: [...(x.children ?? []), ...make(x.children?.length ?? 0, false)] } : x))
      : [...list, ...make(list.length, !!groups)])
    haptic('done')
    close()
  }
  return (
    <View>
      <SheetHead title={groups ? t('libAddGroup', { what: groupWord(item) }) : t('libAddSteps')} />
      <Label>{t('libHowMany')}</Label>
      <Field inSheet autoFocus keyboardType="number-pad" value={n} onChangeText={(v) => setN(v.replace(/\D/g, '').slice(0, 3))} onSubmitEditing={save} />
      <Btn style={{ marginTop: 16 }} label={t('add')} disabled={!count} onPress={save} />
    </View>
  )
}

const latinDigits = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '')

/** Jump the calendar to a year and month by typing the year and tapping the month, or to an exact day. */
export function CalendarJumpSheet({ date, cal, onGo }: { date: string; cal: CalendarMode; onGo: (key: string, select: boolean) => void }) {
  useFullSheet()
  const close = useCloseSheet()
  const { c } = useTheme()
  const now = yearMonth(today(), cal)
  const shown = yearMonth(fromKey(date), cal)
  const [yText, setYText] = useState(String(shown.y))
  const typed = Number(latinDigits(yText))
  // A half-typed year keeps the last good one so the grid below never jumps around.
  const y = typed >= now.y - 50 && typed <= now.y + 50 ? typed : shown.y
  const step = (n: number) => setYText(String(Math.min(now.y + 50, Math.max(now.y - 50, y + n))))
  const go = (key: string, select: boolean) => { onGo(key, select); close() }
  return (
    <View>
      <SheetHead title={t('calJump')} />
      <Label>{t('calYear')}</Label>
      <Row gap={10}>
        <Tap accessibilityLabel="-" onPress={() => { haptic('select'); step(-1) }} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, overflow: 'hidden' }}><Minus size={18} color={c.ink2} /></Tap>
        <Field inSheet keyboardType="number-pad" value={num(yText)} onChangeText={(v) => setYText(latinDigits(v).slice(0, 4))} style={{ flex: 1, textAlign: 'center', fontSize: 18 }} />
        <Tap accessibilityLabel="+" onPress={() => { haptic('select'); step(1) }} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, overflow: 'hidden' }}><Plus size={18} color={c.ink2} /></Tap>
      </Row>
      <Row gap={8} style={{ flexWrap: 'wrap', marginTop: 14 }}>
        {monthNames(cal).map((name, i) => {
          const on = y === shown.y && i + 1 === shown.m
          const current = y === now.y && i + 1 === now.m
          return (
            <Tap key={name} onPress={() => { haptic('select'); go(toKey(monthStart(y, i + 1, cal)), false) }}
              style={{ width: '31%', flexGrow: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: on ? c.accent : c.card, borderWidth: current && !on ? 1.5 : 0, borderColor: c.accent, overflow: 'hidden' }}>
              <Txt w={on ? 700 : 500} color={on ? c.onAccent : c.ink} style={{ textAlign: 'center' }}>{name}</Txt>
            </Tap>
          )
        })}
      </Row>
      <Label>{t('calPickDay')}</Label>
      <DatePicker key={`${y}-${shown.m}`} value={date} showMonth={toKey(monthStart(y, shown.m, cal))} cal={cal} onChange={(k) => go(k, true)} />
    </View>
  )
}

/** What was learned from one step of a course; skipping is just closing the sheet. */
export function PartNoteSheet({ itemId, partId }: { itemId: string; partId: string }) {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const item = store.data.items.find((x) => x.id === itemId)
  const find = (list: Part[]): Part | undefined => list.reduce<Part | undefined>((hit, p) => hit ?? (p.id === partId ? p : find(p.children ?? [])), undefined)
  const part = find(item?.parts ?? [])
  const [text, setText] = useState(part?.note ?? '')
  if (!item || !part) return null
  const save = () => {
    const walk = (list: Part[]): Part[] => list.map((p) => (p.id === partId ? { ...p, note: text.trim() || undefined } : p.children ? { ...p, children: walk(p.children) } : p))
    store.setParts(itemId, walk(item.parts!))
    close()
  }
  return (
    <View>
      <SheetHead title={part.title} />
      <Label>{t('learned')}</Label>
      <Field inSheet autoFocus multiline value={text} onChangeText={setText} placeholder={t('learnedPh')} />
      <Btn style={{ marginTop: 14 }} label={t('libSave')} onPress={save} />
    </View>
  )
}

/* ----------------------------------------------------------- edit profile */

/** The default wash, the built-in covers, or the user's own photo. */
export function CoverPicker({ value, onChange, none }: { value?: string; onChange: (cover: string | undefined) => void; none?: boolean }) {
  useFullSheet()
  const close = useCloseSheet()
  const { c } = useTheme()
  const pick = (v: string | undefined) => { haptic('select'); onChange(v); close() }
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 12 }}>
        {[undefined, ...Object.keys(COVERS).map((n) => 'c:' + n)].map((v) => (
          <Pressable key={v ?? 'default'} accessibilityLabel={v ?? t('coverDefault')} onPress={() => pick(v)}
            style={{ width: '48.5%', aspectRatio: 2, borderRadius: 14, overflow: 'hidden', borderWidth: 2.5, borderColor: value === v ? c.accent : 'transparent' }}>
            {none && !v ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}><Txt color={c.muted}>{t('rowNone')}</Txt></View> : <CoverImage value={v} />}
          </Pressable>
        ))}
      </View>
      <Btn kind="soft" style={{ marginTop: 14 }} label={t('choosePhoto')} onPress={() => void pickPhoto([2, 1]).then((u) => u && pick(u))} />
    </View>
  )
}

export function ProfileSheet() {
  useFullSheet()
  const store = useStore()
  const close = useCloseSheet()
  const profile = store.data.settings.profile ?? {}
  const [name, setName] = useState(profile.name ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [avatar, setAvatar] = useState(profile.avatar)
  const [cover, setCover] = useState(profile.cover)
  const { c } = useTheme()
  return (
    <View>
      <SheetHead title={t('editProfile')} />
      <NameField value={name} onChangeText={setName} placeholder={t('profileName')} />
      <NameField value={bio} onChangeText={setBio} placeholder={t('profileBio')} />
      <Group>
        <PickRow label={t('avatar')} end={<Avatar value={avatar} size={32} />}>
          <IconPicker avatars value={avatar ?? DEFAULT_AVATAR} onChange={(i) => i && setAvatar(i)} />
        </PickRow>
        <PickRow label={t('cover')} end={<View style={{ width: 64, height: 32, borderRadius: 8, overflow: 'hidden' }}><CoverImage value={cover} /></View>}>
          <CoverPicker value={cover} onChange={setCover} />
        </PickRow>
      </Group>
      <Btn style={{ marginTop: 20 }} label={t('saveChanges')} onPress={() => { store.setSettings({ profile: { name: name.trim() || undefined, bio: bio.trim() || undefined, avatar, cover } }); close() }} />
    </View>
  )
}
