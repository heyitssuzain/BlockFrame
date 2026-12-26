import type {
  CameraShot,
  LightingMood,
  SceneActor,
  SceneProp,
  SceneSpec,
  ShotDirectorNote,
  StoryGenre,
  TransitionType,
  Vec3,
} from '../../core/types.js';
import {
  computeAxisSide,
  computeFacingYawDeg,
  createActionAxis,
  planSceneBlocking,
  type ActorBlockingPlan,
  type StagingPattern,
} from '../camera/blockingEngine.js';
import { getShotPreset, SHOT_LIBRARY, type ShotLibraryPreset } from '../camera/shotLibrary.js';
import { generatePracticalLightsForEnvironment } from '../lighting/lightingEngine.js';
import type { CollisionBox } from '../world/environmentBuilder.js';

/**
 * BLOCKFRAME CINEMATIC DIRECTOR
 * Plans purposeful shots, coverage sequences, character blocking, eyelines,
 * reveal timing, story-motivated lighting, and continuity across scenes.
 * Every decision is executable and deterministic — never decorative prose.
 */

export type CoveragePatternType =
  | 'conversation'
  | 'mystery-reveal'
  | 'emotional'
  | 'comedy'
  | 'suspense'
  | 'action'
  | 'establishing'
  | 'ending';

export interface DirectedShotEntry {
  shotId: string;
  presetId: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  note: ShotDirectorNote;
  axisSide?: 1 | -1;
}

export interface CinematicDirectorPlan {
  sceneId: string;
  genre: StoryGenre;
  coveragePattern: CoveragePatternType;
  mood: LightingMood;
  blocking: ActorBlockingPlan[];
  axisSummary?: {
    axisId: string;
    anchorA: string;
    anchorB: string;
    preferredSide: 1 | -1;
  };
  shots: DirectedShotEntry[];
  storyClarityNotes: string[];
  generatedAt: string;
}

export interface DirectSceneOptions {
  genre?: StoryGenre;
  coveragePattern?: CoveragePatternType;
  mood?: LightingMood;
  aspect?: number;
  revealPropId?: string;
  enablePracticalLights?: boolean;
  reblockActors?: boolean;
  colliders?: CollisionBox[];
  roomBounds?: { minX: number; maxX: number; minZ: number; maxZ: number; maxY: number };
}

export function inferMoodFromGenre(genre: StoryGenre, lightingPreset?: string): LightingMood {
  if (lightingPreset === 'night' || lightingPreset === 'horror') return 'nighttime-cinematic';
  if (lightingPreset === 'dramatic-spotlight') return 'dramatic';
  if (lightingPreset === 'sunset') return 'emotional';
  switch (genre) {
    case 'mystery':
      return 'mysterious';
    case 'suspense':
      return 'suspenseful';
    case 'comedy':
      return 'comedic';
    case 'emotional':
      return 'emotional';
    case 'adventure':
      return 'dramatic';
    case 'slice-of-life':
      return 'warm-welcoming';
  }
}

export function inferCoveragePattern(
  genre: StoryGenre,
  actorCount: number,
  hasRevealProp: boolean,
  act?: string
): CoveragePatternType {
  if (act === 'hook' || act === 'setup') return hasRevealProp ? 'mystery-reveal' : 'establishing';
  if (act === 'payoff') return 'ending';
  if (act === 'twist' || act === 'climax') return hasRevealProp ? 'mystery-reveal' : 'suspense';
  if (genre === 'comedy') return 'comedy';
  if (genre === 'emotional') return 'emotional';
  if (genre === 'suspense') return 'suspense';
  if (genre === 'adventure') return 'action';
  if (hasRevealProp && actorCount >= 1) return 'mystery-reveal';
  if (actorCount >= 2) return 'conversation';
  return 'establishing';
}

interface CoverageSlot {
  presetId: string;
  weight: number;
  focusRole: 'hero' | 'partner' | 'midpoint' | 'prop';
  emotion: string;
  information: string;
  communicates: string;
  transitionOut: TransitionType;
  enteringElement?: string;
  hiddenUntilReveal?: string;
}

