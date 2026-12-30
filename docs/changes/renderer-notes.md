# Renderer audit · 30 December

Checked source at 9ac40bc. Line references below are relative to src/ unless specified. This was a source and recorded-results audit. No new GPU run. The installed version file read 0d141bd during inspection. Hardware counters and saved player settings can differ.

## What the player actually sees

- desktop/main.cjs:5–9 requests the high-performance GPU and opens fullscreen. 1600 × 900 is the nominal window size. The actual viewport comes from innerWidth and innerHeight in CSS pixels. F11 and a saved windowed preference can change it.
- main.js:16–24 seeds High, 75° vertical FOV and a camera clipping range of 0.05–1500 m. ui/index.js:8 calls ui/settings.js:3–15, which sets **Ultra on desktop**, 100% render scale, then applies saved choices from warm-water-settings-2. ui/screens.js:174 allows 50–100% in five-point increments and FOV 60–100°. player/view.js:41–43 adjusts the live FOV for movement and optics.
- main.js:93–95 checks each 120 eligible playing frames. A mean slower than 1/38 second reduces quality one tier and can repeat. Startup copies the current preset, even if saved. A different selection during play disables further steps once observed. The automatic change emits settings without persisting the reduced preset. Hidden, paused and held benchmarks do not exercise normal adaptation.
- cine/post.js:68–78,91–93 and lib/three.module.js:15472–73 set each drawing-buffer axis to floor(CSS axis × min(devicePixelRatio, preset cap) × render scale × low adjustment). Low adjustment is 0.8 **again** for Low at DPR ≤ 1, otherwise 1. The HDR composer uses those buffer dimensions with composer ratio 1. main.js:46 handles resize. No fixed 1080p target or separate temporal upscaling stage. A hidden inactive campaign can shrink to 64 CSS pixels during another operation.

For a 1920 × 1080 CSS viewport, DPR 1 and scale 1, Low requests 1228 × 691, all others 1920 × 1080. At DPR 2 the same viewport requests 1536 × 864 on Low, 1920 × 1080 on Medium, 2880 × 1620 on High/Ultra. A physical 3840 × 2160 display at 200% OS scaling can therefore show a 1620p scene even on Ultra. Confirm in the running renderer with getPixelRatio(), getDrawingBufferSize() and cine.post.composer.readBuffer before diagnosing texture quality.

## Presets

Source is cine/post.js:13–19,60–93. Values are requested settings, subject to device limits. The WebGL canvas requests antialiasing, but the initial scene renders into a separate half-float HDR target with its own depth texture and sample count.

| Preset | DPR cap | Scene AA | Shadow cascades × tile width, reach | Blocker/filter taps | GTAO slices × steps | Shaft steps | SSR steps/range | Mirror factor |
|---|---:|---|---|---|---|---:|---|---:|
| Low | 0.8 | 0 MSAA, final edge filter | 2 × 1024, 70 m | 3/4 | off | 0 | off | 0 |
| Medium | 1 | 2× MSAA | 3 × 1024, 120 m | 4/7 | 1 × 5 | 0 | off | 0 |
| High | 1.5 | 4× MSAA | 3 × 2048, 170 m | 6/12 | 2 × 6 | 14 | 16/40 | 0.4 |
| Ultra | 1.5 | 0 MSAA, TAA | 4 × 2048, 260 m | 8/14 | 2 × 8 | 22 | 28/70 | 0.6 |

