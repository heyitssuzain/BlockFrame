import { createSeededRng, pickOne } from '../../core/prng.js';
import { StorySchema } from '../../core/schemas.js';
import type {
  EnvironmentPreset,
  LightingPreset,
  StoryboardSpec,
  StoryGenre,
  StorySceneBeat,
  StorySpec,
  ValidationIssue,
  ValidationResult,
} from '../../core/types.js';

/**
 * Structured Story Intelligence Engine.
 * Generates retention-aware, scene-validated stories and storyboards deterministically
 * from a natural-language prompt without requiring an external AI API key.
 */

export interface StoryRequest {
  prompt: string;
  title?: string;
  genre?: StoryGenre;
  targetDurationSec?: number;
  location?: EnvironmentPreset;
  seed?: number;
  characters?: string[];
  aspectRatio?: '9:16' | '16:9' | '1:1';
  fps?: 24 | 30 | 60;
}

const GENRE_LIGHTING: Record<StoryGenre, LightingPreset> = {
  mystery: 'mystery',
  comedy: 'school-interior',
  suspense: 'night',
  emotional: 'sunset',
  adventure: 'daylight',
  'slice-of-life': 'interior-warm',
};

const LOCATION_LIGHTING: Record<EnvironmentPreset, LightingPreset> = {
  'school-hallway': 'school-interior',
  classroom: 'school-interior',
  'house-room': 'interior-warm',
  street: 'sunset',
  shop: 'soft-studio',
  'park-outdoor': 'daylight',
};

function inferGenre(prompt: string): StoryGenre {
  const p = prompt.toLowerCase();
  if (/locker|mystery|clue|secret|missing|vanish|note/.test(p)) return 'mystery';
  if (/funny|comedy|prank|fail|slip|awkward|pencil|burger/.test(p)) return 'comedy';
  if (/horror|ghost|shadow|creepy|night|whisper|footstep/.test(p)) return 'suspense';
  if (/friend|sad|goodbye|remember|promise|heart|kind/.test(p)) return 'emotional';
  if (/race|escape|portal|quest|treasure|jump|chase/.test(p)) return 'adventure';
  return 'comedy';
}

function inferLocation(prompt: string): EnvironmentPreset {
  const p = prompt.toLowerCase();
  if (/hallway|locker|corridor|principal/.test(p)) return 'school-hallway';
  if (/class|desk|chalkboard|teacher|exam|quiz/.test(p)) return 'classroom';
  if (/bedroom|house|living|kitchen|home|room|couch/.test(p)) return 'house-room';
  if (/street|road|car|sidewalk|block|town|crosswalk/.test(p)) return 'street';
  if (/shop|store|cafe|diner|counter|soda|pizza/.test(p)) return 'shop';
  if (/park|tree|bench|outdoor|playground|field/.test(p)) return 'park-outdoor';
  return 'school-hallway';
}

function cleanTitle(prompt: string): string {
  const words = prompt.trim().replace(/[.!?]+$/, '').split(/\s+/).slice(0, 7);
  const raw = words.join(' ');
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : 'Untitled Blocky Story';
}

function allocateBeatDurations(targetSec: number, weights: number[]): number[] {
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (w / totalWeight) * targetSec);
  const rounded = raw.map((v) => Math.max(2.0, Math.round(v * 2) / 2));
  const diff = Number((targetSec - rounded.reduce((a, b) => a + b, 0)).toFixed(2));
  rounded[rounded.length - 1] = Math.max(2.0, Number((rounded[rounded.length - 1] + diff).toFixed(2)));
  return rounded;
}

export function scoreRetentionPacing(story: StorySpec): { score: number; notes: string[] } {
  const notes: string[] = [];
  let score = 70;

  const hook = story.scenes[0];
  if (hook && hook.durationSec <= 4.0) {
    score += 10;
    notes.push('Strong hook pacing: opening beat lands within 4 seconds.');
  } else if (hook) {
    score -= 8;
    notes.push(`Opening hook is ${hook.durationSec}s; tighten to <= 4.0s for Shorts retention.`);
  }

  const avgDur = story.targetDurationSec / story.scenes.length;
  if (avgDur >= 3.0 && avgDur <= 7.0) {
    score += 10;
    notes.push(`Balanced scene rhythm (avg ${avgDur.toFixed(1)}s per beat).`);
  } else {
    notes.push(`Average beat length ${avgDur.toFixed(1)}s may feel rushed or slow.`);
  }

  const hasVisualBeat = story.scenes.some((s) => s.dialogue.length === 0);
  if (hasVisualBeat) {
    score += 5;
    notes.push('Includes dialogue-free visual beat for pacing contrast and reaction timing.');
  } else {
    notes.push('Consider adding one silent visual beat before the reveal/punchline.');
  }

  const acts = new Set(story.scenes.map((s) => s.act));
  if (acts.has('hook') && acts.has('escalation') && acts.has('payoff')) {
    score += 5;
    notes.push('Full arc verified: hook -> escalation -> payoff.');
  }

  return { score: Math.max(0, Math.min(100, score)), notes };
}

