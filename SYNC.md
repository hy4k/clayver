# Private idea sync (release candidate)

Public Clayver does not require sign-in. The separate /sync/ shelf accepts new captures only after an existing authenticated user has a matching row in clayver_members. The verified owner is a member, not an app admin. No import or Work Log upload runs; do not reuse the old Forun project or any secret key.

Before rollout in the dedicated Clayver project:

1. Authentication > Sign In / Providers: keep Email enabled and anonymous sign-ins off; disable new-user signup and save.
2. Authentication > URL Configuration: set the site URL to https://clayver.in and allow exactly https://clayver.in/sync/ for the callback. Check the magic link template retains the normal Supabase confirmation link.
3. Provision the verified existing owner through the dashboard (do not allow self-registration). Enroll only that Auth user UUID in public.clayver_members. Do not put their address or credentials in Git. Default Supabase email is for project-team addresses and rate-limited; verify actual delivery before rollout.
4. Stage the route without making it a gate for the city. Test signed-out denial, member sign-in and capture/reload on a second device using fictional text, auth callback behavior, logout, and absence of writes from the old browser archive. Add the city link only after the real login works. No DB reset, deletion, or move is required.

Build with npm ci then npm run build. Run local synthetic UI tests with node --test test/sync.test.mjs. These tests intentionally use a mock, not production credentials or the owner's mailbox.