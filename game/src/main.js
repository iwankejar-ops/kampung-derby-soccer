// Kampung Derby Soccer — boot, screens and the fixed-step loop.
// URL params: ?seed=N (default 1) and ?shot=start|play|goal|end, which
// stages one deterministic moment, renders it once and sets
// window.__shotReady for the screenshot harness.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_KICK, EVENT_OVER, EVENT_SAVE, EVENT_TACKLE } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
} catch {
  best = 0;
}

function saveBest() {
  if (world.state.score.red > best) {
    best = world.state.score.red;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the best score just lives for this session.
    }
  }
}

function startMatch() {
  world.reset();
  screen = SCREEN_PLAY;
  input.read(); // flush any queued shoot/pass from the title screen
  audio.unlock();
  audio.whistle(1);
}

function handleEvents(events) {
  if (events & EVENT_KICK) audio.kick();
  if (events & EVENT_TACKLE) audio.tackle();
  if (events & EVENT_SAVE) audio.save();
  if (events & EVENT_GOAL) audio.goalCheer();
  if (events & EVENT_OVER) {
    saveBest();
    audio.fullTime();
    screen = SCREEN_OVER;
  }
}

let lastNow = 0;
let acc = 0;

function frame(now) {
  if (!lastNow) lastNow = now;
  acc += Math.min((now - lastNow) / 1000, 0.1);
  lastNow = now;
  const dt = 1 / 60;
  let steps = 0;
  while (acc >= dt && steps < 4) {
    acc -= dt;
    steps += 1;
    tick(dt);
  }
  if (steps === 4) acc = 0; // drop backlog rather than spiral
  renderer.draw(world.state, screen, best);
  if (!shot) requestAnimationFrame(frame);
}

function tick(dt) {
  if (screen === SCREEN_TITLE) {
    world.step(dt, null, true);
    const ctrl = input.read();
    if (ctrl.shoot || ctrl.mouseTarget) {
      input.clearMouse();
      startMatch();
    }
  } else if (screen === SCREEN_PLAY) {
    const ctrl = input.read();
    // Mouse click sets a run target for the controlled player.
    const me = world.state.players.find((p) => p.id === world.state.controlledId);
    if (ctrl.mouseTarget && me) {
      const dx = ctrl.mouseTarget.x - me.x;
      const dy = ctrl.mouseTarget.y - me.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) {
        ctrl.mx = dx / d;
        ctrl.my = dy / d;
      } else {
        input.clearMouse();
      }
    }
    if (Math.hypot(ctrl.mx, ctrl.my) > 0.05) input.clearMouse();
    const events = world.step(dt, ctrl, false);
    handleEvents(events);
  } else if (screen === SCREEN_OVER) {
    const ctrl = input.read();
    if (ctrl.shoot || ctrl.mouseTarget) {
      input.clearMouse();
      startMatch();
    }
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
  }
  if (e.code === 'KeyM') audio.toggleMute();
  if (e.code === 'Space' && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
});

// Test and screenshot hooks.
window.__game = {
  state: world.state,
  get screen() { return screen; },
  get best() { return best; },
  startMatch,
  step(dt, ctrl) {
    const events = world.step(dt, ctrl, false);
    handleEvents(events);
    return events;
  },
};

if (shot) {
  // Deterministic staging: render one frame, then stop.
  if (shot === 'start') {
    world.reset();
    screen = SCREEN_TITLE;
  } else if (shot === 'play' || shot === 'goal') {
    stageShot(world, shot);
    screen = SCREEN_PLAY;
  } else if (shot === 'end') {
    stageShot(world, shot);
    screen = SCREEN_OVER;
  }
  renderer.draw(world.state, screen, best);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
