# Design system

Follow Apple's Human Interface Guidelines, on Android too. No Material ripples, switches, floating menus
or dashed placeholders.

## Colour

Defined in `src/ui/theme.tsx`; never hard-code a colour a token covers.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#f2f2f7` | `#0e100e` | Page and sheet background |
| `card` | `#ffffff` | `#232824` | Cards, rows, chips, the tab bar |
| `surface` | `#efeff4` | `#30362f` | A fill inside a card |
| `surface2` | `#e5e5ea` | `#3d453d` | Segmented control, stepper, quiet buttons |
| `ink`, `ink2`, `muted`, `faint` | | | Text, from strongest to weakest |
| `accent` | `#6f8f64` | `#a6c796` | Sage accent; `accentInk` for accent text, `accentSoft` for tints |
| `danger`, `warm` | | | Destructive actions; overdue and weekend highlights |

**Layering.** Light theme is grey page, white things on it, on screens and in sheets alike. Sheets are
wrapped in `SheetTheme`, which turns `surface` white there. In dark mode each layer is lighter than the
one below. Habit, category and item colours come from the muted palette `COLORS` in `sheets.tsx`.

## Type

- English uses the system font; Persian uses Vazirmatn. Always use `Txt`, never a bare `Text`.
- Weights stop at 700.
- Large screen title 30, section title 18, body 15, secondary 12.5, tab label 10.
- Text that does not fit fades out (`FadeText`); no ellipsis in list rows.
- No emoji in the interface. Emoji appear only when the user picks one as a habit or task icon.

## Shape and spacing

- Screen side padding 16, sheet side padding 18.
- List cards: radius 16, hairline border, 8 apart. Grouped rows: radius 12, at least 48 high.
- Tab screens start `insets.top + 28` from the top.

## Components (`src/ui/`)

| Component | Use |
|---|---|
| `Tap` | Every pressable; dims on press |
| `Toggle` | Switches |
| `Btn` | Primary, soft and destructive buttons |
| `Chip`, `Chips` | Short choices and suggestions; unselected chips are white with a hairline |
| `Seg` | Two to four exclusive options |
| `Stepper` | Small counts |
| `Field` | Text input; pass `inSheet` inside a sheet |
| `Group`, `PickRow`, `OptionRow`, `NameField` | Grouped lists and forms (`rows.tsx`) |
| `Sheet`, `SheetHead`, `useOpenSheet` | Bottom sheets |
| `Page` | A pushed page with a back button |
| `SwipeRow` | Swipe a list card to Edit or Delete |
| `TaskRow` | A task in any list |
| `DatePicker`, `TimeChip` | Dates in the chosen calendar; the system time picker |
| `IconPicker`, `CategoryPicker` | Icons and categories |

## Patterns

- **Forms:** the name field first, then grouped rows that show the current value. Tapping a row opens its
  choices in a sheet on top. A single choice closes the sheet when picked. Do not hide fields behind
  "more options".
- **Every form is the same form:** a new or edit sheet never invents its own layout (no loose chip rows or
  inline icon grids on the form itself). Name field, `Group` of `PickRow`s, one primary button, and a
  destructive button only when editing. This includes small forms such as the type editor.
- **Me and settings:** the last tab is the personal page (cover, avatar, wall, Later, record). Settings
  open from its gear; each settings group is its own page.
- **My list:** there is no separate list page; items and parked habits live on Me. Finished items are in the
  record tab.
