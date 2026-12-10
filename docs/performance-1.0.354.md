# Rendering workload reduction — 1.0.354

- Story: remove eight duplicate blurred SVG backdrop images; use lightweight gradients. Defer inline factory parsing until its chapter approaches the viewport. Read line geometry before writing reveal styles, remove blanket layer-promotion hints, and skip painting distant chapter contents.
- Creator: replace the duplicate blurred full-scene background with a gradient. Coalesce preview rebuilds to one per animation frame; cancel stale work when switching stages. Do not re-run the wardrobe body warp when mapped slider values are unchanged.
- Homepage: reduce ambient bubbles from 16 to 10, contain per-factory layout/style, and batch initial map placement instead of fitting on every inserted factory. Retain synchronized float animation and offscreen pausing.
- Game: pause CSS and factory SVG animation when the page is hidden; avoid redundant disabled-state writes. Keep the game simulation and foreground frame cadence unchanged.

Validation: 29 Node regressions pass. Browser checks cover story scrolling through START, name flow, live body-slider preview, 13-factory homepage layout, and game startup. The available browser's idle milk-opening scene measured approximately 60 FPS, 0 slow frames, and 0.51 ms average main update before changes versus 0.52 ms after (normal measurement variance). This idle scene was not the bottleneck; no FPS improvement is claimed from that sample. Safari-specific performance under sustained gameplay still requires observation on the affected device.
