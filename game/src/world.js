// The Gloaming Catch — game state and rules. One state object, stepped by update(dt, input);
// render.js only reads it. The loop of a catch: aim and charge the cast, land the bobber near
// a feeding ring, read the species' tell through the nibbles, strike inside the bite window,
// then play the fight — reel to gain line, ease off through the runs, lean against the surge —
// until the fish is in the creel or the line gives up.

import { BAITS, COMMISSIONS, DAY, GEAR, SPECIES, SPOTS, VIEW } from './config.js';
import { mulberry } from './fish-art.js';
import { sfx } from './audio.js';

export const MODE = {
  TITLE: 'title', AIM: 'aim', CASTING: 'casting', WAITING: 'waiting',
  FIGHT: 'fight', CAUGHT: 'caught', SHOP: 'shop', JOURNAL: 'journal',
  HELP: 'help', PAUSED: 'paused', DAYEND: 'dayend',
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function createGame(seed = 1) {
  const rnd = mulberry(seed * 2654435761);
  const state = {
    seed,
    rnd,
    mode: MODE.TITLE,
    prevMode: MODE.AIM,
    time: 0,
    hour: DAY.startHour,
    dayOver: false,
    spot: 0,
    aimX: 820,               // where the player is pointing the cast
    charge: 0,               // 0..1 while holding to charge
    charging: false,
    chargeDir: 1,
    bobber: null,            // {x, y, vx, vy, landed, dip, ringPhase}
    castQuality: 0,          // 0..1, how close to a feeding ring / sweet zone
    wait: null,              // {species, timer, nibbles, tellPhase, biteAt, biteWindow, struck}
    fight: null,             // {species, weight, dist, stamina, tension, strain, run, runDir, ...}
    lastCatch: null,         // {species, weight, length, value, perfect, isNew, best}
    coins: 25,
    earned: 0,
    catches: 0,
    heaviest: 0,
    bestRarity: -1,
    perfectHooks: 0,
    journal: {},             // speciesId -> {count, best}
    log: [],                 // recent catches for the day log panel
    gear: { rod: 0, line: 0, lantern: 0, creel: 0 },
    bait: 0,
    commissions: [],
    message: '',
    messageTimer: 0,
    shadows: [],             // ambient fish silhouettes under the surface
    particles: [],
    ripples: [],
    birds: [],
    fireflies: [],
    reelTickTimer: 0,
    birdTimer: 4,
    dayGrade: null,
    stats: { casts: 0, bites: 0, hooked: 0, snapped: 0, escaped: 0, scared: 0 },
  };
  for (const sp of SPECIES) state.journal[sp.id] = { count: 0, best: 0 };
  pickCommissions(state);
  seedShadows(state);
  return state;
}

function pickCommissions(state) {
  const pool = [...COMMISSIONS];
  state.commissions = [];
  for (let i = 0; i < 3 && pool.length; i += 1) {
    const idx = Math.floor(state.rnd() * pool.length);
    const c = pool.splice(idx, 1)[0];
    state.commissions.push({ ...c, done: false, paid: false });
  }
}

export function journalSpecies(state) {
  return SPECIES.filter((sp) => state.journal[sp.id].count > 0).length;
}

function seedShadows(state) {
  state.shadows = [];
  for (let i = 0; i < 7; i += 1) {
    state.shadows.push({
      x: 420 + state.rnd() * 800,
      y: VIEW.waterY + 46 + state.rnd() * 250,
      len: 44 + state.rnd() * 90,
      dir: state.rnd() < 0.5 ? -1 : 1,
      speed: 14 + state.rnd() * 30,
      phase: state.rnd() * Math.PI * 2,
      species: SPECIES[Math.floor(state.rnd() * SPECIES.length)],
    });
  }
  state.fireflies = [];
  for (let i = 0; i < 26; i += 1) {
    state.fireflies.push({
      x: state.rnd() * VIEW.width, y: 300 + state.rnd() * 320,
      phase: state.rnd() * Math.PI * 2, speed: 0.4 + state.rnd() * 0.8,
    });
  }
}

export function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageTimer = seconds;
}

// ---- derived gear numbers -------------------------------------------------

export function rodPower(state) { return [1, 1.22, 1.45][state.gear.rod]; }
export function sweetHalf(state) { return [0.055, 0.085, 0.12][state.gear.rod]; }
export function strainLimit(state) { return [1.6, 3.0, 5.2][state.gear.line]; }
export function creelBonus(state) { return [1, 1.25, 1.6][state.gear.creel]; }
export function lanternHours(state) { return [0, 1, 2][state.gear.lantern]; }