- cine/post.js:21–57 renders the mirror and far scene (4–16000 m), clears depth, then renders the near scene. It combines ambient occlusion and optional shafts, temporal history, exposure, conditional depth of field, bloom and final grading. Bloom starts on Medium. High and Ultra enable cinematic depth of field when aperture warrants it. No shaft pass when its contribution is zero.
- Only Ultra jitters the projections with a 16-position Halton cycle. cine/grade.js:12–27 uses camera reprojection, five history reads and a 3 × 3 clipping neighbourhood. Current-frame weight is 7–14% in the world and 16% for same-screen-coordinate weapon pixels. No per-object velocity buffer. Motion softness on moving hands or traffic can survive the 0.55 final sharpen. Camera cuts reset history. See cine/index.js:25, cine/post.js:25,89 and cine/grade.js:55–65 for edge filtering, sharpen and grade.
- cine/csm.js:5–36 and cine/gi.js:25–37 implement a texel-snapped 2 × 2 directional atlas using BasicShadowMap storage and custom blocker search and variable penumbra filtering. Low and Medium normally refresh alternate frames, High and Ultra every frame, with cuts forcing updates and fully underground suppression where supported (cine/index.js:21–27). Light-volume tests are independent of camera visibility.
- world/surface.js:6,13–18 packs available scans into two mipmapped arrays with 512/512/1024/2048-pixel layers. Minification is trilinear, magnification linear, requested anisotropy 8× except Ultra 16×. Procedural layers and foliage request up to 8× (world/textures.js:130–145), scanned props up to 8× (core/props.js:20–31). world/material.js:10,39–50,183 switches shader defines and arrays. High/Ultra blend offset samples on selected materials to break repetition. Texture layer resolution and frame resolution are separate costs.
- cine/sky.js:53 supplies FogExp2 with nominal density 0.0009. cine/look.js:21–58 replaces stock fog with directional haze and integrated height attenuation. Default air uses a −9 m reference, 13 m falloff, base 0.00012, low contribution 0.0006 and another 0.00012 beyond 1500 m. City shading also multiplies by fog colour.

## Standalone Baths and full-scale city

world/maps/index.js:5–6 selects Abanotubani for standalone Baths. City inherits Baths in world/maps/city.js:11–14. Both use the dawn fallback (cine/look.js:7–8,21), with initial sun 118°/19°, strength 7.6. The campaign updates the sun, sky, ambient light and fog density multiplier 1 + 5 × cloud (city/weather.js:113–158). Its clock starts at 6.85 hours unless restored. The standalone scene lacks that campaign weather loop.

world/index.js:57–66,84–86 loads the surveyed extension only in the full-scale layout. Standalone Baths keeps resident detail. Campaign streams detail and keeps proxies, collision and the static layer. world/lod.js:3–8 gives mid/near/shadow ranges of 62/0/0, 80/20/0, 120/34/60, 190/52/90 m before cell and zoom adjustments. world/detail-stream.js:12–32 prefetches ahead of vehicles and evicts beyond a wider margin.

## Evidence and limits

- Scene counters in cine/post.js:24–34 include mirror, backdrop, shadow submissions and near scene before subsequent fullscreen passes. There is no universal draw-call cap. The complete frame budget at 60 Hz is 16.67 ms.
- Full-scale Baths approaches, packaged 0d141bd, High 1280 × 720, 66 sparse samples in shots/benchmark/abanoC/stats.json, ranged from 422 to 1163 calls and 1.38 to 4.71 million triangles. Sorted middle entry was 830 calls and 4.08 million triangles. This is the city. tools/test-visual-benchmark.mjs:107 explicitly launches survey with mission stairs. Capture readback makes these poor FPS estimates.
- For subsequent matched standalone and campaign counters at 2560 × 1600, see [the opening audit](opening-scenery.md) and the cbe14cb release in LOG. For that comparison use tools/perf.mjs with --page "?mission=baths" and the same quality and actual buffer size. tools/budget.mjs launches the city even without --survey. Its default compact result should not be labelled standalone.
- In the linked-summit development drive around 4fe0a34, High 1080p, RTX 5060 Laptop, 594 frames over 97.6 m, median GPU time was 11.53 ms and p95 frame interval 21.2 ms. Sampled renderer stacks accounted for 63.2% including 25.2% in shadow submission, versus 8.8% for simulation and 21.6% idle. These nested shares include profiling overhead. The follow-up 55c0745 matched 1600 × 900 High probe reduced the Baths city view from 1208 to 1107 calls, 500 to 473 shadow submissions and 5.42 to 4.15 million triangles. Frozen timings varied by location. These are older observations, not current release guarantees.
- The 4K trials in docs/changes/rebuild-budget.md:43–64 show GPU saturation. At lower resolutions test submission, material switches and cascades as well as GPU time. Compare identical cameras, clock, motion and resolution first. For suspected blur compare High and Ultra at equal buffer sizes and inspect motion alongside stills. For performance use the GPU queue with tools/budget.mjs --drive 1080 --cpu and record the actual preset separately from the launch default.
