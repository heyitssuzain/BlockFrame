# Workflow: Build 3D Environment

Reference: [../references/world-building.md](../references/world-building.md) and [../references/authentic-roblox-style.md](../references/authentic-roblox-style.md).

## Steps
1. Choose location module (street, house, school hallway, classroom, shop, diner, interior).
2. Place floor plane cleanly at `y = 0` with subtle procedural tile or stud texture.
3. Construct walls with doorway clearances (`>= 4.2 × 7.5` studs) and tag removable walls for camera pullback.
4. Add trim, baseboards, window mullions, and signage via `CanvasTexture`.
5. Instance repeated props (lockers, desks, fence posts, trees) with `InstancedMesh` for performance.
6. Place hero prop at a clear focal anchor with unobstructed camera sightlines.
7. Run single-frame check at wide establishing shot to confirm depth, contrast, and no Z-fighting.