// ---- species choice --------------------------------------------------------

function speciesWeight(state, sp) {
  if (!sp.spots.includes(state.spot)) return 0;
  const bait = BAITS[state.bait];
  // Lantern light pulls dusk species' evening earlier.
  const early = sp.peak[0] >= 16 ? lanternHours(state) : 0;
  const from = sp.peak[0] - early;
  const to = sp.peak[1];
  let w = 1;
  if (state.hour >= from && state.hour <= to) w = 3.2;
  else if (state.hour >= from - 1.5 && state.hour <= to + 1) w = 1.1;
  else w = 0.22;
  // Rarity is genuinely rare; bait and a good cast tilt it back.
  w *= [10, 6, 3.2, 1.5, 0.55][sp.rarity];
  w *= 1 + bait.rareBoost * sp.rarity * 0.55;
  w *= 1 + state.castQuality * sp.rarity * 0.35;
  if (state.gear.lantern === 2 && sp.peak[0] >= 16) w *= 1.5;
  return w;
}

export function pickSpecies(state) {
  let total = 0;
  const weights = SPECIES.map((sp) => {
    const w = speciesWeight(state, sp);
    total += w;
    return w;
  });
  let roll = state.rnd() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function rollWeight(state, sp) {
  // Skewed small: a fish near its maximum is a story, not a routine.
  const t = Math.pow(state.rnd(), 1.6);
  const w = lerp(sp.weight[0], sp.weight[1], t);
  const len = lerp(sp.length[0], sp.length[1], Math.sqrt(t));
  return { weight: Math.round(w * 100) / 100, length: Math.round(len) };
}

// ---- casting ---------------------------------------------------------------

export function startCharge(state) {
  if (state.mode !== MODE.AIM) return;
  state.charging = true;
  state.charge = 0;
  state.chargeDir = 1;
  sfx.castCharge();
}

// The sweet zone sits where the feeding rings are: aim point maps to a target power.
export function targetPower(state) {
  const spot = SPOTS[state.spot];
  const frac = clamp((state.aimX - 430) / 800, 0, 1);
  return clamp(lerp(spot.castMin, spot.castMax, frac), 0.12, 1);
}

export function releaseCast(state) {
  if (state.mode !== MODE.AIM || !state.charging) return;
  state.charging = false;
  const power = state.charge;
  const target = targetPower(state);
  const err = Math.abs(power - target);
  state.castQuality = clamp(1 - err / 0.30, 0, 1);
  if (err <= sweetHalf(state)) state.castQuality = 1;
  const spot = SPOTS[state.spot];
  const distFrac = clamp(lerp(spot.castMin - 0.08, spot.castMax + 0.05, power / Math.max(0.2, target) * clamp(target, 0.3, 1)), 0.1, 1.05);
  const landX = clamp(430 + distFrac * 800, 460, 1240);
  state.bobber = {
    x: 300, y: 330, vx: (landX - 300) / 0.85, vy: -430, t: 0,
    landX, landed: false, dip: 0, ringPhase: 0,
  };
  state.mode = MODE.CASTING;
  state.stats.casts += 1;
  sfx.castRelease();
}

function landBobber(state) {
  const b = state.bobber;
  b.landed = true;
  b.x = b.landX;
  b.y = VIEW.waterY;
  splash(state, b.x, VIEW.waterY, 14, '#dff4ff');
  ripple(state, b.x, 1);
  sfx.plop(state.castQuality > 0.8);
  const species = pickSpecies(state);
  const bait = BAITS[state.bait];
  // Better casts and livelier bait bring the bite sooner; deep water is slower.
  const base = lerp(7.5, 2.6, state.castQuality) / bait.biteSpeed;
  const depthFactor = [0.85, 1, 1.3][state.spot];
  const biteAt = base * depthFactor * (0.75 + state.rnd() * 0.7);
  state.wait = {
    species,
    timer: 0,
    biteAt,
    // The strike window: shy and fast fish give you less of it.
    biteWindow: species.tell === 'still' ? 0.85 : species.tell === 'dance' ? 1.0 : 1.35,
    biting: false,
    biteTimer: 0,
    nibbleTimer: 0.7 + state.rnd() * 0.8,
    nibbleDip: 0,
    tellShown: false,
  };
  state.mode = MODE.WAITING;
  if (state.castQuality >= 1) say(state, 'Perfect cast — right on the feeding ring!', 2.4);
  else if (state.castQuality > 0.65) say(state, 'Good cast. Watch the bobber…', 2.2);
  else say(state, 'A quiet spot. Patience…', 2.2);
}

// ---- the bite ----------------------------------------------------------------

export function strike(state) {
  if (state.mode !== MODE.WAITING || !state.wait) return;
  const w = state.wait;
  if (!w.biting) {
    // Struck at a nibble: the fish bolts. Reading the tell is the whole skill.
    state.stats.scared += 1;
    splash(state, state.bobber.x, VIEW.waterY, 10, '#cfeaf8');
    sfx.escape();
    say(state, 'Too soon — that was only a nibble. It bolted!', 3);
    resetToAim(state);
    return;
  }
  const frac = w.biteTimer / w.biteWindow;
  const perfect = frac < 0.38;
  hookFish(state, perfect);
}

function hookFish(state, perfect) {
  const sp = state.wait.species;
  const { weight, length } = rollWeight(state, sp);
  state.stats.hooked += 1;
  if (perfect) {
    state.perfectHooks += 1;
    sfx.perfect();
  } else {
    sfx.hook();
  }
  splash(state, state.bobber.x, VIEW.waterY, 22, '#ffffff');
  ripple(state, state.bobber.x, 2.2);
  state.fight = {
    species: sp,
    weight,
    length,
    perfect,
    dist: clamp((state.bobber.x - 330) / 11, 14, 82), // metres of line out
    maxDist: 94,
    stamina: 0.55 + sp.fight * 0.75 + weight * 0.16,
    maxStamina: 0.55 + sp.fight * 0.75 + weight * 0.16,
    tension: 0.35,
    strain: 0,
    runTimer: 1.1 + state.rnd() * 1.4,
    running: 0,          // seconds left of the current run
    runDir: 1,
    telegraph: 0,        // warning before a run: line angle + splash
    leapTimer: 2 + state.rnd() * 3,
    leap: 0,
    fishX: state.bobber.x,
    fishY: VIEW.waterY + 60,
    angle: 0,
    time: 0,
  };
  state.wait = null;
  state.mode = MODE.FIGHT;
  say(state, perfect ? 'PERFECT STRIKE! Something heavy is on!' : 'Hooked! Play it gently…', 2.6);
  checkCommissions(state);
}

// ---- the fight ---------------------------------------------------------------

function updateFight(state, dt, input) {
  const f = state.fight;
  const sp = f.species;
  f.time += dt;
  const tired = 1 - f.stamina / f.maxStamina;

  // Runs: telegraphed, then the fish surges sideways and away.
  if (f.running > 0) {
    f.running -= dt;
  } else if (f.telegraph > 0) {
    f.telegraph -= dt;
    if (f.telegraph <= 0) {
      f.running = 0.9 + state.rnd() * 0.9 * (1 - tired * 0.4);
      f.runDir = state.rnd() < 0.5 ? -1 : 1;
      splash(state, f.fishX, VIEW.waterY, 12, '#e8f6ff');
      sfx.splash();
    }
  } else {
    f.runTimer -= dt * (0.7 + sp.speed * 0.5);
    if (f.runTimer <= 0 && f.stamina > 0.08) {
      f.telegraph = 0.55;
      f.runTimer = lerp(2.0, 3.8, tired) * (0.8 + state.rnd() * 0.6) / (0.75 + sp.fight * 0.3);
      say(state, 'It\'s about to run — ease off!', 1.1);
    }
  }
  const running = f.running > 0;
  const leaning = (input.left && f.runDir > 0) || (input.right && f.runDir < 0);

  // Tension: reeling against a run spikes it; easing and leaning bleed it away.
  let tensionTarget = 0.22;
  if (input.reel) tensionTarget += running ? 0.95 : 0.44 + sp.fight * 0.07;
  if (running && !input.reel) tensionTarget += 0.34;
  if (f.telegraph > 0 && input.reel) tensionTarget += 0.22;
  tensionTarget *= 1.15 - rodPower(state) * 0.13;
  if (leaning && running) tensionTarget -= 0.24;
  f.tension = clamp(lerp(f.tension, clamp(tensionTarget, 0.05, 1.2), dt * 4.4), 0, 1.2);

  if (f.tension > 0.82) {
    f.strain += dt * (f.tension - 0.82) * 5.2;
    if (state.rnd() < dt * 6) sfx.strain();
    if (f.strain > strainLimit(state)) return snapLine(state);
  } else {
    f.strain = Math.max(0, f.strain - dt * 0.55);
  }

  // Distance and stamina: reel in the green, give line on the run.
  if (input.reel) {
    const gain = (running ? 1.8 : 10.5) * rodPower(state) * (1 + tired * 0.7);
    f.dist -= gain * dt;
    f.stamina -= dt * (running ? 0.06 : 0.22) * (f.tension > 0.45 && f.tension < 0.82 ? 1.5 : 1);
    state.reelTickTimer -= dt;
    if (state.reelTickTimer <= 0) {
      state.reelTickTimer = 0.07;
      sfx.reelTick();
    }
  } else if (running) {
    f.dist += (6.5 * sp.speed) * dt;
    f.stamina -= dt * 0.10; // running tires it too, if you let it
  } else {
    f.dist += 0.7 * dt;
    f.stamina = Math.min(f.maxStamina, f.stamina + dt * 0.02);
  }
  f.stamina = clamp(f.stamina, 0, f.maxStamina);
  if (f.dist > f.maxDist) return escapeFish(state, 'It ran the spool empty and was gone.');
  if (f.dist <= 4) return landFish(state);

  // Where the fish is drawn: distance maps to x, runs pull it sideways, leaps arc it out.
  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.stamina > 0.15) {
    f.leap = 0.85;
    f.leapTimer = 2.6 + state.rnd() * 3.4;
    splash(state, f.fishX, VIEW.waterY, 16, '#ffffff');
    sfx.splash();
  }
  if (f.leap > 0) f.leap -= dt;
  const baseX = 345 + f.dist * 8.2;
  const sway = Math.sin(f.time * (running ? 5.2 : 2.1)) * (running ? 46 : 20);
  f.fishX = clamp(baseX + sway * (running ? f.runDir : 1), 380, 1230);
  const leapArc = f.leap > 0 ? Math.sin((0.85 - f.leap) / 0.85 * Math.PI) : 0;
  f.fishY = VIEW.waterY + 58 - leapArc * 150 + Math.sin(f.time * 3.1) * 7;
  f.angle = leapArc > 0.02
    ? Math.cos((0.85 - f.leap) / 0.85 * Math.PI) * -0.85
    : Math.sin(f.time * 2.4) * 0.12 + (running ? f.runDir * 0.25 : 0);
  if (state.rnd() < dt * (running ? 14 : 3)) {
    splash(state, f.fishX, VIEW.waterY, 2, 'rgba(230,246,255,0.9)');
  }
}

