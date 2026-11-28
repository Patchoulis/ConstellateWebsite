# Constellate's website

The site that describes [Constellate](https://github.com/Patchoulis/Constellate): what it is, every feature with
pictures of the real app, how to use it, and download links that follow the visitor's operating system.

It is a static site with no framework: plain HTML, CSS and JavaScript.

```
index.html      the page
styles.css      its look
script.js       the starfield, the feature explorer, the pipeline steps, the lightbox, the downloads
assets/         the app's icon and the screenshots
release.json    the release of Constellate the download links are pinned to
scripts/        build, checks and their tests
.github/        the workflows, the rules for main, the templates
.githooks/      what a commit must pass
```

## See it locally

Open `index.html` in a browser, or serve the folder:

```
npx serve .
```

## Work on it

```
npm run setup          once: the npm packages and the git hooks
npm run pr             everything a pull request must pass (what CI runs)
npm run build          the site as it is published, in dist/
```

`CONTRIBUTING.md` says how a change reaches `main`. The rules are those of Constellate's own repository: a branch
and a pull request for every change, Conventional Commits, required checks, nothing shaped like a secret.

## How it is published

The live site is always a **released version**, never `main` as it stands.

1. Move the Unreleased entries of `CHANGELOG.md` under a new version, set it in `package.json`, merge.
2. Tag that commit of `main` `vX.Y.Z` and push the tag.
3. The **Release** workflow checks the tag, runs the checks once more, publishes a GitHub release with that
   version's notes, and asks the **Pages** workflow to publish the site.

A new release of **Constellate** needs nothing here: every day the Pages workflow builds the newest released site
again with the newest release of Constellate in its download links, and publishes it when that changed. To have it
happen at once, run the Pages workflow by hand (Actions, Pages, Run workflow), or send the repository a
`constellate-release` event.

### Set up once, in the repository's settings

- **Pages**: Settings, Pages, Source: **GitHub Actions**.
- **Rules for main**: Settings, Rules, Rulesets, New ruleset, Import a ruleset: `.github/rulesets/main.json`.
- **Code security**: switch on Dependabot alerts and security updates, secret scanning with push protection, and
  private vulnerability reporting.

### Elsewhere

The site is the contents of `dist/` after `node scripts/build.mjs --latest`, and can be served by anything. On
Cloudflare Pages: no framework preset, that build command, `dist` as the output directory.

## What a device is given

The sky and the star are drawn in one of three ways, chosen by `script.js` when the page opens and lowered if
frames come slowly:

| Tier  | What is drawn                                                           | Who gets it                                                       |
| ----- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| full  | every frame; the pointer moves the gas                                  | a device with spare power                                         |
| lite  | the same pictures about ten times a second; nothing answers the pointer | two processor cores or 2 GB of memory or fewer, or data saving on |
| still | one picture                                                             | reduced motion asked for, or too slow for lite                    |

Within the full tier there are three steps of `power` (2: a fine fluid for the gas; 1: a coarser one; 0: none),
set from the device's cores and memory and lowered before the tier is. `?power=0`, `1` or `2` chooses one.

The gas and the star are painted with WebGL 1 (the fluid also needs half-float textures, and is left out without them) where the browser has it on a real graphics card,
and on a plain canvas where it has not. To look at one tier, add `?sky=full`, `?sky=lite` or `?sky=still` to the
address; `?gl=any` accepts a software imitation of a graphics card, for testing.

## Downloads

`script.js` reads the visitor's system and puts its download first: the installer on Windows, the AppImage and the
`.deb` on Linux, building from source on macOS. The links are written into the page when it is built, and the page
also asks GitHub for the newest release when it is opened, so an open tab is never behind.

## Screenshots

The pictures in `assets/shots/` are of Constellate 0.2.2 showing a run of NeurIPS and ICML 2026, taken at
1760 × 1080 and a scale of 1.25. The sidebar's lines of price and amount spent are painted out.
