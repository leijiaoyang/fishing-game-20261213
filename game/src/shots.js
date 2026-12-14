// The Gloaming Catch — screenshot scenes behind ?shot=fight|bite|catch|shop.
// Each scene sets up a real game state through the same fields play uses (a hooked fish
// mid-leap with the tension gauge up, a bite about to be struck, a landed catch card, the
// tackle stall with a day's earnings behind it), so the frame is the game itself, staged
// at its most readable moment. The same seed always gives the same frame.

import { COMMISSIONS, SPECIES, VIEW } from './config.js';
import { MODE } from './world.js';

function giveDaySoFar(state) {
  // A believable mid-day: several catches counted, coins earned, journal partly filled.
  const caught = [
    ['perch', 0.62, 14], ['trout', 1.24, 38], ['bream', 1.58, 31], ['perch', 0.81, 17],
  ];
  state.catches = caught.length;
  state.earned = caught.reduce((s, c) => s + c[2], 0);
  state.coins = 25 + state.earned;
  state.heaviest = 1.58;
  state.bestRarity = 1;
  state.log = caught.map(([id, weight, value], i) => ({
    species: SPECIES.find((s) => s.id === id),
    weight,
    value,
    hour: 7 + i * 1.7,
  })).reverse();
  for (const [id, weight] of caught) {
    state.journal[id].count += 1;
    state.journal[id].best = Math.max(state.journal[id].best, weight);
  }
  // Commissions that match this staged day: 3 species done, the rest in progress.
  state.commissions = ['species3', 'earn', 'rare'].map((id) => {
    const c = COMMISSIONS.find((x) => x.id === id);
    return { ...c, done: id === 'species3', paid: id === 'species3' };
  });
}

export function stageShot(name, state) {
  giveDaySoFar(state);
  state.message = '';
  state.messageTimer = 0;

  if (name === 'bite') {
    // Dawn on the Stone Pier: the bobber has just gone under, ! up, strike window open.
    state.hour = 7.4;
    state.spot = 1;
    state.mode = MODE.WAITING;
    state.bobber = { x: 905, y: VIEW.waterY, landed: true, dip: 17, ringPhase: 0, landX: 905 };
    state.wait = {
      species: SPECIES.find((s) => s.id === 'trout'),
      timer: 3.2, biteAt: 3.2, biteWindow: 1.0, biting: true, biteTimer: 0.18,
      nibbleTimer: 1, nibbleDip: 0, tellShown: true,
    };
    state.ripples.push({ x: 905, age: 0.35, life: 1.6, strength: 2 });
    state.ripples.push({ x: 905, age: 0.8, life: 1.6, strength: 1.4 });
    return;
  }

  if (name === 'catch') {
    // Golden hour in the shallows: an Ember Koi on the card, counted and priced.
    state.hour = 18.1;
    state.spot = 0;
    state.mode = MODE.CAUGHT;
    const koi = SPECIES.find((s) => s.id === 'koi');
    state.catches += 1;
    state.earned += 96;
    state.coins += 96;
    state.heaviest = 2.41;
    state.bestRarity = 2;
    state.journal.koi.count = 1;
    state.journal.koi.best = 2.41;
    state.log.unshift({ species: koi, weight: 2.41, value: 96, hour: 18.1 });
    state.lastCatch = {
      species: koi, weight: 2.41, length: 49, value: 96,
      perfect: true, isNew: true, isBest: true,
    };
    for (const c of state.commissions) { c.done = true; c.paid = true; }
    return;
  }

  if (name === 'shop') {
    // Gloaming at the Lantern Hole: earnings in pocket, deciding on the Moonwood rod.
    state.hour = 19.1;
    state.spot = 2;
    state.mode = MODE.SHOP;
    state.coins = 214;
    state.earned = 286;
    state.catches = 7;
    state.gear = { rod: 1, line: 1, lantern: 1, creel: 0 };
    state.bait = 1;
    const catfish = SPECIES.find((s) => s.id === 'catfish');
    state.log.unshift({ species: catfish, weight: 4.87, value: 118, hour: 18.9 });
    state.journal.catfish.count = 1;
    state.journal.catfish.best = 4.87;
    for (const c of state.commissions) { c.done = true; c.paid = true; }
    return;
  }

  // Default and cover: golden hour, a Stone Pike leaping on a tight line, tension in the
  // green, the day's catch already counted in the log — the whole game in one frame.
  state.hour = 17.6;
  state.spot = 1;
  state.mode = MODE.FIGHT;
  const pike = SPECIES.find((s) => s.id === 'pike');
  state.bobber = null;
  state.fight = {
    species: pike,
    weight: 3.84,
    length: 72,
    perfect: true,
    dist: 46,
    maxDist: 118,
    stamina: 0.62,
    maxStamina: 1.95,
    tension: 0.68,
    strain: 0,
    runTimer: 2.4,
    running: 0,
    runDir: 1,
    telegraph: 0,
    leapTimer: 3,
    leap: 0.52,
    fishX: 838,
    fishY: VIEW.waterY - 96,
    angle: -0.62,
    time: 6.4,
  };
  state.ripples.push({ x: 838, age: 0.3, life: 1.6, strength: 2.2 });
  state.ripples.push({ x: 790, age: 0.7, life: 1.6, strength: 1.3 });
  const drops = [[806, 18], [824, 42], [845, 12], [862, 55], [878, 26], [818, 70],
    [852, 84], [890, 48], [796, 52], [838, 34], [870, 88], [812, 96]];
  for (const [x, rise] of drops) {
    state.particles.push({
      x, y: VIEW.waterY - rise,
      vx: 0, vy: 40, life: 0.9, age: 0.25, size: 2.4, colour: '#ffffff',
    });
  }
}
