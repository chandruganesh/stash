# Stash — private learning vault
Bookmarks & likes from X, summarised and shelved. App shell in `public/` (Firebase Hosting); content in `data/library.json` is pushed to Firestore (owner-only rules) by the GitHub Action on every push to `main`.

## Becoming (the ordered path)
`journey` in `data/library.json` holds ten chapters, ordered for a person starting from nothing: Wake, Stand, Rewire, Learn, Think, Endure, Speak, Craft, Build, Offer. Each step is `{id, spark, do}` and follows Spark → Learn → Do → Reflect.
- Every post belongs to a chapter: by its own `"st"` (a chapter key) if set, otherwise through `journey.shelf[shelf]`. New posts need nothing extra; add `"st"` only when the shelf default is wrong.
- A new shelf must be added to `journey.shelf`. Keep steps few: swap one in only if it is clearly better than an existing step.
- Progress, reflections and the personal mission live in the owner's state (`journey`, `prefs.mission`), never in this file.

## Mind and Body
`places` in `data/library.json` drives the two pages: `practice` (daily, tickable), `tracks` (ordered item ids), and `weekly` (Body's focus habit). Posts on the `mind` / `health` shelves that aren't in a track appear under "Also saved" automatically. To place one, add its id to the right track. Ticks live in the owner's state (`habits[YYYY-MM-DD]`).

## Evening note and the Claude widget
`/?open=<item id>` opens a post in the viewer, where a video resumes at its saved position. The "Keep Learning" Claude widget uses it (lesson cards and their saved place live in the widget).

The Mind page has a nightly note, saved in the owner's state (`journal[YYYY-MM-DD]`). `/?nav=mind&note=1` opens it ready to type; keep that address working.