function snapLine(state) {
  state.stats.snapped += 1;
  sfx.snap();
  splash(state, state.fight.fishX, VIEW.waterY, 18, '#ffffff');
  say(state, 'The line snapped! Ease off when it runs — or buy stronger line.', 3.6);
  resetToAim(state);
}

function escapeFish(state, text) {
  state.stats.escaped += 1;
  sfx.escape();
  say(state, text, 3.4);
  resetToAim(state);
}

function landFish(state) {
  const f = state.fight;
  const sp = f.species;
  const sizeBonus = 1 + (f.weight / sp.weight[1]) * 0.55;
  const perfectBonus = f.perfect ? 1.25 : 1;
  const value = Math.max(1, Math.round(sp.value * sizeBonus * perfectBonus * creelBonus(state)));
  const entry = state.journal[sp.id];
  const isNew = entry.count === 0;
  const isBest = f.weight > entry.best;
  entry.count += 1;
  entry.best = Math.max(entry.best, f.weight);
  state.catches += 1;
  state.coins += value;
  state.earned += value;
  state.heaviest = Math.max(state.heaviest, f.weight);
  state.bestRarity = Math.max(state.bestRarity, sp.rarity);
  state.lastCatch = {
    species: sp, weight: f.weight, length: f.length, value,
    perfect: f.perfect, isNew, isBest,
  };
  state.log.unshift({ species: sp, weight: f.weight, value, hour: state.hour });
  if (state.log.length > 9) state.log.pop();
  splash(state, 360, VIEW.waterY, 26, '#ffffff');
  sfx.catchJingle(sp.rarity);
  sfx.coin();
  state.fight = null;
  state.bobber = null;
  state.mode = MODE.CAUGHT;
  checkCommissions(state);
}

