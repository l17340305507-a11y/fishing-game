// Game state and economy: the day clock, the creel, coins, gear ownership
// and day-end grading. Pure data and rules — no DOM, so Node can test it.

import { DAY, GEAR, GEAR_EFFECTS, SPECIES, SPOTS, WEATHERS, speciesById } from './config.js';
import { makeRng, range, weightedPick } from './random.js';

export function createState(seed = 1) {
  return {
    rng: makeRng(seed),
    seed,
    day: 1,
    hour: DAY.startHour,          // fractional clock, 6 → 20
    coins: 25,
    gear: { rod: 0, line: 0, bait: 0, boat: 0 },
    spotIndex: 0,
    weatherIndex: 0,
    weatherTimer: 95,
    phase: 'ready',               // ready|charging|casting|waiting|bite|fight|caught|panel
    panel: null,                  // null|log|shop|help|dayend
    paused: false,
    muted: false,
    creel: [],                    // today's catches, newest last
    lifetime: {},                 // speciesId → count, across days
    dayValue: 0,                  // coins earned from today's fish
    bestToday: null,
    message: '',
    messageTimer: 0,
    cast: null,                   // live cast/fight data, owned by fishing.js
    aim: 0.62,                    // 0..1 across the water
    charge: 0,
    chargeDir: 1,
    rodLean: 0,                   // -1..1, steering during a fight
    time: 0,                      // seconds since load, for animation
    newSpeciesFlash: null,
  };
}

export const spot = (state) => SPOTS[state.spotIndex];
export const weather = (state) => WEATHERS[state.weatherIndex];
export const gearEffect = (state, track) => GEAR_EFFECTS[track][state.gear[track]];
export const catchCount = (state) => state.creel.length;

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageTimer = seconds;
}

// Advance the clock and weather. Returns 'dayend' once when 20:00 arrives.
export function advanceClock(state, dt) {
  if (state.panel === 'dayend') return null;
  const hoursPerSecond = (DAY.endHour - DAY.startHour) / DAY.realSeconds;
  state.hour += dt * hoursPerSecond;
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = range(state.rng, 80, 150);
    // Golden hour only near dusk; rain and breeze any time.
    const pool = WEATHERS.map((w, i) => ({
      i,
      weight: w.id === 'golden' ? (state.hour > 17 ? 3 : 0) : w.id === 'clear' ? 3 : 1.6,
    }));
    state.weatherIndex = weightedPick(state.rng, pool).i;
  }
  if (state.hour >= DAY.endHour) {
    state.hour = DAY.endHour;
    return 'dayend';
  }
  return null;
}

// Which species can bite here, now, at this cast distance — with weights.
// Distance rings: near <0.4, mid <0.72, far beyond. Feeding hours and
// bait quality tilt the table toward rarer fish.
export function biteTable(state, distance) {
  const zone = distance < 0.4 ? 0 : distance < 0.72 ? 1 : 2;
  const here = spot(state).id;
  const rareBoost = gearEffect(state, 'bait').rareBoost;
  const entries = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(here)) continue;
    let weight = s.zones[zone];
    if (weight <= 0) continue;
    const feeding = state.hour >= s.hours[0] && state.hour <= s.hours[1];
    weight *= feeding ? 1.8 : 0.35;
    weight *= Math.pow(rareBoost, s.rarity - 1);
    weight *= Math.pow(0.42, s.rarity - 1); // rarity is rare
    entries.push({ species: s, weight });
  }
  return entries;
}

// Roll one fish: species from the table, weight skewed small with a long
// tail, value from weight × price × rarity bonus, length for the card.
export function rollFish(state, distance) {
  const table = biteTable(state, distance);
  const species = weightedPick(state.rng, table).species;
  const t = Math.pow(state.rng(), 1.7);
  const weightKg = species.weightKg[0] + t * (species.weightKg[1] - species.weightKg[0]);
  const value = Math.max(2, Math.round(weightKg * species.value * (1 + 0.35 * (species.rarity - 1))));
  const lengthCm = Math.round(14 + Math.cbrt(weightKg) * 26 + state.rng() * 4);
  return { speciesId: species.id, weightKg, value, lengthCm };
}

// Land a fish: into the creel, coins in the purse, records updated.
export function recordCatch(state, fish) {
  const species = speciesById(fish.speciesId);
  const isNew = !state.lifetime[fish.speciesId];
  const entry = { ...fish, name: species.name, rarity: species.rarity, hour: state.hour, isNew };
  state.creel.push(entry);
  state.lifetime[fish.speciesId] = (state.lifetime[fish.speciesId] || 0) + 1;
  state.coins += fish.value;
  state.dayValue += fish.value;
  if (!state.bestToday || fish.value > state.bestToday.value) state.bestToday = entry;
  if (isNew) state.newSpeciesFlash = species.name;
  return entry;
}

// Buy the next tier of a gear track. Returns a result the UI can announce.
export function buyGear(state, trackId) {
  const track = GEAR.find((g) => g.id === trackId);
  const tier = state.gear[trackId];
  if (tier >= track.tiers.length - 1) return { ok: false, reason: 'Already the finest there is.' };
  const next = track.tiers[tier + 1];
  if (state.coins < next.price) return { ok: false, reason: `Needs ${next.price} coins — sell more fish.` };
  state.coins -= next.price;
  state.gear[trackId] = tier + 1;
  return { ok: true, reason: `${next.name} is yours.` };
}

export function canVisit(state, spotIndex) {
  return state.gear.boat >= SPOTS[spotIndex].boat;
}

// The day's verdict, shown on the settlement panel.
export function dayGrade(state) {
  const v = state.dayValue;
  if (v >= 900) return { grade: 'S', title: 'Legend of the Mere' };
  if (v >= 550) return { grade: 'A', title: 'Master Angler' };
  if (v >= 320) return { grade: 'B', title: 'Steady Hand' };
  if (v >= 150) return { grade: 'C', title: 'A Fair Day' };
  return { grade: 'D', title: 'The Fish Send Regards' };
}

// Sleep, then wake to a fresh day with gear, coins and lifetime records.
export function startNextDay(state) {
  state.day += 1;
  state.hour = DAY.startHour;
  state.creel = [];
  state.dayValue = 0;
  state.bestToday = null;
  state.panel = null;
  state.phase = 'ready';
  state.cast = null;
  say(state, `Day ${state.day} — the mere is glassy and waiting.`, 4);
}
