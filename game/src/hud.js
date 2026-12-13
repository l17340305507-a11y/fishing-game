// Interface over the water: the top bar (day, clock, coins, catch count,
// day's worth), spot tabs, charge and tension bars, the catch card, and
// the log / shop / help / day-end panels. Buttons register their rects in
// `buttons` each frame so input.js can hit-test clicks.

import { GEAR, RARITY_COLORS, RARITY_NAMES, SPECIES, SPOTS, VIEW, speciesById } from './config.js';
import { drawFish } from './fish-art.js';
import { tensionFraction } from './fishing.js';
import { canVisit, catchCount, clockLabel, dayGrade, spot, weather } from './state.js';

export const buttons = [];
const FONT = 'system-ui, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, r = 18) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(10,34,46,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,160,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#f4f1e4', weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(ctx, id, x, y, w, h, label, opts = {}) {
  const { active = false, disabled = false, size = 17 } = opts;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fillStyle = disabled ? 'rgba(90,105,110,0.55)' : active ? '#e8a33d' : 'rgba(23,64,84,0.92)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd98a' : 'rgba(255,220,160,0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#b9c4c6' : active ? '#2c1c08' : '#f4f1e4', 800, 'center');
  if (!disabled) buttons.push({ id, x, y, w, h });
}

function coinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b97a1e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 1, r * 1.15, '#8a5a10', 900, 'center');
}

function drawTopBar(ctx, state) {
  panel(ctx, 14, 12, VIEW.width - 28, 62, 16);
  text(ctx, 'LANTERNMERE', 36, 36, 25, '#ffd98a', 900);
  text(ctx, `Day ${state.day}`, 36, 60, 15, '#bcd6da', 700);
  // Clock with a little sun-arc showing the day's progress.
  const cx = 322;
  text(ctx, clockLabel(state.hour), cx, 31, 26, '#ffffff', 900, 'center');
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, 68, 30, Math.PI, Math.PI * 2); ctx.stroke();
  const k = (state.hour - 6) / 14;
  const a = Math.PI + k * Math.PI;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 30, 68 + Math.sin(a) * 30, 5.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, weather(state).name, cx + 52, 44, 16, '#bcd6da', 700);

  coinIcon(ctx, 520, 43, 13);
  text(ctx, `${state.coins}`, 541, 44, 25, '#ffe9a8', 900);
  // The counted catch and what the day is worth — always on screen.
  text(ctx, `Catch  ${catchCount(state)}`, 648, 44, 23, '#ffffff', 900);
  text(ctx, `Day's worth  ${state.dayValue}c`, 786, 44, 23, '#9fe0b0', 900);

  button(ctx, 'panel:log', 1064, 24, 62, 40, 'Log', { active: state.panel === 'log' });
  button(ctx, 'panel:shop', 1134, 24, 66, 40, 'Shop', { active: state.panel === 'shop' });
  button(ctx, 'mute', 1208, 24, 46, 40, state.muted ? '✕♪' : '♪', { size: 19 });
}

function drawSpotTabs(ctx, state) {
  let x = 14;
  SPOTS.forEach((s, i) => {
    const unlocked = canVisit(state, i);
    const w = 196;
    button(ctx, `spot:${i}`, x, 84, w, 42,
      unlocked ? `${i + 1} · ${s.name}` : `🔒 ${s.name}`,
      { active: state.spotIndex === i, disabled: !unlocked, size: 16 });
    x += w + 10;
  });
  ctx.font = `600 16px ${FONT}`;
  const blurbW = ctx.measureText(spot(state).blurb).width + 28;
  ctx.beginPath(); ctx.roundRect(14, 132, blurbW, 30, 15);
  ctx.fillStyle = 'rgba(10,34,46,0.72)';
  ctx.fill();
  text(ctx, spot(state).blurb, 28, 148, 16, '#f0f8f8', 600);
}

const HINTS = {
  ready: 'Hold SPACE or mouse to charge a cast · A/D or mouse aims · L log · B shop · H help',
  charging: 'Release to cast — farther rings hold rarer fish',
  casting: '…',
  waiting: 'Wait for the plunge. Nibbles are lies. (Press early and it spooks)',
  bite: 'NOW! Press SPACE or click to set the hook!',
  fight: 'HOLD to reel · release when it runs · A/D steer with the fish · watch the tension!',
  caught: 'A fine one for the creel.',
};

function drawBottomHint(ctx, state) {
  if (state.panel) return;
  const hint = HINTS[state.phase] || '';
  ctx.font = `700 18px ${FONT}`;
  const w = ctx.measureText(hint).width + 44;
  panel(ctx, (VIEW.width - w) / 2, VIEW.height - 52, w, 40, 20);
  text(ctx, hint, VIEW.width / 2, VIEW.height - 31, 18, '#f4f1e4', 700, 'center');
}

