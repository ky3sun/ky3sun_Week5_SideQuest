/*
Week 5 — Side Quest: Camera Follow + Simple Physics + Sound + Reactive FX
Move: WASD/Arrows
Dash: SPACE (short burst, has sound)
Toggle/Enable sound: M (required by browsers)

Adds:
- Physics: velocity, acceleration, friction; bounce off obstacles
- Reactive visuals: speed trail, collision particles + shock ring
- Sound: oscillator-based SFX (no external assets)
Bonus: sound + physics combine on collisions and dash
*/

let player = {
  x: 300,
  y: 300,
  // physics
  vx: 0,
  vy: 0,
  accel: 0.45,
  maxSpeed: 6.0,
  friction: 0.88,
  size: 24,
  // dash
  dashCooldown: 0,
};

let cam = { x: 0, y: 0 };

// World size
const WORLD_W = 2400;
const WORLD_H = 1600;

// Viewport
const VIEW_W = 800;
const VIEW_H = 480;

// Obstacles (world features)
let obstacles = [];

// FX
let particles = [];
let rings = [];
let trail = [];

// Sound
let audioReady = false;
let osc = null;
let env = null; // p5.Envelope

function setup() {
  createCanvas(VIEW_W, VIEW_H);
  textFont("sans-serif");
  textSize(14);

  // Build obstacles (same idea as your example, but store them so we can collide)
  for (let i = 0; i < 30; i++) {
    const x = (i * 280) % WORLD_W;
    const y = (i * 180) % WORLD_H;
    obstacles.push({ x: x + 40, y: y + 40, w: 80, h: 80, r: 10 });
  }
}

function draw() {
  // -------- 1) UPDATE (WORLD) --------
  updatePlayerPhysics();
  updateCamera();
  updateFX();

  // -------- 2) DRAW --------
  background(220);

  // WORLD layer
  push();
  translate(-cam.x, -cam.y);

  drawWorld();
  drawObstacles();
  drawTrail();
  drawParticles();
  drawRings();
  drawPlayer();

  pop();

  // HUD layer (screen space)
  drawHUD();
}

// -------------------------
// INPUT + PHYSICS
// -------------------------
function updatePlayerPhysics() {
  // Input direction
  const dx =
    (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) -
    (keyIsDown(LEFT_ARROW) || keyIsDown(65));

  const dy =
    (keyIsDown(DOWN_ARROW) || keyIsDown(83)) -
    (keyIsDown(UP_ARROW) || keyIsDown(87));

  // Normalize (cheap but stable)
  const len = max(1, abs(dx) + abs(dy));

  // Acceleration
  const ax = (dx / len) * player.accel;
  const ay = (dy / len) * player.accel;

  player.vx += ax;
  player.vy += ay;

  // Dash (short burst, cooldown)
  if (player.dashCooldown > 0) player.dashCooldown--;
  if (keyIsDown(32) && player.dashCooldown === 0) {
    // dash in current move direction; if no direction, dash forward based on velocity
    let ddx = dx,
      ddy = dy;
    if (ddx === 0 && ddy === 0) {
      // if standing still, dash along velocity
      const sp = sqrt(player.vx * player.vx + player.vy * player.vy);
      if (sp > 0.2) {
        ddx = player.vx / sp;
        ddy = player.vy / sp;
      } else {
        ddx = 1;
        ddy = 0;
      }
    } else {
      // normalize dash direction
      const m = max(0.0001, sqrt(ddx * ddx + ddy * ddy));
      ddx /= m;
      ddy /= m;
    }

    // apply impulse
    player.vx += ddx * 7.0;
    player.vy += ddy * 7.0;
    player.dashCooldown = 35;

    // whoosh effect
    spawnRing(player.x, player.y, 10, 90);
    playDashSound();
  }

  // Speed clamp
  const sp = sqrt(player.vx * player.vx + player.vy * player.vy);
  if (sp > player.maxSpeed) {
    player.vx = (player.vx / sp) * player.maxSpeed;
    player.vy = (player.vy / sp) * player.maxSpeed;
  }

  // Friction
  player.vx *= player.friction;
  player.vy *= player.friction;

  // Move
  player.x += player.vx;
  player.y += player.vy;

  // World bounds (simple bounce)
  const half = player.size * 0.5;
  if (player.x < half) {
    player.x = half;
    player.vx *= -0.7;
    collideFX(player.x, player.y, -player.vx, 0);
  }
  if (player.x > WORLD_W - half) {
    player.x = WORLD_W - half;
    player.vx *= -0.7;
    collideFX(player.x, player.y, -player.vx, 0);
  }
  if (player.y < half) {
    player.y = half;
    player.vy *= -0.7;
    collideFX(player.x, player.y, 0, -player.vy);
  }
  if (player.y > WORLD_H - half) {
    player.y = WORLD_H - half;
    player.vy *= -0.7;
    collideFX(player.x, player.y, 0, -player.vy);
  }

  // Obstacle collisions
  collidePlayerObstacles();

  // Leave trail (reactive to speed)
  pushTrail();
}

function collidePlayerObstacles() {
  const half = player.size * 0.5;

  for (const o of obstacles) {
    // Axis-aligned rect collision using closest point to player center
    const cx = clamp(player.x, o.x, o.x + o.w);
    const cy = clamp(player.y, o.y, o.y + o.h);

    const dx = player.x - cx;
    const dy = player.y - cy;
    const d = sqrt(dx * dx + dy * dy);

    // treat player as circle-ish for smoother collisions
    const rr = half * 0.9;

    if (d < rr) {
      const nx = dx / max(0.0001, d);
      const ny = dy / max(0.0001, d);

      const push = rr - d + 0.6;
      player.x += nx * push;
      player.y += ny * push;

      // reflect velocity with damping
      const dot = player.vx * nx + player.vy * ny;
      player.vx -= 2 * dot * nx;
      player.vy -= 2 * dot * ny;
      player.vx *= 0.65;
      player.vy *= 0.65;

      collideFX(cx, cy, nx, ny);
      playHitSound();
    }
  }
}

