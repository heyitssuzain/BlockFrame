import { describe, expect, it } from 'vitest';
import {
  generateStory,
  scoreRetentionPacing,
  storyToStoryboard,
  validateStoryContinuity,
} from '../src/engine/story/storyEngine.js';

describe('Story Intelligence Engine', () => {
  it('generates reproducible structured stories with complete scene metadata', () => {
    const s1 = generateStory({
      prompt: 'A mysterious red locker keeps returning a yellow pencil during math class',
      targetDurationSec: 45,
      seed: 1234,
    });
    const s2 = generateStory({
      prompt: 'A mysterious red locker keeps returning a yellow pencil during math class',
      targetDurationSec: 45,
      seed: 1234,
    });
    expect(s1).toEqual(s2);
    expect(s1.scenes.length).toBeGreaterThanOrEqual(6);
    expect(s1.retentionScore).toBeGreaterThanOrEqual(60);
    expect(s1.scenes[0].act).toBe('hook');
    expect(s1.scenes[s1.scenes.length - 1].act).toBe('payoff');

    const validation = validateStoryContinuity(s1, ['maya', 'devon']);
    expect(validation.valid).toBe(true);
    expect(scoreRetentionPacing(s1).notes.length).toBeGreaterThan(0);

    const sb = storyToStoryboard(s1, { aspectRatio: '9:16', fps: 30 });
    expect(sb.shots.length).toBe(s1.scenes.length);
    expect(sb.totalDurationSec).toBeCloseTo(s1.scenes.reduce((a, b) => a + b.durationSec, 0), 2);
  });

  it('catches missing actors, duplicate IDs, and dialogue overflow', () => {
    const story = generateStory({ prompt: 'Quick school mystery', targetDurationSec: 36, seed: 7 });
    const broken = {
      ...story,
      scenes: [
        story.scenes[0],
        {
          ...story.scenes[1],
          sceneId: story.scenes[0].sceneId, // duplicate ID
          dialogue: [{ lineId: 'BAD', speakerId: 'ghost', text: 'Boo', emotion: 'scary', durationSec: 99 }],
        },
      ],
    };
    const res = validateStoryContinuity(broken, ['maya']);
    expect(res.valid).toBe(false);
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('DUPLICATE_SCENE_ID');
    expect(codes).toContain('OFFSCENE_SPEAKER');
    expect(codes).toContain('DIALOGUE_OVERFLOW');
  });
});
