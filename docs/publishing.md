# Publishing

**Ask Matt before every publish.** As of 2026-12-11 publishing is on hold until he says so, and
several threads' work is committed but unpublished. Publishing is coordinated through one thread at
a time, so check with the coordinator before you do it.

## The artifact

| | |
|---|---|
| URL | https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7 |
| Slug | `851ca489-27b6-45cf-9262-44a6a712bf4e` |
| Visibility | private to Matt (`read: owner`) |
| Live version | recorded in HANDOFF.md ("Where things are") |

It is a single file: the built `index.html`.

The game is a fork in spirit of Matt's "Dustline Rally (Copy)" artifact
(`7fce5714-8be6-4c2b-b8ae-ac0eeae60d18`). That one must stay untouched.

## Versions

The game version lives in `VERSION` (semver, e.g. `0.8.0`). `build.sh` stamps `v<VERSION> · <git short hash>`
into `GAME_VERSION` (80_ui.js), shown bottom-right on the title and pause screens. Bump `VERSION` in its own
commit before each publish: minor for a playtest build with new features, patch for fixes only. Building from
`git archive` has no .git, so pass `BUILD_HASH=$(git rev-parse --short HEAD)`. Record each published version
in the table in HANDOFF.md.

## Steps (once Matt says go)

1. `git log` and `git status`: everything that should ship is committed.
2. `./build.sh`, then run the headless tests ([testing.md](testing.md)).
3. `get_artifact` with the slug to read the live version (don't trust a stale note).
4. `publish_files` with that slug, `base_version` = the live version, and
   `files: [{ as: "index.html", path: "/Users/mtvogel/Downloads/claude_scratch/powderline/index.html" }]`
   (or the path where the folder is mounted in your session).
5. Record the new version id in HANDOFF.md (status line and "Where things are"), with what it
   contains, and commit.
6. Tag the release commit: `git tag -a v<VERSION> -m "Version <VERSION> (artifact <version id>)"`, then
   `git push origin v<VERSION>`. Every publish gets an annotated tag, pushed, on the commit that was
   published (the one whose hash the game shows). Past releases v0.8.0 to v0.12.2 are tagged; v0.13.0 is
   tagged by the Pages work (see HANDOFF.md). Tags starting with `v` may trigger the Pages deploy workflow
   once it is on main, so check that before pushing a tag.
