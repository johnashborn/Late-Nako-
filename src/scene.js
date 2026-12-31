// The clock of a scene that plays by itself. `sounds` holds the names to play since the last step.
export const startScene = () => ({ t: 0, released: false, done: false, sounds: [] });

// `jump` skips the scene, but only after it was let go once: the player may still hold it from before.
export function stepScene(scene, seconds, jump, { length, sounds }) {
  const t = scene.t + Math.min(seconds, 0.1);
  return {
    ...scene,
    t,
    released: scene.released || !jump,
    done: t >= length || (jump && scene.released),
    sounds: sounds.filter(([at]) => at >= scene.t && at < t).map(([, name]) => name),
  };
}

const POP = 0.12;
/** How far a speech bubble is open at `t`, from 0 to 1. */
export const openAt = (t, from, until) => Math.max(0, Math.min(1, (t - from) / POP, (until - t) / POP));
