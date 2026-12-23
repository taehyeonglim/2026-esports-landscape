// How the relief map moves, as plain functions of time: no drawing and no timers.

/** How far the pointer tips the view at the edge of the stage: sideways, and up or down. */
export const LEAN = Object.freeze([0.45, 0.1]);

/** The pace of most movements: quick at first, then gentle. @param {number} share of the time that has passed */
const slowDown = (share) => 1 - (1 - share) ** 3;
/** The pace of a movement that is shaped elsewhere. @param {number} share */
export const evenly = (share) => share;

/**
 * The view at a point of the introduction, from 0 on the flat map to 1 on the still relief: the terrain rises while the
 * camera comes down, turns and goes back up.
 * @param {number} progress share of its time that has passed
 */
export function introduction(progress) {
  // The camera takes less time to come down than to settle.
  const swoop = Math.sin(Math.PI * progress ** 0.7) ** 2;
  return { rise: slowDown(Math.min(1, progress / 0.7)), swoop: progress < 1 ? swoop : 0 };
}

/** Named values that move to their targets and rest there. Every value starts at 0. */
export function createMotion() {
  /** @type {Map<string, { from: number, to: number, start: number, time: number, pace: (share: number) => number }>} */
  const movements = new Map();
  /** @param {string} name @param {number} now */
  const value = (name, now) => {
    const movement = movements.get(name);
    if (!movement) return 0;
    const { from, to, start, time, pace } = movement;
    return now < start + time ? from + (to - from) * pace(Math.max(0, now - start) / time) : to;
  };
  return {
    value,
    /**
     * Sends a value to its target from wherever it is now. Returns whether that is a new target.
     * @param {string} name @param {number} to @param {number} now @param {number} time in milliseconds @param {(share: number) => number} [pace]
     */
    move(name, to, now, time, pace = slowDown) {
      if ((movements.get(name)?.to ?? 0) === to) return false;
      movements.set(name, { from: value(name, now), to, start: now, time, pace });
      return true;
    },
    /** @param {number} now */
    moving: (now) => [...movements.values()].some(({ start, time }) => now < start + time),
    /** Lets every value arrive at once. */
    settle() {
      for (const movement of movements.values()) movement.time = 0;
    },
  };
}
