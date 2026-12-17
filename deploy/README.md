# Deployment on a VPS
- Verify the authoritative DNS zone and the intended VPS. Record the existing
  web DNS records and preserve mail and verification records. Do not change
  nameservers just to point web traffic at the VPS.
- Serve only `dist/` from a dedicated directory with a dedicated virtual host for
  `clayver.in` and, if configured, `www.clayver.in`. Do not use the default
  document root or replace another site.
- Require authentication on the entire Clayver virtual host, including static
  assets. Store the password hash outside the repository and web root. Enable
  TLS before accepting credentials. If using ACME HTTP validation, expose only
  its challenge path on HTTP; redirect other HTTP requests to HTTPS.
- Validate the server configuration before reloading it. Change only the web
  DNS records for this domain, and verify both the TLS certificate and the
  unauthenticated access denial from outside the server.
