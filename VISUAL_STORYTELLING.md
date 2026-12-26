# BLOCKFRAME — Visual Storytelling & Reveal Engine

Every important story beat must have a **visible on-screen expression** — never rely solely on narration to explain what happened.

## Core Principles Implemented
1. **Show the clue first:** Use `disc_clue_insert` to isolate the physical anomaly (e.g., rolling pencil, note, ajar locker) clearly above the mobile caption band.
2. **Anticipation & held silence:** Reserve a beat with zero dialogue or static camera (`rxn_static_deadpan`, `sus_corridor_linger`) right before the twist or punchline.
3. **Unobstructed controlled reveals:** Calculate hinge/swing geometry before positioning `rev_door_swing` so opening doors sweep *away* from the camera lens and localized practical lights illuminate the reveal interior.
4. **Eyeline-to-reveal coordination:** Pair `actor.lookTargets` with reaction cuts (`SR05` reveal → `SR06` shocked close-up) so the audience understands *who* noticed *what*.
5. **Motivated editing rhythm:** Supported transition metadata (`cut-on-action`, `reaction-cut`, `match-cut`, `j-cut`, `l-cut`, `hard-cut`, `cross-dissolve`, `fade-black`, `whip-pan`) connects story beats intentionally.
6. **Layered environmental storytelling:** Upgraded presets populate hallways, classrooms, living rooms, streets, shops, and parks with recognizable props (bulletin boards, doorway frames, benches, plants, ceiling beams, building facades, crosswalks) for authentic depth.