function resetToAim(state) {
  state.wait = null;
  state.fight = null;
  state.bobber = null;
  state.charging = false;
  state.charge = 0;
  if (state.dayOver) concludeDay(state);
  else state.mode = MODE.AIM;
}

// ---- commissions, shop -------------------------------------------------------

export function commissionProgress(state, c) {
  const view = {
    journalSpecies: journalSpecies(state),
    heaviest: state.heaviest,
    earned: state.earned,
    catches: state.catches,
    bestRarity: state.bestRarity,
    perfectHooks: state.perfectHooks,
  };
  return Math.min(c.target, c.measure(view));
}

function checkCommissions(state) {
  for (const c of state.commissions) {
    if (!c.done && commissionProgress(state, c) >= c.target) {
      c.done = true;
      if (!c.paid) {
        c.paid = true;
        state.coins += c.reward;
        say(state, `Commission complete: ${c.text} (+${c.reward} coins)`, 3.6);
        sfx.coin();
      }
    }
  }
}

export function buyGear(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const tier = state.gear[gearId];
  if (tier >= gear.tiers.length - 1) return false;
  const next = gear.tiers[tier + 1];
  if (state.coins < next.price) {
    sfx.denied();
    say(state, `Not enough coins for the ${next.name} (${next.price}).`, 2.6);
    return false;
  }
  state.coins -= next.price;
  state.gear[gearId] = tier + 1;
  sfx.buy();
  say(state, `Bought the ${next.name}. ${next.note}`, 3.2);
  return true;
}

