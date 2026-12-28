# Piccione

Launch game made for phones. A gondolier whacks a fat pigeon through the canals of Venezia, Murano, Firenze and Roma. Time the hit, steer, dive onto parasols, let opera singers throw you on.

![Piccione](preview.jpg)

Play it at https://flwe.nl/piccione/. Every push to `main` publishes it (`.github/workflows/publish.yml`), without `tools/`, `README.md` and `package.json`.

Static files, no build step. Run with `npm start` and open http://localhost:3013.

| Part | How it works |
| --- | --- |
| Flight | Rapier moves the pigeon, walls, bridges and everything that can be smashed; bounces, skipping and drag are in `src/sim.js`. Bread makes him heavier: heavier hits harder and loses less speed. |
| Levels | 32 in four regions, each with a goal and two extra stars, a boss per region and an endless canal behind it. |
| Growth | Ten upgrades and nine hats. New ones open as levels are finished. |
| Touch | Slide steers 1:1 from wherever the finger lands. Flicks count at any moment: up flaps, down slams. A tap or a second finger flaps too. |
| Mouse, keys | He follows the pointer, click flaps, right click slams, E is espresso. Arrows or WASD and space also work. |
| Mercy | Missing a level more than twice brings a tailwind. |

## Files

- `src/data.js` regions, levels, upgrades, hats (balance lives here); `src/level.js` lays out a canal
- `src/sim.js` the flight without graphics; `src/save.js` progress
- `src/gfx.js` renderer, material, sky, water; `src/geo.js` shapes and clay sculpting; `src/models.js` characters and things; `src/town.js` palaces and skylines
- `src/world.js` draws a flight; `src/map.js` the map; `src/audio.js` sound and music; `src/main.js` camera, touch, panels

## Tools

- `npm test` lets three bots of different skill play the whole game
- `node tools/touch.mjs <dir>` plays with real touches in a phone-sized browser
- `node tools/mouse.mjs <dir>` does the same with mouse and keyboard on a desktop screen
- `node tools/listen.mjs <dir>` records the music and measures pitch and brightness
- `node tools/play.mjs <dir> a|0|1|2|3 [w h]` takes pictures of the start or a region; `tools/studio.html` shows all models
- `?dev` in the address exposes `window.P`

Libraries in `vendor/`: three.js r180 (MIT), Rapier 0.19.3 (Apache-2.0).
