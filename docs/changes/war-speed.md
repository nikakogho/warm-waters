# What the district war costs in speed

2026-12-30, source 16d96fa, High, RTX 5060 Laptop GPU. `tools/test-war-speed.mjs`, hidden window, uncapped intervals.

**An untouched district costs about 0.6 to 1.8 ms a frame more than the same district freed. Rebel and Partisan differ by 0.2 to 0.4 ms in an untouched district, less than the walks scatter. No soldier system is a hot spot. Nothing in the game was changed.**

## Method

- One process holds all eight settings of a size, three walks each, forwards and then backwards, after a first round that is not counted. Same 46 m of pavement in each district, real forward input along a nav path, 13:00, gun stowed, invulnerable.
- Freed means `war.win(district)`; untouched restores the progression from before it. The player is brought up the street from 210 m so that places fill as they do in play.
- Values are means of three walks, brackets the lowest and highest walk. "In view" means inside the camera's cone, also behind houses. CPU is the time inside our update and render calls; "city systems" includes street traffic and all army systems.

## 1280x720

| District | Level | State | Soldiers within 75 / 150 / 240 m | in view | Draw calls | Mtri | Interval p50 ms | p95 ms | Frames over 50 ms | CPU ms | drawing | AI | bodies | city systems |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rustaveli | rebel | untouched | 8 / 23 / 30 | 11 | 819 | 1.75 | 14.2 (14.1-14.3) | 15.7 (15.7-15.7) | 0/0/0 | 13.4 | 11.26 | 0.40 | 0.39 | 0.57 |
| Rustaveli | rebel | freed | 0 / 3 / 7 | 0 | 764 | 1.50 | 12.5 (12.3-12.8) | 13.8 (13.6-14.0) | 0/0/0 | 11.8 | 10.10 | 0.19 | 0.28 | 0.50 |
| Vera | rebel | untouched | 6 / 23 / 37 | 4 | 494 | 1.21 | 10.9 (10.8-10.9) | 12.7 (12.6-12.7) | 0/0/0 | 10.2 | 8.19 | 0.43 | 0.39 | 0.52 |
| Vera | rebel | freed | 0 / 0 / 7 | 0 | 488 | 1.14 | 10.3 (10.2-10.4) | 11.8 (11.7-11.9) | 0/0/0 | 9.5 | 8.09 | 0.17 | 0.26 | 0.38 |
| Rustaveli | partisan | untouched | 11 / 26 / 34 | 17 | 832 | 1.84 | 14.4 (14.1-14.8) | 16.0 (15.7-16.5) | 0/0/0 | 13.6 | 11.33 | 0.43 | 0.45 | 0.61 |
| Rustaveli | partisan | freed | 0 / 4 / 8 | 0 | 765 | 1.50 | 12.8 (12.7-13.0) | 14.1 (13.9-14.3) | 0/0/0 | 12.0 | 10.23 | 0.19 | 0.27 | 0.53 |
| Vera | partisan | untouched | 8 / 26 / 41 | 5 | 503 | 1.19 | 11.3 (11.1-11.4) | 13.2 (12.9-13.5) | 0/0/0 | 10.6 | 8.42 | 0.48 | 0.43 | 0.56 |
| Vera | partisan | freed | 0 / 0 / 7 | 0 | 489 | 1.13 | 10.2 (10.0-10.3) | 11.7 (11.6-11.9) | 0/0/0 | 9.4 | 7.98 | 0.17 | 0.26 | 0.39 |

22,128 frames, none over 50 ms.

## 2560x1440

