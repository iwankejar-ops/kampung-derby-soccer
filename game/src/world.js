// Kampung Derby Soccer — the world: state, physics and the other nine players.
// Pure logic, no drawing and no sound: main.js turns the events below into
// whistles and cheers. A fixed 1/60 s step keeps replays deterministic.

import { BALL_R, FIELD, MATCH_SECONDS, PLAYER_R, SPEEDS, TEAMS } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;
export const EVENT_KICK = 4;
export const EVENT_TACKLE = 8;
export const EVENT_SAVE = 16;

const CX = FIELD.x + FIELD.w / 2;
const CY = FIELD.y + FIELD.h / 2;
const GOAL_HALF = FIELD.goalWidth / 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Formation anchor for a role, shifted with the ball and the phase of play. */
function anchor(team, role, ballX, ballY, hasBall, defending) {
  const dir = TEAMS[team].attacksRight ? 1 : -1;
  const left = FIELD.x;
  const right = FIELD.x + FIELD.w;
  const homeX = team === 'red' ? left : right;
  const sx = clamp((ballX - CX) * 0.28, -140, 140);
  const sy = clamp((ballY - CY) * 0.18, -60, 60);
  if (role === 'GK') return { x: homeX + (team === 'red' ? 22 : -22), y: CY };
  if (role === 'DF') {
    const off = defending ? -70 : 40;
    return { x: homeX + dir * (240 + off) + sx * 0.6, y: CY };
  }
  const off = hasBall ? 130 : defending ? -90 : 30;
  return { x: homeX + dir * (480 + off) + sx * 0.6, y: CY };
}

function makePlayer(id, team, role, num, x, y) {
  return {
    id, team, role, num, x, y, vx: 0, vy: 0,
    face: team === 'red' ? 0 : Math.PI,
    stamina: 100, kickCd: 0, stealCd: 0, controlled: false,
  };
}

