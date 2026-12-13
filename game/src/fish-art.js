// Procedural fish portraits. Every species is drawn from its palette and
// pattern — bars, spots, scales, koi patches, sturgeon armor, a lit lantern
// — so a fish looks like itself in the water, on the card, and in the log.

// Body outline in unit space: nose at +0.5, tail root at -0.34, height 1.
function bodyPath(ctx, pattern) {
  const deep = pattern === 'pike' || pattern === 'eel' ? 0.62 : 1;
  ctx.beginPath();
  ctx.moveTo(0.5, 0);
  ctx.bezierCurveTo(0.34, -0.34 * deep, 0.05, -0.5 * deep, -0.18, -0.4 * deep);
  ctx.bezierCurveTo(-0.3, -0.34 * deep, -0.36, -0.16 * deep, -0.36, 0);
  ctx.bezierCurveTo(-0.36, 0.18 * deep, -0.28, 0.36 * deep, -0.12, 0.44 * deep);
  ctx.bezierCurveTo(0.08, 0.52 * deep, 0.36, 0.3 * deep, 0.5, 0);
  ctx.closePath();
}

function drawPattern(ctx, species) {
  const [main, dark, pale] = species.colors;
  ctx.save();
  bodyPath(ctx, species.pattern);
  ctx.clip();
  // Belly light from below, back shade from above.
  const grad = ctx.createLinearGradient(0, -0.5, 0, 0.5);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.45, main);
  grad.addColorStop(1, pale);
  ctx.fillStyle = grad;
  ctx.fillRect(-0.55, -0.55, 1.1, 1.1);

  ctx.globalAlpha = 0.55;
  ctx.fillStyle = dark;
  if (species.pattern === 'bars') {
    for (const x of [0.26, 0.08, -0.1, -0.26]) {
      ctx.beginPath();
      ctx.ellipse(x, 0, 0.045, 0.5, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    const dots = species.pattern === 'spots'
      ? [[0.3, -0.14], [0.16, 0.05], [0.02, -0.2], [-0.08, 0.14], [-0.2, -0.08], [0.38, 0.1], [-0.28, 0.16]]
      : [[0.32, -0.1], [0.2, 0.12], [0.08, -0.16], [-0.04, 0.06], [-0.16, -0.12], [-0.26, 0.1], [0.42, 0.04]];
    ctx.fillStyle = species.pattern === 'spots' ? '#5c2a20' : dark;
    for (const [x, y] of dots) {
      ctx.beginPath();
      ctx.arc(x, y, species.pattern === 'spots' ? 0.045 : 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.016;
    for (let row = -3; row <= 3; row++) {
      for (let col = -3; col <= 4; col++) {
        ctx.beginPath();
        ctx.arc(col * 0.11 + (row % 2) * 0.05, row * 0.13, 0.062, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#fff6e8';
    for (const [x, y, r] of [[0.3, -0.12, 0.17], [-0.02, 0.16, 0.2], [-0.24, -0.14, 0.13]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.ellipse(0.05, -0.18, 0.13, 0.1, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'armor') {
    ctx.fillStyle = pale;
    for (let i = 0; i < 6; i++) {
      const x = 0.34 - i * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -0.34); ctx.lineTo(x + 0.05, -0.2); ctx.lineTo(x - 0.05, -0.2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 0.03, 0.02, 0.035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'eel') {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = pale;
    ctx.fillRect(-0.55, -0.06, 1.1, 0.12);
  } else if (species.pattern === 'pike') {
    ctx.fillStyle = pale;
    for (const [x, y] of [[0.22, -0.08], [0.05, 0.08], [-0.12, -0.06], [-0.26, 0.06]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 0.07, 0.035, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Draw one fish centred at (x, y), `size` px nose-to-tail-root, facing
// `dir` (+1 right, -1 left). Options: wiggle phase, alpha, silhouette.
export function drawFish(ctx, species, x, y, size, dir = 1, opts = {}) {
  const { wiggle = 0, alpha = 1, silhouette = false, tilt = 0 } = opts;
  const [main, dark, pale] = species.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * dir);
  ctx.scale(dir * size, size * 0.62); // fish are longer than they are tall
  ctx.globalAlpha = alpha;
  const sway = Math.sin(wiggle) * 0.09;

  // Tail fin, forked, sweeping with the wiggle.
  ctx.fillStyle = silhouette ? 'rgba(10,40,50,0.85)' : dark;
  ctx.beginPath();
  ctx.moveTo(-0.32, 0);
  ctx.quadraticCurveTo(-0.52, -0.3 + sway, -0.58, -0.34 + sway);
  ctx.quadraticCurveTo(-0.5, -0.02 + sway, -0.58, 0.34 + sway);
  ctx.quadraticCurveTo(-0.5, 0.28 + sway, -0.32, 0);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(0.12, -0.42);
  ctx.quadraticCurveTo(-0.08, -0.66, -0.26, -0.4);
  ctx.quadraticCurveTo(-0.05, -0.34, 0.12, -0.42);
  ctx.closePath();
  ctx.fill();

  if (silhouette) {
    bodyPath(ctx, species.pattern);
    ctx.fillStyle = 'rgba(10,40,50,0.85)';
    ctx.fill();
  } else {
    drawPattern(ctx, species);
    bodyPath(ctx, species.pattern);
    ctx.strokeStyle = 'rgba(20,40,40,0.35)';
    ctx.lineWidth = 0.014;
    ctx.stroke();
  }

  // Pectoral fin.
  ctx.fillStyle = silhouette ? 'rgba(10,40,50,0.85)' : dark;
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.moveTo(0.18, 0.16);
  ctx.quadraticCurveTo(0.02, 0.42 + sway * 0.5, -0.08, 0.4);
  ctx.quadraticCurveTo(0.04, 0.2, 0.18, 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;

  if (!silhouette) {
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(20,40,40,0.4)';
    ctx.lineWidth = 0.016;
    ctx.beginPath();
    ctx.arc(0.3, 0, 0.24, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0.36, -0.13, 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16222a';
    ctx.beginPath(); ctx.arc(0.375, -0.13, 0.032, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0.385, -0.145, 0.012, 0, Math.PI * 2); ctx.fill();
    // Mouth.
    ctx.strokeStyle = 'rgba(20,40,40,0.55)';
    ctx.lineWidth = 0.018;
    ctx.beginPath();
    ctx.arc(0.47, 0.05, 0.05, 0.4, 2.2);
    ctx.stroke();
    if (species.pattern === 'whiskers') {
      ctx.strokeStyle = pale;
      ctx.lineWidth = 0.016;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0.46, 0.08);
        ctx.quadraticCurveTo(0.62, 0.08 + s * 0.16, 0.72, 0.02 + s * 0.3);
        ctx.stroke();
      }
    }
    if (species.pattern === 'lantern') {
      // The namesake: a glowing lure on a stalk over the nose.
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(0.34, -0.3);
      ctx.quadraticCurveTo(0.55, -0.62, 0.72, -0.5);
      ctx.stroke();
      const glow = ctx.createRadialGradient(0.74, -0.48, 0, 0.74, -0.48, 0.34);
      glow.addColorStop(0, 'rgba(255,236,170,0.95)');
      glow.addColorStop(0.35, 'rgba(255,209,102,0.55)');
      glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0.74, -0.48, 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(0.74, -0.48, 0.07, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// A small leaping arc helper: position along a jump from (x0,y0) to (x1,y1).
export function leapPoint(x0, y0, x1, y1, t, height = 90) {
  return {
    x: x0 + (x1 - x0) * t,
    y: y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * height,
    tilt: (0.5 - t) * 1.5,
  };
}
