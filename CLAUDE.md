# Habit Tracker

- `mobile/` is the phone app (Expo + React Native). `app/` is the older web app, kept as reference.
- Read `mobile/README.md`, `mobile/docs/ARCHITECTURE.md` and `mobile/docs/DESIGN.md` before changing the app,
  and update them in the same change when behaviour or design rules change.

## Design: follow Apple's design system

Everything added or changed in the UI must follow Apple's Human Interface Guidelines, on Android too.
Do not fall back to Material patterns (ripples, floating action menus, Material switches or dialogs).

- Forms are grouped lists: rows show the current value and open their choices in a sheet.
- Press feedback is opacity; toggles are iOS style; list rows swipe to reveal Edit and Delete.
- Sibling views also move with a swipe: page tabs (habit page) and the day on a dated view (daily note).
  Use `mobile/src/ui/Swipe.tsx`; keep the buttons working too.
- Colours come from `mobile/src/ui/theme.tsx` (iOS system greys with the sage accent), in light and dark.
- Reuse the existing components in `mobile/src/ui/` before adding new ones.

## Mobile product and form rules

- Two concepts only: habits (recurring) and list items (finishable things). "Later" is a state of either,
  and the list lives on the Me page. Do not add a third concept or a separate list page.
- Item types, their icons and units are user-editable; never hardcode the list of types.
- Whenever the user types, the focused field must rise above the keyboard (screens and sheets alike).
- Anything with sibling groups or tabs, icon pickers included, steps through them with a sideways swipe.
- "New …" sits as the last row of its own choice list; every row that opens something has a chevron.
- Habit and item detail pages share one layout; no boxes nested inside cards.
- Every form, however small, follows the same layout: name field, grouped rows that open sheets, one
  primary button. Details: mobile/docs/DESIGN.md and mobile/docs/ARCHITECTURE.md.

## Feedback applies everywhere

A UI note from the user is a rule, not a one-off fix: every one of them gets written down as a project rule
without being asked. When you get one: find every place it applies, fix
them all in the same change, prefer one shared component so it cannot drift, and write the rule here or in
mobile/docs/DESIGN.md. Current shared rules: amounts use `AmountInput`; destructive actions use
`useConfirm` (no system alerts); long press gives Edit / Reorder (by dragging) / Delete; every Look picker includes a
photo; colours come from the theme because the main colour is user-chosen; forms, swipes and detail pages
follow mobile/docs/DESIGN.md. Icon avatars have no circle; placeholders are soft theme gradients, not
illustrations. Text and inputs align with `startAlign()` (`mobile/src/ui/kit.tsx`), never a hand-written left or
right: Android reads `right` as the end of the layout, which pushed Persian to the left. Categories, types, habits
and items are reordered by dragging on the `reorder` screen.