// -------------------------
// CAMERA
// -------------------------
function updateCamera() {
  cam.x = player.x - width / 2;
  cam.y = player.y - height / 2;
}

// -------------------------
// VISUAL FX
// -------------------------
function collideFX(x, y, nx, ny) {
  // particles burst
  const count = 18;
  for (let i = 0; i < count; i++) {
    const a = random(TAU);
    const sp = random(1.2, 4.2);
    particles.push({
      x,
      y,
      vx: cos(a) * sp + nx * 1.2,
      vy: sin(a) * sp + ny * 1.2,
      life: 30 + random(0, 20),
      r: random(2, 5),
    });
  }
  // ring pulse
  spawnRing(x, y, 8, 70);
}

function spawnRing(x, y, startR, endR) {
  rings.push({
    x,
    y,
    r: startR,
    endR,
    life: 24,
    t: 0,
  });
}

function updateFX() {
  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // rings
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.t += 1;
    r.r = lerp(r.r, r.endR, 0.18);
    r.life -= 1;
    if (r.life <= 0) rings.splice(i, 1);
  }

  // trail limit
  while (trail.length > 60) trail.shift();
}

function pushTrail() {
  const sp = sqrt(player.vx * player.vx + player.vy * player.vy);
  const strength = clamp(map(sp, 0, player.maxSpeed, 0, 1), 0, 1);

  trail.push({
    x: player.x,
    y: player.y,
    a: 30 + strength * 120,
    s: 6 + strength * 14,
  });
}

function drawTrail() {
  noStroke();
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    fill(50, 110, 255, t.a * (i / trail.length));
    circle(t.x, t.y, t.s);
  }
}

function drawParticles() {
  noStroke();
  for (const p of particles) {
    fill(255, 160, 60, 140);
    circle(p.x, p.y, p.r * 2);
  }
}

function drawRings() {
  noFill();
  strokeWeight(2);
  for (const r of rings) {
    const a = map(r.life, 24, 0, 140, 0);
    stroke(255, 120, 60, a);
    circle(r.x, r.y, r.r * 2);
  }
  noStroke();
}

// -------------------------
// DRAW WORLD
// -------------------------
function drawWorld() {
  noStroke();
  fill(235);
  rect(0, 0, WORLD_W, WORLD_H);

  // Grid lines
  stroke(245);
  for (let x = 0; x <= WORLD_W; x += 160) line(x, 0, x, WORLD_H);
  for (let y = 0; y <= WORLD_H; y += 160) line(0, y, WORLD_W, y);
  noStroke();
}

function drawObstacles() {
  for (const o of obstacles) {
    fill(170, 190, 210);
    rect(o.x, o.y, o.w, o.h, o.r);

    // subtle accent stripe
    fill(0, 0, 0, 18);
    rect(o.x, o.y, o.w, 6, 10);
  }
}

function drawPlayer() {
  fill(50, 110, 255);
  rect(player.x - 12, player.y - 12, 24, 24, 5);

  // small speed indicator
  const sp = sqrt(player.vx * player.vx + player.vy * player.vy);
  const a = clamp(map(sp, 0, player.maxSpeed, 30, 160), 30, 160);
  fill(0, a);
  textAlign(CENTER, CENTER);
  text("◼", player.x, player.y - 22);
  textAlign(LEFT, BASELINE);
}

// -------------------------
// HUD
// -------------------------
function drawHUD() {
  fill(20);
  text("Week 5 — Physics + Sound + Reactive FX (Camera follow)", 12, 20);
  text("Move: WASD/Arrows | Dash: SPACE | Sound: press M to enable", 12, 40);

  const sp = sqrt(player.vx * player.vx + player.vy * player.vy);
  text(
    "Player(world): " +
      (player.x | 0) +
      ", " +
      (player.y | 0) +
      "   Speed: " +
      sp.toFixed(2),
    12,
    60,
  );

  if (!audioReady) {
    fill(0, 140);
    text("Sound is OFF (browser requires input). Press M to enable.", 12, 80);
  }
}

// -------------------------
// SOUND (oscillator + envelope)
// -------------------------
function keyPressed() {
  // Toggle/enable sound with M
  if (key === "m" || key === "M") {
    enableAudio();
  }
}

function enableAudio() {
  if (audioReady) return;

  // Start audio context (required on first user gesture)
  userStartAudio();

  osc = new p5.Oscillator("triangle");
  env = new p5.Envelope();
  // (attackTime, decayTime, sustainRatio, releaseTime)
  env.setADSR(0.005, 0.06, 0.0, 0.08);
  env.setRange(0.25, 0);

  osc.amp(0);
  osc.start();

  audioReady = true;
}

function playHitSound() {
  if (!audioReady || !osc || !env) return;

  // Short “click/thud” pitch
  osc.freq(random(140, 240));
  env.setADSR(0.002, 0.05, 0.0, 0.06);
  env.play(osc);
}

function playDashSound() {
  if (!audioReady || !osc || !env) return;

  // Slightly higher “whoosh” pitch
  osc.freq(random(260, 420));
  env.setADSR(0.003, 0.08, 0.0, 0.1);
  env.play(osc);
}

// -------------------------
// UTILS
// -------------------------
function clamp(v, a, b) {
  return max(a, min(b, v));
}
