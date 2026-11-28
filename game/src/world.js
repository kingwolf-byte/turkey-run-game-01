// Gobble Run — the simulation. A turkey runs right through the farmyard, the
// barn and the kitchen while the farmer chases from behind. The world owns
// the turkey's physics, the farmer's gap, the spawner, the pickups, the
// stages and the collisions; it knows nothing about drawing or sound, only
// the events it returns (each step lists what happened, for feedback).
//
// Coordinates: x is screen space, the turkey stays near x=300 while the
// world scrolls; distance is metres run, speed is pixels per second.

import {
  FIELD, STEP, TURKEY, FARMER, LIVES, OBSTACLES, PICKUPS,
  SPAWN, STAGES, ESCAPE_DISTANCE,
} from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1 << 0;
export const EVENT_PICKUP = 1 << 1;
export const EVENT_HIDE = 1 << 2;
export const EVENT_CAUGHT = 1 << 3;
export const EVENT_ESCAPED = 1 << 4;
export const EVENT_STAGE = 1 << 5;
export const EVENT_JUMP = 1 << 6;
export const EVENT_DASH = 1 << 7;

const OBSTACLE_KINDS = ['bale', 'fence', 'pumpkin', 'rack', 'oven', 'puddle'];
const PICKUP_KINDS = ['corn', 'corn', 'corn', 'slice', 'feather'];

export function stageFor(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.from) stage = candidate;
  }
  return stage;
}

export function stageIndexFor(distance) {
  let index = 0;
  STAGES.forEach((stage, i) => { if (distance >= stage.from) index = i; });
  return index;
}

