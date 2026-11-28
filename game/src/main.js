// Gobble Run — the game loop. A fixed-step simulation (60 Hz) with a
// render each animation frame, a tiny screen state machine (title, play,
// paused, over), and the ?shot= mode that stages one deterministic frame
// for the screenshots. The canvas is 1280x720 logical pixels, scaled to
// fit the window while keeping its shape.

import { FIELD, STEP, BEST_KEY, TURKEY } from './config.js';
import { World, EVENT_HIT, EVENT_PICKUP, EVENT_HIDE, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_STAGE, EVENT_JUMP, EVENT_DASH } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_PAUSED } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

const world = new World(seed);
const input = new Input(canvas);
const sounds = new SoundBank();
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
} catch {
  best = 0;
}
let time = 0;
let accumulator = 0;
let lastNow = performance.now();
let alarmAt = 0;

function setStatus(message) {
  if (status) status.textContent = message;
}

/** Feed one step of input into the world and play the sounds its events ask. */
function stepGame(dt) {
  const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const events = world.step(dt, move, input.jumpPressed, input.slidePressed, input.dashPressed);
  if (events & EVENT_JUMP) sounds.jump();
  if (events & EVENT_DASH) sounds.dash();
  if (events & EVENT_STAGE) sounds.stage();
  if (events & EVENT_PICKUP) sounds.pickup();
  if (events & EVENT_HIDE) sounds.hide();
  if (events & EVENT_HIT) {
    sounds.hit();
    setStatus(`Ouch! ${world.lives} ${world.lives === 1 ? 'life' : 'lives'} left.`);
  }
  if (events & EVENT_CAUGHT) {
    sounds.caught();
    screen = SCREEN_OVER;
    setStatus('Caught! Press R to run again.');
  }
  if (events & EVENT_ESCAPED) {
    sounds.escaped();
    screen = SCREEN_OVER;
    setStatus('Escaped! You made it to the forest.');
  }
  input.clearEdges();
  return events;
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  sounds.unlock();
  sounds.gobble();
  setStatus('Run! Jump the bales, slide under the knives, reach the forest.');
}

function finishRun() {
  const finalScore = Math.floor(world.score);
  if (finalScore > best) {
    best = finalScore;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the best score just lives for this visit.
    }
  }
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastNow) / 1000);
  lastNow = now;
  time += elapsed;

  if (screen === SCREEN_TITLE) {
    // Idle farmyard behind the title; any key or tap starts the run.
    // Peaceful, so the drifting obstacles can never hurt the turkey here.
    world.peaceful = true;
    world.step(STEP, 0, false, false, false);
    if (input.anyPressed) {
      startRun();
    }
    input.clearEdges();
  } else if (screen === SCREEN_PLAY) {
    if (input.pausePressed) {
      screen = SCREEN_PAUSED;
      setStatus('Paused. Press P to keep running.');
    } else if (input.mutePressed) {
      const muted = sounds.toggleMute();
      setStatus(muted ? 'Sound off.' : 'Sound on.');
    } else {
      // Farmer-close alarm, at most once a second.
      if (world.gap <= 12 && time - alarmAt > 1) {
        alarmAt = time;
        sounds.alarm();
      }
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        stepGame(STEP);
        if (screen !== SCREEN_PLAY) break;
      }
      if (world.over) finishRun();
    }
    input.clearEdges();
  } else if (screen === SCREEN_PAUSED) {
    if (input.pausePressed || input.anyPressed) {
      screen = SCREEN_PLAY;
      setStatus('Run!');
    }
    input.clearEdges();
  } else if (screen === SCREEN_OVER) {
    if (input.restartPressed || input.anyPressed) {
      startRun();
    }
    input.clearEdges();
  }

  // Scale the 1280x720 field to the window, letterboxed.
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  draw(ctx, world, screen, time, best);
  requestAnimationFrame(frame);
}

// Screenshot mode: stage one deterministic frame and draw it once. The
// world is seeded, the autopilot is fixed, and nothing here reads the clock
// or Math.random, so the same URL always renders the same frame.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (world.over) finishRun();
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  draw(ctx, world, screen, 4.2, 0);
  document.title = `Gobble Run — ${shotName}`;
} else {
  setStatus('Gobble Run: press Space to run from the farmer.');
  requestAnimationFrame(frame);
}
