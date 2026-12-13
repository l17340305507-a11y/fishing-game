// Screenshot scenes (?shot=cover|fight|log|shop). Each one poses the real
// game in a true state — a hooked fish mid-leap, a rainy fight, a full
// creel in the log, a stocked shop — using the game's own rules and art,
// so screenshots are honest renders of play, never mock-ups.

import { speciesById } from './config.js';
import { recordCatch, say } from './state.js';

// A believable morning's creel, landed through the real recordCatch rule.
function stockCreel(state, catches) {
  for (const [speciesId, weightKg, hour] of catches) {
    const species = speciesById(speciesId);
    const value = Math.max(2, Math.round(weightKg * species.value * (1 + 0.35 * (species.rarity - 1))));
    state.hour = hour;
    recordCatch(state, {
      speciesId, weightKg, value,
      lengthCm: Math.round(14 + Math.cbrt(weightKg) * 26),
    });
  }
}

function poseFight(state, speciesId, weightKg, opts = {}) {
  const species = speciesById(speciesId);
  const value = Math.round(weightKg * species.value * (1 + 0.35 * (species.rarity - 1)));
  state.phase = 'fight';
  state.cast = {
    kind: 'fight',
    distance: 0.82,
    ripple: 1.3,
    dip: 0,
    fish: { speciesId, weightKg, value, lengthCm: Math.round(14 + Math.cbrt(weightKg) * 26) },
    species,
    meters: opts.meters ?? 13.5,
    tension: opts.tension ?? 58,
    overTimer: 0,
    stamina: opts.stamina ?? 60,
    staminaMax: 110,
    fishDir: opts.fishDir ?? 1,
    dirTimer: 2.4,
    surge: opts.surge ?? 'calm',
    surgeTimer: 2.2,
    leapT: opts.leapT ?? 9,
    fishPos: opts.fishPos ?? { x: 905, y: 478 },
    to: { x: 905, y: 452 },
    bobber: { x: 905, y: 452 },
  };
  state.rodLean = opts.rodLean ?? 0.55;
}

export function applyShotScene(state, name) {
  state.showTitle = false;
  if (name === 'cover') {
    // Golden hour at the dock: an Ember Trout leaping on the line, the
    // creel already holding seven fish worth a good day's coins.
    stockCreel(state, [
      ['sunperch', 0.62, 7.2], ['willowcarp', 1.9, 8.4], ['mudminnow', 0.3, 9.1],
      ['sunperch', 0.81, 10.6], ['willowcarp', 2.6, 12.3], ['glasseel', 0.8, 16.8],
      ['lanternkoi', 2.2, 17.6],
    ]);
    state.hour = 18.35;
    state.weatherIndex = 3; // golden hour
    state.gear.rod = 1;
    state.gear.line = 1;
    poseFight(state, 'embertrout', 2.35, {
      leapT: 0.52, tension: 74, meters: 12.4, stamina: 52,
      fishPos: { x: 918, y: 486 }, rodLean: 0.7,
    });
    say(state, 'Hooked! An Ember Trout bursts from the gold water!', 9);
    return true;
  }
  if (name === 'fight') {
    // Soft rain over the Reed Shallows, a Reed Pike running hard.
    stockCreel(state, [
      ['sunperch', 0.55, 9.4], ['willowcarp', 2.1, 10.2], ['reedpike', 1.8, 11.5],
      ['sunperch', 0.74, 12.1],
    ]);
    state.gear.boat = 1;
    state.gear.line = 1;
    state.spotIndex = 1;
    state.hour = 13.4;
    state.weatherIndex = 2; // rain
    poseFight(state, 'reedpike', 3.9, {
      tension: 118, meters: 19.8, stamina: 84, surge: 'run',
      fishDir: -1, fishPos: { x: 1006, y: 472 }, rodLean: -0.5,
    });
    say(state, 'It runs for the reeds — ease off, steer with it!', 9);
    return true;
  }
  if (name === 'log') {
    stockCreel(state, [
      ['sunperch', 0.62, 7.2], ['willowcarp', 1.9, 8.4], ['embertrout', 1.6, 9.3],
      ['reedpike', 2.8, 11.7], ['willowcarp', 3.1, 13.2], ['lanternkoi', 2.2, 17.4],
      ['mooncat', 4.4, 18.1],
    ]);
    state.lifetime.sunperch = 14;
    state.lifetime.willowcarp = 9;
    state.hour = 18.6;
    state.weatherIndex = 3;
    state.panel = 'log';
    return true;
  }
  if (name === 'shop') {
    stockCreel(state, [
      ['willowcarp', 2.4, 8.8], ['embertrout', 2.0, 9.6], ['reedpike', 3.2, 12.4],
      ['stormbass', 3.6, 15.2], ['lanternkoi', 2.6, 17.5],
    ]);
    state.gear.rod = 1;
    state.gear.bait = 1;
    state.hour = 17.8;
    state.weatherIndex = 0;
    state.panel = 'shop';
    return true;
  }
  return false;
}
