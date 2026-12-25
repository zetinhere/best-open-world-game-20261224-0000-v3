// Neon Harbor — Festival of Lights. Open-world neon port city: walk or ride
// a scooter through six districts, talk to locals, photograph landmarks,
// recover lantern batteries, race a checkpoint ring and light Aurora Tower.
import { WORLD, ROADS_X, ROADS_Y, LANDMARKS, NPCS, BATTERIES, CHECKPOINTS, PHOTO_SPOTS, QUESTS, buildCity } from './world.js';
import { drawGround, drawWaterSparkle, drawBuilding, drawTree, drawLamp, drawLandmark, drawPerson, drawScooter, drawCar, drawRoute, drawRain, rr } from './render.js';
import { drawMinimap, drawFullMap } from './map.js';
import { initAudio, sfx, updateAudio } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
let W = 1280, H = 720, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
window.addEventListener('resize', resize); resize();

const city = buildCity();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  mode: 'title', // title | play | pause | map | dialog | win
  t: 0, dayT: 0.72, raining: true, rainTimer: 26,
  x: 660, y: 900, vx: 0, vy: 0, angle: -Math.PI / 2, facing: 1, moving: false,
  riding: false, scooter: { x: 716, y: 900, angle: -Math.PI / 2 },
  quest: 0, photos: new Set(), batteries: BATTERIES.map((b) => ({ ...b, got: false })),
  gate: 0, raceTime: 0, raceBest: null, holdT: 0, festivalLit: false,
  stars: 0, coins: 0, flash: 0, toast: '', toastT: 0, dialog: null, dialogLine: 0,
  camX: 660, camY: 900, zoom: 1, shake: 0, fireworks: [], particles: [],
  startedAt: 0, finishedAt: 0,
};
const keys = new Set();
let mouse = { x: W / 2, y: H / 2 };

// traffic: cars loop the avenue grid in lanes
const CAR_COLORS = ['#e63950', '#457b9d', '#f4a261', '#2a9d8f', '#9b5de5', '#e9c46a', '#f15bb5'];
const cars = [];
for (let i = 0; i < 16; i++) {
  const vertical = i % 2 === 0;
  cars.push({
    vertical, lane: vertical ? ROADS_X[i % ROADS_X.length] : ROADS_Y[i % ROADS_Y.length],
    pos: 200 + ((i * 517) % 2000), dir: i % 4 < 2 ? 1 : -1,
    speed: 150 + (i % 5) * 34, color: CAR_COLORS[i % CAR_COLORS.length], taxi: i % 5 === 0,
    x: 0, y: 0, angle: 0, honked: 0,
  });
}
const peds = NPCS.map((n, i) => ({ ...n, homeX: n.x, homeY: n.y, phase: i * 1.7 }));
const wanderers = [];
for (let i = 0; i < 22; i++) {
  wanderers.push({
    x: ROADS_X[i % ROADS_X.length] + (i % 2 ? 74 : -74), y: 260 + ((i * 431) % 2050),
    dir: i % 2 ? 1 : -1, speed: 42 + (i % 4) * 11,
    color: CAR_COLORS[(i + 2) % CAR_COLORS.length], hat: CAR_COLORS[(i + 4) % CAR_COLORS.length],
  });
}
const rainDrops = Array.from({ length: 150 }, (_, i) => ({ x: (i * 197) % 1400, y: (i * 311) % 900 }));

function toast(msg, dur = 3.4) { S.toast = msg; S.toastT = dur; }
function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

function questTarget() {
  if (S.quest === 0) return { x: 560, y: 780, label: 'Mina' };
  if (S.quest === 1) {
    const next = PHOTO_SPOTS.find((id) => !S.photos.has(id));
    return next ? { ...landmark(next), label: landmark(next).name } : null;
  }
  if (S.quest === 2) { const b = S.batteries.find((v) => !v.got); return b ? { ...b, label: 'Battery' } : null; }
  if (S.quest === 3) return { x: 1245, y: 1445, label: 'Juno' };
  if (S.quest === 4) { const g = CHECKPOINTS[S.gate]; return g ? { ...g, label: `Gate ${S.gate + 1}` } : null; }
  if (S.quest === 5) return { x: 3180, y: 1400, label: 'Aurora Tower' };
  return null;
}

function advanceQuest() {
  S.quest++;
  sfx('quest');
  if (S.quest < QUESTS.length) toast(`✦ New quest: ${QUESTS[S.quest].title}`, 4.2);
}

