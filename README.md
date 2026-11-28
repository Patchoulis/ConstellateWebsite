# Constellate's website

The site that describes [Constellate](https://github.com/Patchoulis/Constellate): what it is, every feature with
pictures of the real app, how to use it, and download links that follow the visitor's operating system.

It is a static site with no build step: plain HTML, CSS and JavaScript, no dependencies.

```
index.html     the page
styles.css     its look
script.js      the starfield, the feature explorer, the pipeline steps, the lightbox, the downloads
assets/        the app's icon and the screenshots
```

## See it locally

Open `index.html` in a browser, or serve the folder:

```
npx serve .
```

## Publish it

**GitHub Pages:** in the repository's Settings, Pages, choose "Deploy from a branch", branch `main`, folder
`/ (root)`. The `.nojekyll` file tells Pages to serve the files as they are. (Pages on a private repository needs
a paid GitHub plan; make the repository public otherwise.)

**Cloudflare Pages:** create a Pages project from this repository with no framework preset, an empty build
command, and `/` as the output directory.

## Downloads

`script.js` reads the visitor's system and puts its download first: the installer on Windows, the AppImage and the
`.deb` on Linux, building from source on macOS. The links point at the release pinned in `script.js` and
`index.html`, and are replaced by the latest release when GitHub's API answers, so a new release of Constellate
needs no change here.

## Screenshots

The pictures in `assets/shots/` are of Constellate 0.2.2 showing a run of NeurIPS and ICML 2026, taken at
1760 × 1080 and a scale of 1.25.