export function buyBait(state, index) {
  const bait = BAITS[index];
  if (state.bait === index) return false;
  if (state.coins < bait.price) {
    sfx.denied();
    say(state, `Not enough coins for ${bait.name} (${bait.price}).`, 2.6);
    return false;
  }
  state.coins -= bait.price;
  state.bait = index;
  sfx.buy();
  say(state, `${bait.name} on the hook. ${bait.note}`, 3);
  return true;
}

// ---- the day -----------------------------------------------------------------

export function dayWorth(state) {
  return state.earned + state.commissions.filter((c) => c.done).reduce((s, c) => s + c.reward, 0);
}

function finishDay(state) {
  state.dayOver = true;
  const done = state.commissions.filter((c) => c.done).length;
  const worth = dayWorth(state);
  const grade = done === 3 && worth >= 340 ? 'S'
    : done === 3 ? 'A'
      : done === 2 ? 'B'
        : done === 1 ? 'C' : 'D';
  state.dayGrade = { grade, done, worth };
  state.mode = MODE.DAYEND;
  sfx.dayEnd();
}

// Called when the last fight or catch card of the day is dismissed, so the grade is
// always computed even when the clock ran out mid-fight.
export function concludeDay(state) {
  if (!state.dayGrade) finishDay(state);
  else state.mode = MODE.DAYEND;
}

export function restartDay(state) {
  const fresh = createGame(state.seed + 1);
  Object.assign(state, fresh);
  state.mode = MODE.AIM;
  say(state, 'A new dawn on the lake. The commissions are posted.', 3.4);
}

// ---- particles, ripples, ambience ----------------------------------------------

export function splash(state, x, y, count, colour) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: x + (state.rnd() - 0.5) * 26,
      y,
      vx: (state.rnd() - 0.5) * 190,
      vy: -(60 + state.rnd() * 210),
      life: 0.55 + state.rnd() * 0.5,
      age: 0,
      size: 1.6 + state.rnd() * 3.2,
      colour,
    });
  }
}

export function ripple(state, x, strength = 1) {
  state.ripples.push({ x, age: 0, life: 1.6, strength });
}

function updateAmbience(state, dt) {
  for (const s of state.shadows) {
    s.x += s.dir * s.speed * dt;
    s.phase += dt * 3;
    if (s.x > 1300) { s.x = 400; }
    if (s.x < 380) { s.x = 1280; }
  }
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life && p.y < VIEW.waterY + 26);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  state.birdTimer -= dt;
  if (state.birdTimer <= 0 && state.hour < 19) {
    state.birdTimer = 5 + state.rnd() * 9;
    state.birds.push({ x: -40, y: 90 + state.rnd() * 120, speed: 55 + state.rnd() * 40, phase: state.rnd() * 6 });
    if (state.rnd() < 0.6) sfx.bird();
  }
  for (const b of state.birds) { b.x += b.speed * dt; b.phase += dt * 9; }
  state.birds = state.birds.filter((b) => b.x < 1340);
}

