# Deployment on a VPS
- Serve only `dist/` in the dedicated Clayver virtual host; preserve the
  existing apex HTTPS certificate, www-to-apex redirect and ACME path.
- For the temporary public preview, allow unauthenticated HTTPS on the Clayver
  virtual host only. Verify the static files contain no private data or keys.
  Ideas stay in browser storage. Preserve noindex, the previous release,
  and any existing password configuration outside the web root for rollback.
- Validate Nginx before reload; check HTTPS and www redirect from outside
  the VPS. No DNS, database, or other virtual-host changes are needed.
- Restore access control before connecting private data or cloud-backed ideas.
