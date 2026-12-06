# Team Genesis website: 3D redesign

Static build of the new site. `index.html`, `photos/` and `assets/` are the whole deployable page (about 400 KB plus three.js from cdnjs).

`src-3d/` holds the source: `site.src.html` plus the procedural robot models (`rkp3d.js`, `lfr3d.js`) and lab set (`dressing.js`). Rebuild with `node build-site.mjs` from a folder that also contains `photos/` and `assets/`.

This branch is separate from `main`, which still serves teamgenesisvitc.in.
