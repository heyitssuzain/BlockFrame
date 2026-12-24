# Lighting & Atmosphere

Flat lighting makes blocky characters look like untextured toys; disciplined three-point lighting makes them look cinematic.

## Standard Lighting Presets

| Mood | Sky / Background | Key Light | Fill / Hemisphere | Rim Light | Fog |
| --- | --- | --- | --- | --- | --- |
| Bright Daytime | `#7cb4ec` | Warm sun `#fff1d6`, int `2.6` | Sky `#bcd8ff` / Ground `#7a6b5a`, int `1.1` | Cool `#b7d5ff`, int `0.6` | Far `120–260` |
| Golden Hour | `#f0a46d` | Amber `#ffc078`, int `2.8` | Sky `#ffd0a8` / Ground `#4f3d56`, int `0.95` | Cyan `#8cc8ff`, int `0.75` | Warm `70–180` |
| School Interior | `#cfd8e3` | Cool overhead dir `#f4f7ff`, int `1.6` | Hemisphere `#e3ecff` / `#8e8c84`, int `1.3` | Subtle bounce `0.5` | Light `55–130` |
| Night Mystery | `#0f192d` | Moon dir `#7aa6e8`, int `1.1` | Hemisphere `#2a3c63` / `#151822`, int `0.6` | Practical warm lamp `#ffbc6b` | Dense `28–90` |
| Cozy Diner | `#2c1f29` | Warm window key `#ffd5a0`, int `1.9` | Soft violet fill `#8d7ca8`, int `0.9` | Neon trim accent | Mild `45–110` |

## Shadow Map Calibration

- Enable `renderer.shadowMap.type = THREE.PCFSoftShadowMap`.
- Fit the directional light's orthographic shadow frustum tightly around the active scene (`±24` studs for interiors, `±45` studs for streets) so blocky silhouettes cast crisp, un-blocky shadows.
- Set `shadow.bias = -0.0005` and `shadow.normalBias = 0.03` to avoid shadow acne without detaching feet from floors.
- Always check faces in shadow: add a gentle camera-side fill so dark skin or dark hair accessories never collapse into unreadable black blobs.

## Tone Mapping

Use `THREE.ACESFilmicToneMapping` with `toneMappingExposure` tuned between `0.95` and `1.15`.
