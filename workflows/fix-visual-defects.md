# Workflow: Fix Visual Defects

Reference: [../references/debugging.md](../references/debugging.md).

## Common Fixes
1. **Black frames:** Check camera position vs solid walls, verify lights > 0, test single frame 0, enable SwiftShader flags if GPU unavailable.
2. **Floating/sinking feet:** Adjust rig root Y offset so leg bottom equals floor surface `y = 0`.
3. **Dark unreadable faces:** Add gentle camera-side fill light or raise hemisphere ground bounce.
4. **Wall/prop clipping:** Shift camera pullback or tag obstructing exterior wall `visible: false` for that shot.
5. **Z-fighting:** Offset decals/stripes by `+0.02` along surface normal and enable `polygonOffset: true`.
6. **Stiff animation:** Add blend transitions, head look-targets, and staggered blinks.

After each edit, re-render **only the affected shot/chunk**, rebuild the contact sheet, and re-verify before running the full master render.