function drawChargeBar(ctx, state) {
  if (state.phase !== 'charging') return;
  const x = 440;
  const y = 596;
  const w = 400;
  panel(ctx, x - 16, y - 34, w + 32, 76, 14);
  text(ctx, 'CAST POWER', x + w / 2, y - 14, 16, '#ffd98a', 900, 'center');
  ctx.beginPath(); ctx.roundRect(x, y, w, 20, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fb069');
  grad.addColorStop(0.6, '#f2c14e');
  grad.addColorStop(1, '#e2543e');
  ctx.beginPath(); ctx.roundRect(x, y, w * state.charge, 20, 10);
  ctx.fillStyle = grad; ctx.fill();
  for (const [k, label] of [[0.22, 'NEAR'], [0.56, 'MID'], [0.9, 'FAR']]) {
    text(ctx, label, x + w * k, y + 34, 13, '#bcd6da', 800, 'center');
  }
}

function drawFightHud(ctx, state) {
  const cast = state.cast;
  if (!cast || cast.kind !== 'fight') return;
  const x = 390;
  const y = 560;
  const w = 500;
  panel(ctx, x - 20, y - 58, w + 40, 148, 16);
  const species = cast.species;
  text(ctx, `${species.name} on the line!`, x + w / 2, y - 34, 24, RARITY_COLORS[species.rarity], 900, 'center');
  // Tension bar: green sweet spot, amber warning, red snap zone.
  const frac = tensionFraction(state);
  ctx.beginPath(); ctx.roundRect(x, y - 12, w, 24, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const zones = [[0, 0.55, '#7fb069'], [0.55, 0.82, '#f2c14e'], [0.82, 1, '#e2543e']];
  for (const [a, b, color] of zones) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y - 12, w, 24, 12); ctx.clip();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x + w * a, y - 12, w * (b - a), 24);
    ctx.restore();
  }
  ctx.beginPath(); ctx.roundRect(x, y - 12, w * Math.min(1, frac), 24, 12);
  ctx.fillStyle = frac > 0.82 ? '#e2543e' : frac > 0.55 ? '#f2c14e' : '#9fe0b0';
  ctx.fill();
  text(ctx, 'LINE TENSION', x, y + 30, 14, '#bcd6da', 800);
  text(ctx, frac > 0.82 ? 'IT WILL SNAP — EASE OFF!' : frac > 0.55 ? 'Careful…' : 'Sweet spot', x + w, y + 30, 16, frac > 0.82 ? '#ff9a8a' : '#f4f1e4', 900, 'right');
  // Distance and fish stamina.
  text(ctx, `${cast.meters.toFixed(1)} m out`, x, y + 58, 19, '#ffffff', 900);
  const stamK = cast.stamina / cast.staminaMax;
  ctx.beginPath(); ctx.roundRect(x + 150, y + 49, 220, 15, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 150, y + 49, 220 * stamK, 15, 8);
  ctx.fillStyle = '#7fc7ff'; ctx.fill();
  text(ctx, stamK < 0.25 ? 'Nearly spent!' : 'Fish stamina', x + w, y + 58, 16, '#bcd6da', 800, 'right');
  // Surge warning and steering cue.
  if (cast.surge === 'telegraph') {
    text(ctx, '⚠ It is about to RUN — let go!', VIEW.width / 2, 176, 30, '#ffd166', 900, 'center');
  } else if (cast.surge === 'run') {
    text(ctx, 'IT RUNS! Ease off and steer ' + (cast.fishDir < 0 ? '◀◀' : '▶▶'), VIEW.width / 2, 176, 30, '#ff9a8a', 900, 'center');
  } else {
    text(ctx, cast.fishDir < 0 ? '◀ steer left with it' : 'steer right with it ▶', VIEW.width / 2, 176, 21, 'rgba(240,248,248,0.95)', 800, 'center');
  }
}

function drawMessage(ctx, state) {
  if (!state.message || state.messageTimer <= 0 || state.panel || state.phase === 'caught') return;
  ctx.font = `800 23px ${FONT}`;
  const w = Math.min(900, ctx.measureText(state.message).width + 56);
  const alpha = Math.min(1, state.messageTimer);
  ctx.globalAlpha = alpha;
  panel(ctx, (VIEW.width - w) / 2, 196, w, 50, 25);
  text(ctx, state.message, VIEW.width / 2, 222, 23, '#fff6dd', 800, 'center');
  ctx.globalAlpha = 1;
}

