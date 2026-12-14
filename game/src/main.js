// The Gloaming Catch — entry point: canvas setup, keyboard and mouse input, the fixed-step
// loop, screen routing and button hit-testing. All rules live in world.js, all drawing in
// render.js and panels.js; this file only translates between the player and the state.

import { SPOTS, VIEW } from './config.js';
import {
  MODE, buyBait, buyGear, concludeDay, createGame, releaseCast, restartDay, say,
  startCharge, strike, update,
} from './world.js';
import { drawScene, getButtons } from './render.js';
import { drawOverlay } from './panels.js';
import { stageShot } from './shots.js';
import { ensureAudio, isMuted, sfx, tickMusic, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const state = createGame(seed);
const shot = params.get('shot');
if (shot) stageShot(shot, state);

const input = { left: false, right: false, reel: false, aimX: null };
let hoverId = null;
let pointerDown = false;

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.width,
    y: (event.clientY - rect.top) / rect.height * VIEW.height,
  };
}

function buttonAt(x, y) {
  return getButtons(state).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

function openPanel(mode) {
  if ([MODE.AIM, MODE.CAUGHT, MODE.TITLE].includes(state.mode) || state.mode === MODE.HELP) {
    state.prevMode = state.mode === MODE.HELP ? state.prevMode : state.mode;
    state.mode = mode;
    sfx.page();
  }
}

function closePanel() {
  if ([MODE.SHOP, MODE.JOURNAL, MODE.HELP, MODE.PAUSED].includes(state.mode)) {
    state.mode = state.prevMode === MODE.TITLE ? MODE.TITLE : MODE.AIM;
    if (state.dayOver) state.mode = MODE.DAYEND;
    sfx.page();
  }
}

function pressAction() {
  ensureAudio();
  if (state.mode === MODE.TITLE) {
    state.mode = MODE.AIM;
    say(state, 'Dawn on the Reed Shallows. Aim at a golden ring and hold to charge!', 4);
    return;
  }
  if (state.mode === MODE.AIM) startCharge(state);
  else if (state.mode === MODE.WAITING) strike(state);
  else if (state.mode === MODE.FIGHT) input.reel = true;
  else if (state.mode === MODE.CAUGHT) {
    if (state.dayOver) concludeDay(state);
    else state.mode = MODE.AIM;
  } else if (state.mode === MODE.DAYEND) restartDay(state);
}

function releaseAction() {
  if (state.mode === MODE.AIM && state.charging) releaseCast(state);
  input.reel = false;
}

function activateButton(id) {
  ensureAudio();
  if (id === 'start') pressAction();
  else if (id === 'help') openPanel(MODE.HELP);
  else if (id === 'close') closePanel();
  else if (id === 'continue') pressAction();
  else if (id === 'restart') restartDay(state);
  else if (id === 'shop') openPanel(MODE.SHOP);
  else if (id === 'journal') openPanel(MODE.JOURNAL);
  else if (id.startsWith('spot')) {
    const idx = Number(id.slice(4));
    if (idx !== state.spot && state.mode === MODE.AIM) {
      state.spot = idx;
      say(state, `${SPOTS[idx].name} — ${SPOTS[idx].note}`, 3.6);
      sfx.page();
    }
  } else if (id.startsWith('gear')) {
    const gearIds = ['rod', 'line', 'lantern', 'creel'];
    buyGear(state, gearIds[Number(id.slice(4))]);
  } else if (id.startsWith('bait')) {
    buyBait(state, Number(id.slice(4)));
  }
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toGameCoords(event);
  input.aimX = x;
  const b = buttonAt(x, y);
  hoverId = b ? b.id : null;
  canvas.style.cursor = b ? 'pointer' : 'crosshair';
});

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const { x, y } = toGameCoords(event);
  input.aimX = x;
  const b = buttonAt(x, y);
  if (b && state.mode !== MODE.FIGHT && state.mode !== MODE.WAITING) {
    activateButton(b.id);
    return;
  }
  pointerDown = true;
  pressAction();
});

