// Kampung Derby Soccer — deterministic staging for screenshots and tests.
// An autopilot plays the red team the way a decent human would, and each
// preset fast-forwards the same seeded world to one moment worth showing:
// start (kickoff), play (mid-match), goal (the banner), end (full time).

import { FIELD } from './config.js';

export const SHOT_NAMES = ['start', 'play', 'goal', 'end'];

const STEP = 1 / 60;

/** Drive the controlled red player: chase the ball, dribble at goal, shoot. */
export function autopilot(world) {
  const s = world.state;
  const me = s.players.find((p) => p.id === s.controlledId);
  if (!me) return { mx: 0, my: 0, shoot: false, pass: false, sprint: false, switch: false };
  const b = s.ball;
  const goalX = FIELD.x + FIELD.w;
  const cy = FIELD.y + FIELD.h / 2;
  if (b.owner === me) {
    const gd = Math.hypot(goalX - b.x, cy - b.y);
    const dx = goalX - me.x;
    const dy = cy - me.y;
    const d = Math.hypot(dx, dy) || 1;
    return {
      mx: dx / d, my: dy / d,
      shoot: gd < 270,
      pass: false,
      sprint: gd > 420,
      switch: false,
    };
  }
  const dx = b.x - me.x;
  const dy = b.y - me.y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    mx: dx / d, my: dy / d,
    shoot: false, pass: false,
    sprint: d > 200,
    switch: false,
  };
}

function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilot(world), false);
  }
}

export function stageShot(world, name) {
  world.reset();
  if (name === 'start') return;
  if (name === 'play') {
    simulate(world, 14);
    return;
  }
  if (name === 'goal') {
    // Play until someone scores (usually within a minute), then hold the
    // celebration banner for a beat so the screenshot catches it.
    for (let i = 0; i < 60 * 60; i += 1) {
      world.step(STEP, autopilot(world), false);
      if (world.state.phase === 'goal') break;
    }
    if (world.state.phase === 'goal') simulate(world, 0.9);
    return;
  }
  if (name === 'end') {
    // A whole match at 60x: fast-forward until the clock runs out. Goal
    // celebrations pause the clock, so allow 170 s of simulation for a
    // 120 s match with a dozen goals in it.
    for (let i = 0; i < 170 * 60; i += 1) {
      world.step(STEP, autopilot(world), false);
      if (world.state.phase === 'over') break;
    }
  }
}
