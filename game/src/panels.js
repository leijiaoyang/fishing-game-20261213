// The Gloaming Catch — overlay panels: title, catch card, tackle shop, species journal,
// help, pause and the day-end reckoning. Each is drawn over the live scene (dimmed), so the
// lake is always behind the paperwork, and each states plainly what the day was worth.

import { BAITS, GEAR, RARITY, SPECIES, SPOTS, formatHour } from './config.js';
import { MODE, commissionProgress, dayWorth, journalSpecies } from './world.js';
import { SERIF, drawButton, drawStars, getButtons, panel, rr, text } from './render.js';
import { drawFish } from './fish-art.js';

function dim(ctx, alpha = 0.42) {
  ctx.fillStyle = `rgba(8,20,36,${alpha})`;
  ctx.fillRect(0, 0, 1280, 800);
}

export function drawTitle(ctx, state, hoverId) {
  dim(ctx, 0.30);
  // Big serif title with a soft shadow, species silhouettes drifting behind the words.
  ctx.save();
  ctx.shadowColor = 'rgba(10,30,50,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  text(ctx, 'The Gloaming Catch', 640, 168, 84, '#fff6e0', 'center', 800, SERIF);
  ctx.restore();
  text(ctx, 'Cast at dawn. Read the bite. Land the day before the lanterns fade.', 640, 228, 23, '#ffe9c4', 'center', 600, SERIF);

  panel(ctx, 292, 272, 696, 252, 0.88);
  const lines = [
    ['🎯  Aim', 'Mouse / ← → to a golden feeding ring, hold to charge,'],
    ['', 'release in the gold zone for a perfect cast.'],
    ['👀  Read', 'Nibbles tell the fish: tap-tap small, slow sink heavy,'],
    ['', 'skitter fast, stillness shy. Strike only on the BITE!'],
    ['🎣  Fight', 'Hold to reel, ease off through runs, lean against them.'],
    ['', 'Red tension snaps the line.'],
    ['🌅  The day', '06:00–20:30 across three spots. Finish 3 commissions,'],
    ['', 'fill the journal, spend the catch on better gear.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 306 + i * 27;
    if (head) text(ctx, head, 334, y, 18, '#ffc857', 'left', 800);
    text(ctx, body, 452, y, 17.5, '#e6f2fa', 'left', 600);
  });
  for (const b of getButtons(state)) drawButton(ctx, b, b.id === 'start', hoverId === b.id);
  text(ctx, 'Keyboard + mouse · Space cast/strike/reel · 1/2/3 spots · B shop · J journal · H help · M mute',
    640, 712, 16, 'rgba(230,242,250,0.9)', 'center', 600);
}

export function drawCatchCard(ctx, state, hoverId) {
  const c = state.lastCatch;
  if (!c) return;
  dim(ctx, 0.36);
  const rarity = RARITY[c.species.rarity];
  panel(ctx, 340, 118, 600, 478, 0.94);
  // Rarity glow band across the top of the card.
  ctx.save();
  rr(ctx, 340, 118, 600, 478, 16);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, 118, 0, 330);
  grad.addColorStop(0, rarity.colour + '55');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(340, 118, 600, 230);
  ctx.restore();

  text(ctx, c.perfect ? '✦ PERFECT STRIKE ✦' : 'CAUGHT!', 640, 158, 21, '#ffc857', 'center', 900);
  // The fish itself, big, still dripping.
  const wag = Math.sin(state.time * 6) * 0.06;
  drawFish(ctx, c.species, 640, 282, 308, {
    angle: wag, wag: state.time * 7, seed: 29, glow: c.species.id === 'moonfin',
  });
  for (let i = 0; i < 7; i += 1) {
    const dx = 500 + i * 46 + Math.sin(state.time * 3 + i * 2) * 6;
    const dy = 330 + ((state.time * 90 + i * 37) % 44);
    ctx.fillStyle = 'rgba(190,230,250,0.8)';
    ctx.beginPath();
    ctx.ellipse(dx, dy, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, c.species.name, 640, 398, 40, '#fff6e0', 'center', 800, SERIF);
  drawStars(ctx, 640 - 2 * 24, 436, rarity.stars, rarity.colour, 11);
  text(ctx, rarity.name, 640 + 128, 436, 17, rarity.colour, 'left', 800);
  if (c.isNew) {
    rr(ctx, 776, 384, 128, 30, 15);
    ctx.fillStyle = '#f79c42';
    ctx.fill();
    text(ctx, 'NEW SPECIES!', 840, 400, 14.5, '#3a2410', 'center', 900);
  }
  text(ctx, `${c.weight.toFixed(2)} kg   ·   ${c.length} cm   ·   worth ${c.value} coins`,
    640, 472, 22, '#ffd98f', 'center', 800);
  if (c.isBest && !c.isNew) text(ctx, '★ Your heaviest of its kind!', 640, 502, 17, '#7fd08c', 'center', 800);
  // Wrap the blurb to two lines.
  const words = c.species.blurb.split(' ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).length < 52 && !line2) line1 = (line1 + ' ' + w).trim();
    else line2 = (line2 + ' ' + w).trim();
  }
  text(ctx, line1, 640, 534, 17, '#cfe0ee', 'center', 500, SERIF);
  if (line2) text(ctx, line2, 640, 558, 17, '#cfe0ee', 'center', 500, SERIF);
  text(ctx, `Creel: ${state.catches} fish · ${state.coins} coins in pocket · journal ${journalSpecies(state)}/8 species`,
    640, 586, 16, '#a8c8dc', 'center', 700);
  for (const b of getButtons(state)) drawButton(ctx, b, b.id === 'continue', hoverId === b.id);
}

