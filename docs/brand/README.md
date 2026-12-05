# wc-view brand

The coral mark pairs an open document frame with a stepped line that represents
feedback anchored to a passage. The wordmark keeps the lowercase `wc-view` name
in JetBrains Mono Medium (500), with its hyphen.

[Brand tokens](brand.json) use the [design system palette](../../wc-view%20Design%20System/tokens/colors.css).
The mark uses coral `#F26A4B`, the cover uses charcoal `#121212`, and the icon tile
uses `#1C1C1C`. The lockups set the name in warm off-white `#EDEBE4` on dark
surfaces and charcoal on light surfaces.

| Asset | Use |
| --- | --- |
| [Mark](../assets/mark.svg) | Standalone mark on dark surfaces |
| [Dark lockup](../assets/logo-dark.svg) / [Light lockup](../assets/logo-light.svg) | Horizontal logos for dark and light backgrounds |
| [App icon](../assets/app-icon.png) / [Favicon](../assets/favicon.svg) | 512 × 512 plugin icon and scalable icon for compact placements |
| [Project cover](../assets/project-cover.webp) | 1280 × 720 project-card image |

## Edit and render

The SVGs in `docs/assets/` are the editable vector sources. Keep the mark
geometry in sync across the mark, lockups, and favicon. Both lockups use glyph
outlines from JetBrains Mono Medium so they render independently of local fonts.
Allow at least half the mark's height as clear space around a standalone lockup.

Use hiatelier 0.6.0 from the repository root. The [designs](designs/) use the
same SVG sources for the app icon, cover, and lockup proofs.

```sh
for design in docs/brand/designs/*.json; do
  hiatelier validate "$design" || exit 1
done

hiatelier render docs/brand/designs/app-icon.json -f png -o "$PWD/docs/assets/app-icon.png"
hiatelier render docs/brand/designs/project-cover.json -f webp -q 92 -o "$PWD/docs/assets/project-cover.webp"
hiatelier render docs/brand/designs/logo-dark.json -f png -o /tmp/wc-view-logo-dark.png
hiatelier render docs/brand/designs/logo-light.json -f png -o /tmp/wc-view-logo-light.png
```

The project cover centers a 260 × 260 mark box at `(640, 360)` on a 16:9 canvas.
Use the same placement and centered crop for companion project covers.
