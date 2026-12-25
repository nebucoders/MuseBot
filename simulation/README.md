# MuseBot AI museum tour

A 3D simulation of the final MuseBot AI leading a student and a toddler past a Daruma doll, Matryoshka dolls and a Nakshi Kantha.

## Open it

Download the whole `simulation` folder and open `index.html` in Chrome, Edge or Firefox. It works offline.

| Control | What it does |
|---|---|
| Pause / Play | Stops or resumes the tour |
| Start, 1, 2, 3 | Jumps to the entrance or a stop |
| View | Switches between Orbit, Follow MuseBot and Free fly |
| Speed | Changes the tour speed |
| Motion feedback | Shows or hides footsteps, arrows and live motion figures |

Drag to turn the camera, scroll to zoom and press **R** to reset it. In Free fly, use **W A S D** to move and **Q / E** to go down and up.

## Change it

Install [Node.js](https://nodejs.org) 18 or newer, then:

```bash
npm install
npm run build
```

Edit the files in `src/`, not `app.js`. `npm run embed-model` rebuilds `musebot-model.js` after you replace `assets/MuseBot.glb`.

Built with [three.js](https://threejs.org) (MIT license) and [esbuild](https://esbuild.github.io).
