# Clayver data and Android setup

The live release serves the static files in dist. Nginx proxies POST /api/clayver to the Clayver Supabase edge function. It must pass HTTPS Origin and Cookie headers, verify the upstream TLS certificate, and must not cache responses or log request bodies. Data and session digests are in Supabase with anon/authenticated grants revoked and RLS enabled. The function alone uses its server-provided key and calls the service-role-only RPC.

Apply the database migration only to the dedicated Clayver project after reviewing its existing tables. Deploy index.ts as clayver-vault; the function performs its own device authentication, so it does not require a Supabase JWT. For initial owner setup generate a cryptographically random 48-byte secret, save only SHA256 digest in the config with a short expiry, and provide the owner the HTTPS fragment link privately. Never embed the setup link, passcode, secret keys, signing keys, or local records in Git. The owner sets their six-digit passcode once. A device session is represented by a Secure HttpOnly cookie, not browser-local application records. Existing browser data is removed only once its import succeeds.

The Android folder contains the installable website shell source. Preserve the local signing key privately for future APK updates; the public repository must never include private signing material.
