# BLOCKFRAME — Cinematic Lighting (`src/engine/lighting/lightingEngine.ts`)

## Four-Layer Lighting Rig
Every scene supports:
1. **Key Light** (`DirectionalLight` with calibrated PCF soft shadows in `preview`/`high`/`final`).
2. **Side Fill Light** (`DirectionalLight` softening shadows without flattening contrast).
3. **Hemisphere Ambient** (`HemisphereLight` for sky/ground color bounce).
4. **Rim / Back Light** (`DirectionalLight` carving crisp silhouette separation on blocky hair/shoulders).
5. **Practical Lights** (`PointLight` / `SpotLight` arrays placed cleanly for hallway pools, locker interior glows, floor lamps, and streetlights).

## Mood Profiles (`LIGHTING_MOOD_PROFILES`)
`warm-welcoming`, `cold-isolated`, `suspenseful`, `mysterious`, `emotional`, `dramatic`, `playful`, `comedic`, `peaceful`, `nighttime-cinematic`.

## Location Consistency
Scenes sharing a `locationId` and base `preset` retain consistent color temperatures, fog depth, and exposure while allowing localized practical pools to highlight key reveals.

## Exposure & Contrast Calibration
- ACES Filmic tone mapping with restrained exposure (`1.00–1.10`) prevents blown-out plastic highlights.
- `contrastRatio` is reported on `BuiltLightingRig` (`keyIntensity / hemiIntensity`) so QA diagnostics can flag flat lighting automatically.