/**
 * Selects an intentional multi-shot coverage sequence tailored to the story beat.
 */
export function planCoverageForBeat(
  pattern: CoveragePatternType,
  durationSec: number,
  hasPartner: boolean,
  hasProp: boolean
): CoverageSlot[] {
  const shortScene = durationSec < 5.0;
  const mediumScene = durationSec >= 5.0 && durationSec < 10.5;

  let slots: CoverageSlot[];
  switch (pattern) {
    case 'conversation':
      slots = hasPartner
        ? [
            {
              presetId: 'est_corridor_depth',
              weight: 0.22,
              focusRole: 'midpoint',
              emotion: 'curious',
              information: 'Spatial layout and positions of both partners.',
              communicates: 'Establishes the shared world and 180-degree dialogue axis.',
              transitionOut: 'cut-on-action',
              enteringElement: 'Both characters staged across clear depth',
            },
            {
              presetId: 'dlg_ots_right',
              weight: 0.26,
              focusRole: 'hero',
              emotion: 'engaged',
              information: 'Lead character perspective and dialogue intent.',
              communicates: 'Anchors viewer beside partner while isolating lead reaction.',
              transitionOut: 'reaction-cut',
            },
            {
              presetId: 'rxn_static_deadpan',
              weight: 0.22,
              focusRole: 'partner',
              emotion: 'skeptical',
              information: 'Partner reaction to the claim.',
              communicates: 'Stillness accentuates dry humor or quiet tension.',
              transitionOut: 'hard-cut',
            },
            {
              presetId: 'dlg_two_shot_balanced',
              weight: 0.3,
              focusRole: 'midpoint',
              emotion: 'escalating',
              information: 'Shared beat linking both characters to the conflict.',
              communicates: 'Balances power dynamic before next beat.',
              transitionOut: 'hard-cut',
            },
          ]
        : [
            {
              presetId: 'intro_hero_three_quarter',
              weight: 0.45,
              focusRole: 'hero',
              emotion: 'focused',
              information: 'Introduces protagonist and stance.',
              communicates: 'Clear silhouette with looking room.',
              transitionOut: 'hard-cut',
            },
            {
              presetId: 'dlg_medium_speaker',
              weight: 0.55,
              focusRole: 'hero',
              emotion: 'expressive',
              information: 'Dialogue intent and facial expression.',
              communicates: 'Draws viewer closer to spoken beat.',
              transitionOut: 'hard-cut',
            },
          ];
      break;

    case 'mystery-reveal':
      slots = [
        {
          presetId: 'est_corridor_depth',
          weight: 0.24,
          focusRole: 'midpoint',
          emotion: 'uneasy',
          information: 'Atmosphere and location of the mystery.',
          communicates: 'Leading lines draw the eye straight toward the anomaly.',
          transitionOut: 'cut-on-action',
          hiddenUntilReveal: hasProp ? 'Full interior contents of hero prop' : undefined,
        },
        {
          presetId: hasProp ? 'disc_clue_insert' : 'disc_approach_track',
          weight: 0.2,
          focusRole: hasProp ? 'prop' : 'hero',
          emotion: 'suspicious',
          information: 'Physical visual clue validating the story hook.',
          communicates: 'Tells the audience exactly what to notice without relying only on narration.',
          transitionOut: 'reaction-cut',
          enteringElement: hasProp ? 'Hero clue object' : 'Protagonist approaching',
        },
        {
          presetId: 'dlg_ots_right',
          weight: 0.2,
          focusRole: 'hero',
          emotion: 'alert',
          information: 'Character tension approaching the reveal.',
          communicates: 'Depth layering connects observer to mystery.',
          transitionOut: 'hard-cut',
        },
        {
          presetId: hasProp ? 'rev_door_swing' : 'act_arc_hero',
          weight: 0.2,
          focusRole: hasProp ? 'prop' : 'midpoint',
          emotion: 'shocked',
          information: 'Controlled reveal of what changed.',
          communicates: 'Positions lens cleanly on open side so reveal reads unmistakably.',
          transitionOut: 'reaction-cut',
        },
        {
          presetId: 'rxn_shock_push',
          weight: 0.16,
          focusRole: 'hero',
          emotion: 'stunned',
          information: 'Emotional payoff on protagonist face.',
          communicates: 'Fast ease-out push amplifies surprise.',
          transitionOut: 'hard-cut',
        },
      ];
      break;

    case 'emotional':
      slots = [
        {
          presetId: 'sus_corridor_linger',
          weight: 0.34,
          focusRole: 'hero',
          emotion: 'reflective',
          information: 'Sense of isolation or quiet stakes.',
          communicates: 'Negative space conveys unspoken emotion.',
          transitionOut: 'l-cut',
        },
        {
          presetId: 'emo_isolated_space',
          weight: 0.34,
          focusRole: 'hero',
          emotion: 'vulnerable',
          information: 'Subtle facial shift and internal conflict.',
          communicates: 'Restrained dolly keeps empathy intact.',
          transitionOut: 'hard-cut',
        },
        {
          presetId: 'emo_quiet_push',
          weight: 0.32,
          focusRole: 'hero',
          emotion: 'resolved',
          information: 'Intimate emotional turn.',
          communicates: 'Ultra-slow push invites viewer into character thoughts.',
          transitionOut: 'fade-black',
        },
      ];
      break;

    case 'comedy':
      slots = [
        {
          presetId: 'com_wide_context',
          weight: 0.38,
          focusRole: 'midpoint',
          emotion: 'confident',
          information: 'Full physical gag setup in frame.',
          communicates: 'Wide framing keeps slapstick and prop timing readable.',
          transitionOut: 'hard-cut',
        },
        {
          presetId: 'com_whip_reveal',
          weight: 0.32,
          focusRole: hasProp ? 'prop' : 'partner',
          emotion: 'awkward',
          information: 'Absurd visual punchline.',
          communicates: 'Crisp whip timing nails the reveal.',
          transitionOut: 'reaction-cut',
        },
        {
          presetId: 'rxn_static_deadpan',
          weight: 0.3,
          focusRole: 'hero',
          emotion: 'deadpan',
          information: 'Comedic reaction button.',
          communicates: 'Zero camera motion maximizes deadpan laugh.',
          transitionOut: 'hard-cut',
        },
      ];
      break;

    case 'suspense':
      slots = [
        {
          presetId: 'est_foreground_frame',
          weight: 0.3,
          focusRole: 'midpoint',
          emotion: 'tense',
          information: 'Watching from shadows/architecture.',
          communicates: 'Foreground frame creates voyeuristic unease.',
          transitionOut: 'j-cut',
        },
        {
          presetId: 'sus_slow_creep',
          weight: 0.4,
          focusRole: 'hero',
          emotion: 'worried',
          information: 'Building dread as threat nears.',
          communicates: 'Restrained Dutch roll (4.5°) introduces subtle imbalance.',
          transitionOut: 'hard-cut',
        },
        {
          presetId: 'rxn_shock_push',
          weight: 0.3,
          focusRole: 'hero',
          emotion: 'startled',
          information: 'Stinger payoff.',
          communicates: 'Sudden push contrasts earlier stillness.',
          transitionOut: 'hard-cut',
        },
      ];
      break;

    case 'action':
      slots = [
        {
          presetId: 'act_front_lead',
          weight: 0.42,
          focusRole: 'hero',
          emotion: 'determined',
          information: 'Momentum and facial intensity.',
          communicates: 'Leading camera preserves energy and speed.',
          transitionOut: 'cut-on-action',
        },
        {
          presetId: 'act_arc_hero',
          weight: 0.58,
          focusRole: 'midpoint',
          emotion: 'heroic',
          information: 'Climax posture and spatial stakes.',
          communicates: 'Low-angle arc showcases blocky silhouette volume.',
          transitionOut: 'hard-cut',
        },
      ];
      break;

    case 'ending':
      slots = [
        {
          presetId: 'rxn_static_deadpan',
          weight: 0.42,
          focusRole: 'hero',
          emotion: 'deadpan',
          information: 'Final character reaction button.',
          communicates: 'Clean stillness locks the joke or feeling.',
          transitionOut: 'hard-cut',
        },
        {
          presetId: 'end_resolution_pullback',
          weight: 0.58,
          focusRole: 'midpoint',
          emotion: 'resolved',
          information: 'Closing view of characters in context.',
          communicates: 'Gentle pull-back signals story closure.',
          transitionOut: 'fade-black',
        },
      ];
      break;

    case 'establishing':
    default:
      slots = [
        {
          presetId: 'est_corridor_depth',
          weight: 0.55,
          focusRole: 'midpoint',
          emotion: 'curious',
          information: 'Environment layout and mood.',
          communicates: 'Depth composition pulls viewer into the world.',
          transitionOut: 'cut-on-action',
        },
        {
          presetId: 'intro_hero_three_quarter',
          weight: 0.45,
          focusRole: 'hero',
          emotion: 'ready',
          information: 'Protagonist silhouette and goal.',
          communicates: 'Three-quarter framing gives clean visual separation.',
          transitionOut: 'hard-cut',
        },
      ];
      break;
  }

  // Trim gracefully to fit short scenes cleanly (avoid jarring sub-1.0s micro-cuts)
  if (shortScene) return slots.slice(0, Math.min(2, slots.length));
  if (mediumScene && slots.length > 3) return slots.slice(0, 3);
  return slots;
}

