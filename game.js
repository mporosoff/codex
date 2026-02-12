const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const comboEl = document.getElementById('combo');
const timeEl = document.getElementById('time');
const rageBar = document.getElementById('rageBar');
const rageText = document.getElementById('rageText');

const WORLD = { w: canvas.width, h: canvas.height, margin: 46 };
const KEYS = new Set();

addEventListener('keydown', (e) => KEYS.add(e.key.toLowerCase()));
addEventListener('keyup', (e) => KEYS.delete(e.key.toLowerCase()));

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rand = (min, max) => Math.random() * (max - min) + min;

const player = {
  x: WORLD.w * 0.5,
  y: WORLD.h * 0.55,
  angle: -Math.PI * 0.5,
  vx: 0,
  vy: 0,
  mass: 1.2,
  radius: 18,
  accel: 720,
  turn: 3.6,
  driftTurn: 5.1,
  friction: 0.988,
  brakeFriction: 0.962,
  maxSpeed: 460,
  boostSpeed: 620,
  boostEnergy: 0,
  rage: 0,
  hitFlash: 0,
};

let score = 0;
let combo = 1;
let comboTimer = 0;
let timeLeft = 60;
let gameOver = false;

const aisles = [];
for (let i = 0; i < 6; i += 1) {
  aisles.push({
    x: 165 + i * 165,
    y: 300,
    w: 36,
    h: 390,
  });
}

const targets = [];
const targetTypes = [
  { name: 'display', r: 15, hp: 22, value: 80, color: '#eb8f57' },
  { name: 'cart', r: 12, hp: 16, value: 55, color: '#9cd1f7' },
  { name: 'shopper', r: 10, hp: 12, value: 45, color: '#f6d56e' },
  { name: 'stand', r: 18, hp: 30, value: 95, color: '#cfa0ff' },
];

for (let i = 0; i < 44; i += 1) spawnTarget();

function spawnTarget() {
  const t = targetTypes[(Math.random() * targetTypes.length) | 0];
  const side = (Math.random() * 4) | 0;
  let x = rand(80, WORLD.w - 80);
  let y = rand(110, WORLD.h - 70);

  if (side === 0) y = rand(100, 220);
  if (side === 1) y = rand(520, 700);
  if (side === 2) x = rand(90, 235);
  if (side === 3) x = rand(960, 1110);

  targets.push({
    x,
    y,
    vx: rand(-12, 12),
    vy: rand(-12, 12),
    radius: t.r,
    hp: t.hp,
    maxHp: t.hp,
    value: t.value,
    color: t.color,
    type: t.name,
    wobble: rand(0, Math.PI * 2),
  });
}

function update(dt) {
  if (gameOver) return;

  timeLeft -= dt;
  if (timeLeft <= 0) {
    timeLeft = 0;
    gameOver = true;
  }

  const up = KEYS.has('w') || KEYS.has('arrowup');
  const down = KEYS.has('s') || KEYS.has('arrowdown');
  const left = KEYS.has('a') || KEYS.has('arrowleft');
  const right = KEYS.has('d') || KEYS.has('arrowright');
  const brake = KEYS.has(' ');
  const boost = KEYS.has('shift');

  const speed = Math.hypot(player.vx, player.vy);
  const canBoost = player.rage > 25;
  const boosting = boost && canBoost;

  const turnRate = brake ? player.driftTurn : player.turn;
  const turnAmt = (right ? 1 : 0) - (left ? 1 : 0);
  player.angle += turnAmt * turnRate * dt * (0.5 + clamp(speed / 220, 0.3, 1.2));

  let drive = 0;
  if (up) drive += 1;
  if (down) drive -= 0.72;

  const accel = player.accel * (boosting ? 1.35 : 1);
  player.vx += Math.cos(player.angle) * drive * accel * dt;
  player.vy += Math.sin(player.angle) * drive * accel * dt;

  const max = boosting ? player.boostSpeed : player.maxSpeed;
  const newSpeed = Math.hypot(player.vx, player.vy);
  if (newSpeed > max) {
    const k = max / newSpeed;
    player.vx *= k;
    player.vy *= k;
  }

  const fr = brake ? player.brakeFriction : player.friction;
  player.vx *= fr;
  player.vy *= fr;

  if (boosting) {
    player.rage = Math.max(0, player.rage - 24 * dt);
  } else {
    player.rage = Math.max(0, player.rage - 5.6 * dt);
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  if (player.x < WORLD.margin) {
    player.x = WORLD.margin;
    player.vx *= -0.45;
  }
  if (player.x > WORLD.w - WORLD.margin) {
    player.x = WORLD.w - WORLD.margin;
    player.vx *= -0.45;
  }
  if (player.y < WORLD.margin + 50) {
    player.y = WORLD.margin + 50;
    player.vy *= -0.45;
  }
  if (player.y > WORLD.h - WORLD.margin) {
    player.y = WORLD.h - WORLD.margin;
    player.vy *= -0.45;
  }

  comboTimer -= dt;
  if (comboTimer <= 0) combo = 1;

  for (const shelf of aisles) collideRect(shelf, dt);
  for (const t of targets) updateTarget(t, dt);

  for (let i = targets.length - 1; i >= 0; i -= 1) {
    const t = targets[i];
    const dx = t.x - player.x;
    const dy = t.y - player.y;
    const dist = Math.hypot(dx, dy);
    const minDist = t.radius + player.radius;
    if (dist < minDist) {
      const nx = dx / (dist || 0.001);
      const ny = dy / (dist || 0.001);
      const relSpeed = Math.max(0, (player.vx * nx + player.vy * ny) - (t.vx * nx + t.vy * ny));
      const impact = relSpeed * (1 + player.rage / 100);

      const push = (minDist - dist + 1) * 0.7;
      player.x -= nx * push;
      player.y -= ny * push;

      player.vx *= 0.89;
      player.vy *= 0.89;
      t.vx += nx * relSpeed * 1.15;
      t.vy += ny * relSpeed * 1.15;

      t.hp -= impact * 0.05;
      player.hitFlash = 0.12;
      player.rage = clamp(player.rage + 7 + relSpeed * 0.018, 0, 100);

      if (t.hp <= 0) {
        combo += 0.12;
        comboTimer = 2.3;
        const points = Math.round(t.value * combo);
        score += points;
        player.rage = clamp(player.rage + 12, 0, 100);
        targets.splice(i, 1);
        spawnTarget();
      }
    }
  }

  player.hitFlash = Math.max(0, player.hitFlash - dt * 1.6);
  updateHud();
}

function collideRect(rect) {
  const nearestX = clamp(player.x, rect.x, rect.x + rect.w);
  const nearestY = clamp(player.y, rect.y, rect.y + rect.h);
  const dx = player.x - nearestX;
  const dy = player.y - nearestY;
  const d2 = dx * dx + dy * dy;
  if (d2 < player.radius * player.radius) {
    const d = Math.sqrt(d2) || 0.001;
    const nx = dx / d;
    const ny = dy / d;
    const depth = player.radius - d;
    player.x += nx * depth;
    player.y += ny * depth;
    const dot = player.vx * nx + player.vy * ny;
    if (dot < 0) {
      player.vx -= nx * dot * 1.2;
      player.vy -= ny * dot * 1.2;
    }
    player.vx *= 0.94;
    player.vy *= 0.94;
  }
}

function updateTarget(t, dt) {
  t.wobble += dt * 1.8;

  if (t.type === 'shopper') {
    const dx = t.x - player.x;
    const dy = t.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 210) {
      const nx = dx / (d || 0.001);
      const ny = dy / (d || 0.001);
      t.vx += nx * 65 * dt;
      t.vy += ny * 65 * dt;
    }
  }

  t.x += t.vx * dt;
  t.y += t.vy * dt;
  t.vx *= 0.985;
  t.vy *= 0.985;

  if (t.x < 62 || t.x > WORLD.w - 62) t.vx *= -0.8;
  if (t.y < 82 || t.y > WORLD.h - 62) t.vy *= -0.8;

  t.x = clamp(t.x, 62, WORLD.w - 62);
  t.y = clamp(t.y, 82, WORLD.h - 62);
}

