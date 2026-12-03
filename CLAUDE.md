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
