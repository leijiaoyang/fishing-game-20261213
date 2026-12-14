// The Gloaming Catch — scene rendering: sky and light by the hour, hills, reeds, the dock
// and angler, water with shadows and ripples, the line and bobber, the fight's tension
// gauge, and the heads-up display (clock, coins, catch count, spot tabs). Overlay panels
// (title, catch card, shop, journal, help, day end) live in panels.js.

import { BAITS, RARITY, SPOTS, VIEW, formatHour, phaseAt } from './config.js';
import { MODE, sweetHalf, targetPower } from './world.js';
import { drawFish, drawStars, mulberry } from './fish-art.js';

export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,24,40,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(16,34,52,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(190,225,245,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, colour = '#eef6fb', align = 'left', weight = 600, font = FONT) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Clickable regions, shared by the renderer (which draws them) and main.js (which hit-tests).
export function getButtons(state) {
  const buttons = [];
  if (state.mode === MODE.TITLE) {
    buttons.push({ id: 'start', x: 490, y: 560, w: 300, h: 58, label: 'Start the day  ▸' });
    buttons.push({ id: 'help', x: 540, y: 632, w: 200, h: 42, label: 'How to play' });
    return buttons;
  }
  if (state.mode === MODE.CAUGHT) {
    buttons.push({ id: 'continue', x: 515, y: 618, w: 250, h: 52, label: 'Cast again  ▸' });
    buttons.push({ id: 'shop', x: 390, y: 618, w: 110, h: 52, label: 'Shop' });
    buttons.push({ id: 'journal', x: 780, y: 618, w: 110, h: 52, label: 'Journal' });
    return buttons;
  }
  if (state.mode === MODE.DAYEND) {
    buttons.push({ id: 'restart', x: 490, y: 640, w: 300, h: 56, label: 'Fish another day  ▸' });
    return buttons;
  }
  if ([MODE.SHOP, MODE.JOURNAL, MODE.HELP, MODE.PAUSED].includes(state.mode)) {
    buttons.push({ id: 'close', x: 1090, y: 96, w: 52, h: 40, label: '✕' });
  }
  if (state.mode === MODE.SHOP) {
    for (let i = 0; i < 4; i += 1) {
      buttons.push({ id: `gear${i}`, x: 872, y: 196 + i * 84, w: 196, h: 62, label: '' });
    }
    for (let i = 0; i < 3; i += 1) {
      buttons.push({ id: `bait${i}`, x: 236 + i * 282, y: 560, w: 258, h: 96, label: '' });
    }
  }
  // Spot tabs and utility buttons are live during ordinary fishing.
  if ([MODE.AIM, MODE.WAITING, MODE.CASTING].includes(state.mode)) {
    SPOTS.forEach((spot, i) => {
      buttons.push({ id: `spot${i}`, x: 24 + i * 196, y: 716, w: 184, h: 58, label: '' });
    });
    buttons.push({ id: 'shop', x: 980, y: 716, w: 128, h: 58, label: 'Shop  B' });
    buttons.push({ id: 'journal', x: 1120, y: 716, w: 136, h: 58, label: 'Journal  J' });
  }
  return buttons;
}

export function drawButton(ctx, b, primary = false, hover = false) {
  ctx.save();
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = primary ? (hover ? '#ffb35c' : '#f79c42') : (hover ? 'rgba(70,120,160,0.95)' : 'rgba(24,52,78,0.92)');
  ctx.fill();
  ctx.strokeStyle = primary ? 'rgba(255,230,190,0.8)' : 'rgba(190,225,245,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (b.label) {
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, primary ? 21 : 17,
      primary ? '#3a2410' : '#eef6fb', 'center', 700);
  }
  ctx.restore();
}

// ---- sky, hills, water -------------------------------------------------------

