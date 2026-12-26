# BLOCKFRAME — Cinematic Reference Study

> **Transparency Notice:** Every entry below clearly distinguishes **directly inspected frames** from **public summaries/descriptions/tutorials**. We never claim to have watched video frames we did not inspect.

---

## 1. Local Baseline Video — `I_STOLE_ONE_NUGGET_short.mp4`
- **Reference:** Local workspace video `blockframe-rendered-video/I_STOLE_ONE_NUGGET_short.mp4` (1440×2560, 9:16, 30 fps, 50.5 s, H.264/AAC).
- **What was actually inspected:** Directly extracted and visually inspected a 12-frame contact sheet (`fps=0.5`, 4×3 tile, 1080×1440 composite) plus `ffprobe` metadata.
- **Camera framing:** Tight vertical framing across diner and street scenes. Effective close-ups on character reactions and a symmetrical high-angle street establishing shot. However, multiple headshots crowd or clip the top frame edge (frames 2, 3, 4, 7, 8, 9, 10, 11).
- **Camera angle:** Predominantly straight-on eye-level frontal angles. One notable high-angle wide shot of the town street archway (`THIS TOWN / POPULATION: NOSY`) and one tilted-back close-up of the news broadcast van.
- **Camera movement:** Implied shot-to-shot reframing across beats (tight insert → medium → wide street → running front track → close-up cop → news anchor), with limited off-axis coverage.
- **Subject positioning:** Strong central readability for mobile screens, though nearly every dialogue shot defaults to dead-center symmetry rather than thirds with look room.
- **Character blocking:** Clear silhouette separation in the street run; weaker collision avoidance in the diner (frame 5 chair backrest intersects actor legs/torso) and news shot (foreground camera prop slightly obscures torso).
- **Environment depth:** High-quality environmental storytelling — checkered diner floor, hanging red pendant lamps, wall signage, street archway, awnings, trees, traffic cones, police barricade, and patrol car with glowing lightbar.
- **Lighting:** Warm diner interior with readable pools on walls/characters; bright daylight exterior with clean sky separation and cast shadows. Some background signs sit directly behind characters' heads, slicing text across silhouettes.
- **Editing rhythm:** Crisp scene progression every ~2–4 s, alternating prop insert, dialogue reactions, wide reveal, pursuit, and broadcast gag.
- **Scene transitions:** Hard cuts aligned to punchy micro-captions and broadcast overlay graphics.
- **Visual storytelling technique:** Instant premise readability (`NO WITNESSES.` / `ONE NUGGET.`), dramatic diegetic framing (`LIVE TOWN NEWS` lower-third), and exaggerated Roblox-native facial expressions (smirk, awkward frown, furious grit, wide-eyed shock).
- **What can be learned:** Bold micro-captions with speaker labels, rich practical props (pendant lamps, signage, street furniture), and clear expression switching elevate blocky 3D dramatically.
- **BLOCKFRAME implementation:** Adopt environmental richness, mood-driven practical lighting, crisp face swaps, and subtitle-safe vertical margins — while fixing headroom clipping, dead-center monotony, chair/prop intersections, and adding real OTS / three-quarter dialogue coverage.

---

## 2. Local Repo Baseline — `examples/locker-mystery/reports/contact-sheet.png`
- **Reference:** `examples/locker-mystery/reports/contact-sheet.png` (4×4 grid of 16 sampled frames from `sample-preview.mp4`, 540×960, 6 s preview).
- **What was actually inspected:** Directly visually inspected all 16 frames plus `s01-hallway.json`, `s02-locker-reveal.json`, and `qc-report.json`.
- **Camera framing:** Frames 1–8 show a tightly cropped red locker base and yellow pencil sliding underneath; the pencil eraser clips the bottom-left edge. Frames 9–16 show a wide corridor shot where Devon is partially occluded by the right locker row and Maya's arm.
- **Camera angle:** S01 low tilted insert into locker base; S02 dead-center corridor eye-level angle.
- **Camera movement:** Slow linear-feeling push-in along the hallway axis.
- **Subject positioning:** Large empty gray ceiling area occupies the top ~30% of frames 9–16; Maya walks straight toward the lens instead of toward the narrative locker.
- **Character blocking:** Neither character uses `lookTargets` or turns toward their partner/object; Maya walks close to the locker edge with stiff arm swing.
- **Environment depth:** Bare hallway walls, flat repeating lockers, fluorescent ceiling strips, single EXIT sign. No foreground framing, bulletin boards, doors, benches, or light falloff.
- **Lighting:** Flat, uniform `school-interior` fill; weak key-to-fill contrast and minimal rim separation against lockers.
- **Editing rhythm:** Only two framing setups visible in the 6 s sample (8 frames nearly identical on the floor, 8 frames nearly identical down the corridor).
- **Technical issue spotted:** `qc-report.json` flagged `Expected pixel format yuv420p, got yuvj420p`. Subtitle pill sits directly over the pencil path (frames 1–8) and Maya's feet (frames 14–16).
- **BLOCKFRAME implementation:** Upgrade `cameraEngine.ts`, `animationEngine.ts`, `lightingEngine.ts`, `environmentBuilder.ts`, `projectOrchestrator.ts`, and subtitle safe-zone placement, plus add automated previz framing & continuity critique to catch occlusion, clipping, empty headroom, and flat coverage automatically.

