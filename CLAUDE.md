# Richmond Sin — personal research website

Single-page static site for Richmond Sin Jing Xuan (PhD candidate in AI, NTU).
Live at https://richmondsin.github.io, served by GitHub Pages from `main` of
`github.com/richmondsin/richmondsin.github.io`. Pushing to `main` updates the live
site within about a minute. There is no build step.

## Files

- `index.html` — markup, inline CSS and page scripts.
  Sections are marked with `<!-- ===== Name ===== -->` comments.
- `aurora.js` — the northern lights that dance over the cover in dark mode (hand-written WebGL2).
- `alpine.js` — the illustrated opening and playback controls. No build step or external libraries.
- `daynight.js` — the dark mode switch: flips the theme, rolls the moon in the toggle and draws the stars (hand-written WebGL2, no libraries).
- `flight.js` — the reading progress ring and the way back to the cover: a paper plane by day, a shooting star at night.
- `images/` — `cover.jpg`, `cover-sm.jpg`, `cover-xl.jpg` (mountain cover), `cover-night*.jpg` (the same, at night), `profile.jpg` (portrait),
  paper thumbnails (`lazy-agents.mp4` + `.webp` poster, `post-reasoning.mp4` + `.webp` poster, `multilingual-sae.mp4` + `.webp` poster, `wound-healing.mp4` + `.webp` poster).
  `post-reasoning.mp4` is the cover animation from the Post-Reasoning repo (`assets/post_reasoning_cover.gif`, rendered as MP4); its poster is the title card.
- `README.md` — short how-to for the owner.

Preview locally: `python3 -m http.server 8124` in this folder, then open http://127.0.0.1:8124.
Check desktop, phone (375px) and dark mode before pushing.

## Design

- Editorial look inspired by (not copied from) https://soujanyaporia.github.io: soft dawn-coloured paper background,
  section titles in a left margin column ("folio" layout), thin rules between sections.
- Fonts (Google Fonts): **Cormorant Garamond 500** for the name on the cover; **Newsreader** for body text,
  section titles and paper titles; **Instrument Sans** for small labels, dates, links and tags.
- Paper covers show a still poster. They play on hover, and on touch screens only the cover in view plays.
- Accent colour `--accent: #23426e` (deep ink blue); gold rule under the name `#f0be8c`, icy blue `#a8cfe8` in dark mode, where the owner found the gold line out of place (`--under-name`).
- Dark mode: tokens redefined under `prefers-color-scheme: dark` and `[data-theme="dark"]`; a toggle in the nav stores the choice in localStorage.
- **Dark mode text** is cool white and grey with quiet blue links. Paper titles are periwinkle (`--title: #b4bff5`), so they differ from the owner's name (white)
  and from the links (blue). The owner tried green (unprofessional), gold (out of place on the blue) and white (too like the name). Green belongs to the aurora only. By day the titles stay warm brown.
- **The toggle:** modelled on a video the owner likes (x.com/sergizal/status/2137166712927592644). A small groove (60×26 px, phones 51×22)
  with a cratered moon that is a real 3D ball: it turns exactly as far as it rolls (`images/moon.webp` is a map of its surface) and is heavy,
  so it is slow to get going and long to come to rest (`rollMoon()`). `images/switch-moon.webp` holds two still pictures for before JavaScript.
  After dark one faint wisp of northern lights sways high in the groove (`.dusk::before`, CSS only). Keep it a hint: the owner found a groove full of aurora too much.
- **To dark:** the moon rolls over the sun in one heavy, unbroken movement. Night starts to fall when it touches the sun (`TOUCH`, through `--wait`).
  The sparks fly only when a sliver of the sun is left (`SLIVER`), evenly from all around its rim, never as a burst of light.
  They curl into an even, round swirl over the whole window, go from white-hot to orange, pink and violet, then rest as small dots.
- **To light:** the same path played backwards, streaks still pointing outwards, starting at once, then pulled in harder and harder until the sun sucks in the last of them (`homeward()`),
  from orange back to bright as they return to the sun.
- **Dark mode cover:** `cover-night*.jpg` is the same photo under a purple starry sky, in `.cover::before`, and stays for as long as dark mode is on.
  The sky was separated pixel by pixel so the ridge stays natural, and stars are fine dots, never blobs.
  **If the cover photo or its crop changes, the night versions and `cover-sky.webp` must be remade.** In light mode they load once the page is quiet (`.night-ready`).