const GEAR_ICONS = { rod: '🎣', line: '🧵', lantern: '🏮', creel: '🧺' };

export function drawShop(ctx, state, hoverId) {
  dim(ctx, 0.5);
  panel(ctx, 170, 84, 940, 632, 0.96);
  text(ctx, '🏮 The Tackle Stall', 640, 128, 34, '#fff6e0', 'center', 800, SERIF);
  text(ctx, `Coins in pocket: ${state.coins}   ·   every upgrade changes the cast or the fight`,
    640, 162, 17, '#ffd98f', 'center', 700);
  GEAR.forEach((gear, i) => {
    const y = 196 + i * 84;
    const tier = state.gear[gear.id];
    const current = gear.tiers[tier];
    const next = gear.tiers[tier + 1];
    rr(ctx, 212, y, 856, 72, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,225,245,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, GEAR_ICONS[gear.id], 252, y + 36, 30, '#fff', 'center', 600);
    text(ctx, `${gear.name}: ${current.name}`, 292, y + 24, 19, '#eef6fb', 'left', 800);
    // Tier pips.
    for (let p = 0; p < 3; p += 1) {
      ctx.fillStyle = p <= tier ? '#ffc857' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(292 + p * 20, y + 50, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, next ? `Next: ${next.name} — ${next.note}` : 'Best there is. The lake respects it.',
      372, y + 50, 15.5, '#a8c8dc', 'left', 600);
    if (next) {
      const afford = state.coins >= next.price;
      const b = { id: `gear${i}`, x: 872, y: y + 5, w: 196, h: 62 };
      rr(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = afford ? (hoverId === b.id ? '#ffb35c' : '#f79c42') : 'rgba(90,110,130,0.7)';
      ctx.fill();
      text(ctx, `Buy · ${next.price}c`, b.x + b.w / 2, b.y + b.h / 2, 19,
        afford ? '#3a2410' : '#c8d6df', 'center', 800);
    } else {
      text(ctx, '★ MAX', 970, y + 36, 19, '#ffc857', 'center', 900);
    }
  });

  text(ctx, 'BAIT', 212, 540, 15, '#ffc857', 'left', 900);
  BAITS.forEach((bait, i) => {
    const x = 236 + i * 282;
    const selected = state.bait === i;
    rr(ctx, x, 560, 258, 96, 12);
    ctx.fillStyle = selected ? 'rgba(247,156,66,0.92)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffe2b8' : 'rgba(190,225,245,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, bait.name, x + 129, 586, 18, selected ? '#3a2410' : '#eef6fb', 'center', 800);
    text(ctx, selected ? 'on the hook' : bait.price === 0 ? 'free' : `${bait.price} coins`,
      x + 129, 612, 15, selected ? '#6b4423' : '#ffd98f', 'center', 700);
    // Note wrapped by hand into two short lines.
    const words = bait.note.split(' ');
    let l1 = '';
    let l2 = '';
    for (const w of words) {
      if ((l1 + ' ' + w).length < 30 && !l2) l1 = (l1 + ' ' + w).trim();
      else l2 = (l2 + ' ' + w).trim();
    }
    text(ctx, l1, x + 129, 634, 13.5, selected ? '#5a3a1e' : '#a8c8dc', 'center', 600);
    if (l2) text(ctx, l2, x + 129, 650, 13.5, selected ? '#5a3a1e' : '#a8c8dc', 'center', 600);
  });
  text(ctx, 'B or Esc to return to the water', 640, 694, 15, '#a8c8dc', 'center', 600);
  drawClose(ctx, state, hoverId);
}

export function drawJournal(ctx, state, hoverId) {
  dim(ctx, 0.5);
  panel(ctx, 150, 84, 980, 632, 0.96);
  text(ctx, '📖 The Angler\'s Journal', 640, 128, 34, '#fff6e0', 'center', 800, SERIF);
  text(ctx, `${journalSpecies(state)} of 8 species · ${state.catches} fish landed · heaviest ${state.heaviest.toFixed(2)} kg · day worth ${dayWorth(state)} coins`,
    640, 162, 17, '#ffd98f', 'center', 700);
  SPECIES.forEach((sp, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 186 + col * 236;
    const y = 190 + row * 196;
    const entry = state.journal[sp.id];
    const known = entry.count > 0;
    rr(ctx, x, y, 220, 180, 14);
    ctx.fillStyle = known ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.035)';
    ctx.fill();
    ctx.strokeStyle = known ? RARITY[sp.rarity].colour + '88' : 'rgba(190,225,245,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawFish(ctx, sp, x + 110, y + 62, 148, {
      silhouette: !known, silhouetteColour: 'rgba(96,138,168,0.55)',
      wag: state.time * 4 + i, seed: 11 + i * 7,
      glow: known && sp.id === 'moonfin',
    });
    text(ctx, known ? sp.name : '???', x + 110, y + 116, 18, known ? '#fff6e0' : '#7e97ab', 'center', 800);
    drawStars(ctx, x + 110 - 2 * 17, y + 140, RARITY[sp.rarity].stars, RARITY[sp.rarity].colour, 8);
    if (known) {
      text(ctx, `caught ${entry.count} · best ${entry.best.toFixed(2)} kg`, x + 110, y + 162, 14, '#a8c8dc', 'center', 700);
    } else {
      const spotNames = sp.spots.map((s) => SPOTS[s].name).join(' / ');
      text(ctx, `${spotNames}`, x + 110, y + 162, 13, '#7e97ab', 'center', 600);
    }
  });
  // The day log strip: every catch counted, in order.
  text(ctx, state.log.length
    ? 'Today: ' + state.log.slice(0, 6).map((e) => `${e.species.name} ${e.weight.toFixed(1)}kg (${e.value}c)`).join(' · ')
    : 'Today: nothing in the creel yet. The fish are waiting.',
  640, 612, 15, '#cfe0ee', 'center', 600);
  text(ctx, 'J or Esc to return to the water', 640, 694, 15, '#a8c8dc', 'center', 600);
  drawClose(ctx, state, hoverId);
}

