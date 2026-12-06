# Team Genesis website

The site at https://teamgenesisvitc.in/: one page, a three.js scene of the lab with procedural models of RKP and the line follower, and eight full-screen scenes that snap as you scroll.

## Develop

```
npm install
npm run dev       # http://localhost:5173
npm run build     # writes dist/
npm run preview   # serves dist/ on http://localhost:4173
```

## Layout

- `index.html`: the page markup and copy.
- `src/main.js`: the scene, the story timeline and the scroll playhead.
- `src/rkp3d.js`, `src/lfr3d.js`: the robot models, built from geometry in code (no model files).
- `src/style.css`: all styles.
- `public/photos/`, `public/assets/`: the four team photos and the logo.

## Deploy

Cloudflare Workers serves `dist/` as static assets (`wrangler.jsonc`). `npm run deploy` builds and deploys; the manual GitHub workflow does the same.

The previous React site is in the git history before this commit and on the other branches.