function draw() {
  drawStore();

  for (const t of targets) {
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius + Math.sin(t.wobble) * 0.5, 0, Math.PI * 2);
    ctx.fill();

    const hpPct = clamp(t.hp / t.maxHp, 0, 1);
    ctx.fillStyle = '#161d2e';
    ctx.fillRect(t.x - 15, t.y - t.radius - 10, 30, 4);
    ctx.fillStyle = hpPct > 0.45 ? '#4ad37f' : '#ff8b67';
    ctx.fillRect(t.x - 15, t.y - t.radius - 10, 30 * hpPct, 4);
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  ctx.fillStyle = player.hitFlash > 0 ? '#ff6f47' : '#5ec5ff';
  ctx.fillRect(-14, -12, 28, 24);
  ctx.fillStyle = '#e6f6ff';
  ctx.fillRect(-10, -18, 20, 7);
  ctx.fillStyle = '#84e4ff';
  ctx.fillRect(8, -8, 11, 16);
  ctx.restore();

  if (gameOver) {
    ctx.fillStyle = 'rgba(8,10,16,0.68)';
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui';
    ctx.fillText('Run Over', WORLD.w / 2 - 130, WORLD.h / 2 - 35);
    ctx.font = 'bold 34px system-ui';
    ctx.fillText(`Final Score: ${score}`, WORLD.w / 2 - 140, WORLD.h / 2 + 20);
    ctx.font = '20px system-ui';
    ctx.fillText('Refresh to run it again', WORLD.w / 2 - 105, WORLD.h / 2 + 62);
  }
}

function drawStore() {
  const rageTint = player.rage / 100;
  ctx.fillStyle = `rgb(${24 + rageTint * 48},${33 - rageTint * 6},${50 - rageTint * 22})`;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  ctx.fillStyle = '#243149';
  ctx.fillRect(42, 82, WORLD.w - 84, WORLD.h - 124);

  ctx.fillStyle = '#384768';
  for (const shelf of aisles) {
    ctx.fillRect(shelf.x, shelf.y, shelf.w, shelf.h);
  }

  ctx.strokeStyle = '#87a0ca';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 82, WORLD.w - 84, WORLD.h - 124);

  ctx.fillStyle = '#9fb3d9';
  ctx.font = '18px system-ui';
  ctx.fillText('PRODUCE', 78, 110);
  ctx.fillText('AISLES', 560, 110);
  ctx.fillText('CHECKOUT', 1010, 110);
}

function updateHud() {
  scoreEl.textContent = String(score);
  comboEl.textContent = `x${combo.toFixed(1)}`;
  timeEl.textContent = String(Math.ceil(timeLeft));
  rageBar.value = player.rage;
  rageText.textContent = `${Math.round(player.rage)}%`;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
updateHud();
requestAnimationFrame(frame);