export function generateStory(request: StoryRequest): StorySpec {
  const seed = request.seed ?? 4201;
  const rng = createSeededRng(seed, 'story');
  const genre = request.genre ?? inferGenre(request.prompt);
  const location = request.location ?? inferLocation(request.prompt);
  const targetDurationSec = Math.max(12, Math.min(180, request.targetDurationSec ?? 42));
  const title = request.title?.trim() || cleanTitle(request.prompt);
  const actors = request.characters && request.characters.length >= 2 ? request.characters.slice(0, 3) : ['maya', 'devon'];
  const lead = actors[0];
  const partner = actors[1];

  const baseLighting: LightingPreset =
    genre === 'mystery' || genre === 'suspense' ? GENRE_LIGHTING[genre] : LOCATION_LIGHTING[location];

  const weights = [0.09, 0.14, 0.16, 0.16, 0.11, 0.17, 0.17];
  const durs = allocateBeatDurations(targetDurationSec, weights);

  const hookOptions = [
    `Every time ${lead} looked away, the object came right back.`,
    `No one believed ${lead} until the cameras caught the second move.`,
    `At 3:02 PM, something impossible happened in the quietest spot.`,
  ];
  const hook = pickOne(rng, hookOptions);

  const scenes: StorySceneBeat[] = [
    {
      sceneId: 's01-hook',
      order: 1,
      durationSec: durs[0],
      location,
      lighting: baseLighting,
      act: 'hook',
      summary: `Visual hook: ${request.prompt.slice(0, 120)}`,
      characters: [lead],
      actions: [`${lead} freezes as an unexpected cue draws attention to the hero prop.`],
      dialogue: [
        {
          lineId: 'VO_01',
          speakerId: 'narrator',
          text: hook,
          emotion: 'intriguing',
          durationSec: Math.max(1.8, Number((durs[0] - 0.5).toFixed(2))),
        },
      ],
      cameraInstruction: 'Tight snap push-in onto the hero prop then tilt up toward protagonist.',
      shotType: 'close-up',
      animationClips: { [lead]: 'react' },
      audioCues: ['hook_sting', 'ambient_bed'],
      transition: 'hard-cut',
      expectedVisualResult: 'Immediate subject clarity with crisp rim light and safe caption clearance.',
    },
    {
      sceneId: 's02-setup',
      order: 2,
      durationSec: durs[1],
      location,
      lighting: baseLighting,
      act: 'setup',
      summary: `Establish the ${location} setting and show ${lead} trying to stay calm.`,
      characters: [lead],
      actions: [`${lead} walks across the space scanning left and right.`],
      dialogue: [
        {
          lineId: 'VO_02',
          speakerId: 'narrator',
          text: `${lead.charAt(0).toUpperCase() + lead.slice(1)} swore it was just a coincidence—twice already.`,
          emotion: 'measured',
          durationSec: Math.max(2.0, Number((durs[1] - 0.6).toFixed(2))),
        },
      ],
      cameraInstruction: 'Establishing wide dolly-in framing the environment depth and walking path.',
      shotType: 'establishing-wide',
      animationClips: { [lead]: 'walk' },
      audioCues: ['footsteps_loop'],
      transition: 'hard-cut',
      expectedVisualResult: 'Full character silhouette readable against midground architecture.',
    },
    {
      sceneId: 's03-conflict',
      order: 3,
      durationSec: durs[2],
      location,
      lighting: baseLighting,
      act: 'conflict',
      summary: `${partner} enters and doubts ${lead}'s story.`,
      characters: [lead, partner],
      actions: [`${partner} waves casually; ${lead} points directly at the anomaly.`],
      dialogue: [
        {
          lineId: 'DLG_01',
          speakerId: partner,
          text: 'Relax, you are definitely imagining things today.',
          emotion: 'smirk',
          durationSec: Math.max(2.0, Number((durs[2] - 0.8).toFixed(2))),
        },
      ],
      cameraInstruction: 'Medium two-shot holding the 180-degree continuity line.',
      shotType: 'medium-dialogue',
      animationClips: { [lead]: 'point', [partner]: 'wave' },
      audioCues: ['footsteps_short'],
      transition: 'hard-cut',
      expectedVisualResult: 'Both actors cleanly framed side-by-side with distinct color silhouettes.',
    },
    {
      sceneId: 's04-escalation',
      order: 4,
      durationSec: durs[3],
      location,
      lighting: baseLighting,
      act: 'escalation',
      summary: `${lead} tests the situation directly while ${partner} watches.`,
      characters: [lead, partner],
      actions: [`${lead} steps forward and interacts with the object decisively.`],
      dialogue: [
        {
          lineId: 'DLG_02',
          speakerId: lead,
          text: 'Fine. Watch this carefully and tell me I am wrong.',
          emotion: 'determined',
          durationSec: Math.max(2.0, Number((durs[3] - 0.7).toFixed(2))),
        },
      ],
      cameraInstruction: 'Over-the-shoulder angle looking past partner toward the action.',
      shotType: 'over-the-shoulder',
      animationClips: { [lead]: 'interact', [partner]: 'idle' },
      audioCues: ['prop_clatter'],
      transition: 'match-cut',
      expectedVisualResult: 'Clear depth separation between foreground shoulder and hero action.',
    },
    {
      sceneId: 's05-silent-beat',
      order: 5,
      durationSec: durs[4],
      location,
      lighting: genre === 'comedy' ? baseLighting : 'dramatic-spotlight',
      act: 'escalation',
      summary: 'Silent comedic/suspenseful pause before the twist lands.',
      characters: [lead, partner],
      actions: [`Both characters stand dead still waiting; a single subtle ping breaks the silence.`],
      dialogue: [],
      cameraInstruction: 'Slow dramatic push-in holding on both faces.',
      shotType: 'medium',
      animationClips: { [lead]: 'idle', [partner]: 'idle' },
      audioCues: ['tension_ping'],
      transition: 'hard-cut',
      expectedVisualResult: 'Held visual silence heightening anticipation before the reveal.',
    },
    {
      sceneId: 's06-twist',
      order: 6,
      durationSec: durs[5],
      location,
      lighting: genre === 'mystery' ? 'dramatic-spotlight' : baseLighting,
      act: 'twist',
      summary: `The reveal flips expectations right in front of ${lead} and ${partner}.`,
      characters: [lead, partner],
      actions: [`${lead} recoils in shock while ${partner} freezes awkwardly.`],
      dialogue: [
        {
          lineId: 'DLG_03',
          speakerId: lead,
          text: 'Wait a second... there are two of them now?!',
          emotion: 'shocked',
          durationSec: Math.max(1.8, Number((durs[5] - 0.7).toFixed(2))),
        },
      ],
      cameraInstruction: 'Low-angle hero reveal with subtle orbit sweep onto the culprit.',
      shotType: 'low-angle-hero',
      animationClips: { [lead]: 'surprised', [partner]: 'crouch' },
      audioCues: ['comedy_sting', 'prop_reveal'],
      transition: 'hard-cut',
      expectedVisualResult: 'High-contrast reveal framing clearly showing reaction expression.',
    },
    {
      sceneId: 's07-payoff',
      order: 7,
      durationSec: durs[6],
      location,
      lighting: baseLighting,
      act: 'payoff',
      summary: `Closing punchline ties back to the hook and leaves a memorable button.`,
      characters: [lead, partner],
      actions: [`${lead} stares deadpan straight toward camera as the narrator closes the loop.`],
      dialogue: [
        {
          lineId: 'VO_03',
          speakerId: 'narrator',
          text: 'And that is why you never trust a quiet afternoon in this town.',
          emotion: 'deadpan',
          durationSec: Math.max(2.0, Number((durs[6] - 0.6).toFixed(2))),
        },
      ],
      cameraInstruction: 'Close-up slow pull-out holding the deadpan reaction.',
      shotType: 'close-up',
      animationClips: { [lead]: 'idle', [partner]: 'wave' },
      audioCues: ['soft_chime'],
      transition: 'fade-black',
      expectedVisualResult: 'Clean ending silhouette fading smoothly on the final beat.',
    },
  ];

  const draft: StorySpec = {
    schemaVersion: '2.0.0',
    title,
    genre,
    targetDurationSec,
    premise: request.prompt.trim(),
    hook,
    endingPayoff: `${partner}'s harmless secret explains the anomaly and triggers a deadpan closing button.`,
    visualStorytellingNotes: [
      'Show the anomaly visually in frame 0 before explaining it in dialogue.',
      'Hold at least one silent reaction beat before the twist reveal.',
      'Maintain consistent left/right character blocking across dialogue cuts.',
    ],
    characterMotivations: {
      [lead]: 'Wants rational proof that they are not imagining things.',
      [partner]: 'Hiding a goofy mistake while trying to act completely normal.',
    },
    retentionScore: 0,
    pacingNotes: [],
    scenes,
  };

  const pacing = scoreRetentionPacing(draft);
  draft.retentionScore = pacing.score;
  draft.pacingNotes = pacing.notes;

  return StorySchema.parse(draft);
}