function drawCaughtCard(ctx, state) {
  const cast = state.cast;
  if (!cast || cast.kind !== 'landed') return;
  const fish = cast.fish;
  const species = cast.species;
  const entry = state.creel[state.creel.length - 1];
  const x = 742;
  const y = 150;
  const w = 472;
  const h = 252;
  panel(ctx, x, y, w, h, 20);
  text(ctx, entry && entry.isNew ? '★ NEW SPECIES! ★' : 'CAUGHT!', x + w / 2, y + 34, 26, '#ffd166', 900, 'center');
  drawFish(ctx, species, x + w / 2, y + 108, 196, 1, { wiggle: state.time * 7 });
  text(ctx, species.name, x + w / 2, y + 182, 32, RARITY_COLORS[species.rarity], 900, 'center');
  text(ctx,
    `${'★'.repeat(species.rarity)} ${RARITY_NAMES[species.rarity]} · ${fish.weightKg.toFixed(2)} kg · ${fish.lengthCm} cm`,
    x + w / 2, y + 212, 19, '#f4f1e4', 700, 'center');
  coinIcon(ctx, x + w / 2 - 138, y + 238, 11);
  text(ctx, `+${fish.value} coins · Catch #${catchCount(state)} today`, x + w / 2 + 8, y + 239, 20, '#ffe9a8', 900, 'center');
}

function drawLogPanel(ctx, state) {
  panel(ctx, 90, 96, 1100, 528, 22);
  text(ctx, `Fishing Log — Day ${state.day}`, 130, 140, 34, '#ffd98a', 900);
  text(ctx, `Day's worth: ${state.dayValue}c`, 1150, 140, 30, '#9fe0b0', 900, 'right');
  text(ctx, `${catchCount(state)} fish in the creel · ${state.coins} coins in the purse`, 130, 176, 19, '#bcd6da', 700);

  // Today's catches, newest first.
  const rows = [...state.creel].reverse().slice(0, 7);
  if (rows.length === 0) {
    text(ctx, 'Nothing yet — the mere is patient, and so must you be.', 130, 250, 21, '#f4f1e4', 600);
  }
  rows.forEach((entry, i) => {
    const y = 222 + i * 52;
    const species = speciesById(entry.speciesId);
    ctx.beginPath(); ctx.roundRect(122, y - 23, 560, 46, 12);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)';
    ctx.fill();
    drawFish(ctx, species, 176, y, 66, 1, { wiggle: state.time * 4 + i });
    text(ctx, entry.name, 228, y - 9, 21, RARITY_COLORS[entry.rarity], 900);
    text(ctx, `${entry.weightKg.toFixed(2)} kg · ${entry.lengthCm} cm · ${clockLabel(entry.hour)}`, 228, y + 13, 15, '#bcd6da', 600);
    text(ctx, `${entry.value}c`, 662, y, 22, '#ffe9a8', 900, 'right');
  });

  // Species collection: silhouettes until first caught.
  text(ctx, 'Species of the Mere', 730, 214, 22, '#ffd98a', 900);
  SPECIES.forEach((species, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 730 + col * 150;
    const y = 268 + row * 84;
    const known = state.lifetime[species.id] > 0;
    ctx.beginPath(); ctx.roundRect(x - 8, y - 34, 142, 76, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    drawFish(ctx, species, x + 62, y - 8, 88, 1, {
      wiggle: state.time * 4 + i, silhouette: !known, alpha: known ? 1 : 0.75,
    });
    text(ctx, known ? species.name : '???', x + 62, y + 28, 14, known ? RARITY_COLORS[species.rarity] : '#8aa4a8', 800, 'center');
    if (known) text(ctx, `×${state.lifetime[species.id]}`, x + 126, y - 24, 14, '#bcd6da', 800, 'right');
  });
  button(ctx, 'panel:close', 560, 646 - 84, 160, 44, 'Back to the water', { size: 16 });
}

function drawShopPanel(ctx, state) {
  panel(ctx, 90, 96, 1100, 528, 22);
  text(ctx, 'The Tackle Shop', 130, 140, 34, '#ffd98a', 900);
  coinIcon(ctx, 1010, 140, 14);
  text(ctx, `${state.coins} coins`, 1034, 141, 28, '#ffe9a8', 900);
  text(ctx, `Today's catch is worth ${state.dayValue}c so far — spend it on gear that changes the cast.`, 130, 178, 18, '#bcd6da', 600);

  GEAR.forEach((track, i) => {
    const y = 222 + i * 92;
    const tier = state.gear[track.id];
    const current = track.tiers[tier];
    const next = track.tiers[tier + 1];
    ctx.beginPath(); ctx.roundRect(122, y - 38, 1036, 82, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    text(ctx, track.name.toUpperCase(), 148, y - 14, 15, '#8aa4a8', 900);
    text(ctx, current.name, 148, y + 14, 25, '#ffffff', 900);
    // Tier pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? '#f2c14e' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(452 + p * 26, y + 2, 9, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      text(ctx, `Next: ${next.name} — ${next.note}`, 560, y - 10, 18, '#f4f1e4', 700);
      button(ctx, `buy:${track.id}`, 560, y + 8, 210, 38, `Buy · ${next.price}c`,
        { disabled: state.coins < next.price, size: 18 });
    } else {
      text(ctx, 'The finest there is. ' + current.note, 560, y + 2, 18, '#9fe0b0', 700);
    }
  });
  button(ctx, 'panel:close', 560, 562, 160, 44, 'Back to the water', { size: 16 });
}

