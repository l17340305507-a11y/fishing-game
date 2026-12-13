// The fishing itself: charging a cast, reading nibbles from a real bite,
// and the fight — reel, ease off, steer with the fish, mind the tension.
// Rules only; scenery.js and hud.js draw whatever this leaves in state.cast.

import { speciesById } from './config.js';
import { chance, range } from './random.js';
import { gearEffect, rollFish, say, weather } from './state.js';

// Where a cast of this power lands on screen. Farther casts land higher
// (toward the horizon); aim slides the splash left and right.
export function castTarget(distance, aim) {
  const x = 400 + distance * 760 + (aim - 0.5) * 240;
  const y = 618 - distance * 196;
  return { x: Math.max(372, Math.min(1224, x)), y };
}

export function beginCharge(state) {
  if (state.phase !== 'ready' || state.panel) return false;
  state.phase = 'charging';
  state.charge = 0;
  state.chargeDir = 1;
  return true;
}

// Release the cast: power becomes distance, capped by the rod, bent a
// little by wind. The bobber flies, then the waiting game begins.
export function releaseCast(state) {
  if (state.phase !== 'charging') return null;
  const rod = gearEffect(state, 'rod');
  const windBend = weather(state).wind * range(state.rng, -0.05, 0.05);
  const distance = Math.max(0.08, Math.min(rod.maxCast, state.charge * rod.maxCast + windBend));
  const to = castTarget(distance, state.aim);
  state.cast = {
    kind: 'flying', t: 0, flightTime: 0.55 + distance * 0.5,
    from: { x: 356, y: 296 }, to, distance,
    bobber: { x: 356, y: 296 }, dip: 0, ripple: 0,
  };
  state.phase = 'casting';
  return 'cast';
}

function startWaiting(state) {
  const biteSpeed = gearEffect(state, 'bait').biteSpeed * weather(state).bite;
  state.cast.kind = 'waiting';
  state.cast.waited = 0;
  state.cast.biteIn = range(state.rng, 2.6, 6.4) / biteSpeed;
  state.cast.nibbleIn = range(state.rng, 1.1, 2.4);
  state.cast.nibblesLeft = Math.floor(range(state.rng, 0, 3));
  state.cast.shadow = 0; // a fish shadow circling in, 0..1
  state.phase = 'waiting';
  say(state, 'The bobber settles… watch it, not the sky.', 2.6);
}

// The one press that matters. During a bite it hooks the fish; during a
// nibble or plain waiting it scares everything off. Returns an event name.
export function pressHook(state) {
  const cast = state.cast;
  if (!cast) return null;
  if (state.phase === 'bite') {
    const fish = rollFish(state, cast.distance);
    const species = speciesById(fish.speciesId);
    cast.kind = 'fight';
    cast.fish = fish;
    cast.species = species;
    cast.meters = 7 + cast.distance * 24;
    cast.tension = 34;
    cast.overTimer = 0;
    cast.stamina = 26 + fish.weightKg * 9 + species.fight * 42;
    cast.staminaMax = cast.stamina;
    cast.fishDir = chance(state.rng, 0.5) ? -1 : 1;
    cast.dirTimer = range(state.rng, 1.6, 3.2);
    cast.surge = 'calm'; // calm | telegraph | run
    cast.surgeTimer = range(state.rng, 1.8, 3.4);
    cast.leapT = 9; // >1 means not leaping
    cast.fishPos = { x: cast.to.x, y: cast.to.y + 26 };
    state.phase = 'fight';
    say(state, `Hooked! Something ${species.rarity >= 4 ? 'heavy' : 'lively'} is on the line!`, 2.8);
    return 'hooked';
  }
  if (state.phase === 'waiting') {
    state.cast = null;
    state.phase = 'ready';
    say(state, 'Too eager — you yanked the bait away from curious lips.', 3);
    return 'scared';
  }
  return null;
}

function endFight(state, outcome) {
  const cast = state.cast;
  if (outcome === 'landed') {
    cast.kind = 'landed';
    cast.landedTimer = 3.4;
    state.phase = 'caught';
    return 'landed';
  }
  state.cast = null;
  state.phase = 'ready';
  if (outcome === 'snapped') say(state, 'SNAP! The line parts and the fish is a story now.', 3.4);
  if (outcome === 'escaped') say(state, 'It ran the spool empty and was gone.', 3.4);
  return outcome;
}