function startDialog(npc) {
  S.mode = 'dialog'; S.dialog = npc; S.dialogLine = 0; sfx('talk');
}
function closeDialog() {
  const id = S.dialog?.id;
  S.mode = 'play'; S.dialog = null;
  if (id === 'mina' && S.quest === 0) advanceQuest();
  else if (id === 'juno' && S.quest === 3) {
    S.gate = 0; S.raceTime = 0; advanceQuest();
    toast('🏁 Checkpoint ring open! Ride through all 6 gold gates.', 4.5);
  }
}

function nearestNpc(maxD = 92) {
  let best = null, bd = maxD;
  for (const n of peds) { const d = Math.hypot(n.x - S.x, n.y - S.y); if (d < bd) { bd = d; best = n; } }
  return best;
}

function tryPhoto() {
  S.flash = 0.55; sfx('shutter');
  if (S.quest !== 1) { toast('📸 Click! A postcard of Neon Harbor.'); return; }
  for (const id of PHOTO_SPOTS) {
    const l = landmark(id);
    if (!S.photos.has(id) && Math.hypot(l.x - S.x, l.y - S.y) < 330) {
      S.photos.add(id); S.coins += 25;
      toast(`📸 ${l.name} photographed! (${S.photos.size}/3)  +25 coins`, 3.8);
      burst(l.x, l.y - 60, l.color, 26);
      if (S.photos.size >= 3) setTimeout(advanceQuest, 600);
      return;
    }
  }
  toast('📸 Too far — stand near a landmark plaza, then press C.');
}

function burst(x, y, color, n = 20) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 220;
    S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.9, color, r: 2.5 + Math.random() * 3.5 });
  }
}
function launchFirework() {
  const x = S.x + (Math.random() - 0.5) * 1100, y = S.y - 260 - Math.random() * 320;
  const colors = ['#ff5d8f', '#6ee7ff', '#ffd166', '#52e6a8', '#c792ff'];
  burst(x, y, colors[Math.floor(Math.random() * colors.length)], 42);
}

function interact() {
  if (S.mode === 'dialog') {
    S.dialogLine++;
    if (S.dialogLine >= S.dialog.lines.length) closeDialog(); else sfx('talk');
    return;
  }
  if (S.mode !== 'play') return;
  const npc = nearestNpc();
  if (npc && !S.riding) { startDialog(npc); return; }
  if (S.quest === 5 && Math.hypot(3180 - S.x, 1400 - S.y) < 190) return; // hold handled in update
  toast(S.riding ? 'Press F to hop off, then E to talk.' : 'Nothing here — follow the gold ★ route.');
}

