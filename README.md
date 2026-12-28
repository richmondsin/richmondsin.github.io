# richmondsin.github.io

My research website: a single static page served by GitHub Pages at https://richmondsin.github.io.
Pushing to `main` updates the live site within about a minute.

## Preview

```bash
python3 -m http.server 8124
```

Then open http://127.0.0.1:8124.

## Updating

Page content and styles are in `index.html`. Sections are marked with `<!-- ===== Name ===== -->` comments.

- **Opening animation:** edit the journey milestones in the Cover section. The paper plane flight,
  illustrated landscape and playback controls run in `alpine.js`. The byline follows the cover heading.
  Set each milestone’s duration with `data-seconds`. The final transition to the photo takes one second.
  The intro plays once on a fresh homepage visit or refresh. Visitors can pause or skip it.
  Test both themes, phone and desktop layouts, and reduced motion. The photo is the fallback without JavaScript.
- **Dark mode:** the same journey is drawn as a constellation, under an aurora (`aurora.js`).
- **Back to top** — `flight.js` takes the plane (at night, a shooting star) back to the Alps photo and restores the homepage URL
  without reloading the page. With reduced motion the return is instant.
- **News:** add an `<li>` at the top of the News list.
- **New paper:** copy an `<article class="pub">` block into the right year group in Publications
  (or add a new `<div class="pubyear">` group for a new year). Each paper has a thumbnail, title, authors,
  a status/venue line with links, a row of `#` tags, and an optional one-line summary.
- **Paper thumbnail:** add an image to `images/` (16:10 works best) and point the block's `<img src>` at it.
- **Experience / Awards:** the first few entries show by default; older ones go inside the `<details class="more">` block.
- **Profile photo:** `images/profile.jpg`, 800×1000 (4:5). Make it from the full-resolution original,
  then bump the version tag in `profile.jpg?v=…` so browsers load the new one.
- **Cover photo:** `images/cover.jpg`, `cover-sm.jpg` and `cover-xl.jpg`. See `CLAUDE.md` before changing
  these: the name's position is tuned so it never overlaps the mountains.

See `CLAUDE.md` for design details, image sources and content decisions.