---

## 3. Version Six — "How to Make Roblox 'In This Town' Viral Shorts"
- **Reference:** https://www.youtube.com/watch?v=PJjXT9aQk3c
- **What was actually inspected:** Public video metadata and search summaries only (direct video stream was not inspected).
- **Key findings from public summary:** Describes iterating programmatically through six versions from bare cubes to a scripted, code-rendered 3D Roblox-style short featuring a 400 m town, custom lighting, multi-character animations, and structural study of 61 existing shorts (pacing, tropes, visual twists, audio pitch/speed).
- **What can be learned:** Systematic code-driven iteration, real measurement of shot patterns, rich town scale/depth, and deterministic camera scripting outperform ad-hoc one-shot generation.
- **BLOCKFRAME implementation:** Build a deterministic `CinematicDirector` module + automated critique/iteration loop that evaluates real framing/visibility/continuity metrics and revises shots before final render.

---

## 4. AutoStop — "In This Town" Production Workflow
- **Reference:** https://www.youtube.com/watch?v=Izh-xbKEEW8
- **What was actually inspected:** Public tutorial summary/description only (direct video stream was not inspected).
- **Key findings from public summary:** Covers a 5-part narrative structure broken into 20–30 chronological short clips, matched shot-by-shot to deadpan narrator voiceover, visual prompts, BGM, and bold highlighted captions.
- **What can be learned:** Every spoken beat needs a distinct, brief visual shot synced to narration; deadpan delivery contrasts sharply with absurd or mysterious town visuals.
- **BLOCKFRAME implementation:** Shot coverage planner splits narrative scenes into motivated multi-shot beats (establishing → action/approach → insert/clue → reaction → reveal/consequence) synced to story acts and audio cues.

---

## 5. Community Guides & Tooling (`bloxdevguides.com` & `laSenu/roblox-in-this-town`)
- **Reference:** https://bloxdevguides.com/guides/claude-in-this-town-roblox-animation/ and GitHub skill reference `laSenu/roblox-in-this-town`.
- **What was actually inspected:** Public search summaries only (the BloxDevGuides page content was not directly fetched).
- **Key findings from public summary:** Focuses on the *"In this town, [ordinary rule], but [strange twist]"* hook pattern, reusable directing/camera-math references, modular world-building, and avoiding known rendering/framing pitfalls.
- **BLOCKFRAME implementation:** Encode reusable camera math (vertical FOV projection, headroom calculation, 180° axis checks, collider raycast/clearance checks) directly into executable TypeScript modules rather than prompt-only prose.

---

## 6. Roblox Animation Community Cinematography Practices (Moon Animator / Blender Shorts)
- **Reference:** Public creator tutorials and Roblox Developer Forum guides on Moon Animator CFrame cameras, FOV control, rule of thirds, and OTS framing.
- **What was actually inspected:** Public documentation/forum summaries only (no creator video frames directly streamed).
- **Key findings:**
  - Lower FOV (32°–48°) compresses blocky proportions cleanly for close-ups and dialogue; high FOV (>75°) distorts square heads unless used intentionally for horror/chase energy.
  - Rule of thirds + looking room prevent sterile centered staging.
  - OTS shots anchor foreground shoulders at ~15–20% edge occupancy while placing the speaker on the opposite third.
  - Micro Z-axis roll (Dutch tilt 3°–8° for unease, brief decay shake on impact) and cubic easing eliminate robotic linear camera slides.
  - Cutting on action (door swing, sudden turn, recoil) preserves energy and mobile retention.
- **BLOCKFRAME implementation:** Expose full shot sizes, angles, composition alignments, Dutch roll, cubic Bézier / smooth damp / spring interpolation, and Roblox-safe FOV clamping inside `cameraEngine.ts` and `cinematicDirector.ts`.

---

## Originality Commitment
BLOCKFRAME extracts general film grammar and Roblox-authentic visual principles only. No third-party creator characters, brand overlays, music, dialogue, or complete visual identities are copied.
