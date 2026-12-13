// The painter: sky that follows the clock, layered hills, living water,
// the dock and its angler, rod, line, bobber, and the fish on the end.
// Everything is procedural canvas work — no images anywhere in the game.

import { VIEW, speciesById } from './config.js';
import { drawFish, leapPoint } from './fish-art.js';
import { castTarget, tensionFraction } from './fishing.js';
import { spot, weather } from './state.js';

const W = VIEW.width;
const H = VIEW.height;
const HORIZON = VIEW.horizon;

// Colour script for the day: [hour, skyTop, skyLow, waterTop, waterDeep, sun]
const PALETTES = [
  [6, '#7fa8c9', '#f7c98b', '#4d7d8c', '#1d4256', '#ffb36b'],
  [9, '#6db3e8', '#cfeef7', '#3f8ea6', '#175263', '#fff3c4'],
  [13, '#5aa9e6', '#d8f3f2', '#3795ad', '#14506b', '#ffffff'],
  [17, '#6d8fc4', '#f9d9a0', '#3d7d94', '#1a455c', '#ffd98a'],
  [19, '#4a5a94', '#f49a6b', '#33586e', '#16324a', '#ff9a5c'],
  [20, '#2c3866', '#c96f5e', '#274b5e', '#10283c', '#ff8a5c'],
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(hour) {
  let i = 0;
  while (i < PALETTES.length - 2 && hour > PALETTES[i + 1][0]) i++;
  const a = PALETTES[i];
  const b = PALETTES[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0])));
  return {
    skyTop: mixHex(a[1], b[1], t), skyLow: mixHex(a[2], b[2], t),
    waterTop: mixHex(a[3], b[3], t), waterDeep: mixHex(a[4], b[4], t),
    sun: mixHex(a[5], b[5], t),
  };
}

