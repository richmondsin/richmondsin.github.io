# richmondsin.github.io

My research portfolio, a single static page served by GitHub Pages.

## Updating

- **Text:** edit `index.html`. Sections are marked with `<!-- ===== Name ===== -->` comments.
- **Photo:** replace `images/profile.jpg` (square crop, ~400px).
- **Paper figures:** drop a figure per paper into `images/` (16:10 works best) and update each `<img src="...">` in Publications.
- **New paper:** copy a `<div class="pub">` block. Add `featured` to the class to highlight it.
- **News:** add an `<li>` at the top of the News list.

Preview locally with `python3 -m http.server` and open http://localhost:8000.
