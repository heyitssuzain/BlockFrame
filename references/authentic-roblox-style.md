# Authentic Classic Roblox Visual Style

This guide captures the unmistakable aesthetic cues of classic blocky 3D worlds using original procedural Three.js geometry and materials.

> Reminder: This style is *inspired by* classic blocky platform aesthetics. Do not claim it is rendered by the official Roblox engine or copy proprietary logos/UI.

## Core Visual Pillars

1. **Crisp Blocky Silhouettes:** Build bodies, buildings, furniture, and foliage from clean boxes, wedges, and cylinders—avoid overly smooth subdivision curves or photorealistic scans that clash with R6/R15 rigs.
2. **Classic Plastic Material Response:**
   - Characters: `MeshStandardMaterial` with `roughness: 0.38`, `metalness: 0.04`, subtle clearcoat feel via crisp rim lighting.
   - Painted walls/wood: `roughness: 0.80`, `metalness: 0.0`.
   - Metal lockers/cars: `roughness: 0.32`, `metalness: 0.55`.
   - Glass panes: `transparent: true`, `opacity: 0.32`, `roughness: 0.1`.
3. **Subtle Procedural Stud Textures:** Generate a repeating 128×128 canvas normal/bump map with soft raised circular studs for baseplates, brick curbs, and classic roofs. Keep bump intensity subtle (`bumpScale: 0.04`) so compression stays clean.
4. **Rounded Edge Readability:** On hero parts (heads, torsos, lockers), add tiny chamfered edges (`RoundedBoxGeometry` with radius `0.06–0.12` studs, 2 segments) so directional light catches clean specular edge highlights.
5. **High-Contrast Color Discipline:** Classic palettes pair slightly saturated primary/secondary character colors against calmer architectural neutrals (warm cream walls, slate floors, muted asphalt, bright sky blue or cozy sunset amber).

## Recognizable Face Styling

- Keep facial features on a flat or gently curved decal plane `0.015` studs ahead of the head surface.
- Draw crisp vector-style black ink eyes, brows, and mouths onto a **512×512 transparent CanvasTexture** so close-ups remain razor sharp at 1440x2560.
- Avoid hyper-realistic eyes or uncanny 3D lip tubes. Classic 2D-on-cylinder faces carry huge comedic timing.

## Avoiding Cheap "Low-Poly Slop"

- Always add trim, baseboards, doorframes, window mullions, and shadows beneath feet.
- Never place pure `#000000` black or pure `#FFFFFF` blown-out surfaces; clamp albedo values roughly within `#181b20` to `#e8ecf2`.
- Break up flat floors with subtle tile grids, grout lines, or sidewalk seams generated procedurally via `CanvasTexture`.