- **Where colour goes** (after Apple's guidance to use tint sparingly): the main action, selection and progress.
  Navigation (back, toolbar icons), action sheet and menu choices, Cancel and explanatory text are ink or muted
  (only destructive is red), and settings row icons sit on a neutral grey.
- **Monochrome** is one of the main colours, so never assume the accent is a hue or that white reads on it: draw on
  `c.accent` with `c.onAccent`.
- **Main colour:** the user picks it (`ACCENTS`). Always use `c.accent`, `c.accentInk`, `c.accentSoft` and
  `c.onAccent`; never write the sage hex values in a screen.
- **Amounts:** entered only with `AmountInput` (round minus and plus either side of a large number).
- **Destructive actions:** confirm with `useConfirm` (an action sheet), never `Alert.alert`.
- **Long press:** any card or tile without swipe offers Edit, Reorder and Delete through `useMenu`. Reorder
  is real dragging (the `reorder` screen), never "move up / down" steps.
- **Pictures:** every Look picker (habit, task, item, type, avatar) offers pixel art, line icons, emoji and
  the user's own photo (`p:` icons).
- **Shortcut bars** (Today's categories, the profile's types): one horizontal row of chips, "All" first and a gear
  that manages and reorders them last. Every type, built-in ones too, can be deleted (not "Other", which keeps
  their items).
- **Adding** happens where the empty room is: an empty state with sample tiles and a plus, or a dashed plus tile
  at the end of a grid. No separate "add to my list" button; the tab bar plus does that.
- **Sheet height:** editors and pickers are full height (`useFullSheet`); short choices, menus and confirms
  stay compact.
- **Journal:** the profile lists every entry with search and a date picker; an entry can have a cover and an
  icon, and selected text can be bold, italic, mono or a link (`lib/richtext`). One-line previews use `plain`.
- **Writing pages** scroll as one: cover, icon and mood move up with the text; only the back bar and the
  writing tools stay put. Never a fixed block above a text editor.
- **Alignment:** text and inputs start at the start edge through `startAlign()` (the journal editor included), so
  Persian sits on the right and English on the left.
- **Calendar:** the month title opens a jump sheet: type a year, tap a month, or pick an exact day.
- **Steps and groups:** an item counted in steps (episodes, sections) never gets invented numbers. Seasons and
  episodes per season are optional when creating; the item page adds seasons and episodes (one or several at a
  time). The group word (Season, Module…) is the item's `groupName`. Labels use the item's unit (episodes), not "steps".
- **Today view** starts as the grid and then stays as the user last left it.
- **Swiping between pages:** always `Swipe` (`src/ui/Swipe.tsx`). The page follows the finger and the next one
  slides in beside it, like the emoji keyboard; never a gesture that only switches after release. Applies to
  page tabs, icon groups, months and days.
- **Items in a list:** every row or tile names the item's type and shows its progress with the unit
  (`progressLabel`, `TypeTag`), even before anything is logged. An item with no unit offers to set one up where
  the log button would be.
- **Reports:** progress over time uses `ProgressCard` (week, month, year), not a year-only chart.
- **Profile header:** the avatar straddles the cover edge, half on it and half below. The default cover fades
  only in its bottom quarter, so its visible edge sits where a photo cover ends; judge the position with both.
- **Avatar:** icons are shown large with no circle or backing, wherever the avatar appears; only photos are
  cropped round.
- **Placeholders** follow Apple: soft gradients in the theme colours, no drawn illustrations.

## Profile pictures

- Avatars (`AVATAR_SPRITES`) and covers (`COVERS`) are pixel art in the icon style, made from the prompts in
  `docs/icon-prompts.md`. A new user gets the cat avatar and the default gradient cover.
- The cover is picked from a grid: default, built-in covers, or the user's own photo.

- **Detail pages:** habit and list item details share one layout: back and a single edit button (no generic
  "Details" title), a 68pt tile beside the name, `Stats` tiles, flat blocks (never a control boxed inside a
  card), swipeable tabs. The main action is pinned at the bottom (`Page footer`). Never show a placeholder
  such as "no total"; show what is known instead. Delete lives in the edit form.
- **Icon picker:** swiping the grid steps through every icon group and tab, everywhere it appears,
  including inside sheets (`Sheet` gives up sideways drags for this; keep `failOffsetX`).
- **Rows:** every row that opens something ends with `RowChevron`.
- **Choices:** a "new …" action is the last row inside that choice list, not a separate form row. Progress
  is one choice of unit (or none), never a separate counting mode.
- **Sibling views:** page tabs and dated views swipe sideways (`Swipe`), mirrored in Persian. An inner
  swipe (the day on a daily note) wins over the outer one (the tabs).
- **Lists:** tap opens, swipe reveals Edit and Delete, long press reorders habits. Delete always asks first.
- **Gestures:** do not add a horizontal gesture where another already owns that direction.
- **Calendar:** months are native pages, six weeks tall. The year view is a contribution heatmap that
  fits the screen without scrolling.
- **Haptics:** light feedback through `haptic()`, which respects the vibration setting.
- **Keyboard:** the focused field must always rise above it, on screens and in every sheet, including
  sheets stacked on a form. Inside a sheet use `Field inSheet` (or `NameField`), never a plain
  `TextInput`, and check each new input with the keyboard open. The tab bar hides while typing.
- **Language:** both directions are first class; check Persian for every layout change.

## Known gaps

- The delete confirmation and the time picker use the Android system dialogs.

## Time of day and calendar views

- Habits (`time`, `duration`) and tasks (`time`, `duration`) can have a start and a length in minutes; the end is derived (`lib/slot.ts`). Edit them with `TimeFields` in `sheets.tsx`: changing the end sets the duration.
- The calendar has Month, Week, 3 days and Day. The last three share `ui/TimeGrid.tsx`: an hour axis, an all-day strip for entries without a time, side-by-side blocks for overlaps, and a long press on an empty spot adds something at that time.

## Tab bar

- Icons only: the active tab is drawn filled and shows its name below; the others are bare line icons. Every tab keeps an accessibility label.
- Add is a quiet outlined plus the same weight as the other tabs, not a raised button: checking things off is the daily job, adding is occasional.
