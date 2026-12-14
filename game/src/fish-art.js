// The Gloaming Catch — code-drawn fish. Each species is painted from its config colours and
// body shape (slim, deep or long), with its own markings: perch bars, trout spots, pike
// blotches, koi patches, catfish whiskers, the Moonfin's pale crescent. The same painter
// draws the underwater shadows (silhouette mode), the leaping fish on the line, the catch
// card portrait and the journal grid, so a species looks like itself everywhere.

function bodyPath(ctx, len, shape) {
  const h = shape === 'deep' ? len * 0.42 : shape === 'long' ? len * 0.20 : len * 0.27;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.bezierCurveTo(-len * 0.28, -h * 0.72, len * 0.12, -h * 0.62, len * 0.34, -h * 0.20);
  ctx.quadraticCurveTo(len * 0.46, -h * 0.05, len / 2, 0);
  ctx.quadraticCurveTo(len * 0.46, h * 0.08, len * 0.34, h * 0.24);
  ctx.bezierCurveTo(len * 0.10, h * 0.66, -len * 0.28, h * 0.74, -len / 2, 0);
  ctx.closePath();
  return h;
}

function tailFin(ctx, len, h, colour, wag) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.66, -h * 0.62 + wag, -len * 0.72, -h * 0.78 + wag);
  ctx.quadraticCurveTo(-len * 0.60, wag * 0.4, -len * 0.72, h * 0.78 + wag);
  ctx.quadraticCurveTo(-len * 0.64, h * 0.55 + wag, -len * 0.46, 0);
  ctx.closePath();
  ctx.fill();
}

function dorsalFin(ctx, len, h, colour, shape) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  if (shape === 'long') {
    ctx.moveTo(-len * 0.30, -h * 0.34);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.78, len * 0.16, -h * 0.40);
    ctx.quadraticCurveTo(-len * 0.06, -h * 0.30, -len * 0.30, -h * 0.34);
  } else {
    ctx.moveTo(-len * 0.18, -h * 0.52);
    ctx.quadraticCurveTo(0, -h * 0.88, len * 0.20, -h * 0.46);
    ctx.quadraticCurveTo(0, -h * 0.36, -len * 0.18, -h * 0.52);
  }
  ctx.closePath();
  ctx.fill();
}

function pectoralFin(ctx, len, h, colour, flap) {
  ctx.fillStyle = colour;
  ctx.save();
  ctx.translate(len * 0.20, h * 0.22);
  ctx.rotate(0.7 + flap);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-len * 0.16, h * 0.30, -len * 0.20, h * 0.62);
  ctx.quadraticCurveTo(-len * 0.02, h * 0.44, len * 0.05, h * 0.10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Species markings, clipped to the body so nothing spills past the silhouette.
function markings(ctx, sp, len, h, seed) {
  ctx.save();
  bodyPath(ctx, len, sp.shape);
  ctx.clip();
  const rnd = mulberry(seed || 7);
  if (sp.id === 'perch') {
    ctx.fillStyle = sp.stripe;
    for (let i = 0; i < 5; i += 1) {
      const x = -len * 0.34 + i * len * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.75);
      ctx.lineTo(x + len * 0.055, -h * 0.75);
      ctx.lineTo(x + len * 0.015, h * 0.75);
      ctx.lineTo(x - len * 0.04, h * 0.75);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.id === 'trout' || sp.id === 'moonfin') {
    ctx.fillStyle = sp.id === 'trout' ? 'rgba(70,90,90,0.55)' : 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 26; i += 1) {
      const x = -len * 0.44 + rnd() * len * 0.84;
      const y = (rnd() - 0.5) * h * 0.95;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.012 + rnd() * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
    if (sp.id === 'trout') {
      ctx.fillStyle = 'rgba(217,111,126,0.65)';
      ctx.fillRect(-len * 0.48, -h * 0.10, len * 0.96, h * 0.20);
    }
  } else if (sp.id === 'pike') {
    ctx.fillStyle = 'rgba(207,224,168,0.8)';
    for (let i = 0; i < 20; i += 1) {
      const x = -len * 0.44 + rnd() * len * 0.86;
      const y = (rnd() - 0.5) * h * 0.8;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5);
      ctx.fillRect(-len * 0.035, -h * 0.045, len * 0.07, h * 0.09);
      ctx.restore();
    }
  } else if (sp.id === 'koi') {
    ctx.fillStyle = sp.stripe;
    const patches = [[-0.32, -0.22, 0.13], [-0.04, 0.14, 0.16], [0.24, -0.26, 0.11], [0.02, -0.34, 0.09], [-0.18, 0.30, 0.08]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * h, pr * len * 0.62, pr * h * 1.35, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.id === 'bream') {
    ctx.strokeStyle = 'rgba(138,95,36,0.45)';
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(-len * 0.30 + i * len * 0.13, 0, h * 0.52, -1.1, 1.1);
      ctx.stroke();
    }
  } else if (sp.id === 'minnow') {
    ctx.fillStyle = 'rgba(111,151,181,0.8)';
    ctx.fillRect(-len * 0.48, -h * 0.09, len * 0.96, h * 0.18);
  } else if (sp.id === 'catfish') {
    ctx.fillStyle = 'rgba(126,144,181,0.5)';
    for (let i = 0; i < 14; i += 1) {
      const x = -len * 0.42 + rnd() * len * 0.8;
      const y = (rnd() - 0.5) * h * 0.75;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.02 + rnd() * 0.03), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function whiskers(ctx, len, h, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.46, h * 0.10 * dir);
    ctx.quadraticCurveTo(len * 0.66, h * 0.34 * dir, len * 0.80, h * 0.62 * dir);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.44, h * 0.20 * dir);
    ctx.quadraticCurveTo(len * 0.58, h * 0.52 * dir, len * 0.64, h * 0.85 * dir);
    ctx.stroke();
  }
}