function drawSky(ctx, state) {
  const phase = phaseAt(state.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, phase.skyTop);
  grad.addColorStop(0.55, phase.skyMid);
  grad.addColorStop(1, phase.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.waterY + 2);

  // Sun (or moon after dark) travels the arc of the day; its reflection follows on water.
  const dayFrac = (state.hour - 6) / 14.5;
  const sunX = 350 + dayFrac * 790;
  const sunY = 360 - Math.sin(Math.min(1, Math.max(0, dayFrac)) * Math.PI) * 265;
  const night = state.hour >= 19.75;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, night ? 'rgba(240,244,255,0.55)' : 'rgba(255,205,130,0.75)');
  glow.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = phase.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, night ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = phase.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 13, sunY - 7, 22, 0, Math.PI * 2);
    ctx.fill();
    const rnd = mulberry(99);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i += 1) {
      const sx = rnd() * VIEW.width;
      const sy = rnd() * 330;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.4 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  state.sunX = sunX;

  // Clouds drift slowly; tinted by the hour.
  ctx.fillStyle = night ? 'rgba(60,72,110,0.5)' : 'rgba(255,255,255,0.78)';
  const rnd = mulberry(41);
  for (let i = 0; i < 7; i += 1) {
    const cx = ((rnd() * 1500 + state.time * (4 + i)) % 1500) - 120;
    const cy = 52 + rnd() * 150;
    const s = 0.7 + rnd() * 0.9;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Layered hills and a pine shore.
  hillLayer(ctx, 392, 66, night ? '#26355c' : '#8fb8a4', 7);
  hillLayer(ctx, 424, 44, night ? '#1c2a4a' : '#5f9478', 13);
  const rndPine = mulberry(23);
  ctx.fillStyle = night ? '#14223e' : '#3d6e52';
  for (let x = 330; x < 1290; x += 26) {
    const h = 34 + rndPine() * 40;
    pine(ctx, x + rndPine() * 10, VIEW.waterY + 4, h);
  }
}

function hillLayer(ctx, baseY, amp, colour, seed) {
  const rnd = mulberry(seed);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 2);
  let x = 0;
  while (x < VIEW.width) {
    const w = 150 + rnd() * 190;
    const peak = baseY - rnd() * amp;
    ctx.quadraticCurveTo(x + w / 2, peak, x + w, baseY - rnd() * amp * 0.35);
    x += w;
  }
  ctx.lineTo(VIEW.width, VIEW.waterY + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.30, baseY - h * 0.34);
  ctx.lineTo(x - h * 0.13, baseY - h * 0.34);
  ctx.lineTo(x - h * 0.36, baseY);
  ctx.lineTo(x + h * 0.36, baseY);
  ctx.lineTo(x + h * 0.13, baseY - h * 0.34);
  ctx.lineTo(x + h * 0.30, baseY - h * 0.34);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, state) {
  const spot = SPOTS[state.spot];
  const night = state.hour >= 18.5;
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  grad.addColorStop(0, night ? '#1d4a72' : spot.water[0]);
  grad.addColorStop(0.35, night ? '#14365c' : spot.water[1]);
  grad.addColorStop(1, night ? '#0a2038' : '#0d3d5c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);

  // Sun glitter path.
  const sunX = state.sunX || 800;
  const rnd = mulberry(61);
  for (let i = 0; i < 70; i += 1) {
    const y = VIEW.waterY + 8 + rnd() * 300;
    const spread = 26 + (y - VIEW.waterY) * 0.55;
    const x = sunX + (rnd() - 0.5) * 2 * spread + Math.sin(state.time * 1.7 + i * 2.3) * 7;
    const w = 12 + rnd() * 42 * (1 - (y - VIEW.waterY) / 380);
    ctx.fillStyle = night && state.hour >= 19.75
      ? 'rgba(220,232,255,0.30)' : 'rgba(255,214,150,0.34)';
    rr(ctx, x - w / 2, y, w, 3, 2);
    ctx.fill();
  }

  // Ambient fish shadows cruising under the surface.
  for (const s of state.shadows) {
    drawFish(ctx, s.species, s.x, s.y, s.len, {
      angle: s.dir > 0 ? 0 : Math.PI, wag: s.phase, silhouette: true, alpha: 0.8,
    });
  }

  // Weeds, rocks and the lake bed.
  ctx.fillStyle = 'rgba(10,44,54,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.quadraticCurveTo(x + 40, 756 - Math.sin(x * 0.01) * 16, x + 80, 766 - Math.cos(x * 0.013) * 12);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  const rndWeed = mulberry(37);
  ctx.strokeStyle = 'rgba(46,140,110,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i += 1) {
    const x = 400 + rndWeed() * 860;
    const h = 60 + rndWeed() * 130;
    const sway = Math.sin(state.time * 0.9 + i * 1.7) * 12;
    ctx.beginPath();
    ctx.moveTo(x, 782);
    ctx.quadraticCurveTo(x + sway * 0.4, 782 - h * 0.6, x + sway, 782 - h);
    ctx.stroke();
  }

  // Surface line and moving wavelets.
  ctx.strokeStyle = 'rgba(235,250,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const y = VIEW.waterY + Math.sin(x * 0.02 + state.time * 1.6) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,245,255,0.20)';
  ctx.lineWidth = 2.5;
  const rndWave = mulberry(53);
  for (let i = 0; i < 26; i += 1) {
    const y = VIEW.waterY + 16 + rndWave() * 300;
    const x = ((rndWave() * 1400 + state.time * (9 + rndWave() * 14)) % 1400) - 60;
    const w = 34 + rndWave() * 70;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    ctx.stroke();
  }

  // Expanding ripples.
  for (const r of state.ripples) {
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(235,250,255,${0.55 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, VIEW.waterY + 3, 12 + t * 74 * r.strength, 3.5 + t * 15 * r.strength, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Feeding rings where fish are rising — the cast target while aiming.
  if (state.mode === MODE.AIM) {
    const rings = feedingRings(state);
    for (const ring of rings) {
      const pulse = 0.6 + 0.4 * Math.sin(state.time * 2.6 + ring.phase);
      ctx.strokeStyle = `rgba(255,232,170,${0.75 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ring.x, VIEW.waterY + 4, ring.r, ring.r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,232,170,${0.35 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(ring.x, VIEW.waterY + 4, ring.r * 0.55, ring.r * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Aim marker.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.ellipse(state.aimX, VIEW.waterY + 4, 30, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Fireflies once the light goes.
  if (state.hour > 18.2) {
    const a = Math.min(1, (state.hour - 18.2) / 1.2);
    for (const f of state.fireflies) {
      const x = f.x + Math.sin(state.time * f.speed + f.phase) * 34;
      const y = f.y + Math.cos(state.time * f.speed * 0.8 + f.phase) * 20;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.8 + f.phase * 3));
      ctx.fillStyle = `rgba(255,240,160,${0.85 * a * tw})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function feedingRings(state) {
  // Rings drift slowly; one sits near the aim sweet area for each spot's range.
  const spot = SPOTS[state.spot];
  const rings = [];
  for (let i = 0; i < 3; i += 1) {
    const frac = spot.castMin + (spot.castMax - spot.castMin) * (0.22 + i * 0.33);
    rings.push({
      x: 430 + frac * 800 + Math.sin(state.time * 0.35 + i * 2.1) * 26,
      r: 44 - i * 6,
      phase: i * 2.1,
    });
  }
  return rings;
}

// ---- dock, angler, rod --------------------------------------------------------

export function rodTip(state) {
  const bend = state.mode === MODE.FIGHT
    ? state.fight.tension * 64
    : state.charging ? state.charge * 34 : 6;
  return { x: 352 - bend * 0.55, y: 252 + bend * 0.9, bend };
}

function drawDockAndAngler(ctx, state) {
  const night = state.hour >= 18.5;
  // Grassy bank on the left.
  ctx.fillStyle = night ? '#1d3a34' : '#4e8a5f';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 30);
  ctx.quadraticCurveTo(150, VIEW.waterY - 26, 330, VIEW.waterY + 6);
  ctx.lineTo(360, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#26503f' : '#65a874';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 16);
  ctx.quadraticCurveTo(150, VIEW.waterY - 34, 330, VIEW.waterY - 2);
  ctx.lineTo(336, VIEW.waterY + 26);
  ctx.quadraticCurveTo(160, VIEW.waterY + 2, 0, VIEW.waterY + 44);
  ctx.closePath();
  ctx.fill();

  // Reeds at the bank edge and far right.
  const rnd = mulberry(71);
  for (const baseX of [318, 1216]) {
    for (let i = 0; i < 16; i += 1) {
      const x = baseX + (rnd() - 0.5) * 66;
      const h = 66 + rnd() * 84;
      const sway = Math.sin(state.time * 1.1 + i * 1.3 + baseX) * 7;
      ctx.strokeStyle = night ? '#2c5a48' : '#3f7d55';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, VIEW.waterY + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.waterY + 26 - h * 0.6, x + sway, VIEW.waterY + 26 - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a5230';
        rr(ctx, x + sway - 4, VIEW.waterY + 18 - h, 8, 26, 4);
        ctx.fill();
      }
    }
  }

  // Wooden dock.
  ctx.fillStyle = '#6e4f33';
  for (let i = 0; i < 6; i += 1) {
    rr(ctx, 120 + i * 44, VIEW.waterY - 14, 40, 13, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#543c26';
  for (const px of [150, 250, 356]) ctx.fillRect(px, VIEW.waterY - 4, 13, 88);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(120, VIEW.waterY - 14, 264, 4);

  // Lantern post at the dock end, lit from golden hour on (brighter with gear).
  const lit = state.hour > 17.4 || state.gear.lantern > 0;
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(372, VIEW.waterY - 12);
  ctx.lineTo(372, VIEW.waterY - 118);
  ctx.quadraticCurveTo(372, VIEW.waterY - 132, 392, VIEW.waterY - 130);
  ctx.stroke();
  if (lit) {
    const glowR = 60 + state.gear.lantern * 34;
    const glow = ctx.createRadialGradient(394, VIEW.waterY - 106, 4, 394, VIEW.waterY - 106, glowR);
    glow.addColorStop(0, 'rgba(255,196,110,0.75)');
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(394 - glowR, VIEW.waterY - 106 - glowR, glowR * 2, glowR * 2);
  }
  ctx.fillStyle = lit ? '#ffd98f' : '#c9d4da';
  rr(ctx, 382, VIEW.waterY - 122, 24, 32, 6);
  ctx.fill();
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 2.5;
  rr(ctx, 382, VIEW.waterY - 122, 24, 32, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(394, VIEW.waterY - 122);
  ctx.lineTo(394, VIEW.waterY - 90);
  ctx.stroke();

  drawAngler(ctx, state);

  // Creel / bucket with the day's catch beside the angler.
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(128, VIEW.waterY - 52);
  ctx.lineTo(188, VIEW.waterY - 52);
  ctx.lineTo(178, VIEW.waterY - 12);
  ctx.lineTo(138, VIEW.waterY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6e5433';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(132 + i * 2, VIEW.waterY - 42 + i * 11);
    ctx.lineTo(184 - i * 2, VIEW.waterY - 42 + i * 11);
    ctx.stroke();
  }
  if (state.catches > 0) {
    const last = state.log[0];
    if (last) {
      drawFish(ctx, last.species, 158, VIEW.waterY - 58, 62, {
        angle: -0.5 + Math.sin(state.time * 7) * 0.08, wag: state.time * 9,
      });
    }
  }
}

function drawAngler(ctx, state) {
  const bob = Math.sin(state.time * 1.8) * 2;
  const hipX = 252;
  const hipY = VIEW.waterY - 62 + bob;
  const shoulderX = 258;
  const shoulderY = hipY - 62;
  const fighting = state.mode === MODE.FIGHT;
  const lean = fighting ? state.fight.tension * 14 : state.charging ? -state.charge * 12 : 4;

  // Legs and boots.
  ctx.strokeStyle = '#3d4a63';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX - 16, VIEW.waterY - 16);
  ctx.moveTo(hipX + 8, hipY);
  ctx.lineTo(hipX + 30, VIEW.waterY - 16);
  ctx.stroke();
  ctx.fillStyle = '#2c2620';
  rr(ctx, hipX - 30, VIEW.waterY - 20, 30, 10, 4); ctx.fill();
  rr(ctx, hipX + 18, VIEW.waterY - 20, 32, 10, 4); ctx.fill();

  // Coat.
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.moveTo(hipX - 24, hipY + 16);
  ctx.quadraticCurveTo(hipX - 30, shoulderY + 8, shoulderX - 16 + lean * 0.4, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX + 22 + lean * 0.4, shoulderY - 6, hipX + 26, hipY + 14);
  ctx.quadraticCurveTo(hipX, hipY + 28, hipX - 24, hipY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a85638';
  ctx.fillRect(hipX - 22, hipY + 8, 46, 7);

  // Head, hat, scarf.
  const headX = shoulderX + 4 + lean * 0.5;
  const headY = shoulderY - 26;
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(headX, headY, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 12, 30, 8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX, headY - 13, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d6e8c';
  rr(ctx, headX - 13, headY + 14, 27, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#26313d';
  ctx.beginPath();
  ctx.arc(headX + 9, headY - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX + 8, headY + 6, 6, 0.25, 1.7);
  ctx.stroke();

  // Arms to the rod grip; the front hand works the reel during a fight.
  const gripX = 306 + lean;
  const gripY = shoulderY + 34;
  ctx.strokeStyle = '#c96f4a';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8 + lean * 0.4, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 34 + lean, shoulderY + 26, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#b25f3d';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4 + lean * 0.4, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 16 + lean, shoulderY + 44, gripX - 18, gripY + 14);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(gripX, gripY, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 18, gripY + 14, 7.5, 0, Math.PI * 2); ctx.fill();

  // Rod: grip to tip with a bend that deepens under tension.
  const tip = rodTip(state);
  ctx.strokeStyle = state.gear.rod === 2 ? '#7e6fc9' : state.gear.rod === 1 ? '#8a5a34' : '#6e7d4a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 18);
  ctx.quadraticCurveTo((gripX + tip.x) / 2 + 26, (gripY + tip.y) / 2 - 42, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 24, gripY + 15);
  ctx.quadraticCurveTo((gripX + tip.x) / 2 + 26, (gripY + tip.y) / 2 - 45, tip.x, tip.y - 2);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#33414f';
  ctx.beginPath();
  ctx.arc(gripX - 8, gripY + 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d6df';
  ctx.beginPath();
  ctx.arc(gripX - 8, gripY + 16, 5.5, 0, Math.PI * 2);
  ctx.fill();
  state.grip = { x: gripX, y: gripY };
}

// ---- line, bobber, fighting fish ------------------------------------------------

function drawLineAndFish(ctx, state) {
  const tip = rodTip(state);
  ctx.strokeStyle = 'rgba(245,250,255,0.85)';
  ctx.lineWidth = 1.6;

  if (state.mode === MODE.AIM) {
    // Line hangs from the tip, bobber dangling, swaying with the charge.
    const sway = Math.sin(state.time * 2.1) * 8 - (state.charging ? state.charge * 46 : 0);
    const bx = tip.x + 14 + sway;
    const by = tip.y + 92 - (state.charging ? state.charge * 30 : 0);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 10, tip.y + 52, bx, by);
    ctx.stroke();
    drawBobber(ctx, bx, by, 0);
    return;
  }

  if (state.mode === MODE.CASTING && state.bobber) {
    const b = state.bobber;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) - 70, b.x, b.y);
    ctx.stroke();
    drawBobber(ctx, b.x, b.y, b.t * 9);
    return;
  }

  if (state.mode === MODE.WAITING && state.bobber) {
    const b = state.bobber;
    const by = VIEW.waterY - 4 + (b.dip || 0);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, (tip.y + by) / 2 + 46, b.x, by);
    ctx.stroke();
    drawBobber(ctx, b.x, by, 0);
    if (state.wait && state.wait.biting) {
      // The bite must read in a single frame: a huge mark over the bobber.
      const pop = 1 + Math.sin(state.time * 22) * 0.14;
      ctx.save();
      ctx.translate(b.x, by - 74);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffcf4d';
      ctx.strokeStyle = '#8a4d12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      text(ctx, '!', 0, 2, 40, '#7a3c08', 'center', 900);
      ctx.restore();
      ctx.save();
      ctx.font = `900 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(90,45,8,0.9)';
      ctx.strokeText('STRIKE!', b.x, by - 118);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('STRIKE!', b.x, by - 118);
      ctx.restore();
    }
    return;
  }

  if (state.mode === MODE.FIGHT && state.fight) {
    const f = state.fight;
    const inAir = f.fishY < VIEW.waterY - 6;
    const mouthX = f.fishX + Math.cos(f.angle) * 34;
    const mouthY = f.fishY + Math.sin(f.angle) * 34;
    // Line colour warns as tension climbs: white, amber, red.
    ctx.strokeStyle = f.tension > 0.82 ? 'rgba(255,92,72,0.95)'
      : f.tension > 0.62 ? 'rgba(255,196,92,0.95)' : 'rgba(245,250,255,0.9)';
    ctx.lineWidth = f.tension > 0.82 ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = f.tension > 0.5 ? 6 : 40;
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, (tip.y + mouthY) / 2 + sag, mouthX, mouthY);
    ctx.stroke();
    const len = 66 + Math.min(120, f.weight * 17);
    drawFish(ctx, f.species, f.fishX, f.fishY, len, {
      angle: f.angle + (f.runDir < 0 && !inAir ? 0.35 : 0),
      wag: state.time * (f.running > 0 ? 15 : 8),
      seed: 13,
      glow: f.species.id === 'moonfin',
      alpha: inAir ? 1 : 0.92,
    });
    if (f.telegraph > 0) {
      text(ctx, '⚠ IT WILL RUN — EASE OFF', f.fishX, VIEW.waterY - 66, 21, '#ffd98f', 'center', 900);
    } else if (f.running > 0) {
      text(ctx, f.runDir > 0 ? 'RUNNING →  lean ←' : '← RUNNING  lean →',
        f.fishX, VIEW.waterY - 66, 21, '#ffb35c', 'center', 900);
    }
  }
}

function drawBobber(ctx, x, y, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(spin) * 0.3);
  ctx.fillStyle = '#e2483d';
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,80,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#33414f';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -20);
  ctx.stroke();
  ctx.fillStyle = '#ffcf4d';
  ctx.beginPath();
  ctx.arc(0, -22, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- HUD ------------------------------------------------------------------------

function drawHud(ctx, state) {
  // Top bar: title, clock, coins, catch count.
  panel(ctx, 18, 14, 1244, 62, 0.82);
  text(ctx, '🎣 The Gloaming Catch', 38, 46, 24, '#ffe9c4', 'left', 800, SERIF);
  const phase = phaseAt(state.hour);
  text(ctx, `☀ ${formatHour(state.hour)} · ${phase.name}`, 470, 46, 21, '#eef6fb', 'center', 700);
  // Day progress arc as a thin bar under the clock.
  const frac = (state.hour - 6) / 14.5;
  rr(ctx, 380, 64, 180, 5, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  rr(ctx, 380, 64, 180 * Math.min(1, frac), 5, 3);
  ctx.fillStyle = '#ffc857';
  ctx.fill();
  text(ctx, `🪙 ${state.coins}`, 640, 46, 22, '#ffd98f', 'center', 800);
  text(ctx, `🐟 Caught ${state.catches}  ·  earned ${state.earned}c`, 862, 46, 20, '#cfeaf8', 'center', 700);
  text(ctx, `${BAITS[state.bait].name}`, 1128, 46, 17, '#a8c8dc', 'center', 600);

  // Commissions, top-left under the bar.
  panel(ctx, 18, 88, 318, 118, 0.78);
  text(ctx, "TODAY'S COMMISSIONS", 36, 108, 14, '#ffc857', 'left', 800);
  state.commissions.forEach((c, i) => {
    const y = 134 + i * 26;
    text(ctx, c.done ? '✓' : '○', 38, y, 17, c.done ? '#7fd08c' : '#a8c8dc', 'left', 800);
    text(ctx, c.text, 62, y, 15.5, c.done ? '#9fd8ae' : '#e6f2fa', 'left', 600);
  });

  // Recent catch log, top-right — what the day has been worth so far.
  if (state.log.length) {
    panel(ctx, 976, 88, 286, 44 + state.log.slice(0, 4).length * 25, 0.78);
    text(ctx, 'CATCH LOG', 994, 108, 14, '#ffc857', 'left', 800);
    state.log.slice(0, 4).forEach((entry, i) => {
      const y = 132 + i * 25;
      text(ctx, entry.species.name, 994, y, 15, '#e6f2fa', 'left', 600);
      text(ctx, `${entry.weight.toFixed(2)} kg · ${entry.value}c`, 1244, y, 15, '#ffd98f', 'right', 700);
    });
  }

  if (state.messageTimer > 0 && state.message) {
    const w = Math.min(860, 60 + state.message.length * 10.5);
    panel(ctx, 640 - w / 2, 652, w, 46, 0.88);
    text(ctx, state.message, 640, 676, 19, '#fff3d8', 'center', 700);
  }

  drawContextBar(ctx, state);
}

function drawContextBar(ctx, state) {
  const hints = {
    [MODE.AIM]: 'Move mouse / ← → to aim at a feeding ring · HOLD Space or mouse to charge · release in the gold zone',
    [MODE.CASTING]: 'Cast away…',
    [MODE.WAITING]: state.wait && state.wait.biting
      ? 'BITE! Press Space / click NOW — inside the window!'
      : 'Read the tell: tap-tap = small · slow sink = heavy · skitter = fast · stillness = shy. Strike only on the BITE!',
    [MODE.FIGHT]: 'HOLD Space / mouse to reel · release through a run · lean ← → against the run · keep tension out of the red',
    [MODE.CAUGHT]: 'Space to cast again · B shop · J journal',
  };
  const hint = hints[state.mode];
  if (hint) {
    // Sits in the sky between the side panels, clear of tabs, meters and the water.
    panel(ctx, 230, 208, 820, 38, 0.78);
    text(ctx, hint, 640, 228, 15.5, '#dceef8', 'center', 600);
  }

  // Spot tabs + shop/journal buttons while fishing.
  if ([MODE.AIM, MODE.WAITING, MODE.CASTING].includes(state.mode)) {
    SPOTS.forEach((spot, i) => {
      const x = 24 + i * 196;
      const active = state.spot === i;
      rr(ctx, x, 716, 184, 58, 12);
      ctx.fillStyle = active ? 'rgba(247,156,66,0.95)' : 'rgba(24,52,78,0.88)';
      ctx.fill();
      ctx.strokeStyle = active ? '#ffe2b8' : 'rgba(190,225,245,0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, `${spot.key} · ${spot.name}`, x + 92, 738, 16.5, active ? '#3a2410' : '#eef6fb', 'center', 800);
      text(ctx, spot.depth === 'deep' ? 'deep · heavy fish' : spot.depth === 'mid' ? 'mid · trout & pike' : 'shallow · quick bites',
        x + 92, 759, 13, active ? '#6b4423' : '#a8c8dc', 'center', 600);
    });
    for (const b of getButtons(state)) {
      if (b.id === 'shop' || b.id === 'journal') drawButton(ctx, b);
    }
  }

  // Power meter while aiming/charging: gold sweet zone at the target power.
  if (state.mode === MODE.AIM) {
    const x = 430;
    const y = 690;
    const w = 420;
    panel(ctx, x - 16, y - 30, w + 32, 62, 0.85);
    text(ctx, 'CAST POWER', x, y - 14, 13, '#a8c8dc', 'left', 800);
    rr(ctx, x, y, w, 16, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    const target = targetPower(state);
    const half = sweetHalf(state);
    rr(ctx, x + (target - half) * w, y, half * 2 * w, 16, 8);
    ctx.fillStyle = 'rgba(255,200,87,0.85)';
    ctx.fill();
    if (state.charging || state.charge > 0) {
      rr(ctx, x, y, state.charge * w, 16, 8);
      ctx.fillStyle = Math.abs(state.charge - target) <= half ? '#7fd08c' : '#5ec8e6';
      ctx.fill();
    }
    text(ctx, 'gold = on the ring', x + w, y - 14, 13, '#ffd98f', 'right', 700);
  }

  // Fight gauges: tension with green/red zones, distance, fish stamina.
  if (state.mode === MODE.FIGHT && state.fight) {
    const f = state.fight;
    panel(ctx, 340, 88, 600, 104, 0.88);
    text(ctx, `🎣 ${f.species.name} · ${f.weight.toFixed(2)} kg`, 364, 112, 20, '#ffe9c4', 'left', 800);
    text(ctx, `${f.dist.toFixed(0)} m of line out`, 916, 112, 17, '#cfeaf8', 'right', 700);
    // Tension bar.
    const x = 364;
    const w = 552;
    rr(ctx, x, 128, w, 20, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    rr(ctx, x + w * 0.40, 128, w * 0.42, 20, 6);
    ctx.fillStyle = 'rgba(127,208,140,0.55)';
    ctx.fill();
    rr(ctx, x + w * 0.82, 128, w * 0.18, 20, 6);
    ctx.fillStyle = 'rgba(255,92,72,0.55)';
    ctx.fill();
    const tx = x + Math.min(1, f.tension) * w;
    ctx.fillStyle = f.tension > 0.82 ? '#ff5c48' : '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(tx, 122);
    ctx.lineTo(tx - 9, 108);
    ctx.lineTo(tx + 9, 108);
    ctx.closePath();
    ctx.fill();
    rr(ctx, tx - 3, 126, 6, 24, 3);
    ctx.fill();
    text(ctx, 'TENSION — green is control, red snaps the line', x, 166, 13.5, '#a8c8dc', 'left', 700);
    // Strain warning.
    if (f.strain > 0.25) {
      text(ctx, '⚠ LINE STRAINING!', x + w, 166, 15, '#ff8a76', 'right', 900);
    }
    // Stamina bar.
    rr(ctx, x, 176, w, 9, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    rr(ctx, x, 176, w * (f.stamina / f.maxStamina), 9, 5);
    ctx.fillStyle = '#5ec8e6';
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Birds.
  ctx.strokeStyle = 'rgba(38,54,72,0.8)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const b of state.birds) {
    const flap = Math.sin(b.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(b.x - 15, b.y + flap);
    ctx.quadraticCurveTo(b.x - 5, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 5, b.y - 4, b.x + 15, b.y + flap);
    ctx.stroke();
  }
}

export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawDockAndAngler(ctx, state);
  drawLineAndFish(ctx, state);
  drawParticles(ctx, state);
  const phase = phaseAt(state.hour);
  if (phase.tint !== 'rgba(255,255,255,0)') {
    ctx.fillStyle = phase.tint;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, state);
}

export { drawStars, RARITY };
