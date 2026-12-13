// Lanternmere — a day on the water. This file is the glue: canvas sizing,
// the frame loop, and translating input intentions into the rules in
// fishing.js / state.js, with sound and splashes for every event.

import { playEvent, setMuted, wakeAudio } from './audio.js';
import { VIEW } from './config.js';
import { beginCharge, pressHook, releaseCast, updateFishing } from './fishing.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { burst, drawScene, makeParticles, updateParticles } from './scenery.js';
import { applyShotScene } from './shots.js';
import {
  advanceClock, buyGear, canVisit, createState, recordCatch, say, startNextDay,
} from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const state = createState(seed);
state.showTitle = true;
let particles = makeParticles();
let reelClickTimer = 0;

const shotName = params.get('shot');
const frozen = shotName ? applyShotScene(state, shotName) : false;

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW.height * scale * devicePixelRatio);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.style.left = `${(innerWidth - VIEW.width * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - VIEW.height * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

function announce(text) {
  statusEl.textContent = text;
}

function splashAt(x, y, count = 26, color = '#e8f6f6') {
  burst(particles, x, y, count, color);
}

// Events from the rules become sound, splashes, and the catch record.
function handleEvents(events) {
  for (const event of events) {
    const cast = state.cast;
    if (event === 'splash' && cast) splashAt(cast.to.x, cast.to.y, 30);
    if (event === 'bite' && cast) splashAt(cast.bobber.x, cast.bobber.y, 34);
    if (event === 'leap' && cast) splashAt(cast.fishPos.x, cast.fishPos.y - 14, 36);
    if (event === 'landed' && cast && !cast.recorded) {
      cast.recorded = true;
      const entry = recordCatch(state, cast.fish);
      splashAt(cast.fishPos.x, cast.fishPos.y - 10, 44, '#fff3c4');
      say(state, `${entry.name} — ${entry.weightKg.toFixed(2)} kg, worth ${entry.value} coins!`, 3.6);
      announce(`Caught ${entry.name}, ${entry.weightKg.toFixed(2)} kilograms, worth ${entry.value} coins.`);
      playEvent('landed', entry.rarity);
      setTimeout(() => playEvent('coin'), 420);
      continue;
    }
    if (event === 'hooked') announce('Fish hooked. Hold to reel, release when it runs.');
    playEvent(event);
  }
}

function press() {
  if (state.panel || state.paused) return;
  state.showTitle = false;
  if (state.phase === 'ready') beginCharge(state);
  else if (state.phase === 'waiting' || state.phase === 'bite') {
    const event = pressHook(state);
    if (event) handleEvents([event]);
  }
  // During a fight, `held` alone drives the reel.
}

function release() {
  if (state.phase === 'charging') {
    const event = releaseCast(state);
    if (event) handleEvents([event]);
  }
}

function button(id) {
  state.showTitle = false;
  if (id === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
    say(state, state.muted ? 'Sound off — just the water in your head.' : 'Sound on.', 1.8);
    return;
  }
  if (id === 'pause') {
    if (!state.panel) state.paused = !state.paused;
    return;
  }
  if (id === 'enter') {
    if (state.panel === 'dayend') { startNextDay(state); playEvent('click'); }
    else if (state.panel) state.panel = null;
    return;
  }
  if (id === 'nextday') { startNextDay(state); playEvent('click'); return; }
  if (id.startsWith('panel:')) {
    const name = id.slice(6);
    if (name === 'close') state.panel = null;
    else state.panel = state.panel === name ? null : name;
    playEvent('click');
    return;
  }
  if (id.startsWith('spot:')) {
    const index = Number(id.slice(5));
    if (state.phase !== 'ready') { say(state, 'Finish this cast before moving spots.', 2); return; }
    if (!canVisit(state, index)) { say(state, 'You need a better boat for that water. (B — shop)', 2.6); playEvent('denied'); return; }
    state.spotIndex = index;
    playEvent('click');
    return;
  }
  if (id.startsWith('buy:')) {
    const result = buyGear(state, id.slice(4));
    say(state, result.reason, 2.6);
    playEvent(result.ok ? 'buy' : 'denied');
  }
}

const input = createInput(canvas, { press, release, button, wake: wakeAudio });

function update(dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  particles = updateParticles(particles, dt);
  if (state.paused || frozen) return;

  // Aim follows the mouse across the water; A/D nudges it too.
  if (input.mouseSeen && (state.phase === 'ready' || state.phase === 'charging')) {
    state.aim = Math.max(0.04, Math.min(0.96, (input.mouseX - 400) / 760));
  }
  if (input.left) state.aim = Math.max(0.04, state.aim - dt * 0.55);
  if (input.right) state.aim = Math.min(0.96, state.aim + dt * 0.55);

  // Rod lean steers the fight; it eases back to centre when let go.
  const leanTarget = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  state.rodLean += (leanTarget - state.rodLean) * Math.min(1, dt * 7);

  if (!state.panel) {
    if (advanceClock(state, dt) === 'dayend') {
      state.panel = 'dayend';
      state.cast = null;
      state.phase = 'ready';
      playEvent('landed', 3);
      announce('Day over. The settlement panel shows what the day was worth.');
    }
    handleEvents(updateFishing(state, dt, input.held));
    if (state.phase === 'fight' && input.held) {
      reelClickTimer -= dt;
      if (reelClickTimer <= 0) {
        reelClickTimer = 0.11;
        playEvent('reel');
      }
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  const sx = canvas.width / VIEW.width;
  const sy = canvas.height / VIEW.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  drawScene(ctx, state, particles);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated checks: drive the real handlers, read state.
window.__lanternmere = { state, press, release, button, input };
