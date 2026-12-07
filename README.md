# Marble Drift

A pseudo-3D marble roller on a winding sky road. It's a single `index.html` file with no engine or WebGL, just a 2D canvas.

**Play:** open `index.html` in a browser.

**Mechanics sandbox:** `level/index.html` (served at `/level/`) is a separate test track for new level ideas, kept apart from the game: stairs and trenches, pistons, crumbling tiles, jump pads, speed strips, crosswind, lights-out, banked turns and hills, a half-pipe that closes into a tube, a corkscrew, zero-g floor/ceiling flipping and loop-the-loops. Pick any section from its menu; Esc pauses, R restarts the section. Its renderer is more general than the game's: the track can bend, twist and curl, the camera rolls with it, and the physics stays the game's flat-road physics in track space.

- **Phone:** tilt to steer and tap anywhere to jump. The angle you hold the phone at when you tap to start is centre. The **Steer** button on the title and game-over screens switches to drag steering, where you drag to steer and quick-tap to jump.
- **Desktop (mouse / trackpad):** move the mouse left and right to steer: the ball moves by however far you move (relative sideways movement, lightly eased; tune with `MOUSE_SENS` and `MOUSE_EASE`). During a run the pointer is locked so it never hits the screen edge; Esc frees it and a click takes it back. Click to jump.
- **Keyboard (fallback):** ← → or A / D steer, Space / W / ↑ jump, V switches view.
- **View:** the **View** button on the title and game-over screens (or V) switches between *Ball centred* (the default), where the camera locks onto the ball so it stays in the middle of the screen and the road slides under it, and *Follow ball*, where the camera loosely follows and the ball moves around the screen. Your choice is remembered.
- You only fall when nothing is under the ball. Hanging a little over the edge of a hole, or clipping its corner, is fine. Jump over gaps, steer around or hop onto raised pillars, and collect ◆ gems for +25 points. The ball rolls at a constant speed; the track gets harder the further you go.
- Every 260 tiles you reach a new level, each with its own sky, weather and road colours: Sunset, Dusk (the sun sets), Moonlight (the moon rises, shooting stars), Thunderstorm (rain and lightning), Aurora, Deep Space (planets and nebulae) and Dawn (the sun rises). After Dawn it loops back to Sunset.
- If you crash, you retry from the start of the level you reached, with the score you had when you got there. The game-over screen has a **Retry** button and a **Restart from level 1** button (keyboard: Space / R).

## Intro

The title screen plays itself: the real game, with a bot steering along the track's guaranteed-safe lane and auto-jump always on. It's silent, collects gems, and quietly starts over if it ever slips (or when it reaches the end of the first level). Press Play for a fresh run.

## Getting comfy (tilt)

With tilt steering on a phone, Play and Retry first show a short "get comfy" countdown: hold your phone straight, in a comfortable position, and whatever angle it's at when the countdown ends becomes centre. Tap to skip it. Drag steering and keyboards start straight away.

## Power-ups

Glowing orbs on the safe path, about every 80–140 tiles. Most have a number of uses and last until they're spent, so you never waste one; the magnet runs for 10 seconds instead. The uses (or seconds) left ride under the ball, and the glow pulses on the last use (or last 2 seconds). Picking up one you already have adds uses (up to double).

- **Auto-jump** (green, 4 jumps, rare): spots holes and blocks ahead and jumps for you, timing the jump so you land safely. You still steer.
- **Smash** (orange, 5 blocks): crash straight through raised blocks. Holes still kill you.
- **Magnet** (blue, 10 s countdown): gems within 3 columns fly to you.
- **Shield** (violet, 1 use): saves you once. Crash into a block and it pops you up on top. Fall into a hole or off the road and it bounces you out and steers you to the nearest solid floor.

## Look

The look is lo-fi: a warm yellow sun and an icy white-blue moon, both plain discs with a big soft glow; stars with glowing auras (the brightest have light spikes); wispy drifting clouds (soft streak sprites tinted for each level), aurora light curtains, a light haze near the horizon and a vignette. The far end of the road dissolves into the sky over its last 16 rows instead of stopping at a hard edge.

Like the road, the sky is all maths: no image files. Clouds are fractal noise, lit from the sun or moon's direction (glowing undersides at sunset, silver edges by moonlight, plus a second lightning-lit version of the storm clouds that flashes in). The sun is a limb-darkened disc, the moon a plain glowing white disc, the ringed planet a banded sphere whose ring passes behind and in front of it, and deep space has a warped-noise nebula with dust lanes. The heavy per-pixel maths runs once, a few milliseconds per frame in the background, into images; each frame then only slides, cross-fades and copies them (two drifting cloud layers for depth, a quarter-size sky buffer for the soft parts). The aurora is rendered once as a very long, low-resolution curtain and squeezed onto the screen, so it reads as smooth blurry light; two layers drift and breathe. The road's haze and vignette are baked into each tile's colour, and the road is drawn without allocating memory each frame.

## How it draws 3D

- **Perspective:** screen position = world position × `S / distance`.
- **Curves:** the track data is a straight 7-wide grid. Each point is pushed sideways and up by `distance²` times a slowly changing sine before drawing, so the road bends and climbs into the sky.
- **Blocks:** each tile is drawn as a top face plus front and side faces that hang below it, drawn far to near.
- **Marble:** 40 stacked circles, each smaller, brighter and nudged toward the light, with no lighting math.

## Fair tracks

The track is random, but the generator guarantees a path a human can follow:
- The safe lane moves one column at a time and holds for a few rows between moves.
- Full-width gaps always leave enough floor after them to land and jump again.
- Every section ends on solid floor, followed by a short stretch of plain floor.
- The safe lane (and the gems on it) wanders towards a new column each section, away from the far edges, so you keep moving across the road.
- Tall blocks come up regularly: hurdle rows across open and narrow sections, more pillar and plateau sections, and never more than ~60 rows without some.

`node tools/fairness-check.js` (needs Playwright) generates tracks and searches them with human-like limits: a decision every 0.1 s, slower steering and a hitbox margin. It reports any section that can't be passed.

## Credits

Icons from [Lucide](https://lucide.dev) (ISC licence).