| District | Level | State | Soldiers within 75 / 150 / 240 m | in view | Draw calls | Mtri | Interval p50 ms | p95 ms | Frames over 50 ms | CPU ms | drawing | AI | bodies | city systems |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rustaveli | rebel | untouched | 10 / 23 / 31 | 13 | 820 | 1.75 | 14.2 (13.9-14.5) | 15.6 (15.5-15.9) | 0/0/0 | 13.3 | 11.19 | 0.40 | 0.39 | 0.59 |
| Rustaveli | rebel | freed | 0 / 4 / 7 | 0 | 762 | 1.51 | 12.7 (12.4-13.0) | 13.9 (13.6-14.2) | 0/1/0 | 11.8 | 10.16 | 0.19 | 0.27 | 0.48 |
| Vera | rebel | untouched | 7 / 22 / 37 | 5 | 500 | 1.26 | 11.1 (10.8-11.3) | 12.9 (12.7-13.0) | 1/0/0 | 10.4 | 8.32 | 0.43 | 0.41 | 0.50 |
| Vera | rebel | freed | 0 / 0 / 7 | 0 | 485 | 1.13 | 10.2 (10.1-10.2) | 11.8 (11.7-11.8) | 0/0/0 | 9.5 | 8.00 | 0.17 | 0.25 | 0.39 |
| Rustaveli | partisan | untouched | 9 / 23 / 31 | 12 | 822 | 1.80 | 14.4 (14.2-14.5) | 15.8 (15.6-15.9) | 0/0/0 | 13.5 | 11.39 | 0.36 | 0.40 | 0.60 |
| Rustaveli | partisan | freed | 0 / 4 / 8 | 0 | 760 | 1.49 | 12.6 (12.4-12.8) | 13.9 (13.7-14.1) | 0/0/0 | 11.9 | 10.17 | 0.20 | 0.27 | 0.52 |
| Vera | partisan | untouched | 9 / 26 / 42 | 5 | 509 | 1.26 | 11.4 (11.3-11.6) | 13.3 (13.2-13.3) | 0/0/0 | 10.7 | 8.52 | 0.48 | 0.44 | 0.56 |
| Vera | partisan | freed | 0 / 0 / 7 | 0 | 487 | 1.13 | 10.3 (10.3-10.3) | 11.8 (11.8-11.9) | 0/0/0 | 9.5 | 8.06 | 0.18 | 0.26 | 0.39 |

22,031 frames, two over 50 ms (51 and 54 ms, one untouched, one freed). Our own code took 13 ms in each of them, so the rest was spent outside it. Cause unknown.

The intervals equal those at 720p because the CPU sets the pace. A separate round (one walk a setting, 0d27d3c) confirmed that the 3D target really was 2560x1440 and read 7.0 to 10.0 ms of GPU time a frame, against 5.5 to 9.8 at 720p. These timers may include the card waiting for the CPU: take them as upper limits. They show no clear cost of the war.

## Where the time goes

- Drawing is 80 to 85 % of the CPU time. In Rustaveli the war adds about 60 draw calls and 0.24 to 0.34 million triangles, and 1.0 to 1.2 ms of drawing. In Vera, where fewer soldiers are in view, 0.1 to 0.5 ms.
- AI goes from 0.2 to 0.4-0.5 ms, bodies from 0.3 to 0.4-0.45 ms.
- Army systems, untouched, mean of all 720p walks: traffic and everything else in `life.js` 0.35 ms (0.29 freed), routine 0.030, presence 0.019, informants 0.013, depots 0.008, roofs 0.005, outposts 0.003, raids 0.002. The browser clock is coarse, so the smallest are only orders of magnitude. Highest single update 4.0 ms (`life.js`).
- V8 profile (`--profile`): the drawing time is spread over three.js itself, no function of ours stands out.

## First visits

The first draw in Rustaveli after loading took 462 to 496 ms and brought 25 or 26 new shader programs; the first freed view 70 to 91 ms, the first in Vera 52 to 84 ms. That is with the driver's shader cache filled by earlier runs, and not only compilation. It fell on the staged arrival, not on a walk. A cold cache was not measured.

## A lead, not a fix

Lorry windscreens (`vehicles/cab.js`) and car windows (`vehicles/occupant.js`) are transparent and double-sided, so three.js draws each twice and derives its program again every time. `forceSinglePass` changed no pixel by more than 1 of 255 in two views, which is what two identical frames differ by. The gain was 0.4 to 0.6 ms at most: that probe wrongly also drew eight placement ghosts which normal play removes. Measure it alone, and compare pictures close to a lorry, before changing it.

## What this does not show

- Not the frame rate a player sees: no display, no vsync, window hidden.
- Calm streets only. No fight, alarm, chase, raid, driving, rain or night. All walks stayed calm.
- Two stretches of 46 m, not the densest corner of a district, and only "untouched" and "freed", nothing in between.
- One fast laptop, development build, High. Not Ultra, which is the desktop default, no slower CPU, no memory figures.
- Other agents worked on the same machine. The walks agree within about 0.7 ms, which is also the smallest difference to trust.

Repeat: `node --no-warnings tools/gpu.mjs tools/test-war-speed.mjs LABEL [--1440] [--reps=3] [--profile]`. A full run of a size takes about 8 minutes, `--reps=1` about 4.