// Deterministic pseudo-random from an integer, for stable scenery detail.
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---- particles (splashes, droplets, sparkles) ----
export function makeParticles() { return []; }
export function burst(particles, x, y, count, color, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0, maxLife: 0.45 + Math.random() * 0.55, r: 1.6 + Math.random() * 2.6, color,
    });
  }
}
export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.life += dt;
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  return particles.filter((p) => p.life < p.maxLife);
}
function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- sky, hills, water ----
function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Sun travelling its arc; a pale moon takes the late shift.
  const dayK = (state.hour - 6) / 14;
  const sunX = 180 + dayK * 920;
  const sunY = HORIZON - 36 - Math.sin(dayK * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,240,200,0.85)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  if (state.hour > 18.4) {
    ctx.fillStyle = 'rgba(240,244,255,0.92)';
    ctx.beginPath(); ctx.arc(1130, 74, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(1142, 66, 18, 0, Math.PI * 2); ctx.fill();
  }

  // Drifting clouds, slower when calm.
  const drift = state.time * (weather(state).id === 'breeze' ? 14 : 5);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((hash(i + 3) * 1500 + drift * (0.5 + hash(i) * 0.7)) % 1500) - 110;
    const cy = 42 + hash(i + 20) * 120;
    const s = 0.7 + hash(i + 40) * 0.9;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Distant birds.
  ctx.strokeStyle = 'rgba(30,50,70,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((hash(i + 60) * 1400 + state.time * 22) % 1400) - 60;
    const by = 70 + hash(i + 70) * 90 + Math.sin(state.time * 2 + i) * 4;
    const flap = Math.sin(state.time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, state, pal) {
  const layers = [
    { base: HORIZON - 6, amp: 96, color: mixHex('#5d84a6', '#2c3a5e', (state.hour - 6) / 14), seed: 5 },
    { base: HORIZON + 2, amp: 58, color: mixHex('#3f6d5e', '#1e3049', (state.hour - 6) / 14), seed: 17 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, HORIZON + 4);
    for (let x = 0; x <= W; x += 16) {
      const y = layer.base
        - Math.abs(Math.sin(x * 0.0035 + layer.seed)) * layer.amp
        - Math.sin(x * 0.011 + layer.seed * 2) * layer.amp * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, HORIZON + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Pine silhouettes along the near shore.
  ctx.fillStyle = mixHex('#274d3d', '#14253a', (state.hour - 6) / 14);
  for (let i = 0; i < 46; i++) {
    const x = hash(i + 100) * W;
    const hgt = 22 + hash(i + 200) * 30;
    const y = HORIZON + 4;
    ctx.beginPath();
    ctx.moveTo(x, y - hgt);
    ctx.lineTo(x + hgt * 0.3, y);
    ctx.lineTo(x - hgt * 0.3, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path.
  const dayK = (state.hour - 6) / 14;
  const sunX = 180 + dayK * 920;
  for (let i = 0; i < 90; i++) {
    const row = hash(i + 300);
    const y = HORIZON + 12 + row * (H - HORIZON - 30);
    const spread = 26 + row * 190;
    const x = sunX + (hash(i + 400) - 0.5) * 2 * spread
      + Math.sin(state.time * 1.6 + i * 2.3) * 9;
    const len = 8 + row * 34;
    ctx.strokeStyle = `rgba(255,236,190,${0.1 + 0.3 * Math.abs(Math.sin(state.time * 2 + i)) * (1 - row * 0.5)})`;
    ctx.lineWidth = 1.6 + row * 1.8;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
  // Gentle wave strokes everywhere else.
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 70; i++) {
    const y = HORIZON + 16 + hash(i + 500) * (H - HORIZON - 40);
    const x = (hash(i + 600) * W + Math.sin(state.time * 0.7 + i) * 14 + W) % W;
    const len = 16 + hash(i + 700) * 42;
    ctx.strokeStyle = `rgba(220,245,245,${0.05 + hash(i + 800) * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y);
    ctx.stroke();
  }
  // Lily pads with one brave flower.
  for (let i = 0; i < 9; i++) {
    const x = 430 + hash(i + 900) * 800;
    const y = 500 + hash(i + 950) * 180;
    const r = 13 + hash(i + 980) * 17;
    ctx.fillStyle = 'rgba(46,110,74,0.85)';
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(state.time + i) * 1.6, r, r * 0.36, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    if (i === 2) {
      ctx.fillStyle = '#ffb7cd';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 6, y - 4 + Math.sin(a) * 3, 6, 3.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x, y - 4, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Floating lanterns at the deep spot (and a couple at the dock).
  const lanterns = spot(state).lanterns;
  for (let i = 0; i < lanterns; i++) {
    const x = 560 + hash(i + 1100) * 640;
    const y = 380 + hash(i + 1150) * 190 + Math.sin(state.time * 1.3 + i * 2) * 3;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 44);
    glow.addColorStop(0, 'rgba(255,214,130,0.8)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 44, y - 44, 88, 88);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 9, y + 4, 18, 4);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,90,40,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x, y - 3, 8, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Reeds framing the shallows.
  const reedCount = Math.floor(26 * spot(state).reedDensity);
  ctx.lineWidth = 3;
  for (let i = 0; i < reedCount; i++) {
    const side = i % 2 === 0 ? 0 : 1;
    const x = side ? W - hash(i + 1200) * 150 : 330 + hash(i + 1200) * 90;
    const baseY = 600 + hash(i + 1250) * 110;
    const hgt = 90 + hash(i + 1300) * 90;
    const sway = Math.sin(state.time * 1.4 + i * 1.3) * (weather(state).id === 'breeze' ? 9 : 4);
    ctx.strokeStyle = 'rgba(52,110,66,0.9)';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
    ctx.stroke();
    if (hash(i + 1350) > 0.55) {
      ctx.fillStyle = '#7a4a26';
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- dock, boat, angler, rod ----
export function anglerBase(state) {
  return state.spotIndex === 0 ? { x: 228, y: 452 } : { x: 238, y: 492 };
}

export function rodTip(state) {
  const base = anglerBase(state);
  const hand = { x: base.x + 34, y: base.y - 88 };
  let angle = -0.72 + state.rodLean * 0.34;
  let length = 196;
  if (state.phase === 'charging') angle = -0.72 - state.charge * 0.55;
  if (state.phase === 'casting') angle = -0.35;
  if (state.phase === 'fight' || state.phase === 'bite') {
    angle = -0.95 + state.rodLean * 0.3 + tensionFraction(state) * 0.42;
    length = 196 - tensionFraction(state) * 26;
  }
  return {
    hand,
    tip: { x: hand.x + Math.cos(angle) * length, y: hand.y + Math.sin(angle) * length },
    angle,
  };
}

function drawDockAndAngler(ctx, state) {
  const base = anglerBase(state);
  if (state.spotIndex === 0) {
    // Wooden dock on posts, a lantern and a creel basket beside the angler.
    ctx.fillStyle = 'rgba(20,40,50,0.35)';
    ctx.beginPath(); ctx.ellipse(170, 540, 210, 26, 0, 0, Math.PI * 2); ctx.fill();
    for (const px of [36, 150, 262]) {
      ctx.fillStyle = '#5d4028';
      ctx.fillRect(px, 452, 15, 96);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(px, 452, 4, 96);
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 38 - 6;
      ctx.fillStyle = i % 2 ? '#8a6238' : '#7c5730';
      ctx.fillRect(x, 440, 35, 15);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, 451, 35, 4);
    }
    // Willow leaning over the dock.
    ctx.strokeStyle = '#4a3a26';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(26, 446);
    ctx.quadraticCurveTo(40, 330, 96, 262);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const x = 30 + hash(i + 1400) * 190;
      const top = 210 + hash(i + 1450) * 70;
      const len = 90 + hash(i + 1500) * 110;
      const sway = Math.sin(state.time * 1.1 + i) * 6;
      ctx.strokeStyle = `rgba(84,140,84,${0.5 + hash(i) * 0.4})`;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x + sway, top + len * 0.6, x + sway * 1.6, top + len);
      ctx.stroke();
    }
    for (const [cx, cy, rx, ry, color] of [
      [58, 252, 78, 40, 'rgba(52,104,62,0.92)'],
      [140, 238, 92, 44, 'rgba(70,130,76,0.92)'],
      [104, 208, 96, 42, 'rgba(88,152,86,0.9)'],
      [168, 214, 62, 32, 'rgba(110,172,98,0.85)'],
      [52, 222, 56, 30, 'rgba(96,160,92,0.88)'],
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.08, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // The boat: hull, lantern at the bow, gentle bobbing.
    const bob = Math.sin(state.time * 1.5) * 3;
    ctx.fillStyle = 'rgba(20,40,50,0.35)';
    ctx.beginPath(); ctx.ellipse(238, 548 + bob, 190, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4a2c';
    ctx.beginPath();
    ctx.moveTo(84, 492 + bob);
    ctx.quadraticCurveTo(110, 544 + bob, 210, 550 + bob);
    ctx.quadraticCurveTo(330, 546 + bob, 392, 486 + bob);
    ctx.lineTo(368, 478 + bob);
    ctx.quadraticCurveTo(240, 506 + bob, 108, 480 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(96, 478 + bob, 282, 9);
    if (state.gear.boat >= 2) {
      const lx = 378;
      const ly = 448 + bob;
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 52);
      glow.addColorStop(0, 'rgba(255,220,150,0.85)');
      glow.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 52, ly - 52, 104, 104);
      ctx.strokeStyle = '#4a3a26';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(372, 484 + bob); ctx.lineTo(lx, ly + 12); ctx.stroke();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.ellipse(lx, ly, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The angler: hat, coat, scarf, boots — a small warm figure.
  const bob = state.spotIndex === 0 ? 0 : Math.sin(state.time * 1.5) * 3;
  const x = base.x;
  const feetY = base.y + bob;
  const breathe = Math.sin(state.time * 1.8) * 1.4;
  ctx.fillStyle = '#33455c'; // legs
  ctx.fillRect(x - 13, feetY - 52, 11, 52);
  ctx.fillRect(x + 4, feetY - 52, 11, 52);
  ctx.fillStyle = '#22252c'; // boots
  ctx.fillRect(x - 15, feetY - 8, 16, 8);
  ctx.fillRect(x + 3, feetY - 8, 17, 8);
  ctx.fillStyle = '#c65f3d'; // coat
  ctx.beginPath();
  ctx.moveTo(x - 20, feetY - 46);
  ctx.quadraticCurveTo(x - 24, feetY - 104 + breathe, x - 6, feetY - 112 + breathe);
  ctx.lineTo(x + 16, feetY - 110 + breathe);
  ctx.quadraticCurveTo(x + 26, feetY - 80, x + 20, feetY - 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a34a2e';
  ctx.fillRect(x - 20, feetY - 56, 41, 7); // belt
  ctx.fillStyle = '#f2c094'; // head
  ctx.beginPath(); ctx.arc(x + 4, feetY - 126 + breathe, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b84b'; // straw hat
  ctx.beginPath(); ctx.ellipse(x + 4, feetY - 136 + breathe, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 3, feetY - 143 + breathe, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fb069'; // scarf
  ctx.fillRect(x - 8, feetY - 114 + breathe, 26, 9);
  ctx.beginPath();
  ctx.moveTo(x - 8, feetY - 106 + breathe);
  ctx.quadraticCurveTo(x - 22, feetY - 84, x - 14 + Math.sin(state.time * 2.2) * 3, feetY - 66);
  ctx.lineTo(x - 2, feetY - 104 + breathe);
  ctx.closePath(); ctx.fill();

  // Arms to the rod grip, then the rod itself, bending under tension.
  const { hand, tip } = rodTip(state);
  const grip = { x: hand.x - 26, y: hand.y + 14 };
  ctx.strokeStyle = '#c65f3d';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, feetY - 100 + breathe);
  ctx.quadraticCurveTo(x + 34, feetY - 92, grip.x, grip.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 14, feetY - 96 + breathe);
  ctx.quadraticCurveTo(x + 40, feetY - 88, hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = '#5d4028';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(grip.x - 12, grip.y + 6); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  const bend = state.phase === 'fight' ? tensionFraction(state) * 34 : state.phase === 'charging' ? state.charge * 16 : 4;
  const mid = {
    x: (hand.x + tip.x) / 2,
    y: (hand.y + tip.y) / 2 + bend,
  };
  ctx.strokeStyle = '#7c5730';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#a67c4a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mid.x, mid.y);
  ctx.quadraticCurveTo((mid.x + tip.x) / 2, (mid.y + tip.y) / 2 + bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#3c4654';
  ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4dc';
  ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 12, 4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

// ---- line, bobber, fish ----
function drawLine(ctx, tip, end, sag, shiver = 0) {
  ctx.strokeStyle = 'rgba(245,250,250,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const mx = (tip.x + end.x) / 2 + (shiver ? Math.sin(performance.now() / 28) * shiver : 0);
  const my = (tip.y + end.y) / 2 + sag;
  ctx.quadraticCurveTo(mx, my, end.x, end.y);
  ctx.stroke();
}

function drawRipples(ctx, x, y, t, strength = 1) {
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.55 + i / 3) % 1);
    ctx.strokeStyle = `rgba(235,250,250,${(1 - k) * 0.5 * strength})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + k * 52, 3 + k * 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBobber(ctx, x, y, dip) {
  const yy = y + dip * 13;
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath(); ctx.ellipse(x, yy, 8, 6.5, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e2543e';
  ctx.beginPath(); ctx.ellipse(x, yy, 8, 6.5, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a2f22';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, yy - 6); ctx.lineTo(x, yy - 17); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, yy - 19, 3.6, 0, Math.PI * 2); ctx.fill();
}

function fishSizePx(fish) {
  return 62 + Math.cbrt(fish.weightKg) * 44;
}

function drawCastAndFish(ctx, state, tip) {
  const cast = state.cast;
  // Aim rings while deciding where to cast.
  if (state.phase === 'ready' || state.phase === 'charging') {
    for (const [d, label] of [[0.22, 'NEAR'], [0.56, 'MID'], [0.9, 'FAR']]) {
      const p = castTarget(d, state.aim);
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.setLineDash([7, 7]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 86, 21, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, p.x, p.y + 36);
    }
    const aimP = castTarget(state.phase === 'charging' ? state.charge * 0.9 : 0.56, state.aim);
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(aimP.x, aimP.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(aimP.x - 20, aimP.y); ctx.lineTo(aimP.x - 7, aimP.y);
    ctx.moveTo(aimP.x + 7, aimP.y); ctx.lineTo(aimP.x + 20, aimP.y);
    ctx.stroke();
  }
  if (!cast) return;

  if (cast.kind === 'flying') {
    drawLine(ctx, tip, cast.bobber, 26);
    drawBobber(ctx, cast.bobber.x, cast.bobber.y, 0);
    return;
  }
  if (cast.kind === 'waiting' || cast.kind === 'bite') {
    const b = cast.bobber;
    const bobY = b.y + Math.sin(state.time * 2.4) * 2.2;
    // A shadow circling in under the bobber as the bite approaches.
    if (cast.kind === 'waiting' && cast.shadow > 0.25) {
      const a = state.time * 0.9;
      const r = 120 - cast.shadow * 78;
      const sx = b.x + Math.cos(a) * r;
      const sy = b.y + 34 + Math.sin(a) * 17;
      const shadowSpecies = speciesById('willowcarp');
      drawFish(ctx, shadowSpecies, sx, sy, 96, Math.cos(a) > 0 ? -1 : 1, {
        alpha: 0.28 + cast.shadow * 0.3, silhouette: true, wiggle: state.time * 6,
      });
    }
    drawRipples(ctx, b.x, bobY + 4, cast.ripple, cast.kind === 'bite' ? 1.7 : 1);
    drawLine(ctx, tip, { x: b.x, y: bobY - 16 + cast.dip * 13 }, 42);
    drawBobber(ctx, b.x, bobY, cast.dip);
    if (cast.kind === 'bite') {
      const pulse = 1 + Math.sin(state.time * 18) * 0.12;
      ctx.save();
      ctx.translate(b.x + 34, bobY - 74);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e2543e';
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
    return;
  }
  if (cast.kind === 'fight' || cast.kind === 'landed') {
    const species = cast.species;
    const size = fishSizePx(cast.fish);
    if (cast.kind === 'landed') {
      // The fish arcs out of the water beside the dock, dripping.
      const k = Math.min(1, (3.4 - cast.landedTimer) / 0.9);
      const p = leapPoint(cast.fishPos.x, cast.fishPos.y, 372, 408, k, 120);
      const hang = cast.landedTimer < 2.5;
      const fx = hang ? 372 : p.x;
      const fy = hang ? 408 + Math.sin(state.time * 3) * 4 : p.y;
      drawLine(ctx, tip, { x: fx + size * 0.42, y: fy - 6 }, 8);
      drawFish(ctx, species, fx, fy, size, 1, {
        wiggle: state.time * 11, tilt: hang ? 0.5 : p.tilt * 0.6,
      });
      drawRipples(ctx, cast.fishPos.x, cast.fishPos.y, cast.ripple, 1.2);
      return;
    }
    const leaping = cast.leapT < 1;
    if (leaping) {
      const p = leapPoint(
        cast.fishPos.x - cast.fishDir * 90, cast.fishPos.y - 16,
        cast.fishPos.x + cast.fishDir * 90, cast.fishPos.y - 16,
        cast.leapT, 118,
      );
      drawLine(ctx, tip, { x: p.x + cast.fishDir * size * 0.44, y: p.y - 4 }, 4, cast.surge === 'telegraph' ? 3 : 0);
      drawFish(ctx, species, p.x, p.y, size, cast.fishDir, {
        wiggle: state.time * 13, tilt: p.tilt * 0.75,
      });
      drawRipples(ctx, cast.fishPos.x - cast.fishDir * 90, cast.fishPos.y - 8, cast.ripple, 1.5);
      // Foam and droplets where it burst out.
      ctx.fillStyle = 'rgba(242,252,252,0.75)';
      for (let i = 0; i < 16; i++) {
        const ox = (hash(i + 2100) - 0.5) * size * 1.5;
        const oy = -hash(i + 2200) * 46 * Math.sin(cast.leapT * Math.PI);
        ctx.beginPath();
        ctx.arc(cast.fishPos.x - cast.fishDir * 90 + ox, cast.fishPos.y - 14 + oy, 2 + hash(i) * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const fx = cast.fishPos.x;
      const fy = cast.fishPos.y;
      // Wake and foam where the fish pulls.
      drawRipples(ctx, fx, fy - 22, cast.ripple, cast.surge === 'run' ? 1.8 : 1.1);
      ctx.fillStyle = 'rgba(240,252,252,0.5)';
      for (let i = 0; i < 7; i++) {
        const ox = (hash(i + Math.floor(state.time * 3)) - 0.5) * size * 1.15;
        ctx.beginPath();
        ctx.ellipse(fx + ox, fy - 24 + hash(i + 9) * 9, 7 + hash(i) * 9, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFish(ctx, species, fx, fy, size, cast.fishDir, {
        wiggle: state.time * (cast.surge === 'run' ? 14 : 8),
        alpha: 0.94, tilt: cast.surge === 'run' ? -0.14 : 0.04,
      });
      drawLine(ctx, tip, { x: fx + cast.fishDir * size * 0.46, y: fy - 8 }, 12, cast.surge === 'telegraph' ? 3.5 : 0);
    }
  }
}

function drawWeather(ctx, state) {
  if (weather(state).id === 'rain') {
    ctx.strokeStyle = 'rgba(210,235,250,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 130; i++) {
      const x = (hash(i + 1600) * W + state.time * 130) % W;
      const y = (hash(i + 1700) * H + state.time * 560) % H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
      ctx.stroke();
    }
    // Rain rings on the water.
    for (let i = 0; i < 26; i++) {
      const x = hash(i + 1800) * W;
      const y = HORIZON + 30 + hash(i + 1850) * (H - HORIZON - 60);
      const k = (state.time * 1.4 + hash(i + 1900)) % 1;
      ctx.strokeStyle = `rgba(230,248,250,${(1 - k) * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + k * 13, 1.4 + k * 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// The whole scene, back to front. HUD and panels live in hud.js.
export function drawScene(ctx, state, particles) {
  const pal = paletteAt(state.hour);
  drawSky(ctx, state, pal);
  drawHills(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawCastAndFish(ctx, state, rodTip(state).tip);
  const tip = drawDockAndAngler(ctx, state);
  // Redraw the line over the angler so it reads from the rod tip.
  const cast = state.cast;
  if (cast && cast.kind === 'waiting') {
    drawLine(ctx, tip, { x: cast.bobber.x, y: cast.bobber.y - 16 + cast.dip * 13 }, 42);
  }
  drawParticles(ctx, particles);
  drawWeather(ctx, state);
  // Soft vignette to seat the scene.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,20,30,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
