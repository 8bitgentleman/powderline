# Publishing

**Ask Matt before every artifact publish.** GitHub Pages is different: it publishes itself when `VERSION`
changes on main ([below](#github-pages-the-public-page)). As of 2026-12-11 publishing the
artifact is on hold until he says so. It is coordinated through one thread at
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
into `GAME_VERSION` (80_ui.js), shown bottom-right on the title and pause screens. Building from
`git archive` has no .git, so pass `BUILD_HASH=$(git rev-parse --short HEAD)`. Record each published version
in the table in HANDOFF.md.

**The rule (Matt, 2026-12-13): the version follows main, not the publish.**

- Every feature merged to main bumps the minor version and resets the patch: `0.13.0` to `0.14.0`.
- Every fix bumps the patch: `0.14.0` to `0.14.1`. A tweak to something already on main, or a refactor
  that ships in the game, counts as a fix.
- Docs, HANDOFF, tests and dev-only tools don't bump.
- Bump `VERSION` in its own commit when the feature or fix lands, with a message like `Version: 0.14.0, race mode`.
  One commit per bump, so the history shows each step.
- Merging a bump to main puts it live on GitHub Pages. Publishing the artifact doesn't bump anything.
  It publishes the commit whose `VERSION` the game shows and tags it (step 6). A publish can cover several bumps; the tag is the `VERSION` at the published commit.

Version history: v0.8.0 to v0.12.2 were set by hand before this rule. The walk from v0.12.2 (25472bd) to
main is in the commit that adopted the rule, and the `VERSION` on main is where it ends.

## Steps (once Matt says go)

1. `git log` and `git status`: everything that should ship is committed.
2. `./build.sh`, then run the headless tests ([testing.md](testing.md)).
3. `get_artifact` with the slug to read the live version (don't trust a stale note).
4. `publish_files` with that slug, `base_version` = the live version, and
   `files: [{ as: "index.html", path: "/Users/mtvogel/Downloads/claude_scratch/powderline/index.html" }]`
   (or the path where the folder is mounted in your session).
5. Record the new version id in HANDOFF.md (status line, the versions table and "Where things are"), with
   what it contains, and commit. **The record rides on a PR that is going to main anyway, never a PR of its own**
   (Matt, 2026-12-13: one-line HANDOFF PRs piled up and went stale). If the release PR (the one with the
   `VERSION` bump) is still open, commit the record on it. If it has merged, put the record on the next PR
   to main (the next release PR at the latest). Whoever opens a release PR merges `origin/main` first and checks
   that the table has a row for every published version.
6. Tag the release commit: `git tag -a v<VERSION> -m "Version <VERSION> (artifact <version id>)"`, then
   `git push origin v<VERSION>`. Every publish gets an annotated tag, pushed, on the commit that was
   published (the one whose hash the game shows). Past releases v0.8.0 to v0.12.2 are tagged; v0.13.0 is
   tagged by the Pages work (see HANDOFF.md). Tags only mark the commit, except on v0.65.0 or older (see "Tags" below).

## GitHub Pages (the public page)

`.github/workflows/pages.yml` builds `index.html` and deploys it to https://8bitgentleman.github.io/powderline/.
**It runs by itself when a push to main changes `VERSION`** (Matt, 2026-12-22). A push that leaves `VERSION` alone
doesn't publish. Merging a bump is the release, so run the tests before you merge.

- **Deploy a version:** merge the `VERSION` bump to main. Check the run under Actions, then the version label on the page.
- **Deploy by hand** (a failed run, or main without a bump): Actions > Deploy to GitHub Pages > Run workflow, on main.
- **Take a bad version down:** revert it on main with a patch bump; that publishes the reverted game.
- **Tags:** a tag on a commit after v0.65.0 doesn't deploy. A tag on v0.65.0 (`37936bf`) or older does, because GitHub
  runs the workflow file of the tagged commit, and those still have the `v*` trigger. Pushing one puts that old version
  back on the page. To stop it for good, delete the `v*` tag rule in Settings > Environments > github-pages. If it
  happens anyway, deploy main by hand.
- **One-time setup (done):** Settings > Pages > Source: GitHub Actions. The `github-pages` environment lets `main` deploy.
- **Visibility:** Pages on a private repo needs GitHub Pro. On a personal account the site is always public,
  even when the repo is private.
- The build stamps the published commit's hash into the version label, as `build.sh` does locally.