- **Page background** (the owner found flat colours too plain, then asked for subtle): fixed layers behind everything, a hint of dawn by day (`body::before`)
  and a deep night blue (`body::after`; not purple, and the owner found blue-green too green) with fine stars (`html::after`, faint behind the text so they never look like punctuation).
  Small text keeps at least 4.5:1 contrast.
- **Aurora:** dark mode only. Flowing curtains with fine rays, modelled on real footage. The owner did not want long, even bands: stretches light up,
  drift, flare and go dark in their own time (`patch_`, `flare`, `dance` in `curtain()`). Green at the hem, then teal and blue, with touches of violet in the high rays and a rosy hem when it flares.
  It runs only while the cover is on screen, is quieter behind the name, and stays in the sky through a mask of the photo's own ridge
  (`images/cover-sky.webp`, same `--at` and `--size` as the photo). With reduced motion it is one still picture.
  The opening draws the same picture behind its own mountains (`window.aurora`), quieter behind the words.
- **The burst lights the aurora:** the two must read as one movement. `wakeAurora()` in `daynight.js` tells `aurora.wake()` how far the stars have come; the curtains light up
  as the front reaches them, along the arms of the same swirl, first in the stars' orange and pink, then green. Before the first spark the sky stays dark. On the way back to light the stars take it with them.
- **Day is the paper plane, night is the stars.** Back to top, the star flies exactly the plane's path (`curve` in `flight.js`). In the opening the night journey is a constellation that a point of light draws from star to star
  (`constellation()` in `alpine.js`): one single line from 2021 to 2026, no branches, with the milestones in the same places as the plane's, so when the theme changes half-way
  the curve bends into the line and the plane folds up into the star at the same spot, and back (`bend()`). The owner wants this smooth both ways.
- There is no sun in the night opening; it fades out with the day (decided by the owner).
- Decided by the owner: the cover photo must never move, no sun, moon or light rays over the mountains, and the opening keeps playing while the theme changes.
- The page colours fade in step (typed with `@property`; give any new colour token one, and add it to the `:root` transition). Text colours flip when
  the paper passes the middle (`--flip`, set by `timeFlip()`, which repeats the curve and length of `--turn`; `FADE` in `alpine.js` has the same length).
  Without WebGL the page and photo just fade. With reduced motion the theme changes at once.

## Cover (top of page)

- The paper plane follows Richmond’s journey from NUS to working as a data scientist to NTU.
  Keep the employer out of the opening and the name larger than the captions. Each milestone’s
  `data-year` marks the start of that chapter on the flight path.
  The opening takes its byline from the heading, then fades into the original cover. It plays once on
  a fresh homepage visit or refresh. Direct section links, history navigation and reduced motion bypass
  playback. Changing the theme mid-flight fades the scene between day and night (`FADE` in `alpine.js`) without pausing or
  restarting the plane, so keep both palettes and the same terrain seed. The static photo and name remain visible without JavaScript.
- The return flight ends on the Alps photo. It replaces the current URL with `/` without reloading
  the page or replaying the intro. Reduced motion skips the flight and scrolls to the top immediately.
- Photo: the owner's twilight Alps shot. **Use the copies in `images/`; the owner does not plan to change the photo.**
  `cover.jpg` 3200×1600 (default), `cover-sm.jpg` 1600×800 (phones ≤640px), `cover-xl.jpg` 4800×2400 (≥1261px on 2× screens).
  If another size is ever needed, make it from `cover-xl.jpg`, the largest copy, and never enlarge it. The 6000×4000 original is
  kept by the owner outside this repo; only a different crop would need it.
- Shape: `height: max(16.5rem, 28.333vw)` on desktop; tablets (641–1260px) and phones have their own rules. The photo is placed from the
  top (fixed offsets in `--at`, explicit `--size`), so changing the height trims only the bottom and never moves the sky or the name.
  Do **not** use `aspect-ratio` + `min-height` here — it forced the cover wider than the screen on phones.
- The foot of the photo, day and night, and the opening melt into the page (`--mist`, `--melt`). Keep it short and mostly below the cover (`--spill`): a longer fade ate into the mountains and the owner did not want that. The owner asked for this in place of the earlier clean edge.
  While the opening plays, `--reveal` keeps the photo out of the opening's own fade (`--film-mist`).
  Breakpoints set `--photo`, `--night-photo`, `--at` and `--size` on `.cover`; both layers use them, so they always line up.
