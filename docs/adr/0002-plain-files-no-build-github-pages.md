# Plain files with no build step, published on GitHub Pages

The tool is plain files: an `index.html` page, the simulation in its own `engine.js` loaded with a normal `<script src>`, and Chart.js as a vendored, version-pinned UMD bundle in the repo (not a CDN), so a double-click works offline and charts never come up blank because a CDN is unreachable. No npm, no bundler, no framework. It must open with a double-click and be quick to change, and it is small. The engine is a separate file so it can be tested with `node --test`, which needs no dependencies. React + Vite and a Unity EditorWindow were considered and rejected for now as slower to build and to open. Revisit if the tool grows past what a few files handle comfortably.

The repo is public so GitHub Pages works on the free plan (Hatem publishes his other pages the same way). It holds no secrets.
