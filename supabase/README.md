# Clayver backend foundation

This is an opt-in backend for the idea capture, Front Page, and Archive.
The live site is not connected to it yet. Residents, AI, Work Log, and
notifications are intentionally separate. No credentials or ideas belong in Git.

1. Create a dedicated Clayver project in the owner's personal Supabase
   organization. Choose Mumbai (ap-south-1) if available on the selected plan.
2. Set the Auth site URL to `https://clayver.in`. Turn off public registration
   and anonymous sign-ins. Provision only the verified owner's Auth account.
3. Apply the migration to Clayver only. Add that verified Auth user UUID to
   `public.clayver_members` as an administrator. Nothing is enrolled by default.
4. Connect the UI with the project URL and a publishable key, never a service
   key. Read the latest ideas sorted by `created_at DESC, id DESC`. On capture,
   reuse the same client UUID across retries and don't discard the local draft
   until the server confirms the write. Do not automatically import ideas
   previously saved in a browser.
5. Test sign-in, capture, reload on a second device, unauthenticated access,
   and access as a different account before deploying any frontend change.

The SQL access test uses synthetic records and rolls back. Run it only in a
disposable test database that provides the three Supabase roles and the
Auth user table/function. It must not be run against a live project.
