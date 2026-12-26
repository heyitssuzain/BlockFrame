# BLOCKFRAME — Cinematic Director (`src/engine/director/cinematicDirector.ts`)

The **BLOCKFRAME Cinematic Director** is the executable intelligence layer sitting above the existing camera, animation, lighting, world, and rendering engines.

## Responsibilities
For every directed shot, it produces structured metadata (`ShotDirectorNote`) paired with real executable Three.js camera parameters:
- `audienceFocus` — what the viewer must notice right now.
- `characterEmotion` — intended emotional read for the shot.
- `informationRevealed` — narrative beat communicated visually.
- `visualDominance` — actor or prop that commands the frame.
- `whereToLook` — composition target alignment (`rule-of-thirds-left`, `leading-lines`, `foreground-frame`, etc.).
- `cameraCommunicates` — why the chosen angle/movement supports the beat.
- `shouldMove` — whether camera motion is motivated (false for intentional stillness/deadpan).
- `enteringElement` / `hiddenUntilReveal` — staging & reveal choreography.
- `connectionToNext` — cut motivation and transition type.

## Coverage Planner (`planCoverageForBeat`)
Automatically selects multi-shot coverage tailored to story beat and genre:
- **`conversation`**: Establishing two-shot → OTS → static deadpan reaction → balanced two-shot.
- **`mystery-reveal`**: Corridor depth establishing → clean clue insert → OTS approach → open-side door reveal → shock push-in reaction.
- **`emotional`**: Negative-space linger → isolated MCU → quiet slow push-in.
- **`comedy`**: Wide physical-gag context → whip-pan reveal → locked-off deadpan button.
- **`suspense`**: Foreground-framed establishing → slow creep (subtle Dutch roll 4.5°) → shock push.
- **`action`**: Front lead tracking → low-angle hero arc.
- **`ending`**: Deadpan reaction → calm pull-back resolution.

## CLI Usage
```bash
# Inspect generated director plan without modifying scene files
node dist/cli/index.js direct examples/locker-mystery/project.json --genre mystery

# Apply directed blocking, practical lights, lookTargets, and multi-shot coverage
node dist/cli/index.js direct examples/locker-mystery/project.json --genre mystery --write
```

## Programmatic API
```ts
import { directScene, inferCoveragePattern } from './src/index.js';

const { directedScene, plan } = directScene(sceneSpec, {
  genre: 'mystery',
  coveragePattern: inferCoveragePattern('mystery', sceneSpec.actors.length, true),
  reblockActors: true,
});
```

## Compatibility
- 100% backward compatible with existing v1.0.0 / v2.0.0 scene JSONs.
- All director fields (`directorPlan`, `directorNote`, `shotSize`, `angle`, `composition`, `movement`) are optional.
- `createProjectFromPrompt()` automatically runs `directScene()` and `critiqueAndRefineScene()` on newly generated projects.