export function createWorld(random) {
  const state = {
    players: [],
    ball: { x: CX, y: CY, vx: 0, vy: 0, owner: null, lastTouch: null, looseTimer: 9 },
    score: { red: 0, blue: 0 },
    clock: MATCH_SECONDS,
    phase: 'play',
    goalTimer: 0,
    goalText: '',
    goalTeam: null,
    winner: null,
    time: 0,
    controlledId: 3,
    switchFlash: 0,
    kickoffTeam: 'red',
  };

  function formation(kickoffTeam) {
    const defs = [
      ['red', 'GK', 1], ['red', 'DF', 4], ['red', 'DF', 5], ['red', 'FW', 9], ['red', 'FW', 10],
      ['blue', 'GK', 1], ['blue', 'DF', 2], ['blue', 'DF', 3], ['blue', 'FW', 7], ['blue', 'FW', 11],
    ];
    state.players = defs.map(([team, role, num], i) => {
      const a = anchor(team, role, CX, CY, false, false);
      // Lane: first of a role takes the low side, second takes the high side.
      const sameRole = defs.slice(0, i).filter(([t, r]) => t === team && r === role).length;
      const lane = role === 'GK' ? 0 : role === 'DF' ? (sameRole === 0 ? -150 : 150) : (sameRole === 0 ? -90 : 90);
      const p = makePlayer(i, team, role, num, a.x, a.y + lane);
      p.lane = lane;
      return p;
    });
    // Kickoff: the conceding team's first forward takes the ball at the centre.
    const taker = state.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    taker.x = CX - (kickoffTeam === 'red' ? 24 : -24);
    taker.y = CY;
    state.ball.x = CX;
    state.ball.y = CY;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.owner = taker;
    state.ball.lastTouch = kickoffTeam;
    state.ball.looseTimer = 9;
    state.controlledId = taker.team === 'red' ? taker.id : state.players.find((p) => p.team === 'red' && p.role === 'FW').id;
    state.players.forEach((p) => { p.controlled = p.id === state.controlledId; });
  }

  function reset() {
    state.score.red = 0;
    state.score.blue = 0;
    state.clock = MATCH_SECONDS;
    state.phase = 'play';
    state.goalTimer = 0;
    state.goalText = '';
    state.goalTeam = null;
    state.winner = null;
    state.time = 0;
    state.kickoffTeam = 'red';
    formation('red');
  }

  function nearestRedOutfielder(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== 'red' || p.role === 'GK') continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function setControlled(id) {
    if (id === state.controlledId) return;
    state.players.forEach((p) => { p.controlled = p.id === id; });
    state.controlledId = id;
    state.switchFlash = 0.45;
  }

  function autoSwitch() {
    const b = state.ball;
    if (b.owner && b.owner.team === 'red') { setControlled(b.owner.id); return; }
    const near = nearestRedOutfielder(b.x, b.y);
    if (near) setControlled(near.id);
  }

  function steer(p, tx, ty, maxSpeed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      return;
    }
    const accel = 1250;
    p.vx += (dx / d) * accel * dt;
    p.vy += (dy / d) * accel * dt;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > maxSpeed) {
      p.vx = (p.vx / sp) * maxSpeed;
      p.vy = (p.vy / sp) * maxSpeed;
    }
    if (sp > 12) p.face = Math.atan2(p.vy, p.vx);
  }

  function shoot(p, power) {
    const goalX = p.team === 'red' ? FIELD.x + FIELD.w : FIELD.x;
    const aimY = CY + random.range(-GOAL_HALF + 14, GOAL_HALF - 14);
    const dx = goalX - state.ball.x;
    const dy = aimY - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * power;
    state.ball.vy = (dy / d) * power;
    state.ball.owner = null;
    state.ball.lastTouch = p.team;
    state.ball.looseTimer = 0;
    p.kickCd = 0.5;
    return EVENT_KICK;
  }

  function pass(p) {
    const dir = TEAMS[p.team].attacksRight ? 1 : -1;
    let best = null;
    let bestScore = -Infinity;
    for (const t of state.players) {
      if (t.team !== p.team || t === p) continue;
      const fwd = (t.x - p.x) * dir;
      if (fwd < -30) continue;
      const d = dist(p.x, p.y, t.x, t.y);
      if (d > 460 || d < 40) continue;
      // Openness: how far the nearest opponent is from the receiver.
      let opp = Infinity;
      for (const o of state.players) {
        if (o.team === p.team) continue;
        opp = Math.min(opp, dist(o.x, o.y, t.x, t.y));
      }
      const score = fwd * 1.2 + opp * 1.6 - d * 0.4;
      if (score > bestScore) { bestScore = score; best = t; }
    }
    if (!best) return 0;
    const leadX = best.x + best.vx * 0.25;
    const leadY = best.y + best.vy * 0.25;
    const dx = leadX - state.ball.x;
    const dy = leadY - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * SPEEDS.pass;
    state.ball.vy = (dy / d) * SPEEDS.pass;
    state.ball.owner = null;
    state.ball.lastTouch = p.team;
    state.ball.looseTimer = 0;
    p.kickCd = 0.35;
    return EVENT_KICK;
  }

  function aiControl(p, dt) {
    const b = state.ball;
    const dir = TEAMS[p.team].attacksRight ? 1 : -1;
    const goalX = p.team === 'red' ? FIELD.x + FIELD.w : FIELD.x;
    const hasBall = b.owner === p;
    const teamHas = b.owner && b.owner.team === p.team;
    const oppHas = b.owner && b.owner.team !== p.team;
    let events = 0;

    if (p.role === 'GK') {
      const goalLineX = p.team === 'red' ? FIELD.x : FIELD.x + FIELD.w;
      // Anticipate: simulate the loose ball forward and stand where it
      // will actually cross the goal line, instead of guessing from its
      // current velocity (friction bends the flight).
      const towardMe = p.team === 'red' ? b.vx < -40 : b.vx > 40;
      if (!b.owner && towardMe) {
        let px = b.x;
        let py = b.y;
        let pvx = b.vx;
        let pvy = b.vy;
        let crossY = null;
        for (let i = 0; i < 90; i += 1) {
          px += pvx * (1 / 60);
          py += pvy * (1 / 60);
          const damp = Math.pow(0.32, 1 / 60);
          pvx *= damp;
          pvy *= damp;
          if ((p.team === 'red' && px <= goalLineX) || (p.team === 'blue' && px >= goalLineX)) { crossY = py; break; }
        }
        const ty = crossY === null ? b.y : clamp(crossY, CY - GOAL_HALF + 8, CY + GOAL_HALF - 8);
        steer(p, goalLineX + (p.team === 'red' ? 20 : -20), ty, SPEEDS.keeper, dt);
      } else if (!b.owner && dist(b.x, b.y, goalLineX, CY) < 230 && Math.abs(b.vx) > 60) {
        // Rush out for a loose ball rolling at the goal.
        steer(p, clamp(b.x, goalLineX - 90, goalLineX + 90), clamp(b.y, CY - 90, CY + 90), SPEEDS.keeper, dt);
      } else {
        const ty = CY + clamp(b.y - CY, -GOAL_HALF + 12, GOAL_HALF - 12) * 0.8;
        steer(p, goalLineX + (p.team === 'red' ? 20 : -20), ty, SPEEDS.keeper, dt);
      }
      if (hasBall && p.kickCd <= 0) {
        // Clear upfield after a short hold.
        const fw = state.players.find((q) => q.team === p.team && q.role === 'FW');
        const dx = (fw ? fw.x : CX) - b.x;
        const dy = (fw ? fw.y : CY) - b.y;
        const d = Math.hypot(dx, dy) || 1;
        b.vx = (dx / d) * 480;
        b.vy = (dy / d) * 480;
        b.owner = null;
        b.lastTouch = p.team;
        b.looseTimer = 0;
        p.kickCd = 0.6;
        events |= EVENT_KICK;
      }
      return events;
    }

    if (hasBall) {
      // Dribble at the goal; shoot in range, pass when crowded.
      const gd = dist(b.x, b.y, goalX, CY);
      let nearDef = Infinity;
      for (const o of state.players) {
        if (o.team === p.team) continue;
        nearDef = Math.min(nearDef, dist(o.x, o.y, p.x, p.y));
      }
      if (gd < 300 && p.kickCd <= 0 && random.next() < dt * 2.6) {
        return events | shoot(p, SPEEDS.shootAi);
      }
      if (nearDef < 60 && p.kickCd <= 0 && random.next() < dt * 1.1) {
        return events | pass(p);
      }
      const wiggle = Math.sin(state.time * 2.2 + p.id * 1.7) * 46;
      // A dribbler is slower than a chaser: the ball costs pace.
      steer(p, goalX - dir * 40, CY + wiggle * 0.4, SPEEDS.aiForward * 0.9, dt);
      return events;
    }

    if (teamHas) {
      // Support run: push up, stay open on a lane.
      const a = anchor(p.team, p.role, b.x, b.y, true, false);
      steer(p, a.x, a.y + p.lane * 0.9, SPEEDS.ai, dt);
      return events;
    }

    if (oppHas || !b.owner) {
      // Nearest outfielder hunts the ball; the rest hold a defensive shape.
      const carrier = b.owner;
      const tx = carrier ? carrier.x : b.x;
      const ty = carrier ? carrier.y : b.y;
      let nearest = null;
      let nd = Infinity;
      for (const q of state.players) {
        if (q.team !== p.team || q.role === 'GK') continue;
        const d = dist(q.x, q.y, tx, ty);
        if (d < nd) { nd = d; nearest = q; }
      }
      if (nearest === p) {
        // The hunter gets a small closing burst so tackles actually happen.
        steer(p, tx, ty, SPEEDS.aiForward * 1.06, dt);
      } else {
        const a = anchor(p.team, p.role, b.x, b.y, false, true);
        steer(p, a.x, a.y + p.lane * 0.9, SPEEDS.ai, dt);
      }
      return events;
    }
    return events;
  }

  function step(dt, ctrl, attract) {
    state.time += dt;
    if (state.switchFlash > 0) state.switchFlash -= dt;

    if (attract) {
      // Title-screen idle: everyone drifts to their spots, ball rests at centre.
      for (const p of state.players) {
        const a = anchor(p.team, p.role, CX, CY, false, false);
        const wob = Math.sin(state.time * 0.9 + p.id * 2.1) * 10;
        steer(p, a.x, a.y + p.lane + wob, SPEEDS.ai * 0.5, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      state.ball.x = CX;
      state.ball.y = CY;
      state.ball.vx = 0;
      state.ball.vy = 0;
      return 0;
    }

    if (state.phase === 'goal') {
      state.goalTimer -= dt;
      for (const p of state.players) {
        p.vx *= Math.pow(0.05, dt);
        p.vy *= Math.pow(0.05, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (state.goalTimer <= 0) {
        const conceding = state.goalTeam === 'red' ? 'blue' : 'red';
        state.kickoffTeam = conceding;
        state.phase = 'play';
        formation(conceding);
      }
      return 0;
    }
    if (state.phase === 'over') return EVENT_OVER;

    // Play.
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'over';
      state.winner = state.score.red === state.score.blue ? 'draw'
        : state.score.red > state.score.blue ? 'red' : 'blue';
      return EVENT_OVER;
    }

    let events = 0;
    const b = state.ball;
    const ctrlPlayer = state.players.find((p) => p.id === state.controlledId);

    if (ctrl && ctrl.switch) {
      const reds = state.players
        .filter((p) => p.team === 'red' && p.role !== 'GK')
        .sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
      const idx = reds.findIndex((p) => p.id === state.controlledId);
      setControlled(reds[(idx + 1) % reds.length].id);
    }
    autoSwitch();

    // Move every player.
    for (const p of state.players) {
      if (p.kickCd > 0) p.kickCd -= dt;
      if (p.stealCd > 0) p.stealCd -= dt;
      if (p.controlled && ctrl) {
        const mx = ctrl.mx || 0;
        const my = ctrl.my || 0;
        const mag = Math.hypot(mx, my);
        if (mag > 0.05) {
          const wantSprint = ctrl.sprint && p.stamina > 12;
          const max = wantSprint ? SPEEDS.sprint : SPEEDS.player;
          if (wantSprint) p.stamina = Math.max(0, p.stamina - 34 * dt);
          p.vx += (mx / Math.max(mag, 1)) * 1500 * dt;
          p.vy += (my / Math.max(mag, 1)) * 1500 * dt;
          const sp = Math.hypot(p.vx, p.vy);
          if (sp > max) { p.vx = (p.vx / sp) * max; p.vy = (p.vy / sp) * max; }
          p.face = Math.atan2(my, mx);
        } else {
          p.vx *= Math.pow(0.06, dt);
          p.vy *= Math.pow(0.06, dt);
        }
        if (!ctrl.sprint) p.stamina = Math.min(100, p.stamina + 20 * dt);
        if (b.owner === p && ctrl.shoot && p.kickCd <= 0) events |= shoot(p, SPEEDS.shoot);
        else if (b.owner === p && ctrl.pass && p.kickCd <= 0) events |= pass(p);
      } else {
        events |= aiControl(p, dt);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = clamp(p.x, FIELD.x - 14, FIELD.x + FIELD.w + 14);
      p.y = clamp(p.y, FIELD.y - 14, FIELD.y + FIELD.h + 14);
    }

    // Gentle separation between players.
    for (let i = 0; i < state.players.length; i += 1) {
      for (let j = i + 1; j < state.players.length; j += 1) {
        const a = state.players[i];
        const c = state.players[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < PLAYER_R * 2) {
          const push = (PLAYER_R * 2 - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          c.x += nx * push;
          c.y += ny * push;
        }
      }
    }

    // Tackles: an opponent close to the carrier can poke the ball loose.
    if (b.owner) {
      const carrier = b.owner;
      for (const o of state.players) {
        if (o.team === carrier.team || o.stealCd > 0) continue;
        if (dist(o.x, o.y, carrier.x, carrier.y) < 30 && random.next() < dt * 3.2) {
          b.owner = null;
          b.lastTouch = o.team;
          b.looseTimer = 0;
          b.vx = random.range(-140, 140);
          b.vy = random.range(-140, 140);
          o.stealCd = 0.6;
          carrier.kickCd = 0.3;
          events |= EVENT_TACKLE;
          break;
        }
      }
    }

    // Ball with its owner dribbles along; otherwise it rolls free.
    if (b.owner) {
      const o = b.owner;
      b.x = o.x + Math.cos(o.face) * (PLAYER_R + BALL_R + 2);
      b.y = o.y + Math.sin(o.face) * (PLAYER_R + BALL_R + 2);
      b.vx = o.vx;
      b.vy = o.vy;
      b.looseTimer = 9;
    } else {
      b.looseTimer += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const damp = Math.pow(0.32, dt);
      b.vx *= damp;
      b.vy *= damp;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 950) { b.vx = (b.vx / sp) * 950; b.vy = (b.vy / sp) * 950; }

      // Walls: top and bottom always bounce; the ends bounce outside the mouth.
      if (b.y - BALL_R < FIELD.y) { b.y = FIELD.y + BALL_R; b.vy = Math.abs(b.vy) * 0.55; }
      if (b.y + BALL_R > FIELD.y + FIELD.h) { b.y = FIELD.y + FIELD.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.55; }
      const inMouth = Math.abs(b.y - CY) < GOAL_HALF - 2;
      if (b.x - BALL_R < FIELD.x && !inMouth) { b.x = FIELD.x + BALL_R; b.vx = Math.abs(b.vx) * 0.55; }
      if (b.x + BALL_R > FIELD.x + FIELD.w && !inMouth) { b.x = FIELD.x + FIELD.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.55; }

      // Goals.
      if (b.x < FIELD.x - 4 && inMouth) {
        state.score.blue += 1;
        state.phase = 'goal';
        state.goalTimer = 2.2;
        state.goalTeam = 'blue';
        state.goalText = 'GOOOL! GARUDA BIRU!';
        return events | EVENT_GOAL;
      }
      if (b.x > FIELD.x + FIELD.w + 4 && inMouth) {
        state.score.red += 1;
        state.phase = 'goal';
        state.goalTimer = 2.2;
        state.goalTeam = 'red';
        state.goalText = 'GOOOL! SINGO MERAH!';
        return events | EVENT_GOAL;
      }

      // Pickup: the closest player inside the radius takes a loose ball.
      if (b.looseTimer > 0.12) {
        let best = null;
        let bestD = Infinity;
        for (const p of state.players) {
          const reach = p.role === 'GK' ? 30 : 19;
          const d = dist(p.x, p.y, b.x, b.y);
          if (d < reach && d < bestD) { bestD = d; best = p; }
        }
        if (best) {
          // A fast shot at the keeper is a save as often as a catch.
          const speed = Math.hypot(b.vx, b.vy);
          if (best.role === 'GK' && speed > 430 && random.next() < 0.6) {
            b.vx = -b.vx * 0.5 + random.range(-90, 90);
            b.vy = -b.vy * 0.5 + random.range(-160, 160);
            b.looseTimer = 0;
            events |= EVENT_SAVE;
          } else {
            b.owner = best;
            b.lastTouch = best.team;
            b.vx = 0;
            b.vy = 0;
            // The keeper holds the ball a beat before clearing it.
            if (best.role === 'GK') best.kickCd = 0.7;
            best.face = Math.atan2(CY - best.y, (best.team === 'red' ? FIELD.x + FIELD.w : FIELD.x) - best.x);
          }
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