/**
 * Nudges a camera position out of any solid non-floor collider box (walls/lockers/desks)
 * so the lens never clips inside geometry.
 */
export function resolveColliderSafeCameraPos(
  pos: Vec3,
  target: Vec3,
  colliders: ReadonlyArray<CollisionBox>,
  pad = 0.45
): Vec3 {
  let out: Vec3 = [...pos];
  for (const box of colliders) {
    if (box.id === 'floor') continue;
    const insideX = out[0] >= box.min[0] - pad && out[0] <= box.max[0] + pad;
    const insideY = out[1] >= box.min[1] - pad && out[1] <= box.max[1] + pad;
    const insideZ = out[2] >= box.min[2] - pad && out[2] <= box.max[2] + pad;
    if (insideX && insideY && insideZ) {
      // Pull camera 35% closer toward target along the ray
      const pull = 0.35;
      out = [
        Number((out[0] + (target[0] - out[0]) * pull).toFixed(3)),
        Number((out[1] + (target[1] - out[1]) * pull).toFixed(3)),
        Number((out[2] + (target[2] - out[2]) * pull).toFixed(3)),
      ];
    }
  }
  return out;
}

function defaultRoomBounds(scene: SceneSpec): { minX: number; maxX: number; minZ: number; maxZ: number; maxY: number } {
  const { width, height, depth } = scene.environment.dimensions;
  const removable = new Set(scene.environment.removableWalls ?? []);
  return {
    minX: removable.has('wall_west') ? -width : -width / 2 + 0.7,
    maxX: removable.has('wall_east') ? width : width / 2 - 0.7,
    minZ: removable.has('wall_north') ? -depth : -depth / 2 + 0.7,
    maxZ: removable.has('wall_south') ? depth / 2 + 12 : depth / 2 - 0.7,
    maxY: removable.has('ceiling') ? height + 10 : height - 0.7,
  };
}