function toggleRide() {
  if (S.mode !== 'play') return;
  if (S.riding) {
    S.riding = false;
    S.scooter = { x: S.x, y: S.y, angle: S.angle };
    S.x += Math.cos(S.angle + Math.PI / 2) * 44; S.y += Math.sin(S.angle + Math.PI / 2) * 44;
    toast('🛵 Parked. WASD to walk, E to talk.');
  } else if (Math.hypot(S.scooter.x - S.x, S.scooter.y - S.y) < 110) {
    S.riding = true; S.x = S.scooter.x; S.y = S.scooter.y; S.angle = S.scooter.angle;
    toast('🛵 Riding! WASD steer · Shift boost · F hop off');
    sfx('pickup');
  } else toast('🛵 Your scooter is where you parked it — check the pink dot on the minimap.');
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  initAudio();
  if (S.mode === 'title' && (k === 'enter' || k === ' ')) { startGame(); return; }
  if (k === 'm' && (S.mode === 'play' || S.mode === 'map')) { S.mode = S.mode === 'map' ? 'play' : 'map'; return; }
  if ((k === 'p' || k === 'escape') && (S.mode === 'play' || S.mode === 'pause')) { S.mode = S.mode === 'pause' ? 'play' : 'pause'; return; }
  if (k === 'e') interact();
  if (k === 'f') toggleRide();
  if (k === 'c' && S.mode === 'play') tryPhoto();
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => { mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('click', () => {
  initAudio();
  if (S.mode === 'title') startGame();
  else if (S.mode === 'dialog') interact();
  else if (S.mode === 'play') tryPhoto();
  else if (S.mode === 'win') { S.mode = 'play'; }
});

function startGame() {
  S.mode = 'play'; S.startedAt = S.t;
  toast('🌆 Festival night in Neon Harbor — find Mina at Grand Station!', 4.5);
}

function collideBuildings(nx, ny) {
  for (const b of city.buildings) {
    if (nx > b.x - 16 && nx < b.x + b.w + 16 && ny > b.y - 10 && ny < b.y + b.h + 18) return true;
  }
  for (const l of LANDMARKS) {
    if (l.id === 'dome' && Math.hypot(nx - l.x, ny - l.y) < 138) return true;
    if (l.id === 'tower' && Math.abs(nx - l.x) < 62 && ny > l.y - 40 && ny < l.y + 52) return true;
  }
  return false;
}

function update(dt) {
  S.t += dt;
  S.dayT = (S.dayT + dt / 240) % 1; // slow dusk→night→dawn cycle
  S.rainTimer -= dt;
  if (S.rainTimer <= 0) { S.raining = !S.raining; S.rainTimer = S.raining ? 30 : 20; if (S.mode === 'play') toast(S.raining ? '🌧 Rain returns to the harbor.' : '🌙 The rain eases — neon doubles in the puddles.'); }
  if (S.toastT > 0) S.toastT -= dt;
  if (S.flash > 0) S.flash -= dt * 1.6;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.4);

  // traffic always lives
  for (const car of cars) {
    car.pos += car.dir * car.speed * dt;
    const limit = car.vertical ? 2420 : WORLD.w - 80;
    if (car.pos > limit) car.pos = 60;
    if (car.pos < 40) car.pos = limit;
    const laneOff = car.dir > 0 ? 30 : -30;
    if (car.vertical) { car.x = car.lane + laneOff; car.y = car.pos; car.angle = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { car.x = car.pos; car.y = car.lane + laneOff; car.angle = car.dir > 0 ? 0 : Math.PI; }
    if (car.honked > 0) car.honked -= dt;
  }
  for (const p of wanderers) {
    p.y += p.dir * p.speed * dt;
    if (p.y > 2400) p.dir = -1; if (p.y < 140) p.dir = 1;
  }
  for (const n of peds) { n.x = n.homeX + Math.sin(S.t * 0.4 + n.phase) * 16; n.y = n.homeY + Math.cos(S.t * 0.33 + n.phase) * 10; }

  // particles
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; }
  S.particles = S.particles.filter((p) => p.life > 0);
  if (S.festivalLit && Math.random() < dt * 1.6) launchFirework();

  if (S.mode !== 'play' || shot) { updateAudio(dt, false, 0, S.raining); return; }

  // movement
  let ix = 0, iy = 0;
  if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1;
  if (keys.has('w') || keys.has('arrowup')) iy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) iy += 1;
  const boost = keys.has('shift');
  const maxSpeed = S.riding ? (boost ? 560 : 380) : (boost ? 265 : 185);
  const accel = S.riding ? 3.2 : 9;
  if (ix || iy) {
    const len = Math.hypot(ix, iy); ix /= len; iy /= len;
    S.vx += (ix * maxSpeed - S.vx) * Math.min(1, accel * dt);
    S.vy += (iy * maxSpeed - S.vy) * Math.min(1, accel * dt);
    const targetAngle = Math.atan2(iy, ix);
    let da = targetAngle - S.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    S.angle += da * Math.min(1, (S.riding ? 7 : 14) * dt);
    if (ix) S.facing = ix > 0 ? 1 : -1;
  } else {
    const damp = Math.max(0, 1 - (S.riding ? 1.7 : 9) * dt);
    S.vx *= damp; S.vy *= damp;
  }
  const speed = Math.hypot(S.vx, S.vy);
  S.moving = speed > 24;
  const nx = Math.max(36, Math.min(WORLD.w - 36, S.x + S.vx * dt));
  const ny = Math.max(36, Math.min(2440, S.y + S.vy * dt));
  const stuckInside = collideBuildings(S.x, S.y); // never trap the player
  if (stuckInside || !collideBuildings(nx, S.y)) S.x = nx; else S.vx *= 0.3;
  if (stuckInside || !collideBuildings(S.x, ny)) S.y = ny; else S.vy *= 0.3;
  if (S.riding) S.scooter = { x: S.x, y: S.y, angle: S.angle };

  // traffic bumps: honk + slow, never a hard fail
  for (const car of cars) {
    if (Math.hypot(car.x - S.x, car.y - S.y) < 58) {
      if (car.honked <= 0) { sfx('horn'); car.honked = 1.6; toast('🚕 Beep! Mind the traffic, courier!'); }
      S.vx += (S.x - car.x) * 3.2 * dt * 10; S.vy += (S.y - car.y) * 3.2 * dt * 10;
      S.shake = Math.min(0.6, S.shake + dt * 2);
    }
  }

  // pickups
  for (const st of city.stars) {
    if (!st.got && Math.hypot(st.x - S.x, st.y - S.y) < 52) {
      st.got = true; S.stars++; S.coins += 10; sfx('coin'); burst(st.x, st.y, '#ffd166', 14);
      toast(`⭐ Neon star ${S.stars}/24 · +10 coins`);
    }
  }
  if (S.quest === 2) {
    for (const b of S.batteries) {
      if (!b.got && Math.hypot(b.x - S.x, b.y - S.y) < 64) {
        b.got = true; sfx('pickup'); burst(b.x, b.y, '#52e6a8', 24);
        const n = S.batteries.filter((v) => v.got).length;
        toast(`🔋 Lantern battery ${n}/5 recovered!`, 3.6);
        if (n >= 5) setTimeout(advanceQuest, 600);
      }
    }
  }
  if (S.quest === 4) {
    S.raceTime += dt;
    const g = CHECKPOINTS[S.gate];
    if (g && Math.hypot(g.x - S.x, g.y - S.y) < 96) {
      S.gate++; sfx('gate'); burst(g.x, g.y, '#ffd166', 30);
      if (S.gate >= CHECKPOINTS.length) {
        S.raceBest = S.raceTime;
        toast(`🏁 Ring complete in ${S.raceTime.toFixed(1)}s! Now — Aurora Tower.`, 4.5);
        setTimeout(advanceQuest, 500);
      } else toast(`🏁 Gate ${S.gate}/6 · ${S.raceTime.toFixed(1)}s`);
    }
  }
  if (S.quest === 5) {
    const near = Math.hypot(3180 - S.x, 1400 - S.y) < 190;
    if (near && keys.has('e')) {
      S.holdT += dt;
      if (Math.random() < dt * 8) burst(3180 + (Math.random() - 0.5) * 90, 1330, '#6ee7ff', 6);
      if (S.holdT >= 2.2 && !S.festivalLit) {
        S.festivalLit = true; S.finishedAt = S.t; sfx('festival');
        for (let i = 0; i < 6; i++) setTimeout(launchFirework, i * 260);
        S.quest = 6; S.mode = 'win';
      }
    } else S.holdT = Math.max(0, S.holdT - dt * 1.5);
  }

  // camera
  const lookX = S.x + S.vx * 0.32, lookY = S.y + S.vy * 0.32;
  S.camX += (lookX - S.camX) * Math.min(1, 5 * dt);
  S.camY += (lookY - S.camY) * Math.min(1, 5 * dt);
  const targetZoom = S.riding ? 0.86 : 1.02;
  if (!shot) S.zoom += (targetZoom - S.zoom) * Math.min(1, 2.2 * dt);
  updateAudio(dt, S.riding && speed > 40, speed, S.raining);
}

