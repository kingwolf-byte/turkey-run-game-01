// Gobble Run — every pixel the player sees. All art is drawn in code on one
// canvas: no images, no fonts to load, nothing from the network. The render
// reads the world and the screen name only; it never changes the world.
//
// Screens: 'title' | 'play' | 'over' (caught or escaped) | 'paused'.

import { FIELD, PALETTE, FONT, ESCAPE_DISTANCE, STAGES, TURKEY, FARMER } from './config.js';
import { stageIndexFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline = '#2b1608') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** Sky, sun, hills and fences for the current stage, scrolling with distance. */
export function drawBackdrop(ctx, world, time) {
  const stage = world.stage;
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, stage.sky[0]);
  gradient.addColorStop(0.55, stage.sky[1]);
  gradient.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Low autumn sun (or the kitchen window moon) + drifting clouds.
  ctx.fillStyle = stage.sun;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(1060, 120, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(1060, 120, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,246,229,0.75)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 12 + i * 430) % 1500) - 110;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 8, 50, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax hills, then the farm's fence line.
  const scroll = world.distance * 40;
  const stageIdx = stageIndexFor(world.distance);
  ctx.fillStyle = 'rgba(90,40,20,0.35)';
  for (let i = 0; i < 4; i += 1) {
    const hx = ((i * 420 - scroll * 0.25) % 1680 + 1680) % 1680 - 200;
    ctx.beginPath();
    ctx.ellipse(hx, 560, 320, 130, 0, Math.PI, 0);
    ctx.fill();
  }
  // Mid-ground scenery, one landmark per stage, scrolling slower than the road.
  const midScroll = scroll * 0.45;
  if (stageIdx === 0) {
    // Red barn with a white-trimmed door, and a windmill turning slowly.
    const bx = 900 - ((midScroll) % 1500);
    ctx.fillStyle = '#a93226';
    ctx.fillRect(bx, 400, 180, 120);
    ctx.beginPath();
    ctx.moveTo(bx - 12, 400);
    ctx.lineTo(bx + 90, 330);
    ctx.lineTo(bx + 192, 400);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e5';
    ctx.fillRect(bx + 70, 460, 40, 60);
    ctx.fillStyle = '#7a4a26';
    const wx = 220 - ((midScroll * 0.7) % 1500);
    ctx.fillRect(wx - 4, 380, 8, 140);
    ctx.save();
    ctx.translate(wx, 380);
    ctx.rotate(time * 0.5);
    ctx.fillStyle = '#e8c9a0';
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -70);
      ctx.lineTo(-10, -70);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (stageIdx === 1) {
    // Big haystacks and a pumpkin patch by the barn wall.
    for (let i = 0; i < 3; i += 1) {
      const hx = 300 + i * 420 - ((midScroll) % 1260);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(hx - 70, 520);
      ctx.quadraticCurveTo(hx, 400, hx + 70, 520);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.arc(hx + 120, 505, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kitchen: warm window glow and hanging pots along the top.
    ctx.fillStyle = 'rgba(255,159,67,0.16)';
    ctx.beginPath();
    ctx.arc(1060, 120, 130, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const px = 180 + i * 300;
      ctx.strokeStyle = '#1a1024';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 66);
      ctx.stroke();
      ctx.fillStyle = '#33272e';
      ctx.beginPath();
      ctx.ellipse(px, 92, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, 84, 26, 7, 0, Math.PI, 0);
      ctx.stroke();
    }
  }
  // Drifting autumn leaves, fixed by the clock so screenshots are stable.
  ctx.fillStyle = 'rgba(230,126,34,0.8)';
  for (let i = 0; i < 10; i += 1) {
    const lx = ((i * 173 + time * 26) % 1400) - 60;
    const ly = 120 + ((i * 97) % 300) + Math.sin(time * 2 + i) * 12;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(i * 0.7 + time * 0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = stageIndexFor(world.distance) >= 2 ? '#241428' : '#5e3016';
  ctx.fillRect(0, 520, FIELD.width, 8);
  for (let x = -((scroll * 0.6) % 90); x < FIELD.width; x += 90) {
    ctx.fillRect(x, 492, 10, 36);
    ctx.fillRect(x + 40, 492, 10, 36);
  }

  // Ground, striped by stage: farm dirt, barn planks, kitchen tiles.
  const groundColors = ['#8a5a2b', '#6b4423', '#4a2c4a'];
  ctx.fillStyle = groundColors[stageIndexFor(world.distance)];
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = -((scroll) % 64); x < FIELD.width; x += 64) {
    ctx.fillRect(x, FIELD.groundY + 26, 34, 6);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
}

/** The turkey: tail fan, body, head, beak, wattle, running legs. */
export function drawTurkey(ctx, world, time) {
  const t = world.turkey;
  const x = t.x;
  const y = t.y;
  const sliding = t.sliding > 0;
  const blink = t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(x + TURKEY.width / 2, y + TURKEY.height);
  if (sliding) ctx.scale(1.25, 0.55);
  const legSwing = t.grounded ? Math.sin(t.runPhase) * 14 : 8;

  // Tail fan: five feathers fanning behind.
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(-26, -34);
    ctx.rotate(angle);
    ctx.fillStyle = ['#c0392b', '#e67e22', '#f1c40f', '#d35400', '#a93226'][i];
    ctx.beginPath();
    ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e5';
    ctx.beginPath();
    ctx.arc(0, -46, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body and belly.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -28, 36, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBelly;
  ctx.beginPath();
  ctx.ellipse(8, -20, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping on a jump.
  const flap = t.grounded ? Math.sin(t.runPhase) * 6 : -14;
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-6, -30 + flap * 0.3, 22, 12, -0.4 + flap * 0.02, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  ctx.fillStyle = PALETTE.head;
  ctx.beginPath();
  ctx.arc(26, -56, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(38, -58);
  ctx.lineTo(54, -53);
  ctx.lineTo(38, -49);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(34, -44, 5, 9, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1608';
  ctx.beginPath();
  ctx.arc(30, -60, 3, 0, Math.PI * 2);
  ctx.fill();
  // Legs, running.
  ctx.strokeStyle = '#f39c12';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(10, -6);
  ctx.lineTo(10 - legSwing, 0);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** The farmer, looming in from the left edge as the gap closes. */
export function drawFarmer(ctx, world, time) {
  const gap = world.gap;
  // Off screen while the gap is wide; fully in view when it is under 6m.
  const closeness = Math.max(0, Math.min(1, (FARMER.dangerGap + 6 - gap) / (FARMER.dangerGap + 6)));
  if (closeness <= 0.02) return;
  const x = -140 + closeness * 190 + Math.sin(time * 9) * 4;
  const y = FIELD.groundY;
  ctx.save();
  ctx.translate(x, y);
  // Legs mid-stride, overalls, shirt, arms pumping.
  const stride = Math.sin(time * 9) * 16;
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.lineTo(-14 + stride, 0);
  ctx.moveTo(0, -70);
  ctx.lineTo(14 - stride, 0);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-34, -150, 68, 86);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-30, -96, 60, 30);
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-30, -140);
  ctx.lineTo(-58, -104 - stride * 0.5);
  ctx.moveTo(30, -140);
  ctx.lineTo(62, -108 + stride * 0.5);
  ctx.stroke();
  // The carving knife in his right hand, glinting.
  ctx.save();
  ctx.translate(62, -108 + stride * 0.5);
  ctx.rotate(-0.7);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(10, 0);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-6, 0, 12, 16);
  ctx.restore();
  // Head, angry eyes, moustache, straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -176, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1608';
  ctx.beginPath();
  ctx.arc(-10, -180, 3.5, 0, Math.PI * 2);
  ctx.arc(10, -180, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b1608';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -172);
  ctx.lineTo(-4, -170);
  ctx.moveTo(4, -170);
  ctx.lineTo(14, -172);
  ctx.stroke();
  ctx.fillStyle = '#5e3016';
  ctx.beginPath();
  ctx.ellipse(0, -162, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -196, 40, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-24, -216, 48, 22);
  ctx.restore();

  if (gap <= FARMER.dangerGap) {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(time * 8) * 0.3;
    outlinedText(ctx, "HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 84, 30, '#ff4757');
    ctx.restore();
  }
}

/** One obstacle, by kind. */
export function drawObstacle(ctx, obstacle, time) {
  const { kind, x, y, width, height } = obstacle;
  ctx.save();
  if (kind === 'bale') {
    ctx.fillStyle = '#d9a441';
    roundRect(ctx, x, y, width, height, 10);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + height / 2);
    ctx.lineTo(x + width - 6, y + height / 2);
    ctx.moveTo(x + width / 2, y + 6);
    ctx.lineTo(x + width / 2, y + height - 6);
    ctx.stroke();
  } else if (kind === 'fence') {
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(x, y + 8, 8, height - 8);
    ctx.fillRect(x + width - 8, y + 8, 8, height - 8);
    ctx.fillRect(x, y + 14, width, 10);
    ctx.fillRect(x, y + 44, width, 10);
  } else if (kind === 'pumpkin') {
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85a00';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + width / 2 + i * 14, y + height / 2, 8, height / 2 - 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(x + width / 2 - 3, y - 10, 6, 12);
    ctx.fillStyle = '#2b1608';
    ctx.beginPath();
    ctx.arc(x + width / 2 - 10, y + height / 2 - 6, 3, 0, Math.PI * 2);
    ctx.arc(x + width / 2 + 12, y + height / 2 - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rack') {
    // A beam with carving knives hanging low: slide under it.
    ctx.fillStyle = '#5e3016';
    ctx.fillRect(x, y, width, 12);
    for (let i = 0; i < 3; i += 1) {
      const kx = x + 16 + i * 32;
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(kx, y + 12);
      ctx.lineTo(kx + 9, y + 12);
      ctx.lineTo(kx + 4.5, y + 58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(kx - 1, y + 58, 11, 14);
    }
    text(ctx, '▼ SLIDE! ▼', x + width / 2, y - 14, 17, '#ff4757');
  } else if (kind === 'oven') {
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, x, y, width, height, 8);
    ctx.fill();
    // Fire licking out of the oven door.
    const flick = Math.sin(time * 13 + x) * 4;
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height - 18, 30, 20 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#feca57';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height - 14, 17, 12 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#120e1e';
    roundRect(ctx, x + 14, y + 12, width - 28, 30, 5);
    ctx.fill();
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(x + 18, y + 16, width - 36, 4);
  } else if (kind === 'puddle') {
    ctx.fillStyle = '#7a5a3a';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(x + width / 2 - 16, y + height / 2 - 2, 26, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One pickup, bobbing gently. */
export function drawPickup(ctx, pickup, time) {
  const bob = Math.sin(pickup.bob) * 5;
  const { x, y, size, kind } = pickup;
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2 + bob);
  if (kind === 'corn') {
    ctx.fillStyle = PALETTE.cornYellow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-8 + i * 8, -12);
      ctx.lineTo(-8 + i * 8, 12);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.cornGreen;
    ctx.beginPath();
    ctx.ellipse(-8, 12, 8, 10, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'slice') {
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(16, 10);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5d76e';
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e5';
    ctx.beginPath();
    ctx.arc(-6, 10, 3, 0, Math.PI * 2);
    ctx.arc(6, 10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#feca57';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 20, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e5';
    ctx.beginPath();
    ctx.ellipse(-3, -6, 4, 10, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Corn rows the turkey can vanish into. */
export function drawCornRow(ctx, row) {
  ctx.save();
  for (let i = 0; i < 6; i += 1) {
    const x = row.x + 8 + i * 24;
    ctx.strokeStyle = '#1e8449';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY);
    ctx.lineTo(x + 4, FIELD.groundY - 120);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cornYellow;
    ctx.beginPath();
    ctx.ellipse(x + 8, FIELD.groundY - 84, 8, 18, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.kind === 'feather' ? '#d9a066' : p.kind === 'mud' ? '#7a5a3a' : '#f2c94c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** HUD: score, distance to freedom, hearts, stage, farmer meter, banner. */
export function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 16, 12, 1248, 58, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `SCORE ${Math.floor(world.score)}`, 36, 42, 26, PALETTE.text, 'left');
  if (world.combo >= 2) {
    text(ctx, `COMBO x${world.combo}`, 300, 42, 22, '#feca57', 'left');
  }
  // Distance progress: farmyard -> barn -> kitchen -> forest gate.
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = PALETTE.hudBar;
  roundRect(ctx, 470, 26, 340, 18, 9);
  ctx.fill();
  ctx.fillStyle = progress > 0.65 ? '#ff9f43' : PALETTE.hudFill;
  roundRect(ctx, 470, 26, 340 * progress, 18, 9);
  ctx.fill();
  text(ctx, `${Math.floor(world.distance)}m / ${ESCAPE_DISTANCE}m to freedom`, 640, 56, 15, PALETTE.muted);
  text(ctx, world.stage.name, 830, 42, 20, '#ffb347', 'left');
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = 1090 + i * 44;
    ctx.fillStyle = i < world.lives ? PALETTE.heart : PALETTE.heartEmpty;
    ctx.beginPath();
    ctx.arc(hx, 38, 11, 0, Math.PI * 2);
    ctx.arc(hx + 16, 38, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 8, 44);
    ctx.lineTo(hx + 24, 44);
    ctx.lineTo(hx + 8, 62);
    ctx.closePath();
    ctx.fill();
  }
  // Farmer meter: how close the chase is.
  const danger = 1 - Math.max(0, world.gap) / 60;
  ctx.fillStyle = 'rgba(43,22,8,0.82)';
  roundRect(ctx, 16, 78, 260, 26, 10);
  ctx.fill();
  ctx.fillStyle = danger > 0.8 ? PALETTE.danger : '#e67e22';
  roundRect(ctx, 20, 82, 252 * danger, 18, 8);
  ctx.fill();
  text(ctx, 'FARMER', 146, 91, 14, '#fff6e5');
  // Banner (stage change, hidden, feather...): dark pill behind the text.
  if (world.bannerTimer > 0 && world.banner) {
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillStyle = 'rgba(43,22,8,0.85)';
    ctx.font = `900 34px ${FONT}`;
    const measured = ctx.measureText(world.banner).width;
    roundRect(ctx, FIELD.width / 2 - measured / 2 - 22, 122, measured + 44, 52, 14);
    ctx.fill();
    outlinedText(ctx, world.banner, FIELD.width / 2, 150, 34, '#fff6e5');
    ctx.globalAlpha = 1;
  }
  // Controls reminder, small, at the bottom.
  text(ctx, 'SPACE jump (x2 flap) · ↓ slide · SHIFT dash · ← → nudge · P pause · M mute', FIELD.width / 2, 700, 15, 'rgba(255,246,229,0.75)');
}

function drawTitle(ctx, world, time, best) {
  ctx.fillStyle = 'rgba(18,10,20,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  outlinedText(ctx, 'GOBBLE RUN', FIELD.width / 2, 168, 96, '#ffb347');
  outlinedText(ctx, 'Escape Thanksgiving!', FIELD.width / 2, 248, 44, '#fff6e5');
  text(ctx, 'The farmer is coming with his carving knife. Run, jump, slide —', FIELD.width / 2, 312, 24, PALETTE.text);
  text(ctx, 'grab the corn, hide in the corn rows, and reach the forest gate.', FIELD.width / 2, 344, 24, PALETTE.text);
  // Menu panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 440, 380, 400, 150, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SPACE / CLICK — jump (twice to flap)', 640, 412, 20, PALETTE.text);
  text(ctx, '↓ — slide under the knives', 640, 444, 20, PALETTE.text);
  text(ctx, 'SHIFT — dash away from the farmer', 640, 476, 20, PALETTE.text);
  text(ctx, 'Farmyard → Barn → Kitchen → FREEDOM (1000m)', 640, 508, 20, '#feca57');
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS SPACE TO RUN', FIELD.width / 2, 590, 36, '#feca57');
  ctx.globalAlpha = 1;
  if (best > 0) text(ctx, `Best score: ${best}`, FIELD.width / 2, 640, 20, PALETTE.muted);
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(18,10,20,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (world.escaped) {
    outlinedText(ctx, 'ESCAPED!', FIELD.width / 2, 200, 96, '#2ed573');
    text(ctx, 'You made it to the forest. Thanksgiving is cancelled — for you.', FIELD.width / 2, 280, 26, PALETTE.text);
  } else {
    outlinedText(ctx, 'CAUGHT!', FIELD.width / 2, 200, 96, '#ff4757');
    text(ctx, 'The farmer got you... and the oven was already warm.', FIELD.width / 2, 280, 26, PALETTE.text);
  }
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 440, 320, 400, 190, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `Score: ${Math.floor(world.score)}`, 640, 352, 26, PALETTE.text);
  text(ctx, `Distance: ${Math.floor(world.distance)}m of ${ESCAPE_DISTANCE}m`, 640, 388, 22, PALETTE.text);
  text(ctx, `Corn & treats: ${world.pickupsTaken} · Best combo x${world.bestCombo}`, 640, 424, 20, PALETTE.muted);
  text(ctx, `Hidden ${world.hides} times · Dodged ${world.obstaclesDodged}`, 640, 456, 20, PALETTE.muted);
  text(ctx, `Best score: ${Math.max(best, Math.floor(world.score))}`, 640, 488, 20, '#feca57');
  outlinedText(ctx, 'PRESS R TO RUN AGAIN', FIELD.width / 2, 580, 32, '#ffb347');
}

/** Draw the whole frame for `screen`. */
export function draw(ctx, world, screen, time, best) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawBackdrop(ctx, world, time);
  for (const row of world.cornRows) drawCornRow(ctx, row);
  for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle, time);
  for (const pickup of world.pickups) drawPickup(ctx, pickup, time);
  drawFarmer(ctx, world, time);
  drawTurkey(ctx, world, time);
  drawParticles(ctx, world);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
    drawHud(ctx, world);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(18,10,20,0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      outlinedText(ctx, 'PAUSED', FIELD.width / 2, 330, 72, '#fff6e5');
      text(ctx, 'Press P to keep running', FIELD.width / 2, 400, 24, PALETTE.muted);
    }
  } else if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, time, best);
  } else if (screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawOver(ctx, world, best);
  }
}
