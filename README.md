# Clayver
Give your ideas shape.

Clayver is a personal, browser-local idea studio. The clay city is the interface:
capture a thought, see it on the Front Page, look up past ideas, or explore the
Resident and Work Log previews. This release does not use an AI API, GitHub
integration, microphone, database, or cloud storage.

## Run locally

From this repository, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`.
Then open <http://127.0.0.1:8080/>.

## Data and access

Captured ideas are stored only in this browser on this exact site address. The
prior ChatGPT Site and clayver.in have separate storage; nothing is imported or
synced automatically. No captured ideas or secrets belong in Git.

For the temporary public preview, the landing page does not require a site login. An idea entered here is local to the browser profile, so avoid entering sensitive material on a shared device. Serve only the contents of `dist/`; see `deploy/README.md`.
