import { motion, primitives } from './spec/primitives';

describe('motion primitives', () => {
  it('exposes a four-step duration scale in ms', () => {
    expect(Object.keys(motion.duration)).toEqual(['instant', 'fast', 'base', 'slow']);
    for (const v of Object.values(motion.duration)) {
      expect(v).toMatch(/^\d+ms$/);
    }
  });

  it('orders durations strictly ascending', () => {
    const ms = Object.values(motion.duration).map((v) => parseInt(v, 10));
    expect(ms).toEqual([...ms].sort((a, b) => a - b));
  });

  it('exposes the semantic easing curves as cubic-beziers', () => {
    expect(Object.keys(motion.ease)).toEqual([
      'standard',
      'emphasized',
      'decelerate',
      'accelerate',
      // M3 names (W1). Classic values equal the two curves above, so nothing
      // moves until the m3 profile retunes them.
      'standardDecelerate',
      'standardAccelerate',
      'emphasizedDecelerate',
      'emphasizedAccelerate',
    ]);
    for (const v of Object.values(motion.ease)) {
      expect(v).toMatch(/^cubic-bezier\([-0-9.,\s]+\)$/);
    }
  });

  it('gives the M3 names the classic decelerate / accelerate curves', () => {
    expect(motion.ease.standardDecelerate).toBe(motion.ease.decelerate);
    expect(motion.ease.emphasizedDecelerate).toBe(motion.ease.decelerate);
    expect(motion.ease.standardAccelerate).toBe(motion.ease.accelerate);
    expect(motion.ease.emphasizedAccelerate).toBe(motion.ease.accelerate);
  });

  it('is wired into the primitives barrel so the generator emits it', () => {
    expect(primitives.motion).toBe(motion);
  });
});