export function drawHelp(ctx, state, hoverId) {
  dim(ctx, 0.52);
  panel(ctx, 250, 84, 780, 632, 0.96);
  text(ctx, 'How to fish the gloaming', 640, 130, 34, '#fff6e0', 'center', 800, SERIF);
  const sections = [
    ['1 · Cast', 'Aim with the mouse or ← →. Golden rings mark feeding fish.',
      'Hold Space (or mouse) to charge; release inside the gold zone',
      'for a perfect cast — bites come sooner and rarer fish notice.'],
    ['2 · Read the bite', 'Nibbles are the tell, not the bite. Tap-tap: small and eager.',
      'Slow sink: heavy. Sideways skitter: fast. Near-stillness: shy.',
      'Strike (Space / click) only when the ! shows — and quickly:'],
    ['', 'a strike in the first moment is a PERFECT hook (+25% value).'],
    ['3 · Play the fish', 'Hold to reel. When it telegraphs a run, ease off; during the',
      'run, lean ← → against it. Green tension is control; red builds',
      'strain, and strain snaps twine. A tired fish comes in easily.'],
    ['4 · The day', '06:00–20:30, three spots (keys 1/2/3), species that keep',
      'their own hours. Finish the 3 commissions to win the day;',
      'spend coins at the tackle stall (B) on gear that changes play.'],
  ];
  let y = 178;
  for (const [head, ...lines] of sections) {
    if (head) {
      text(ctx, head, 310, y, 19, '#ffc857', 'left', 900);
      y += 28;
    }
    for (const line of lines) {
      text(ctx, line, 310, y, 16.5, '#e6f2fa', 'left', 600);
      y += 25;
    }
    y += 12;
  }
  text(ctx, 'P pause · M mute · H help · Esc close panels', 640, 694, 15, '#a8c8dc', 'center', 600);
  drawClose(ctx, state, hoverId);
}

