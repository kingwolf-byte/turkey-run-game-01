// Gobble Run — the screenshot scenes behind ?shot=start|play|kitchen|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
// The autopilot looks ahead at the nearest obstacle: jump the bales, fences,
// pumpkins, ovens and puddles; slide under the knife racks; nudge sideways
// around rolling pumpkins. The play scene's pilot looks far ahead and keeps
// all its lives; the end scene's looks only a moment ahead, so it is caught
// out once the knives speed up, as a hurried player is.

import { FIELD, STEP, TURKEY, FARMER } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 64;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.85;
const HORIZON_KITCHEN = 0.8;
const HORIZON_END = 0.22;

/** Seconds until the turkey, moving as now, meets the obstacle's front. */
function timeToReach(world, obstacle) {
  const speed = world.speed;
  const gap = obstacle.x - (world.turkey.x + TURKEY.width);
  return gap <= 0 ? 0 : gap / speed;
}

function autopilot(world, horizon) {
  const turkey = world.turkey;
  let nearest = null;
  let nearestTime = Infinity;
  for (const obstacle of world.obstacles) {
    if (obstacle.hit || obstacle.x + obstacle.width < turkey.x) continue;
    const t = timeToReach(world, obstacle);
    if (t < nearestTime) {
      nearestTime = t;
      nearest = obstacle;
    }
  }
  let move = 0;
  let jump = false;
  let slide = false;
  if (nearest && nearestTime <= horizon) {
    if (nearest.kind === 'rack') {
      // Slide only just before the knives arrive: a slide lasts 0.55s.
      slide = turkey.grounded && nearestTime < 0.35;
    } else if (turkey.grounded && nearestTime < 0.42) {
      // Edge jump: one press, one leap. Never hold it: a held jump would
      // spend the feather flap at once and cut the leap short.
      jump = true;
    } else if (!turkey.grounded && nearestTime < 0.22) {
      // Still airborne as the next obstacle arrives: one flap to stay up
      // over it. Fires once per leap (the world counts the flaps).
      jump = true;
    }
  }
  // Chase the lowest pickup only when no obstacle is near.
  if (!nearest || nearestTime > horizon) {
    let low = null;
    for (const pickup of world.pickups) {
      if (pickup.taken) continue;
      if (!low || pickup.y > low.y) low = pickup;
    }
    if (low) {
      const centre = turkey.x + TURKEY.width / 2;
      const target = low.x + low.size / 2;
      if (target > centre + 14) move = 1;
      else if (target < centre - 14) move = -1;
    }
  }
  return { move, jump, slide };
}

/** Run the world forward with the autopilot until `seconds` pass or it ends. */
function runFor(world, seconds, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { move, jump, slide } = autopilot(world, horizon);
    const events = world.step(STEP, move, jump, slide, false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED) || world.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any other name is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, HORIZON_PLAY);
    if (world.over && !world.escaped) world.gap = 0; // the farmer looms in frame
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'kitchen') {
    runFor(world, KITCHEN_SECONDS, HORIZON_KITCHEN);
    if (world.over && !world.escaped) world.gap = 0; // the farmer looms in frame
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'end') {
    runFor(world, END_LIMIT_SECONDS, HORIZON_END);
    if (world.over && !world.escaped) world.gap = 0; // the farmer caught him: show him
    return { screen: SCREEN_OVER };
  }
  // Title: let the farmyard idle a few seconds so the backdrop lives.
  // Peaceful, so nothing can hurt the turkey while the title is up.
  world.peaceful = true;
  for (let i = 0; i < Math.floor(START_SECONDS / STEP); i += 1) {
    world.step(STEP, 0, false, false, false);
  }
  world.turkey.x = TURKEY.x;
  return { screen: SCREEN_TITLE };
}
