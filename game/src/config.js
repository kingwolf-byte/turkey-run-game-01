// Gobble Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** Fixed simulation step, in seconds: 60 updates a second, any display rate. */
export const STEP = 1 / 60;

/** The run is 1000 metres to the forest gate. Stages change the scenery. */
export const ESCAPE_DISTANCE = 1000;
export const STAGES = [
  { name: 'FARMYARD', from: 0, sky: ['#ffb347', '#ff7e5f', '#7a4a8f'], sun: '#fff3b0' },
  { name: 'BARN', from: 300, sky: ['#e07856', '#8e4a7a', '#3d2b52'], sun: '#ffd166' },
  { name: 'KITCHEN', from: 650, sky: ['#5b2a3a', '#2e1a33', '#120e1e'], sun: '#ff9f43' },
];

export const TURKEY = {
  x: 300, minX: 170, maxX: 560,
  width: 74, height: 62,
  runSpeed: 400, speedPerStage: 45, maxSpeed: 600,
  jumpSpeed: 980, doubleJumpSpeed: 820, gravity: 2600,
  slideTime: 0.55, dashTime: 0.35, dashBoost: 340,
  invulnerable: 1.6,
};

export const FARMER = {
  startGap: 42,          // metres of lead the turkey starts with
  catchGap: 0,           // gap at or below this means caught
  closeOnHit: 16,        // metres lost when the turkey is hit
  closeOnStumble: 7,     // metres lost when the turkey trips a puddle
  recoverPerSec: 0.9,    // metres regained while running clean
  gainPerPickup: 3,      // metres regained per corn / pumpkin slice
  gainPerHide: 9,        // metres regained by vanishing into corn rows
  dangerGap: 12,         // below this the farmer is on screen, alarms sound
};

export const LIVES = 3;

/** Obstacle kinds. `h` is the height above the ground the turkey must clear. */
export const OBSTACLES = {
  bale:    { width: 64, height: 62, points: 5 },
  fence:   { width: 54, height: 78, points: 8 },
  pumpkin: { width: 58, height: 58, points: 8 },
  rack:    { width: 96, height: 118, slideUnder: true, points: 10 }, // hanging knives: slide!
  oven:    { width: 110, height: 96, points: 12 },
  puddle:  { width: 120, height: 14, points: 5 },
};

export const PICKUPS = {
  corn:    { size: 34, points: 10 },
  slice:   { size: 38, points: 25 },
  feather: { size: 40, points: 50 },
};

export const SPAWN = {
  firstGapSec: 1.1,      // seconds of clear road after the run starts
  baseInterval: 1.15,    // seconds between spawns at the start
  intervalPerStage: 0.85,// spawn interval multiplier per stage
  minInterval: 0.55,
  pickupEvery: 3,        // roughly every Nth spawn is a pickup instead
};

export const PALETTE = {
  text: '#fff6e5', muted: '#e8c9a0', dark: '#2b1608',
  panel: 'rgba(43,22,8,0.82)', panelEdge: '#ffb347',
  hudBar: '#3d2b52', hudFill: '#ffb347', danger: '#ff4757', ok: '#2ed573',
  heart: '#ff4757', heartEmpty: 'rgba(255,255,255,0.25)',
  turkeyBody: '#8a5230', turkeyDark: '#5e3016', turkeyBelly: '#d9a066',
  tail: ['#c0392b', '#e67e22', '#f1c40f', '#d35400', '#a93226'],
  head: '#f5f0e6', beak: '#f39c12', wattle: '#e74c3c',
  farmerShirt: '#4a6fa5', farmerOveralls: '#2f4858', farmerSkin: '#f1c27d',
  farmerHat: '#7a4a26', knifeBlade: '#dfe6ee', knifeHandle: '#5e3016',
  cornYellow: '#f2c94c', cornGreen: '#27ae60',
  ovenBody: '#3a3f4a', ovenFire: ['#ff9f43', '#ff6b35', '#feca57'],
  groundFarm: '#8a5a2b', groundBarn: '#6b4423', groundKitchen: '#4a2c4a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const BEST_KEY = 'gobble-run.best';