function drawHelpPanel(ctx, state) {
  panel(ctx, 240, 110, 800, 500, 22);
  text(ctx, 'How to fish Lanternmere', 640, 156, 32, '#ffd98a', 900, 'center');
  const lines = [
    ['CAST', 'Aim with mouse or A/D. Hold SPACE / mouse to charge, release to cast.'],
    ['RINGS', 'Near, mid and far rings hold different fish. Better rods reach farther.'],
    ['BITE', 'Nibbles tease; the plunge ( ! ) is real. Press fast to set the hook.'],
    ['FIGHT', 'HOLD to reel. When it telegraphs a run, LET GO or the line snaps.'],
    ['STEER', 'A/D leans the rod. Lean with the fish to bleed off tension.'],
    ['DAY', '06:00–20:00. Rain wakes fish; dusk and dawn feed the rare ones.'],
    ['GEAR', 'Sell nothing — every catch pays coins at once. B shop, L log.'],
    ['KEYS', '1/2/3 spots · P pause · M mute · H help · Enter closes panels'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 208 + i * 44;
    text(ctx, head, 300, y, 18, '#ffd166', 900);
    text(ctx, body, 392, y, 18, '#f4f1e4', 600);
  });
  button(ctx, 'panel:close', 560, 540, 160, 44, 'Back to the water', { size: 16 });
}

function drawDayEndPanel(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,34,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 330, 108, 620, 504, 24);
  const { grade, title } = dayGrade(state);
  text(ctx, `Day ${state.day} — the lanterns come on`, 640, 158, 30, '#ffd98a', 900, 'center');
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath(); ctx.arc(640, 248, 52, 0, Math.PI * 2); ctx.fill();
  text(ctx, grade, 640, 252, 62, '#2c1c08', 900, 'center');
  text(ctx, title, 640, 326, 26, '#ffffff', 900, 'center');
  const best = state.bestToday;
  const rows = [
    ['Fish caught', `${catchCount(state)}`],
    ["Day's worth", `${state.dayValue}c`],
    ['Best fish', best ? `${best.name} · ${best.weightKg.toFixed(2)} kg · ${best.value}c` : '—'],
    ['Coins in purse', `${state.coins}c`],
    ['Species known', `${Object.keys(state.lifetime).length} / ${SPECIES.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 372 + i * 36;
    text(ctx, label, 420, y, 19, '#bcd6da', 700);
    text(ctx, value, 860, y, 20, '#f4f1e4', 900, 'right');
  });
  if (best) drawFish(ctx, speciesById(best.speciesId), 452, 560, 128, 1, { wiggle: state.time * 5 });
  button(ctx, 'nextday', 580, 536, 250, 50, `Sleep → Day ${state.day + 1}`, { size: 19, active: true });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,24,38,0.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'LANTERNMERE', 640, 218, 84, '#fff6dd', 900, 'center');
  text(ctx, 'a day on the water', 640, 278, 30, '#ffd98a', 700, 'center');
  text(ctx, 'Cast far. Read the bobber. Mind the tension. Fill the creel before dark.', 640, 340, 22, '#f4f1e4', 600, 'center');
  const pulse = 0.75 + Math.sin(state.time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Hold SPACE or mouse to make your first cast', 640, 416, 26, '#ffffff', 900, 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Keyboard + mouse · H for help · sound on for the splash', 640, 462, 17, '#bcd6da', 600, 'center');
}

export function drawHud(ctx, state) {
  buttons.length = 0;
  drawTopBar(ctx, state);
  if (!state.panel) drawSpotTabs(ctx, state);
  drawChargeBar(ctx, state);
  drawFightHud(ctx, state);
  drawCaughtCard(ctx, state);
  drawMessage(ctx, state);
  drawBottomHint(ctx, state);
  if (state.panel === 'log') drawLogPanel(ctx, state);
  if (state.panel === 'shop') drawShopPanel(ctx, state);
  if (state.panel === 'help') drawHelpPanel(ctx, state);
  if (state.panel === 'dayend') drawDayEndPanel(ctx, state);
  if (state.showTitle && !state.panel) drawTitle(ctx, state);
  if (state.paused && !state.panel) {
    ctx.fillStyle = 'rgba(8,24,38,0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', 640, 340, 56, '#fff6dd', 900, 'center');
    text(ctx, 'P or Esc to return to the water', 640, 392, 20, '#bcd6da', 700, 'center');
  }
}