window.addEventListener('pointerup', () => {
  if (pointerDown) releaseAction();
  pointerDown = false;
});

const PREVENT = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
window.addEventListener('keydown', (event) => {
  if (PREVENT.includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  ensureAudio();
  switch (event.code) {
    case 'ArrowLeft': case 'KeyA': input.left = true; break;
    case 'ArrowRight': case 'KeyD': input.right = true; break;
    case 'Space': case 'Enter': pressAction(); break;
    case 'Digit1': case 'Digit2': case 'Digit3':
      activateButton(`spot${Number(event.code.slice(-1)) - 1}`);
      break;
    case 'KeyB':
      if (state.mode === MODE.SHOP) closePanel(); else openPanel(MODE.SHOP);
      break;
    case 'KeyJ':
      if (state.mode === MODE.JOURNAL) closePanel(); else openPanel(MODE.JOURNAL);
      break;
    case 'KeyH':
      if (state.mode === MODE.HELP) closePanel(); else openPanel(MODE.HELP);
      break;
    case 'KeyP':
      if (state.mode === MODE.PAUSED) closePanel();
      else if ([MODE.AIM, MODE.WAITING, MODE.FIGHT, MODE.CASTING].includes(state.mode)) {
        state.prevMode = state.mode;
        state.mode = MODE.PAUSED;
      }
      break;
    case 'Escape':
      if ([MODE.SHOP, MODE.JOURNAL, MODE.HELP, MODE.PAUSED].includes(state.mode)) closePanel();
      break;
    case 'KeyM': {
      const muted = toggleMute();
      say(state, muted ? 'Sound off.' : 'Sound on.', 1.6);
      break;
    }
    case 'KeyR':
      if (state.mode === MODE.DAYEND) restartDay(state);
      break;
    default: break;
  }
});

window.addEventListener('keyup', (event) => {
  switch (event.code) {
    case 'ArrowLeft': case 'KeyA': input.left = false; break;
    case 'ArrowRight': case 'KeyD': input.right = false; break;
    case 'Space': case 'Enter': releaseAction(); break;
    default: break;
  }
});

// Screen-reader status: announce mode changes and catches, never spam.
let lastAnnounced = '';
function announce() {
  let msg = '';
  if (state.mode === MODE.WAITING && state.wait && state.wait.biting) msg = 'Bite! Strike now.';
  else if (state.mode === MODE.CAUGHT && state.lastCatch) {
    msg = `Caught a ${state.lastCatch.species.name}, ${state.lastCatch.weight} kilograms, worth ${state.lastCatch.value} coins.`;
  } else if (state.mode === MODE.DAYEND) msg = 'The day is over.';
  else if (state.messageTimer > 0) msg = state.message;
  if (msg && msg !== lastAnnounced) {
    lastAnnounced = msg;
    statusEl.textContent = msg;
  }
}

// Fixed-step simulation at 120 Hz, rendered each animation frame.
const STEP = 1 / 120;
let accumulator = 0;
let lastTime = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 0.1);
  const paused = [MODE.PAUSED, MODE.SHOP, MODE.JOURNAL, MODE.HELP].includes(state.mode);
  if (!paused && !shot) {
    accumulator += dt;
    while (accumulator >= STEP) {
      update(state, STEP, input);
      accumulator -= STEP;
    }
  } else if (shot) {
    // Screenshot scenes hold still except for water, wag and sparkle animation.
    state.time += dt;
    for (const r of state.ripples) r.age = Math.min(r.life * 0.9, r.age + dt * 0.25);
  }
  tickMusic(dt, state.mode !== MODE.TITLE);
  const scaleX = canvas.width / VIEW.width;
  const scaleY = canvas.height / VIEW.height;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  drawScene(ctx, state);
  drawOverlay(ctx, state, hoverId);
  announce();
}
requestAnimationFrame(frame);

// A small handle for automated playtests: the same state the player sees.
window.__gloaming = { state, input, MODE, isMuted };
