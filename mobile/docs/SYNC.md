# Accounts, sync and the web app

The mobile app is the source of truth. The web app is the same code exported with Expo for the web
(`npm run web` to try it, `npx expo export --platform web` for a build), laid out as a centred column on wide screens.

## How sync works

- Data is one JSON document (`AppData`) per user, in `public.user_data` (`supabase/schema.sql`), guarded by row-level security.
- The app is local first. It always works from the device's copy and keeps a note of the server stamp and a fingerprint of
  the data it last agreed on (`lib/sync.tsx`).
- After a change it pushes about two seconds later, but only if the server still has what this device last saw
  (`update … where updated_at = <stamp>`). It pulls when the app comes to the front, every minute and when Supabase
  Realtime reports a change.
- When both sides changed, the two copies are merged (`lib/merge.ts`): nothing either wrote is lost and the server copy wins for
  the same item. A deletion made on one side only comes back when the other side had edited at the same time.
- Photos are now stored inside the data as small data URIs so they travel with the account; pictures picked by older builds
  are local files and stay on that device.

## Setting it up

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Copy `.env.example` to `.env` and fill in the project URL and anon key. Without them the app works on one device only.
3. Authentication > Providers: enable Email (turn "Confirm email" off for instant sign-up, or leave it on).
4. Google: create an OAuth client (type Web) in Google Cloud, with the redirect URI
   `https://<project>.supabase.co/auth/v1/callback`; paste its client id and secret into Authentication > Providers > Google.
5. Authentication > URL Configuration: add `habits://auth-callback` (mobile) and the web app's address (and
   `http://localhost:8081` for development) to the allowed redirect URLs.
