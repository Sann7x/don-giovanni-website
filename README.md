# Ristorante Don Giovanni Leipzig: website redesign (concept)

A private concept for a new website for Ristorante Don Giovanni Leipzig. It is not the restaurant's official site.

- `index.html`: the stable version, a single file with the photos and fonts built in
- `test.html`: the sandbox for new ideas (3D pizza, Google Sheet menu, gift vouchers, map)
- `site/`: production build (WebP images, self-hosted fonts, .htaccess)
- `source/`: templates, menu data, build scripts, the Blender model (`source/blender`) and tests
- `AUDIT.md`: audit and legal notes

Build: `python3 -I source/build.py <photos dir> source/fonts <out dir>` (add `test` to build test.html only).

Keep this repository private. The photos are copies from the restaurant's current site and are not licensed for reuse.