export function storyToStoryboard(
  story: StorySpec,
  options?: { aspectRatio?: '9:16' | '16:9' | '1:1'; fps?: 24 | 30 | 60 }
): StoryboardSpec {
  let cursor = 0;
  const shots = story.scenes.map((beat, idx) => {
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + beat.durationSec).toFixed(3));
    cursor = endSec;
    return {
      shotId: `S${String(idx + 1).padStart(2, '0')}`,
      sceneId: beat.sceneId,
      startSec,
      endSec,
      location: beat.location,
      framing: beat.shotType,
      cameraMotion: beat.cameraInstruction,
      action: beat.actions.join(' '),
      dialogueLineIds: beat.dialogue.map((d) => d.lineId),
      sfx: beat.audioCues,
      transitionOut: beat.transition,
    };
  });

  return {
    schemaVersion: '1.0.0',
    title: story.title,
    aspectRatio: options?.aspectRatio ?? '9:16',
    fps: options?.fps ?? 30,
    totalDurationSec: Number(cursor.toFixed(3)),
    shots,
  };
}

export function validateStoryContinuity(story: StorySpec, knownCharacterIds?: string[]): ValidationResult {
  const issues: ValidationIssue[] = [];
  const seenIds = new Set<string>();
  const knownSet = knownCharacterIds ? new Set(knownCharacterIds) : null;
  let totalDur = 0;

  for (let i = 0; i < story.scenes.length; i++) {
    const scene = story.scenes[i];
    if (seenIds.has(scene.sceneId)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_SCENE_ID',
        message: `Duplicate sceneId "${scene.sceneId}".`,
        location: scene.sceneId,
      });
    }
    seenIds.add(scene.sceneId);

    if (!Number.isFinite(scene.durationSec) || scene.durationSec <= 0) {
      issues.push({
        severity: 'error',
        code: 'INVALID_DURATION',
        message: `Scene "${scene.sceneId}" has invalid durationSec ${scene.durationSec}.`,
        location: scene.sceneId,
      });
    } else {
      totalDur += scene.durationSec;
    }

    if (scene.characters.length === 0) {
      issues.push({
        severity: 'warning',
        code: 'EMPTY_CAST',
        message: `Scene "${scene.sceneId}" has no characters listed.`,
        location: scene.sceneId,
      });
    }

    for (const actor of scene.characters) {
      if (knownSet && !knownSet.has(actor)) {
        issues.push({
          severity: 'error',
          code: 'MISSING_ACTOR',
          message: `Scene "${scene.sceneId}" references unknown character "${actor}".`,
          location: scene.sceneId,
        });
      }
      if (!scene.animationClips[actor]) {
        issues.push({
          severity: 'warning',
          code: 'MISSING_ANIMATION',
          message: `Actor "${actor}" in scene "${scene.sceneId}" has no assigned animation clip.`,
          location: scene.sceneId,
        });
      }
    }

    for (const line of scene.dialogue) {
      if (line.speakerId !== 'narrator' && !scene.characters.includes(line.speakerId)) {
        issues.push({
          severity: 'error',
          code: 'OFFSCENE_SPEAKER',
          message: `Dialogue "${line.lineId}" speaker "${line.speakerId}" is absent from scene "${scene.sceneId}".`,
          location: scene.sceneId,
        });
      }
      if (line.durationSec && line.durationSec > scene.durationSec + 0.05) {
        issues.push({
          severity: 'error',
          code: 'DIALOGUE_OVERFLOW',
          message: `Dialogue "${line.lineId}" (${line.durationSec}s) exceeds scene "${scene.sceneId}" duration (${scene.durationSec}s).`,
          location: scene.sceneId,
        });
      }
    }
  }

  if (Math.abs(totalDur - story.targetDurationSec) > 1.0) {
    issues.push({
      severity: 'warning',
      code: 'DURATION_DRIFT',
      message: `Total scene duration (${totalDur.toFixed(2)}s) drifts from targetDurationSec (${story.targetDurationSec}s).`,
    });
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
  };
}