/**
 * Directs an entire scene: plans blocking, lookTargets, mood lighting,
 * practical light pools, multi-shot coverage, and structured director notes.
 */
export function directScene(
  scene: SceneSpec,
  opts: DirectSceneOptions = {}
): { directedScene: SceneSpec; plan: CinematicDirectorPlan } {
  const genre = opts.genre ?? 'mystery';
  const mood = opts.mood ?? inferMoodFromGenre(genre, scene.lighting.preset);
  const aspect = opts.aspect ?? 9 / 16;
  const bounds = opts.roomBounds ?? defaultRoomBounds(scene);
  const colliders = opts.colliders ?? [];

  const revealProp: SceneProp | undefined =
    (opts.revealPropId ? scene.props.find((p) => p.propId === opts.revealPropId) : undefined) ??
    scene.props.find((p) => p.interactive);

  const pattern =
    opts.coveragePattern ??
    inferCoveragePattern(genre, scene.actors.length, Boolean(revealProp));

  // 1. Character blocking & eyelines
  const stagingPattern: StagingPattern =
    pattern === 'conversation'
      ? 'conversation'
      : pattern === 'mystery-reveal'
        ? 'reveal'
        : scene.actors.length >= 2
          ? 'conversation'
          : 'single';

  const blocking = planSceneBlocking(scene.actors, stagingPattern, {
    floorY: scene.environment.floorY,
    focusProp: revealProp,
  });

  const actors: SceneActor[] = scene.actors.map((a, idx) => {
    const bp = blocking.find((b) => b.actorId === a.actorId);
    const updated: SceneActor = {
      ...a,
      spawn:
        opts.reblockActors && bp
          ? { position: bp.position, rotationY: bp.rotationYDeg }
          : { ...a.spawn },
      blockingRole: bp?.blockingRole ?? a.blockingRole,
      screenSide: bp?.screenSide ?? a.screenSide,
      moveAlongDirection: a.moveAlongDirection ?? true,
      faceTowardTarget: a.faceTowardTarget ?? true,
    };
    // Add natural lookTarget if none provided so heads actually track partner/prop!
    if (!updated.lookTargets || updated.lookTargets.length === 0) {
      const targetId =
        revealProp && (idx === 0 || pattern === 'mystery-reveal')
          ? revealProp.propId
          : bp?.eyelineTargetId ?? scene.actors.find((o) => o.actorId !== a.actorId)?.actorId;
      if (targetId) {
        updated.lookTargets = [{ startSec: 0, endSec: scene.durationSec, targetId }];
      }
    }
    return updated;
  });

  // 2. Establish 180-degree dialogue axis (consistent side across shots!)
  const lead = actors[0];
  const partner = actors[1];
  const axisSide: 1 | -1 = 1;
  const axisInfo =
    lead && partner ? createActionAxis(`axis_${scene.sceneId}`, lead.spawn.position, partner.spawn.position) : undefined;

  // 3. Plan multi-shot coverage synced to scene duration
  const slots = planCoverageForBeat(pattern, scene.durationSec, Boolean(partner), Boolean(revealProp));
  const totalWeight = slots.reduce((s, x) => s + x.weight, 0);

  let cursor = 0;
  const shots: CameraShot[] = [];
  const planEntries: DirectedShotEntry[] = [];

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const preset: ShotLibraryPreset = getShotPreset(slot.presetId) ?? SHOT_LIBRARY.dlg_medium_speaker;
    const isLast = i === slots.length - 1;
    const startSec = Number(cursor.toFixed(3));
    const endSec = isLast
      ? Number(scene.durationSec.toFixed(3))
      : Number((cursor + (slot.weight / totalWeight) * scene.durationSec).toFixed(3));
    cursor = endSec;

    const subjectPos: Vec3 = lead?.spawn.position ?? [0, scene.environment.floorY, -2.5];
    const partnerPos: Vec3 | undefined = partner?.spawn.position;
    const propPos: Vec3 | undefined = revealProp?.position;

    const built = preset.buildShot({
      id: `D${String(i + 1).padStart(2, '0')}`,
      startSec,
      endSec,
      subjectPos: slot.focusRole === 'partner' && partnerPos ? partnerPos : subjectPos,
      partnerPos: slot.focusRole === 'partner' ? subjectPos : partnerPos,
      propPos,
      facingYawDeg: lead?.spawn.rotationY ?? computeFacingYawDeg(subjectPos, [subjectPos[0], 0, subjectPos[2] + 5]),
      roomBounds: bounds,
      aspect,
      axisSide,
      transitionOut: isLast ? 'fade-black' : slot.transitionOut,
      subjectIds: actors.map((a) => a.actorId),
      dominantSubjectId:
        slot.focusRole === 'prop' && revealProp
          ? revealProp.propId
          : slot.focusRole === 'partner' && partner
            ? partner.actorId
            : lead?.actorId,
      revealPropId: slot.focusRole === 'prop' || slot.presetId === 'rev_door_swing' ? revealProp?.propId : undefined,
    });

    // Enforce collider safety on every keyframe
    if (colliders.length > 0) {
      built.positionKeyframes = built.positionKeyframes.map((kf, ki) => ({
        t: kf.t,
        value: resolveColliderSafeCameraPos(
          kf.value,
          built.targetKeyframes[Math.min(ki, built.targetKeyframes.length - 1)].value,
          colliders
        ),
      }));
    }

    built.axisId = axisInfo?.axisId;
    built.cutMotivation = isLast ? 'Close scene cleanly' : `Motivated ${slot.transitionOut} to next beat`;

    const note: ShotDirectorNote = {
      audienceFocus:
        slot.focusRole === 'prop' && revealProp
          ? `Hero prop "${revealProp.propId}"`
          : slot.focusRole === 'partner' && partner
            ? `Partner "${partner.actorId}"`
            : lead
              ? `Lead "${lead.actorId}"`
              : 'Environment',
      characterEmotion: slot.emotion,
      informationRevealed: slot.information,
      visualDominance: built.dominantSubjectId ?? 'environment',
      whereToLook: built.composition ?? 'center',
      cameraCommunicates: slot.communicates,
      shouldMove: built.movement !== 'static',
      enteringElement: slot.enteringElement,
      hiddenUntilReveal: slot.hiddenUntilReveal,
      connectionToNext: isLast ? 'Scene closing transition' : `${slot.transitionOut} -> next shot`,
    };
    built.directorNote = note;

    shots.push(built);
    planEntries.push({
      shotId: built.id,
      presetId: preset.id,
      startSec,
      endSec,
      durationSec: Number((endSec - startSec).toFixed(2)),
      note,
      axisSide: axisInfo ? computeAxisSide(built.positionKeyframes[0].value, axisInfo.anchorA, axisInfo.anchorB) : undefined,
    });
  }

  // 4. Story-motivated lighting + practicals (preserving existing explicit overrides)
  const practicals =
    opts.enablePracticalLights !== false && (!scene.lighting.practicalLights || scene.lighting.practicalLights.length === 0)
      ? generatePracticalLightsForEnvironment(scene.environment.preset, mood)
      : scene.lighting.practicalLights;

  const lighting = {
    ...scene.lighting,
    mood: scene.lighting.mood ?? mood,
    locationId: scene.lighting.locationId ?? scene.environment.preset,
    practicalLights: practicals,
  };

  const plan: CinematicDirectorPlan = {
    sceneId: scene.sceneId,
    genre,
    coveragePattern: pattern,
    mood,
    blocking,
    axisSummary:
      axisInfo && lead && partner
        ? { axisId: axisInfo.axisId, anchorA: lead.actorId, anchorB: partner.actorId, preferredSide: axisSide }
        : undefined,
    shots: planEntries,
    storyClarityNotes: [
      `Coverage "${pattern}" generated ${shots.length} varied shots across ${scene.durationSec}s.`,
      revealProp ? `Hero clue/reveal prop "${revealProp.propId}" receives dedicated visual focus.` : 'Character-led visual staging.',
      axisInfo ? `180-degree dialogue axis "${axisInfo.axisId}" maintained on side ${axisSide}.` : 'Single/open axis staging.',
    ],
    generatedAt: new Date().toISOString(),
  };

  const directedScene: SceneSpec = {
    ...scene,
    lighting,
    actors,
    shots,
    directorPlan: plan as unknown as Record<string, unknown>,
  };

  return { directedScene, plan };
}
