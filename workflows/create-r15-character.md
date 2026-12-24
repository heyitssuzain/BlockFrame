# Workflow: Create R15 Character

Reference: [../references/r15-character-system.md](../references/r15-character-system.md).

## Steps
1. Copy [../templates/character-template.json](../templates/character-template.json) and set `"rig": "R15"`.
2. Define 15-part hierarchy with waist, neck, shoulder, elbow, hip, knee, and ankle pivots.
3. Enforce joint angle limits from [../references/r15-character-system.md](../references/r15-character-system.md).
4. Verify logical clip mapping distributes bend across upper/lower limbs smoothly.
5. Check knee/elbow silhouettes during a deep bend test frame to ensure blocky bevels stay clean without gaps.
6. Lock character JSON across every scene in the Short for continuity.