export class World {
  constructor(seed = 7) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = makeRandom(this.seed);
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.combo = 0;
    this.lives = LIVES;
    this.gap = FARMER.startGap;
    this.over = false;
    this.escaped = false;
    this.peaceful = false; // title / demo: obstacles pass through, no harm
    this.stageIndex = 0;
    this.spawnTimer = SPAWN.firstGapSec;
    this.spawnCount = 0;
    this.pickupsTaken = 0;
    this.hides = 0;
    this.obstaclesDodged = 0;
    this.bestCombo = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.turkey = {
      x: TURKEY.x, y: FIELD.groundY - TURKEY.height,
      vy: 0, grounded: true, jumps: 0,
      sliding: 0, dashing: 0, dashCooldown: 0,
      invulnerable: 0, runPhase: 0, stumble: 0,
    };
    this.obstacles = [];
    this.pickups = [];
    this.cornRows = [];
    this.particles = [];
  }

  get speed() {
    return Math.min(
      TURKEY.maxSpeed,
      TURKEY.runSpeed + stageIndexFor(this.distance) * TURKEY.speedPerStage
        + this.distance * 0.06,
    );
  }

  get stage() { return STAGES[this.stageIndex]; }

  /** A burst of feathers / crumbs for feedback. `kind` colours the burst. */
  burst(x, y, kind) {
    for (let i = 0; i < 14; i += 1) {
      this.particles.push({
        x, y,
        vx: range(this.rng, -160, 160), vy: range(this.rng, -260, -40),
        life: range(this.rng, 0.4, 0.9), maxLife: 0.9, kind,
      });
    }
  }

  showBanner(text, seconds = 1.6) {
    this.banner = text;
    this.bannerTimer = seconds;
  }

  spawnObstacle() {
    const stageIndex = stageIndexFor(this.distance);
    const kinds = OBSTACLE_KINDS.filter((kind) => {
      if (kind === 'oven') return stageIndex >= 2;
      if (kind === 'rack') return stageIndex >= 1;
      return true;
    });
    const kind = pick(this.rng, kinds);
    const spec = OBSTACLES[kind];
    this.obstacles.push({
      kind, spec,
      x: FIELD.width + 80,
      y: FIELD.groundY - spec.height,
      width: spec.width, height: spec.height,
      passed: false, hit: false,
    });
  }

  spawnPickup() {
    const kind = pick(this.rng, PICKUP_KINDS);
    const spec = PICKUPS[kind];
    this.pickups.push({
      kind, spec,
      x: FIELD.width + 80,
      y: FIELD.groundY - spec.size - (kind === 'feather' ? 150 : range(this.rng, 0, 90)),
      size: spec.size, taken: false, bob: this.rng() * Math.PI * 2,
    });
  }

  spawnCornRow() {
    this.cornRows.push({
      x: FIELD.width + 80, width: 150, passed: false,
    });
  }

  /** One fixed step. `move` is -1/0/1, `jump`, `slide`, `dash` are edges. */
  step(dt, move, jump, slide, dash) {
    if (this.over) return EVENT_NONE;
    let events = EVENT_NONE;
    this.time += dt;
    const turkey = this.turkey;
    const speed = this.speed;

    // --- turkey: run, nudge, jump (double jump = feather flap), slide, dash
    turkey.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, turkey.x + move * 260 * dt));
    if (jump) {
      if (turkey.grounded) {
        turkey.vy = -TURKEY.jumpSpeed;
        turkey.grounded = false;
        turkey.jumps = 1;
        events |= EVENT_JUMP;
      } else if (turkey.jumps < 2) {
        turkey.vy = -TURKEY.doubleJumpSpeed;
        turkey.jumps = 2;
        events |= EVENT_JUMP;
      }
    }
    if (slide && turkey.grounded) turkey.sliding = TURKEY.slideTime;
    if (dash && turkey.dashCooldown <= 0) {
      turkey.dashing = TURKEY.dashTime;
      turkey.dashCooldown = 1.4;
      events |= EVENT_DASH;
    }
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - TURKEY.height) {
      turkey.y = FIELD.groundY - TURKEY.height;
      turkey.vy = 0;
      turkey.grounded = true;
      turkey.jumps = 0;
    }
    turkey.sliding = Math.max(0, turkey.sliding - dt);
    turkey.dashing = Math.max(0, turkey.dashing - dt);
    turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
    turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    turkey.stumble = Math.max(0, turkey.stumble - dt);
    turkey.runPhase += dt * (turkey.grounded ? 11 : 4);

    // --- distance, score and the farmer's gap
    const runSpeed = speed + (turkey.dashing > 0 ? TURKEY.dashBoost : 0);
    this.distance += (runSpeed * dt) / 40; // ~40 px per metre
    this.score += dt * 2;
    this.gap = Math.min(60, this.gap + FARMER.recoverPerSec * dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    const stageIndex = stageIndexFor(this.distance);
    if (stageIndex !== this.stageIndex) {
      this.stageIndex = stageIndex;
      this.showBanner(`— ${STAGES[stageIndex].name} —`, 2);
      events |= EVENT_STAGE;
    }
    if (this.distance >= ESCAPE_DISTANCE) {
      this.over = true;
      this.escaped = true;
      events |= EVENT_ESCAPED;
      return events;
    }

    // --- spawner: obstacles, pickups and corn rows to hide in
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCount += 1;
      const interval = Math.max(
        SPAWN.minInterval,
        SPAWN.baseInterval * Math.pow(SPAWN.intervalPerStage, stageIndex),
      );
      this.spawnTimer = interval * range(this.rng, 0.8, 1.25);
      if (this.spawnCount % 7 === 0) this.spawnCornRow();
      else if (this.spawnCount % SPAWN.pickupEvery === 0) this.spawnPickup();
      else this.spawnObstacle();
    }

    // --- scroll everything left; drop what left the screen
    const scroll = runSpeed * dt;
    const keep = (list) => list.filter((item) => item.x + (item.width ?? item.size ?? 0) > -120);
    for (const item of this.obstacles) item.x -= scroll;
    for (const item of this.pickups) { item.x -= scroll; item.bob += dt * 3; }
    for (const item of this.cornRows) item.x -= scroll;
    this.obstacles = keep(this.obstacles);
    this.pickups = keep(this.pickups);
    this.cornRows = keep(this.cornRows);
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 700 * dt;
      particle.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // --- turkey hitbox (sliding makes it low and long; slightly forgiving)
    const sliding = turkey.sliding > 0;
    const hit = {
      x: turkey.x + 10, y: turkey.y + (sliding ? 30 : 6),
      width: TURKEY.width - 20, height: sliding ? 32 : TURKEY.height - 8,
    };

    // --- obstacles: dodge points, or a hit
    for (const obstacle of this.obstacles) {
      if (!obstacle.passed && obstacle.x + obstacle.width < turkey.x) {
        obstacle.passed = true;
        this.obstaclesDodged += 1;
        this.score += obstacle.spec.points;
      }
      if (obstacle.hit) continue;
      const overlaps = obstacle.x < hit.x + hit.width
        && obstacle.x + obstacle.width > hit.x
        && obstacle.y < hit.y + hit.height
        && obstacle.y + obstacle.height > hit.y;
      if (!overlaps) continue;
      // A rack of hanging knives only hurts standing up; slide under it.
      if (obstacle.kind === 'rack' && sliding) continue;
      // Peaceful (title screen): obstacles drift past, nothing can hurt.
      if (this.peaceful) {
        obstacle.hit = true;
        continue;
      }
      // A puddle trips instead of hurting: the farmer gains ground.
      if (obstacle.kind === 'puddle') {
        obstacle.hit = true;
        this.gap = Math.max(0, this.gap - FARMER.closeOnStumble);
        turkey.stumble = 0.6;
        this.combo = 0;
        this.showBanner('SPLASH! The farmer gains!', 1.2);
        this.burst(turkey.x + 30, FIELD.groundY - 6, 'mud');
        continue;
      }
      if (turkey.invulnerable > 0 || turkey.dashing > 0) continue;
      obstacle.hit = true;
      this.lives -= 1;
      this.combo = 0;
      this.gap = Math.max(0, this.gap - FARMER.closeOnHit);
      turkey.invulnerable = TURKEY.invulnerable;
      events |= EVENT_HIT;
      this.burst(turkey.x + 36, turkey.y + 20, 'feather');
      this.showBanner(this.lives > 0 ? 'OUCH! Run!' : '', 1);
      if (this.lives <= 0 || this.gap <= FARMER.catchGap) {
        this.over = true;
        events |= EVENT_CAUGHT;
        return events;
      }
    }

    // --- pickups: corn, pumpkin slice, golden feather
    for (const pickup of this.pickups) {
      if (pickup.taken) continue;
      const overlaps = pickup.x < hit.x + hit.width
        && pickup.x + pickup.size > hit.x
        && pickup.y < hit.y + hit.height
        && pickup.y + pickup.size > hit.y;
      if (!overlaps) continue;
      pickup.taken = true;
      this.pickupsTaken += 1;
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const gained = pickup.spec.points * (1 + Math.min(this.combo - 1, 4) * 0.25);
      this.score += gained;
      this.gap = Math.min(60, this.gap + FARMER.gainPerPickup);
      events |= EVENT_PICKUP;
      this.burst(pickup.x + 16, pickup.y + 16, pickup.kind);
      if (pickup.kind === 'feather') {
        turkey.dashCooldown = 0;
        this.showBanner('GOLDEN FEATHER! Dash ready!', 1.4);
      }
    }
    this.pickups = this.pickups.filter((p) => !p.taken);

    // --- corn rows: hide, and the farmer loses the trail
    for (const row of this.cornRows) {
      if (row.passed) continue;
      if (row.x + row.width < turkey.x) {
        row.passed = true;
        this.hides += 1;
        this.gap = Math.min(60, this.gap + FARMER.gainPerHide);
        this.score += 15;
        events |= EVENT_HIDE;
        this.showBanner('HIDDEN in the corn! He lost you!', 1.4);
      }
    }

    // --- the farmer catches the turkey when the gap closes
    if (this.gap <= FARMER.catchGap) {
      this.over = true;
      events |= EVENT_CAUGHT;
    }
    return events;
  }
}
