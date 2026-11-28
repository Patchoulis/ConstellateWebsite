# Constellate's website: working rules

This repository is the site that describes [Constellate](https://github.com/Patchoulis/Constellate): a static page
with no framework. README.md says what is where and how it is published, CONTRIBUTING.md how changes are made.
This file is the short version, plus what an automated assistant must not get wrong. The rules are Constellate's
own, kept the same on purpose.

## Layout

| Path                      | What                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `index.html`              | The page. Laid out by hand: Prettier does not format it                                    |
| `styles.css`, `script.js` | Its look, and what moves: the starfield, the feature tabs, the lightbox, the downloads     |
| `assets/`                 | The app's icon and the screenshots                                                         |
| `release.json`            | The release of Constellate the download links are pinned to                                |
| `scripts/build.mjs`       | `npm run build`: the site as published, in `dist/`                                         |
| `scripts/pr.mjs`          | `npm run pr`: everything a pull request must pass                                          |
| `scripts/site.mjs`        | The page's own rules: files exist, nothing loaded from elsewhere, links match release.json |

## Commands

```
npm run setup          once: the npm packages and the git hooks
npm run pr             format check, the page's rules, every test, advisories (what CI runs)
npm run pr -- --fix    the same, formatting what it can
npm run build          the site in dist/, with the pinned release (--latest: the newest, from GitHub)
```

## Secrets and personal data: never commit them

- The site needs no key of any kind. Never write a key, token or password into a file, a test, a commit message
  or the changelog. The hooks in `.githooks/` refuse a commit that contains something shaped like one. Do not
  bypass them (`--no-verify`). If a hook is wrong, fix the hook.
- **Screenshots are published.** Before adding one, look at all of it: no amount spent, no price, no key, no
  name, email address or path of the machine it was taken on.
- Nothing personal in files or messages either.
- Stage files by name or by folder you have looked at, then read `git diff --cached --stat` before committing. If
  something unexpected is staged, stop.
- If a secret or something personal is ever committed: say so at once, do not just delete it in a new commit. The
  history must be rewritten before anything is pushed, and a key revoked.

## Every change: test, review, commit, release

1. **Branch** from `main`: `feat/...`, `fix/...`, `docs/...`, `chore/...`, `ci/...`. `main` only takes pull
   requests whose checks pass.
2. **Tests** come with a change to `scripts/`. `npm run pr` must pass before committing.
3. **Look at the page** in a browser after changing it, wide and narrow.
4. **Changelog**: add the change under `## [Unreleased]` in `CHANGELOG.md`, in words a visitor would understand.
5. **Commit** with a Conventional Commit message (below).
6. **Release**: move the Unreleased entries under a new version heading with today's date, set that version in
   `package.json`, commit (`chore(release): vX.Y.Z`), merge, then tag `vX.Y.Z` on `main` and push the tag. The
   Release workflow publishes a GitHub release with that version's notes and has the Pages workflow publish the
   site. Nothing is published from `main` itself: the live site is always a released version.

## Commit messages

```
<type>(<scope>): <summary in the imperative, lower case, no full stop>

<why, and what a reader of the diff cannot see>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
Scopes: `site`, `build`, `release` (optional).

**A message describes the change and nothing else.** No mention of who or what wrote it: no assistant or tool
names, no `Co-Authored-By` lines for assistants, no "generated with". The same goes for pull request titles and
descriptions, the changelog and code comments. The `commit-msg` hook rejects such lines.

## Style

- Formatting is Prettier's (`.prettierrc.json`: tabs, 140 columns) for CSS, JavaScript, JSON, Markdown and YAML.
- No framework, no bundler, and nothing loaded from another site: no fonts, scripts or analytics. The page tells
  its reader that Constellate sends nothing anywhere; it does not call home either. `scripts/site.mjs` checks.
- What the site says about Constellate is what Constellate's README, changelog and interface say. Do not invent a
  feature, a number or a supported system.
- A caught error is named `error`. A comment says why.

## Things that look wrong but are deliberate

- The download links are written three times (`release.json`, `index.html`, `script.js`) so that the page works
  opened straight from the folder with no build. A check holds the three to each other.
- The Pages workflow runs from `main` but builds a tag: the `github-pages` environment only takes deployments from
  the default branch.
