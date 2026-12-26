# BLOCKFRAME — Camera System (`src/engine/camera/cameraEngine.ts`)

Extends the original Three.js deterministic camera controller without replacing the renderer or breaking existing scene schemas.

## Supported Shot Sizes (14)
`extreme-wide`, `establishing-wide`, `full-body`, `medium-wide`, `medium`, `medium-dialogue`, `medium-close-up`, `close-up`, `extreme-close-up`, `insert`, `reaction`, `two-shot`, `over-the-shoulder`, `pov` (plus legacy aliases `wide-action`, `low-angle-hero`, `high-angle`, `orbit`, `static`).

## Supported Camera Angles (11)
`eye-level`, `low-angle`, `high-angle`, `ground-level`, `birds-eye`, `overhead`, `dutch`, `profile`, `three-quarter`, `rear-tracking`, `front-tracking`.

## Supported Composition Rules (13)
`rule-of-thirds-left`, `rule-of-thirds-right`, `center`, `symmetrical`, `leading-lines`, `negative-space`, `foreground-frame`, `layered`, `balanced`, `subject-isolation`, `depth-based`, `frame-within-frame`, `off-center`.

## Supported Camera Movements (23)
`static`, `dolly-in`, `dolly-out`, `track-left`, `track-right`, `track-forward`, `track-backward`, `pan`, `tilt`, `orbit`, `arc`, `crane-up`, `crane-down`, `pedestal-up`, `pedestal-down`, `push-in-reveal`, `pull-back-reveal`, `follow`, `lead`, `ots-drift`, `handheld`, `whip-pan`, `rack-target`.

Generated cleanly via `generateCameraMotionKeyframes()`.

## Easing Curves (11)
`linear`, `easeInQuad`, `easeOutQuad`, `easeInOutQuad`, `easeInCubic`, `easeOutCubic`, `easeInOutCubic`, `easeOutExpo`, `cubicBezier` (Newton-Raphson solved), `smoothDamp` (quintic smootherstep), and `spring` (analytical damped harmonic response).

## Lens & Perspective Controls
- `fov`: vertical FOV (degrees). Use `computeHorizontalFovDeg(vFov, aspect)` for 9:16 framing safety (`44°` vertical = `~25.9°` horizontal at 9:16!).
- `fovToFocalLengthMm()` / `focalLengthMmToFov()` for cinematic lens planning.
- `computeFramingDistance(subjectHeight, vFov, fillFraction)` calculates clean framing distance for blocky 5.2-stud characters.
- `fovKeyframes`: smooth focal-length racking inside a shot.
- `rollDeg` / `rollKeyframes`: Dutch tilt (±12° recommended max) and whip-pan roll.
- `projection`: `'perspective'` (default) or `'orthographic'` (`orthoSize` metadata stored on shot state).
- `dof`: declarative metadata hook retained for optional post-FX integrations (software WebGL default render keeps crisp Roblox silhouettes without heavy blur overhead).