// One tick of cast / wait / bite / fight. `held` is the reel button.
// Returns a list of event names for sound and particles.
export function updateFishing(state, dt, held) {
  const events = [];
  const cast = state.cast;
  if (state.phase === 'charging') {
    state.charge += state.chargeDir * dt * 0.85;
    if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
    if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
    return events;
  }
  if (!cast) return events;
  cast.ripple += dt;

  if (cast.kind === 'flying') {
    cast.t += dt;
    const k = Math.min(1, cast.t / cast.flightTime);
    cast.bobber.x = cast.from.x + (cast.to.x - cast.from.x) * k;
    cast.bobber.y = cast.from.y + (cast.to.y - cast.from.y) * k - Math.sin(k * Math.PI) * 130;
    if (k >= 1) {
      cast.bobber = { ...cast.to };
      events.push('splash');
      startWaiting(state);
    }
    return events;
  }

  if (cast.kind === 'waiting') {
    cast.waited += dt;
    cast.shadow = Math.min(1, cast.waited / Math.max(0.1, cast.biteIn));
    cast.dip = Math.max(0, cast.dip - dt * 2.2);
    cast.nibbleIn -= dt;
    if (cast.nibbleIn <= 0 && cast.nibblesLeft > 0) {
      cast.nibblesLeft -= 1;
      cast.nibbleIn = range(state.rng, 1.2, 2.6);
      cast.dip = 0.45; // a teasing nibble — not the bite
      events.push('nibble');
      say(state, 'A nibble… wait for the plunge.', 1.6);
    }
    if (cast.waited >= cast.biteIn) {
      cast.kind = 'bite';
      cast.biteWindow = gearEffect(state, 'rod').hookWindow;
      cast.dip = 1;
      state.phase = 'bite';
      events.push('bite');
      say(state, 'NOW! Set the hook!', 1.2);
    }
    return events;
  }

  if (cast.kind === 'bite') {
    cast.biteWindow -= dt;
    cast.dip = 1;
    if (cast.biteWindow <= 0) {
      state.cast = null;
      state.phase = 'ready';
      say(state, 'It spat the hook and melted into the green.', 3);
      events.push('missed');
    }
    return events;
  }

  if (cast.kind === 'landed') {
    cast.landedTimer -= dt;
    if (cast.landedTimer <= 0) {
      state.cast = null;
      state.phase = 'ready';
    }
    return events;
  }

  if (cast.kind === 'fight') {
    const species = cast.species;
    const line = gearEffect(state, 'line');
    cast.leapT += dt;

    // The fish picks a direction; steering the rod with it eases tension.
    cast.dirTimer -= dt;
    if (cast.dirTimer <= 0) {
      cast.fishDir = chance(state.rng, 0.72) ? -cast.fishDir : cast.fishDir;
      cast.dirTimer = range(state.rng, 1.5, 3.4) * (1.25 - species.fight * 0.6);
    }
    // Surge cycle: calm → telegraph (line shivers) → run. Reeling through
    // a run is how lines snap; easing off lets the fish tire itself.
    cast.surgeTimer -= dt;
    if (cast.surgeTimer <= 0) {
      if (cast.surge === 'calm') {
        cast.surge = 'telegraph';
        cast.surgeTimer = 0.55;
        events.push('telegraph');
      } else if (cast.surge === 'telegraph') {
        cast.surge = 'run';
        cast.surgeTimer = range(state.rng, 0.8, 1.5) * (0.6 + species.fight);
        if (chance(state.rng, 0.4 + species.fight * 0.4)) { cast.leapT = 0; events.push('leap'); }
      } else {
        cast.surge = 'calm';
        cast.surgeTimer = range(state.rng, 1.6, 3.2) * (1.3 - species.fight * 0.7);
      }
    }

    const aligned = Math.abs(state.rodLean - cast.fishDir * 0.8) < 0.75;
    let tensionRate = -30; // the line always wants to relax
    if (held) tensionRate += 30 + species.fight * 26;
    if (cast.surge === 'run') tensionRate += held ? 50 + species.fight * 48 : 12;
    if (!aligned && held) tensionRate += 16;
    if (aligned) tensionRate -= 10;
    cast.tension = Math.max(0, cast.tension + tensionRate * dt);

    if (held) {
      const sweet = cast.tension > 30 && cast.tension < line.tensionCap * 0.82;
      cast.meters -= dt * (3.1 + (1 - species.fight) * 2.4) * line.reelSpeed * (cast.surge === 'run' ? 0.25 : 1);
      cast.stamina -= dt * (sweet ? 13 : 6) * (cast.surge === 'run' ? 0.4 : 1);
    }
    if (cast.surge === 'run') {
      cast.meters += dt * (2.2 + species.fight * 4.6) * (held ? 0.35 : 1);
      cast.stamina -= dt * 4.5; // running tires it too
    }
    cast.stamina = Math.max(0, cast.stamina);
    if (cast.stamina <= 0) cast.meters -= dt * 3.2; // spent fish comes quietly

    // Screen position follows distance and direction for the painter.
    const reach = Math.max(0.06, Math.min(1, cast.meters / 31));
    cast.fishPos.x += ((400 + reach * 760 + cast.fishDir * 46) - cast.fishPos.x) * Math.min(1, dt * 2.4);
    cast.fishPos.y = 618 - reach * 196 + 30 + Math.sin(state.time * 2.1) * 7;

    if (cast.tension >= line.tensionCap) {
      cast.overTimer += dt;
      if (cast.overTimer > 0.35 || cast.tension >= line.tensionCap * 1.3) {
        events.push(endFight(state, 'snapped'));
        return events;
      }
    } else {
      cast.overTimer = Math.max(0, cast.overTimer - dt * 2);
    }
    if (cast.meters > 44) { events.push(endFight(state, 'escaped')); return events; }
    if (cast.meters <= 1.1) { events.push(endFight(state, 'landed')); return events; }
  }
  return events;
}

// Tension as a 0..1 fraction of what the line can bear, for the HUD bar.
export function tensionFraction(state) {
  if (!state.cast || state.cast.kind !== 'fight') return 0;
  return Math.min(1.15, state.cast.tension / gearEffect(state, 'line').tensionCap);
}