export function drawPaused(ctx, state, hoverId) {
  dim(ctx, 0.5);
  panel(ctx, 440, 280, 400, 220, 0.95);
  text(ctx, 'Paused', 640, 348, 42, '#fff6e0', 'center', 800, SERIF);
  text(ctx, 'The lake waits. Press P or Esc to fish on.', 640, 402, 17, '#cfe0ee', 'center', 600);
  text(ctx, `${formatHour(state.hour)} · ${state.catches} caught · ${state.coins} coins`, 640, 440, 16, '#ffd98f', 'center', 700);
  drawClose(ctx, state, hoverId);
}

export function drawDayEnd(ctx, state, hoverId) {
  dim(ctx, 0.45);
  const g = state.dayGrade || { grade: 'D', done: 0, worth: dayWorth(state) };
  panel(ctx, 300, 96, 680, 612, 0.96);
  text(ctx, '🌙 The Lanterns Are Lit', 640, 150, 38, '#fff6e0', 'center', 800, SERIF);
  text(ctx, g.done === 3
    ? 'Every commission finished — a day the lake will remember.'
    : g.done > 0
      ? 'The creel is not empty, and neither is the story.'
      : 'Some days the fish win. The lake keeps its secrets.',
  640, 192, 18, '#cfe0ee', 'center', 600, SERIF);

  // Grade medallion.
  ctx.save();
  ctx.shadowColor = 'rgba(255,200,87,0.55)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#f79c42';
  ctx.beginPath();
  ctx.arc(640, 282, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffe2b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 282, 52, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, g.grade, 640, 286, 58, '#3a2410', 'center', 900, SERIF);
  text(ctx, `commissions ${g.done}/3`, 640, 356, 16, '#a8c8dc', 'center', 700);

  state.commissions.forEach((c, i) => {
    const y = 392 + i * 30;
    text(ctx, c.done ? '✓' : '○', 420, y, 18, c.done ? '#7fd08c' : '#7e97ab', 'left', 900);
    text(ctx, c.text, 452, y, 17, c.done ? '#e6f2fa' : '#9db4c6', 'left', 600);
    text(ctx, c.done ? `+${c.reward}c` : `${commissionProgress(state, c)}/${c.target}`,
      860, y, 16, '#ffd98f', 'right', 700);
  });

  const rows = [
    ['Fish landed', `${state.catches}`],
    ['Species in journal', `${journalSpecies(state)} / 8`],
    ['Heaviest catch', state.heaviest ? `${state.heaviest.toFixed(2)} kg` : '—'],
    ['Perfect strikes', `${state.perfectHooks}`],
    ['Lines snapped', `${state.stats.snapped}`],
    ['THE DAY WAS WORTH', `${g.worth} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 492 + i * 27;
    const last = i === rows.length - 1;
    if (last) {
      ctx.strokeStyle = 'rgba(255,200,87,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(420, y - 16);
      ctx.lineTo(860, y - 16);
      ctx.stroke();
    }
    text(ctx, label, 420, y, last ? 18 : 16, last ? '#ffc857' : '#a8c8dc', 'left', last ? 900 : 600);
    text(ctx, value, 860, y, last ? 20 : 16, last ? '#ffd98f' : '#eef6fb', 'right', 800);
  });
  for (const b of getButtons(state)) drawButton(ctx, b, true, hoverId === b.id);
}

function drawClose(ctx, state, hoverId) {
  const b = getButtons(state).find((btn) => btn.id === 'close');
  if (b) drawButton(ctx, b, false, hoverId === 'close');
}

export function drawOverlay(ctx, state, hoverId) {
  switch (state.mode) {
    case MODE.TITLE: drawTitle(ctx, state, hoverId); break;
    case MODE.CAUGHT: drawCatchCard(ctx, state, hoverId); break;
    case MODE.SHOP: drawShop(ctx, state, hoverId); break;
    case MODE.JOURNAL: drawJournal(ctx, state, hoverId); break;
    case MODE.HELP: drawHelp(ctx, state, hoverId); break;
    case MODE.PAUSED: drawPaused(ctx, state, hoverId); break;
    case MODE.DAYEND: drawDayEnd(ctx, state, hoverId); break;
    default: break;
  }
}