- `images/social.jpg` (1200×630) is the preview image for shared links: the same photo with the name and gold rule.
- Only the name (`<h1>`) and a short gold rule sit on the cover. No subtitle (the bio already says PhD/NTU).
- The name is centred vertically in the open sky and must never overlap the mountains, at any width.
  Its top padding is tuned per range (desktop `max(2.6rem, calc(7.32vw - 1.65rem))`, tablets `calc(4.08vw + 2rem)`, phones `5.3rem`; phone name size `min(2.05rem, 9.4vw)` so it fits at 320px).
  If you change the cover photo, its framing (`--at`, `--size`), the cover height or the name size, re-verify at widths
  320, 375, 430, 660, 768, 1024, 1150, 1300, 1440, 1920 and 2560: map the photo's skyline into the cover box and check the
  gap between the name/rule and the peaks (it was ≥38px everywhere) and that `document.documentElement.scrollWidth` equals the viewport width.

## Profile photo

- `images/profile.jpg` 800×1000 (4:5 portrait, head to waist). **Original:** `/Users/richmondsin/Desktop/Personal/Profile Photo.jpg` (6000×4000);
  crop box `(1700, 0, 4900, 4000)`.
- On desktop/tablet it is vertically **centred** against the bio text (the owner chose centred, not top-aligned). Phones stack it above the bio.

## Caching

Images that get replaced keep their filename, so their links carry a version tag
(`profile.jpg?v=3`, `cover.jpg?v=3`, `cover-sm.jpg?v=3`, `cover-xl.jpg?v=1`, `multilingual-sae.mp4?v=2`, `multilingual-sae.webp?v=2`, `social.jpg?v=1`, `lazy-agents.webp?v=2`, `cover-night.jpg?v=1`, `cover-night-sm.jpg?v=1`, `cover-night-xl.jpg?v=1`, `moon.webp?v=1`, `cover-sky.webp?v=2`, `switch-moon.webp?v=1`). **Bump the tag whenever you replace a file**,
or browsers keep showing the old one.

## Content rules (decided by the owner)

- No phone number anywhere on the site. Email, Google Scholar, LinkedIn and GitHub links are fine.
- Do not mention DSO National Laboratories (role and awards were removed on purpose).
- Bio: "PhD candidate in AI at NTU (linked), supported by the AISG PhD Fellowship. I'm grateful to be supervised by
  Prof. Soujanya Poria (linked) in DeCLaRe Lab (linked, https://declare-lab.github.io/)." Research interests stay general:
  reasoning and efficiency in LLMs, AI agents, embodied AI, interpretability. NUS is plain text (no link).
- Publications are grouped **by year** (2026, 2025, 2024), each with grey `#` keyword tags. Not split into selected/preprints.
- The sparse-autoencoder paper (arXiv 2507.18918) is labelled "Preprint" and has a short summary like the other papers. Its repo and page are `Multilingual-SAE`.
- The official degree title in Education stays "Ph.D. in Electrical and Electronic Engineering (AI Research)".
- Awards follow the owner's LinkedIn honours list: three most recent shown, the rest behind "Show more awards". Leadership sits in the same section.
- The name appears on the cover. The menu bar has centred links and a dark mode button. On phones,
  Experience, Education and Awards are under More. No background music (tried and dropped).
- Each paper has one venue label. Paper titles and covers are not links; the links are in the row below the authors.
- Every paper lists the owner as "Richmond Sin Jing Xuan", including the wound healing one (IEEE prints "Richmond J. X. Sin").
- The wound healing paper has no code or data online (confidential) and no PDF link.
- Keep the writing plain: no em dashes in visible text.

## Related places (not in this repo)

- **GitHub profile README:** repo `richmondsin/richmondsin`. Personal, general tone (no NTU/supervisor/papers there).
  Banner `banner-alps-hd.jpg` is 3000×900 from crop `(0, 690, 6000, 2490)` of the same Alps original, with "Richmond Sin" in
  Cormorant Garamond 500 and a gold rule. GitHub caches README images, so give a changed banner a **new filename**.
- **LinkedIn banner:** `/Users/richmondsin/Desktop/Personal/LinkedIn banner.jpg`, 3168×792 from crop `(0, 820, 6000, 2320)`, no text.
- **arXiv profile** homepage URL points to https://richmondsin.github.io/.
