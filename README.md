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

## CoStudy Studio

Open the CoStudy building or phone tile to enter `/costudy/`. The studio
separates public project links from a suggested next step and a browser-local
handoff log. It does not infer a live release from a repository, or connect to
GitHub, ChatGPT, or CoStudy to sync work history.

Handoffs are stored separately from Clayver ideas under
`clayver.costudy.handoff.v1`. Do not commit real handoffs, tokens, or any
nonpublic workspace details. This version includes a Resident prompt preview,
not an AI integration. Other landing-page controls retain their existing
behavior; no DNS, authentication or database changes are required.
