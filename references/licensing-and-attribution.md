# Licensing & Attribution

Maintain an auditable rights ledger in `asset-manifest.json` ([../templates/asset-manifest-template.json](../templates/asset-manifest-template.json)).

## Allowed License Categories

| License Value | Meaning | Export Action |
| --- | --- | --- |
| `original-procedural` | Generated in code by this project | Clear to export; credit project |
| `CC0-1.0` | Public domain dedication | Clear to export |
| `CC-BY-4.0` | Attribution required | Include creator attribution in description/credits |
| `licensed-commercial` | Purchased/authorized commercial license | Store receipt/reference note outside public repo |
| `user-recorded-consented` | Human voice with recorded permission | Store speaker consent flag in manifest |
| `UNKNOWN` | Unverified provenance | **BLOCK final export** until replaced or verified |

## Attribution Block Template

```text
Credits & Third-Party Assets:
- [Track/SFX Title] by [Creator] — Licensed under [CC-BY-4.0 / Commercial License]
- All 3D blocky characters and environments generated procedurally in Three.js.
```

See also [../ASSET_RIGHTS.md](../ASSET_RIGHTS.md).
