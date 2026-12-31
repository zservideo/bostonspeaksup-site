# bostonspeaksup.com

The [Boston Speaks Up](https://bostonspeaksup.com) podcast page.

- `public/` is the site: finished pages only, built elsewhere and copied in.
- `scripts/episodes.mjs` reads the show's podcast feed and writes `public/episodes.json`, which the page loads.
- `.github/workflows/publish.yml` publishes on every push and checks for new episodes twice a day, plus four times on Tuesday and Thursday mornings.
- The `before-full-site` branch is the one-page site as it was on December 31, 2026, kept for restoring.