// Deterministic small rng so a species' spots do not crawl between frames.
export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Paint one fish centred at (x, y), head pointing +x before rotation.
 * opts: { angle, wag (tail phase), silhouette, alpha, seed, glow }
 */
export function drawFish(ctx, sp, x, y, len, opts = {}) {
  const { angle = 0, wag = 0, silhouette = false, alpha = 1, seed = 7, glow = false, silhouetteColour = null } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  if (glow) {
    ctx.shadowColor = 'rgba(180,220,255,0.9)';
    ctx.shadowBlur = 26;
  }
  const h = sp.shape === 'deep' ? len * 0.42 : sp.shape === 'long' ? len * 0.20 : len * 0.27;
  const body = silhouette ? (silhouetteColour || 'rgba(16,44,66,0.55)') : sp.body;
  const fin = silhouette ? (silhouetteColour || 'rgba(16,44,66,0.45)') : sp.fin;
  tailFin(ctx, len, h, fin, Math.sin(wag) * h * 0.22);
  dorsalFin(ctx, len, h, fin, sp.shape);
  // Body with a top-to-belly gradient so it rounds in the light.
  const grad = ctx.createLinearGradient(0, -h * 0.7, 0, h * 0.7);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, silhouette ? body : sp.belly);
  bodyPath(ctx, len, sp.shape);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!silhouette) {
    markings(ctx, sp, len, h, seed);
    // Gill curve and a soft back highlight.
    ctx.strokeStyle = 'rgba(30,50,60,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.010);
    ctx.beginPath();
    ctx.arc(len * 0.26, 0, h * 0.42, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, len * 0.016);
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, -h * 0.40);
    ctx.quadraticCurveTo(0, -h * 0.62, len * 0.32, -h * 0.30);
    ctx.stroke();
    if (sp.id === 'catfish') whiskers(ctx, len, h, '#2c3850');
    if (sp.id === 'moonfin') {
      // The little crescent the old anglers talk about.
      ctx.fillStyle = 'rgba(255,250,220,0.95)';
      ctx.beginPath();
      ctx.arc(len * 0.05, -h * 0.18, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sp.body;
      ctx.beginPath();
      ctx.arc(len * 0.075, -h * 0.22, len * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eye: white, iris, glint.
    const ex = len * 0.36;
    const ey = -h * 0.16;
    const er = Math.max(2.2, len * 0.035);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16222e';
    ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + er * 0.45, ey - er * 0.3, er * 0.22, 0, Math.PI * 2); ctx.fill();
    // Mouth, slightly open when the fish is working.
    ctx.strokeStyle = 'rgba(30,50,60,0.55)';
    ctx.lineWidth = Math.max(1, len * 0.010);
    ctx.beginPath();
    ctx.moveTo(len * 0.50, h * 0.04);
    ctx.quadraticCurveTo(len * 0.44, h * 0.12, len * 0.40, h * 0.08);
    ctx.stroke();
  }
  pectoralFin(ctx, len, h, fin, Math.sin(wag * 1.3) * 0.18);
  ctx.restore();
}

// A row of rarity stars, filled up to `stars`, for catch cards and the journal.
export function drawStars(ctx, x, y, stars, colour, size = 11) {
  for (let i = 0; i < 5; i += 1) {
    const cx = x + i * (size * 2.15);
    ctx.save();
    ctx.translate(cx, y);
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const r = p % 2 === 0 ? size : size * 0.45;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (i < stars) {
      ctx.fillStyle = colour;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }
}
