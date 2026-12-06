# Changelog

What changed on Constellate's website, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.16] - 2026-12-06

### Added

- A link to the site pasted into a chat, a post or a message now shows a proper preview: the title, a line about
  what Constellate does, and a picture of the map made for the purpose.
- The site is at its own address, https://constellate.patchoulis.ca.

## [0.1.15] - 2026-11-28

### Fixed

- Dragging the scrollbar made the page jump about: whenever the drag paused, the page set off for the nearest
  section and was then pulled back. It now follows the scrollbar while it is held, and settles on a section once
  it is let go.

## [0.1.14] - 2026-11-28

### Fixed

- On a trackpad, anything more than the lightest swipe carried the page past several sections. One swipe now moves
  it one section, however long the swipe coasts; swipe again to go on.
- Scrolling down a section taller than the window now comes to rest at its end, rather than running on into the
  next one.

## [0.1.13] - 2026-11-28

### Fixed

- Clicking through the steps of the guide, the features or the steps of a run could send the page off to another
  section. Choosing one now leaves the page where it is, and the heading above stays put whatever is shown.

## [0.1.12] - 2026-11-28

### Fixed

- When the pointer left a nebula, most of all after resting on it, the gas flared and wobbled for a moment before
  it settled. It now closes in evenly.

## [0.1.11] - 2026-11-28

### Added

- On a phone, every section is fitted to the screen and scrolling settles on one. Rows of panels (the three ideas,
  the two notes on privacy, the downloads) are swiped sideways, and the steps of a run are a row of chips.

### Fixed

- The nebulae came out striped and smeared on phones, whose graphics cards work with fewer digits than a
  computer's: the gas is now worked out in a way that comes out the same on both.
- After a touch, the sky went on behaving as if the finger were still there.
- On a narrow screen the nebulae and their stars sat half off the sides. They are inside it now, and drawn sharper.

## [0.1.10] - 2026-11-28

### Changed

- The star with the sunspots is back, for everyone, and it turns as one ball: both layers of its spots cross it
  the same way, so it no longer looks hollow. It gives off light too: a wider glow, a lit rim, a white-hot middle,
  and the whole of it burning brighter now and then.

### Removed

- The other way of painting the star, which had taken its place on devices with a graphics card.

## [0.1.9] - 2026-11-28

### Fixed

- Since 0.1.7 the star had been drawn the older, plain way on real graphics cards, because of a mistake in how the
  new one was written: so the star that gives off light, and its single solid surface, had not in fact been shown.
  They are now.
- The plain star, still used where there is no graphics card to paint with, no longer looks hollow either.

## [0.1.8] - 2026-11-28

### Fixed

- The star looked hollow: part of its surface pattern moved one way and part the other, as if its far side showed
  through. The whole pattern now turns together on one solid surface.

## [0.1.7] - 2026-11-28

### Changed

- The star gives off light: its surface is white where it is hottest and flickers, its glow reaches further, and
  now and then the whole star burns brighter for a while.

### Removed

- The line under the name at the foot of the page.

## [0.1.6] - 2026-11-28

### Changed

- The gas of a nebula parts for the pointer where the pointer is, and only there: a small clearing, ragged at its
  edge as smoke is, that closes in again once the pointer has gone and stays open while it rests. The gas beside it
  is barely moved.
- The stars give way to the pointer by much less.

### Removed

- The fluid that carried the gas about: it drew the gas of one cloud into another.

## [0.1.5] - 2026-11-28

### Added

- The gas of the nebulae is a real fluid, worked out by the graphics card: the pointer pushes it along and aside,
  it curls round and streams away, and it drifts back to its place afterwards. Where the pointer rests, the gas
  stays clear for as long as it is there.
- The stars answer the pointer: they give way to it and swing back, brighten near it, and the one under it is
  ringed and joined to its neighbours. A click sends a ring through them and a burst through the gas.
- How fine the effects are follows the device, in steps: a fine fluid, a coarser one, none, then the film, then a
  still. A device is taken down a step at a time while its frames come slowly.

### Changed

- Smoother: the pictures the graphics card paints are shown as layers of their own instead of being copied each
  frame.
- Scrolling by section is easier: the glide is quicker, and turning the wheel on carries the page through to the
  section after.
- The page uses more of a wide screen, the FAQ included.
- The guide's steps wrap onto more lines instead of running off the side, and the list of features has no
  scrollbar on a narrow window.
- It says "Open source" without naming the licence.

## [0.1.4] - 2026-11-28

### Added

- The nebulae and the star are painted by the graphics card where there is one, which is smoother and costs the
  device less.