// ---------- drawing ----------
function panel(x, y, w, h, alpha = 0.78) {
  c.fillStyle = `rgba(10,13,34,${alpha})`; rr(c, x, y, w, h, 14); c.fill();
  c.strokeStyle = 'rgba(140,160,255,0.45)'; c.lineWidth = 2; rr(c, x, y, w, h, 14); c.stroke();
}
function text(str, x, y, size, color = '#e8ecff', align = 'left', weight = '600') {
  c.font = `${weight} ${size}px system-ui, sans-serif`; c.textAlign = align; c.fillStyle = color;
  c.fillText(str, x, y);
}

function drawWorld() {
  const vw = W / S.zoom, vh = H / S.zoom;
  const camX = Math.max(0, Math.min(WORLD.w - vw, S.camX - vw / 2)) + (S.shake ? (Math.random() - 0.5) * S.shake * 14 : 0);
  const camY = Math.max(-60, Math.min(WORLD.h - vh, S.camY - vh / 2));
  c.save();
  c.scale(S.zoom, S.zoom);
  c.translate(-camX, -camY);
  drawGround(c, { x: camX, y: camY }, vw, vh);
  drawWaterSparkle(c, S.t, { x: camX }, vw);
  const inView = (x, y, m = 260) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m;
  for (const l of city.lamps) if (inView(l.x, l.y, 120)) drawLamp(c, l, S.t);
  for (const tr of city.trees) if (inView(tr.x, tr.y, 80)) drawTree(c, tr, S.t);

  // route under actors
  const target = questTarget();
  if (target && S.mode !== 'title') drawRoute(c, { x: S.x, y: S.y }, target, S.t);

  // pickups
  for (const st of city.stars) {
    if (st.got || !inView(st.x, st.y, 80)) continue;
    const bob = Math.sin(S.t * 3 + st.x) * 6;
    c.save(); c.shadowColor = '#ffd166'; c.shadowBlur = 16; c.fillStyle = '#ffd166';
    c.font = '34px system-ui'; c.textAlign = 'center'; c.fillText('★', st.x, st.y + bob); c.restore();
  }
  if (S.quest >= 2) for (const b of S.batteries) {
    if (b.got || !inView(b.x, b.y, 100)) continue;
    const bob = Math.sin(S.t * 3.4 + b.x) * 7;
    c.save(); c.shadowColor = '#52e6a8'; c.shadowBlur = 22;
    c.fillStyle = '#123b2e'; rr(c, b.x - 17, b.y - 26 + bob, 34, 50, 8); c.fill();
    c.strokeStyle = '#52e6a8'; c.lineWidth = 3; rr(c, b.x - 17, b.y - 26 + bob, 34, 50, 8); c.stroke();
    c.fillStyle = '#52e6a8'; c.fillRect(b.x - 7, b.y - 34 + bob, 14, 9);
    c.font = 'bold 24px system-ui'; c.textAlign = 'center'; c.fillText('⚡', b.x, b.y + 9 + bob);
    c.restore();
  }
  if (S.quest === 4) CHECKPOINTS.forEach((g, i) => {
    if (i < S.gate) return;
    const active = i === S.gate;
    c.save();
    c.strokeStyle = active ? '#ffd166' : 'rgba(255,209,102,0.35)';
    c.lineWidth = active ? 7 : 4; c.shadowColor = '#ffd166'; c.shadowBlur = active ? 20 : 0;
    c.beginPath(); c.arc(g.x, g.y, 82 + (active ? Math.sin(S.t * 4) * 6 : 0), 0, 7); c.stroke();
    c.fillStyle = active ? '#ffd166' : 'rgba(255,209,102,0.5)';
    c.font = 'bold 40px system-ui'; c.textAlign = 'center'; c.fillText(String(i + 1), g.x, g.y - 96);
    c.restore();
  });

  // depth-sorted actors + buildings + landmarks
  const drawables = [];
  for (const b of city.buildings) if (inView(b.x + b.w / 2, b.y + b.h / 2, 300)) drawables.push({ y: b.y + b.h, fn: () => drawBuilding(c, b, S.t) });
  for (const l of LANDMARKS) if (inView(l.x, l.y, 560)) drawables.push({ y: l.y + 60, fn: () => drawLandmark(c, l, S.t, S.festivalLit) });
  for (const car of cars) if (inView(car.x, car.y, 220)) drawables.push({ y: car.y + 20, fn: () => drawCar(c, car, S.t) });
  for (const p of wanderers) if (inView(p.x, p.y, 80)) drawables.push({ y: p.y, fn: () => drawPerson(c, p.x, p.y, p.color, p.hat, S.t, true, 0.92, 1) });
  for (const n of peds) if (inView(n.x, n.y, 120)) drawables.push({
    y: n.y, fn: () => {
      drawPerson(c, n.x, n.y, n.color, n.hat, S.t + n.phase, false, 1.08, 1);
      const isTarget = (S.quest === 0 && n.id === 'mina') || (S.quest === 3 && n.id === 'juno');
      c.font = 'bold 17px system-ui'; c.textAlign = 'center';
      const label = `${isTarget ? '★ ' : ''}${n.name.split(' ')[0]}`;
      const tw = c.measureText(label).width + 18;
      c.fillStyle = 'rgba(10,13,34,0.82)'; rr(c, n.x - tw / 2, n.y - 86, tw, 26, 9); c.fill();
      c.fillStyle = isTarget ? '#ffd166' : '#e8ecff'; c.fillText(label, n.x, n.y - 67);
      if (isTarget) { c.fillStyle = '#ffd166'; c.font = 'bold 26px system-ui'; c.fillText('!', n.x, n.y - 96 + Math.sin(S.t * 4) * 4); }
    },
  });
  if (!S.riding) drawables.push({ y: S.scooter.y, fn: () => drawScooter(c, S.scooter.x, S.scooter.y, S.scooter.angle, S.t, false) });
  drawables.push({
    y: S.y + 160, fn: () => {
      if (S.riding) drawScooter(c, S.x, S.y, S.angle, S.t, true);
      else drawPerson(c, S.x, S.y, '#ffd166', '#ff2e7e', S.t, S.moving, 1.22, S.facing);
      // player ring + label
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(S.x, S.y + 20, 30, 12, 0, 0, 7); c.stroke();
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // particles
  for (const p of S.particles) {
    c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;

  // day-cycle tint + vignette
  const night = 0.5 + 0.5 * Math.cos((S.dayT - 0.72) * Math.PI * 2);
  c.fillStyle = `rgba(24,16,64,${0.10 + night * 0.16})`;
  c.fillRect(camX, camY, vw, vh);
  if (S.raining) drawRain(c, { x: camX, y: camY }, vw, vh, S.t, rainDrops);
  c.restore();

  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,6,20,0.42)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(0.85, S.flash)})`; c.fillRect(0, 0, W, H); }
}

function progressText() {
  if (S.quest === 1) return `  ·  📸 ${S.photos.size}/3`;
  if (S.quest === 2) return `  ·  🔋 ${S.batteries.filter((b) => b.got).length}/5`;
  if (S.quest === 4) return `  ·  🏁 gate ${Math.min(S.gate + 1, 6)}/6 · ${S.raceTime.toFixed(1)}s`;
  return '';
}

function drawHUD() {
  const q = QUESTS[S.quest];
  panel(18, 18, 470, 92);
  text('✦ NEON HARBOR — FESTIVAL QUEST', 38, 48, 15, '#ffd166', 'left', '800');
  text(q.title + progressText(), 38, 78, 23, '#ffffff', 'left', '800');
  text(q.hint, 38, 100, 15.5, '#b9c4ff');
  // stats
  panel(18, 122, 300, 44);
  text(`⭐ ${S.stars}/24    🪙 ${S.coins}    ${S.riding ? '🛵 riding' : '🚶 on foot'}`, 36, 151, 18, '#e8ecff', 'left', '700');
  drawMinimap(c, W, S, questTarget());
  // controls footer
  panel(W / 2 - 430, H - 52, 860, 38, 0.62);
  text('WASD move · Shift run/boost · F scooter · E talk · C / click photo · M map · P pause', W / 2, H - 27, 17, '#dbe4ff', 'center', '600');
  // interact prompt
  if (S.mode === 'play') {
    const npc = nearestNpc();
    let prompt = '';
    if (npc && !S.riding) prompt = `E — Talk to ${npc.name}`;
    else if (!S.riding && Math.hypot(S.scooter.x - S.x, S.scooter.y - S.y) < 110) prompt = 'F — Ride your scooter 🛵';
    else if (S.quest === 1 && PHOTO_SPOTS.some((id) => !S.photos.has(id) && Math.hypot(landmark(id).x - S.x, landmark(id).y - S.y) < 330)) prompt = 'C — Photograph this landmark 📸';
    else if (S.quest === 5 && Math.hypot(3180 - S.x, 1400 - S.y) < 190) prompt = 'Hold E — Light the Aurora Tower ✦';
    if (prompt) {
      c.font = 'bold 20px system-ui';
      const tw = c.measureText(prompt).width + 44;
      panel(W / 2 - tw / 2, H - 118, tw, 46, 0.88);
      text(prompt, W / 2, H - 88, 20, '#ffd166', 'center', '800');
    }
    if (S.quest === 5 && S.holdT > 0) {
      panel(W / 2 - 170, H - 178, 340, 26, 0.85);
      c.fillStyle = '#6ee7ff'; rr(c, W / 2 - 160, H - 171, 320 * Math.min(1, S.holdT / 2.2), 12, 6); c.fill();
    }
  }
  if (S.toastT > 0 && S.toast) {
    c.font = 'bold 20px system-ui';
    const tw = Math.min(W - 60, c.measureText(S.toast).width + 48);
    panel(W / 2 - tw / 2, 126, tw, 48, 0.9);
    text(S.toast, W / 2, 157, 20, '#ffffff', 'center', '700');
  }
}

function drawDialog() {
  const n = S.dialog; if (!n) return;
  const w = Math.min(860, W - 80), x = (W - w) / 2, y = H - 250;
  panel(x, y, w, 158, 0.94);
  c.fillStyle = n.color; c.beginPath(); c.arc(x + 58, y + 62, 34, 0, 7); c.fill();
  c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(x + 58, y + 50, 20, 0, 7); c.fill();
  c.fillStyle = n.hat; c.beginPath(); c.arc(x + 58, y + 42, 22, Math.PI, 0); c.fill(); c.fillRect(x + 32, y + 40, 52, 7);
  text(n.name, x + 112, y + 44, 24, '#ffd166', 'left', '800');
  // wrap line
  const words = n.lines[S.dialogLine].split(' ');
  let line = '', ly = y + 82;
  c.font = '600 20px system-ui';
  for (const word of words) {
    if (c.measureText(`${line} ${word}`).width > w - 150 && line) { text(line, x + 112, ly, 20, '#eef1ff'); ly += 28; line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) text(line, x + 112, ly, 20, '#eef1ff');
  text(`E / click ▸  (${S.dialogLine + 1}/${n.lines.length})`, x + w - 24, y + 138, 16, '#9fb0ff', 'right', '700');
}

function drawTitle() {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(8,10,34,0.25)'); g.addColorStop(0.72, 'rgba(8,10,34,0.55)'); g.addColorStop(1, 'rgba(8,10,34,0.88)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  c.save();
  c.font = '900 92px system-ui, sans-serif';
  c.shadowColor = '#ff2e7e'; c.shadowBlur = 34; c.fillStyle = '#ffffff';
  c.fillText('NEON HARBOR', W / 2, 168);
  c.shadowColor = '#6ee7ff'; c.shadowBlur = 26; c.fillStyle = '#bffbff';
  c.font = '800 40px system-ui, sans-serif';
  c.fillText('✦  FESTIVAL OF LIGHTS  ✦', W / 2, 224);
  c.restore();
  text('An open-world port city at night — walk it, ride it, photograph it, light it.', W / 2, 272, 22, '#e8ecff', 'center', '600');
  const bw = 760, bx = (W - bw) / 2, by = H - 252;
  panel(bx, by, bw, 168, 0.88);
  text('🏮  6 districts · Grand Station · Old Market · Botanical Dome', W / 2, by + 42, 20, '#ffd9e8', 'center', '700');
  text('🎡  Harbor Wheel · Aurora Tower · Lighthouse Pier', W / 2, by + 74, 20, '#d9f6ff', 'center', '700');
  text('🛵  WASD move · F scooter · E talk · C photo · M map', W / 2, by + 106, 20, '#e8ecff', 'center', '700');
  const pulse = 0.75 + Math.sin(S.t * 4) * 0.25;
  c.globalAlpha = pulse;
  text('▶  Press ENTER or click to start festival night', W / 2, by + 146, 23, '#ffd166', 'center', '900');
  c.globalAlpha = 1;
}

function drawPause() {
  c.fillStyle = 'rgba(5,8,24,0.72)'; c.fillRect(0, 0, W, H);
  text('⏸  PAUSED', W / 2, H / 2 - 60, 54, '#ffffff', 'center', '900');
  text('Neon Harbor waits under the rain.', W / 2, H / 2 - 8, 22, '#b9c4ff', 'center');
  text('WASD move · Shift run/boost · F scooter · E talk · C photo · M map · P resume', W / 2, H / 2 + 44, 20, '#e8ecff', 'center', '700');
  text(`Quest: ${QUESTS[S.quest].title}   ·   ⭐ ${S.stars}/24   ·   🪙 ${S.coins}`, W / 2, H / 2 + 86, 20, '#ffd166', 'center', '700');
}

function drawFireworkRings() {
  const spots = [[150, 130, '#ff5d8f'], [W - 160, 110, '#6ee7ff'], [W / 2 - 430, 210, '#ffd166'], [W / 2 + 440, 230, '#52e6a8'], [210, 320, '#c792ff'], [W - 220, 340, '#ff9f5a']];
  spots.forEach(([cx, cy, col], idx) => {
    const phase = (S.t * 0.55 + idx * 0.37) % 1;
    const R = 26 + phase * 74;
    c.save(); c.globalAlpha = 1 - phase; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3.5;
    c.shadowColor = col; c.shadowBlur = 14;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + idx;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55);
      c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      c.stroke();
      c.beginPath(); c.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3.4, 0, 7); c.fill();
    }
    c.restore();
  });
}

function drawWin() {
  c.fillStyle = 'rgba(5,8,24,0.30)'; c.fillRect(0, 0, W, H);
  drawFireworkRings();
  const bw = 760, bx = 36, by = 44, cx = bx + bw / 2;
  panel(bx, by, bw, 292, 0.92);
  c.save(); c.textAlign = 'center';
  c.font = '900 52px system-ui'; c.shadowColor = '#ffd166'; c.shadowBlur = 28; c.fillStyle = '#ffffff';
  c.fillText('🎆 FESTIVAL OF LIGHTS!', cx, by + 74); c.restore();
  text('Aurora Tower burns bright and the whole harbor answers.', cx, by + 118, 22, '#e8ecff', 'center', '600');
  const mins = Math.max(0, S.finishedAt - S.startedAt);
  text(`📸 3 landmarks photographed    🔋 5 batteries recovered`, cx, by + 166, 21, '#d9f6ff', 'center', '700');
  text(`🏁 Checkpoint ring ${S.raceBest ? S.raceBest.toFixed(1) + 's' : '—'}    ⭐ ${S.stars}/24 neon stars    🪙 ${S.coins} coins`, cx, by + 202, 21, '#ffd9e8', 'center', '700');
  text(`Festival lit in ${Math.floor(mins / 60)}:${String(Math.floor(mins % 60)).padStart(2, '0')} — Mina, Juno and the whole city thank you.`, cx, by + 240, 19, '#b9c4ff', 'center');
  text('Click to keep free-roaming the glowing city ▸', cx, by + 278, 21, '#ffd166', 'center', '900');
}

function draw() {
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = '#0b1026'; c.fillRect(0, 0, W, H);
  drawWorld();
  if (S.mode === 'title') drawTitle();
  else {
    if (S.mode !== 'map' && S.mode !== 'win') drawHUD();
    if (S.mode === 'dialog') drawDialog();
    if (S.mode === 'map') drawFullMap(c, W, H, S, questTarget(), QUESTS[S.quest].title);
    if (S.mode === 'pause') drawPause();
    if (S.mode === 'win') drawWin();
  }
}

// ---------- screenshot staging (?shot=cover|map|market|festival|title) ----------
function stageShot(name) {
  S.t = 12.4;
  if (name === 'title') {
    S.mode = 'title'; S.x = 1980; S.y = 1330; S.camX = 1980; S.camY = 1230; S.zoom = 0.62;
    S.riding = true; S.angle = 0; S.scooter = { x: S.x, y: S.y, angle: 0 };
  } else if (name === 'cover') {
    // hero frame: courier on the pink scooter on the Skyline avenue,
    // Aurora Tower ahead, gold route + quest + minimap all readable
    S.mode = 'play'; S.quest = 5; S.photos = new Set(PHOTO_SPOTS);
    S.batteries.forEach((b) => { b.got = true; });
    S.stars = 14; S.coins = 215;
    S.x = 2620; S.y = 1630; S.camX = 2900; S.camY = 1380; S.zoom = 0.8;
    S.riding = true; S.angle = 0; S.vx = 0; S.vy = 0; S.scooter = { x: S.x, y: S.y, angle: 0 };
    toast('🏁 Checkpoint ring complete in 48.6s! Now — Aurora Tower.', 99);
  } else if (name === 'map') {
    S.mode = 'map'; S.quest = 2; S.batteries[0].got = true; S.batteries[1].got = true;
    S.x = 1980; S.y = 1330; S.camX = 1980; S.camY = 1260; S.zoom = 0.7; S.riding = true; S.angle = 0;
  } else if (name === 'market') {
    S.mode = 'dialog'; S.quest = 3;
    S.x = 1195; S.y = 1452; S.camX = 1360; S.camY = 1370; S.zoom = 0.92; S.facing = 1;
    S.stars = 9; S.coins = 140;
    S.riding = false; S.scooter = { x: 1120, y: 1520, angle: 0.4 };
    S.dialog = peds.find((n) => n.id === 'juno'); S.dialogLine = 0;
  } else if (name === 'festival') {
    S.mode = 'win'; S.quest = 6; S.festivalLit = true; S.raceBest = 48.6;
    S.stars = 14; S.coins = 215; S.startedAt = 0; S.finishedAt = 372;
    S.batteries.forEach((b) => { b.got = true; });
    S.x = 2880; S.y = 1630; S.camX = 2920; S.camY = 1400; S.zoom = 0.78;
    S.riding = true; S.angle = 0; S.scooter = { x: S.x, y: S.y, angle: 0 };
  }
  // settle traffic/peds to a lively frame, then re-freeze the staged pose
  const pose = { x: S.x, y: S.y, camX: S.camX, camY: S.camY, zoom: S.zoom, angle: S.angle };
  for (let i = 0; i < 30; i++) update(1 / 30);
  Object.assign(S, pose); S.vx = 0; S.vy = 0;
  if (S.riding) S.scooter = { x: S.x, y: S.y, angle: S.angle };
  if (name === 'cover') { S.mode = 'play'; S.toastT = 99; }
  if (name === 'festival') S.mode = 'win';
  if (name === 'map') S.mode = 'map';
  if (name === 'market') S.mode = 'dialog';
  if (name === 'title') S.mode = 'title';
}
if (shot) stageShot(shot);

window.__game = { S, questTarget, startGame, tryPhoto, toggleRide, interact, keys, landmark, advanceQuest, stageShot };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot || S.mode !== 'title') update(dt);
  else { S.t += dt; for (const car of cars) { car.pos += car.dir * car.speed * dt; const limit = car.vertical ? 2420 : WORLD.w - 80; if (car.pos > limit) car.pos = 60; if (car.pos < 40) car.pos = limit; const o = car.dir > 0 ? 30 : -30; if (car.vertical) { car.x = car.lane + o; car.y = car.pos; car.angle = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else { car.x = car.pos; car.y = car.lane + o; car.angle = car.dir > 0 ? 0 : Math.PI; } } }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