// ---- main step -----------------------------------------------------------------

export function update(state, dt, input) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  updateAmbience(state, dt);

  const fishing = [MODE.AIM, MODE.CASTING, MODE.WAITING, MODE.FIGHT, MODE.CAUGHT].includes(state.mode);
  if (fishing && !state.dayOver) {
    state.hour += (dt * DAY.minutesPerSecond) / 60;
    if (state.hour >= DAY.endHour) {
      state.hour = DAY.endHour;
      if (state.mode !== MODE.FIGHT && state.mode !== MODE.CAUGHT) {
        say(state, 'The lanterns are lit and the day is done.', 3);
        finishDay(state);
        return;
      }
      state.dayOver = true; // let the last fight / catch card finish
    }
  }

  if (state.mode === MODE.AIM) {
    if (input.aimX !== null && input.aimX !== undefined) {
      state.aimX = clamp(input.aimX, 470, 1230);
    }
    if (input.left) state.aimX = clamp(state.aimX - 420 * dt, 470, 1230);
    if (input.right) state.aimX = clamp(state.aimX + 420 * dt, 470, 1230);
    if (state.charging) {
      state.charge += state.chargeDir * dt * 0.85;
      if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
      if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
    }
  } else if (state.mode === MODE.CASTING) {
    const b = state.bobber;
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 980 * dt;
    if (b.y >= VIEW.waterY && b.vy > 0) landBobber(state);
  } else if (state.mode === MODE.WAITING) {
    updateWaiting(state, dt);
  } else if (state.mode === MODE.FIGHT) {
    updateFight(state, dt, input);
  }
}

function updateWaiting(state, dt) {
  const w = state.wait;
  const b = state.bobber;
  w.timer += dt;
  b.ringPhase += dt;
  if (state.rnd() < dt * 0.55) ripple(state, b.x + (state.rnd() - 0.5) * 30, 0.6);

  if (!w.biting) {
    // Nibbles carry the tell: tap-tap, a slow sink, a sideways dance, or near-silence.
    w.nibbleTimer -= dt;
    const tell = w.species.tell;
    if (w.nibbleTimer <= 0) {
      const nearBite = w.biteAt - w.timer < 1.6;
      if (tell === 'tap') { w.nibbleDip = 7; sfx.nibble(); w.nibbleTimer = nearBite ? 0.34 : 0.8; }
      else if (tell === 'sink') { w.nibbleDip = 11; w.nibbleTimer = nearBite ? 0.9 : 1.7; }
      else if (tell === 'dance') { w.nibbleDip = 5; b.x += (state.rnd() - 0.5) * 22; sfx.nibble(); w.nibbleTimer = 0.45; }
      else { w.nibbleDip = 2.5; w.nibbleTimer = 1.9; }
      if (nearBite && !w.tellShown) {
        w.tellShown = true;
        const hints = {
          tap: 'Tap-tap… something small and eager.',
          sink: 'The bobber sinks slowly. Something heavy below.',
          dance: 'It skitters sideways — a fast fish!',
          still: 'Almost no movement at all. A shy one… be ready.',
        };
        say(state, hints[tell], 2.2);
      }
      ripple(state, b.x, 0.8);
    }
    w.nibbleDip = Math.max(0, w.nibbleDip - dt * 16);
    b.dip = w.nibbleDip + Math.sin(state.time * 2.2) * 1.6;
    if (w.timer >= w.biteAt) {
      w.biting = true;
      w.biteTimer = 0;
      state.stats.bites += 1;
      b.dip = 17;
      splash(state, b.x, VIEW.waterY, 12, '#ffffff');
      ripple(state, b.x, 2);
      sfx.bite();
      say(state, 'BITE! Strike now!', w.biteWindow);
    }
  } else {
    w.biteTimer += dt;
    b.dip = 17 + Math.sin(state.time * 26) * 3;
    b.x += Math.sin(state.time * 18) * 26 * dt;
    if (state.rnd() < dt * 9) ripple(state, b.x, 1.1);
    if (w.biteTimer >= w.biteWindow) {
      state.stats.escaped += 1;
      sfx.escape();
      splash(state, b.x, VIEW.waterY, 10, '#cfeaf8');
      say(state, 'It felt the hook and spat the bait. Strike inside the window!', 3.2);
      resetToAim(state);
    }
  }
}