- The gas of a nebula behaves as a fluid: the pointer pushes it aside as it passes, and when the pointer has gone
  the gas rushes back in before it comes to rest.
- The page suits itself to the device. A capable one gets everything; a weaker one gets the same sky as a film of
  a few frames a second, with nothing answering the pointer; the weakest gets a still picture. A device that turns
  out slower than it looked is moved down by itself.

### Changed

- On a wide window with a mouse, one turn of the wheel takes the page to the next section, setting off at once and
  coming to rest gently.

### Removed

- The streaks of gas that trailed the pointer.

## [0.1.3] - 2026-11-28

### Added

- The pointer goes through a nebula as a thing goes through smoke: the gas clears from its path and closes in
  again behind it, and what was in the way drifts off to either side.
- A scrollbar that belongs to the page: thin and dark.

### Changed

- The whole page is about what Constellate lets you do: the section on what a run does is now six steps from a
  conference to its trends, and how the app is built, and which services it calls, is no longer described.
- The page answers faster. A download's panel lights up the moment the pointer is on it, the top bar no longer
  blurs what moves behind it, and the script and the stylesheet are published minified.
- Scrolling settles on a section only when it stops near one, instead of always being pulled to the next.
- A constellation is gone a moment after it has been shown, rather than fading slowly.
- The nebulae are fainter again.
- The ground of the moons and the surface of the star are more even: finer grain, and craters that are part of the
  rock rather than marks on it.
- The browser tab shows the mark alone, with no tile behind it: white in a dark browser, dark in a light one.
- The button that closes an enlarged screenshot is a small square in its corner.

## [0.1.2] - 2026-11-28

### Added

- On a wide screen with a mouse, every section is the size of the window and scrolling snaps from one to the next.
  On a phone or a tablet the page scrolls freely.
- A nebula is stirred when the pointer comes into it and again when it leaves: its gas and its stars swing round
  and settle.
- The star at the end of the page is alive: its surface boils and never looks the same twice.

### Changed

- The site says what Constellate is for: seeing what a field of research is working on, spotting what is trending,
  and getting the insight out of a conference quickly. How it is built is left to the section on what a run does.
- The guide shows one step at a time.
- A constellation forms in about half a second.
- The star is half the size it was, and its two moons are knobbly lumps of rough, cratered rock that turn as they go round.
- The questions are headed "FAQ".

## [0.1.1] - 2026-11-28

### Added

- The sky moves: nebulae of slowly churning gas hold scattered stars, and a constellation draws itself inside one now and then or under
  the pointer. Stars drift behind the whole page, each with its own glow, shooting stars cross the top, and a far
  galaxy keeps the black from being empty. At the end of the page a star turns slowly, with two small moons
  going round it.
- Scrolling settles on a section when it stops near one, and the list of features and the links at the top snap as
  they are swiped.
- On a phone or a tablet, the links to the page's sections stay in reach under the top bar, and an enlarged
  screenshot fills the height of the screen and is moved sideways with a finger.

### Changed

- The page is black, white and gold: no purple, no colour gradients. Panels are square and share their dividing
  lines in place of separate rounded cards, and the text is set in the system's own typeface.
- Constellate's new white mark, with nothing behind it.
- The headline says what the app maps: a field of research.

### Fixed

- The two pictures of starting a run (the conference list and the date range) did not load in some browsers. They
  have new file names.

### Removed

- The row of figures under the first picture.

## [0.1.0] - 2026-11-28

### Added

- The site: what Constellate is, every feature with pictures of the app, how to use it step by step, what a run
  does, what it connects to, and answers to common questions.
- Download links that follow the visitor's system: the installer on Windows, the AppImage and the .deb on Linux,
  building from source on macOS, each with its size and its SHA-256 checksum.
- The download links move on by themselves: the published site is built with the newest release of Constellate,
  checked again every day, and the page asks GitHub for the newest release when it is opened.

[Unreleased]: https://github.com/Patchoulis/ConstellateWebsite/compare/v0.1.16...HEAD
[0.1.16]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.16
[0.1.15]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.15
[0.1.14]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.14
[0.1.13]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.13
[0.1.12]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.12
[0.1.11]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.11
[0.1.10]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.10
[0.1.9]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.9
[0.1.8]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.8
[0.1.7]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.7
[0.1.6]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.6
[0.1.5]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.5
[0.1.4]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.4
[0.1.3]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.3
[0.1.2]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.2
[0.1.1]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.1
[0.1.0]: https://github.com/Patchoulis/ConstellateWebsite/releases/tag/v0.1.0
