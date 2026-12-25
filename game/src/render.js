// Canvas renderer: oblique neon city — extruded buildings with lit windows
// and signs, wet roads with reflections, canal harbor, animated landmarks.
import { WORLD, ROADS_X, ROADS_Y, ROAD_W, LANDMARKS } from './world.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
export { rr };

export function drawGround(c, cam, vw, vh) {
  c.fillStyle = '#171a33'; c.fillRect(cam.x, cam.y, vw, vh);
  // district tint blocks
  const tints = ['#1b1e3d', '#1e1838', '#16263a', '#211a3d'];
  for (let i = 0; i < ROADS_X.length; i++) for (let j = 0; j < ROADS_Y.length; j++) {
    c.fillStyle = tints[(i + j) % tints.length];
    c.fillRect(ROADS_X[i] + 70, ROADS_Y[j] + 70, 470, 470);
  }
  // harbor water
  const grad = c.createLinearGradient(0, 2480, 0, WORLD.h);
  grad.addColorStop(0, '#123a5e'); grad.addColorStop(1, '#0a1e3d');
  c.fillStyle = grad; c.fillRect(0, 2480, WORLD.w, WORLD.h - 2480);
  c.fillStyle = '#2c2f52'; c.fillRect(0, 2452, WORLD.w, 30); // quay
  // roads
  c.fillStyle = '#23253f';
  for (const x of ROADS_X) c.fillRect(x - ROAD_W / 2, 0, ROAD_W, 2480);
  for (const y of ROADS_Y) c.fillRect(0, y - ROAD_W / 2, WORLD.w, ROAD_W);
  // sidewalks glow edge
  c.strokeStyle = 'rgba(110,231,255,0.20)'; c.lineWidth = 3;
  for (const x of ROADS_X) { c.beginPath(); c.moveTo(x - ROAD_W / 2, 0); c.lineTo(x - ROAD_W / 2, 2480); c.stroke(); c.beginPath(); c.moveTo(x + ROAD_W / 2, 0); c.lineTo(x + ROAD_W / 2, 2480); c.stroke(); }
  for (const y of ROADS_Y) { c.beginPath(); c.moveTo(0, y - ROAD_W / 2); c.lineTo(WORLD.w, y - ROAD_W / 2); c.stroke(); c.beginPath(); c.moveTo(0, y + ROAD_W / 2); c.lineTo(WORLD.w, y + ROAD_W / 2); c.stroke(); }
  // lane dashes
  c.strokeStyle = 'rgba(255,225,150,0.55)'; c.lineWidth = 4; c.setLineDash([26, 30]);
  for (const x of ROADS_X) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 2480); c.stroke(); }
  for (const y of ROADS_Y) { c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD.w, y); c.stroke(); }
  c.setLineDash([]);
  // crosswalks
  c.fillStyle = 'rgba(240,244,255,0.35)';
  for (const x of ROADS_X) for (const y of ROADS_Y) {
    for (let i = -2; i <= 2; i++) { c.fillRect(x + i * 20 - 6, y - ROAD_W / 2 - 22, 12, 16); c.fillRect(x + i * 20 - 6, y + ROAD_W / 2 + 6, 12, 16); }
  }
}

export function drawWaterSparkle(c, t, cam, vw) {
  c.save();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 613) % WORLD.w) + Math.sin(t * 0.7 + i) * 18;
    const y = 2520 + ((i * 271) % 240);
    if (x < cam.x - 40 || x > cam.x + vw + 40) continue;
    c.fillStyle = `rgba(${i % 3 ? '110,231,255' : '255,93,143'},${0.16 + 0.14 * Math.sin(t * 2 + i * 1.7)})`;
    c.fillRect(x, y, 26 + (i % 4) * 12, 3);
  }
  // boats
  for (const [bx, by, col] of [[700, 2620, '#ff5d8f'], [1900, 2680, '#6ee7ff'], [3050, 2600, '#ffd166']]) {
    c.fillStyle = '#10142e'; rr(c, bx - 70, by - 16, 140, 34, 14); c.fill();
    c.strokeStyle = col; c.lineWidth = 3; rr(c, bx - 70, by - 16, 140, 34, 14); c.stroke();
    c.fillStyle = '#e8ecff'; c.fillRect(bx - 24, by - 34, 48, 20);
    c.fillStyle = col; c.beginPath(); c.arc(bx, by - 44, 5, 0, 7); c.fill();
  }
  c.restore();
}

export function drawBuilding(c, b, t) {
  const lift = b.tall;
  c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, b.x + 8, b.y + 10, b.w, b.h, 8); c.fill();
  // south face
  c.fillStyle = shade(b.color, -28); c.fillRect(b.x, b.y + b.h - lift * 0.4, b.w, lift * 0.4 + 6);
  // roof
  c.fillStyle = b.color; rr(c, b.x, b.y - lift * 0.4, b.w, b.h, 7); c.fill();
  c.strokeStyle = b.neon; c.globalAlpha = 0.75; c.lineWidth = 2.5;
  rr(c, b.x, b.y - lift * 0.4, b.w, b.h, 7); c.stroke(); c.globalAlpha = 1;
  // roof details
  c.fillStyle = 'rgba(255,255,255,0.10)';
  if (b.roof < 0.4) { c.beginPath(); c.arc(b.x + b.w * 0.7, b.y - lift * 0.4 + b.h * 0.3, 11, 0, 7); c.fill(); }
  else c.fillRect(b.x + 10, b.y - lift * 0.4 + 10, b.w * 0.34, 16);
  // lit windows on roof grid (read as facade lights from above)
  const cw = b.w / (b.cols + 0.6), ch = b.h / (b.rows + 0.6);
  for (let i = 0; i < b.cols; i++) for (let j = 0; j < b.rows; j++) {
    const v = b.windows[i * b.rows + j];
    if (v < 0.42) continue;
    const flick = v > 0.93 ? (Math.sin(t * 7 + v * 40) > 0 ? 1 : 0.25) : 1;
    c.fillStyle = v > 0.8 ? `rgba(110,231,255,${0.85 * flick})` : `rgba(255,214,130,${0.9 * flick})`;
    c.fillRect(b.x + 8 + i * cw, b.y - lift * 0.4 + 8 + j * ch, cw * 0.52, ch * 0.46);
  }
  if (b.sign) {
    c.save();
    c.fillStyle = 'rgba(8,10,30,0.72)';
    rr(c, b.x + 8, b.y - lift * 0.4 + b.h / 2 - 17, b.w - 16, 34, 8); c.fill();
    c.font = '900 21px system-ui, sans-serif'; c.textAlign = 'center';
    c.shadowColor = b.neon; c.shadowBlur = 15; c.fillStyle = b.neon;
    c.fillText(b.sign, b.x + b.w / 2, b.y - lift * 0.4 + b.h / 2 + 7);
    c.restore();
  }
  // striped awning along the street edge
  c.save(); c.beginPath(); c.rect(b.x, b.y + b.h - lift * 0.4 + 2, b.w, 9); c.clip();
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b.neon : '#e8ecff'; c.globalAlpha = 0.75; c.fillRect(b.x + i * (b.w / 8), b.y + b.h - lift * 0.4 + 2, b.w / 8, 9); }
  c.restore(); c.globalAlpha = 1;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawTree(c, tr, t) {
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(tr.x + 4, tr.y + 6, tr.r, tr.r * 0.55, 0, 0, 7); c.fill();
  const sway = Math.sin(t * 1.3 + tr.x * 0.01) * 2;
  c.fillStyle = tr.hue < 0.25 ? '#7a3b69' : '#1f5c46';
  c.beginPath(); c.arc(tr.x + sway, tr.y - 8, tr.r, 0, 7); c.fill();
  c.fillStyle = tr.hue < 0.25 ? '#ff8fab' : '#2e8b6a';
  c.beginPath(); c.arc(tr.x + sway - tr.r * 0.3, tr.y - 14, tr.r * 0.62, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,209,102,0.9)';
  c.beginPath(); c.arc(tr.x + sway + 5, tr.y - 12, 2.4, 0, 7); c.fill();
}

export function drawLamp(c, l, t) {
  const g = c.createRadialGradient(l.x, l.y, 2, l.x, l.y, 74);
  g.addColorStop(0, 'rgba(255,209,102,0.30)'); g.addColorStop(1, 'rgba(255,209,102,0)');
  c.fillStyle = g; c.beginPath(); c.arc(l.x, l.y, 74, 0, 7); c.fill();
  c.fillStyle = '#ffe9a3'; c.beginPath(); c.arc(l.x, l.y, 4, 0, 7); c.fill();
}

export function drawLandmark(c, l, t, festivalLit) {
  c.save(); c.translate(l.x, l.y);
  // plaza
  c.fillStyle = 'rgba(38,42,78,0.92)'; c.beginPath(); c.arc(0, 0, 168, 0, 7); c.fill();
  c.strokeStyle = l.color; c.lineWidth = 4; c.globalAlpha = 0.85;
  c.beginPath(); c.arc(0, 0, 168, 0, 7); c.stroke(); c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, 122, 0, 7); c.stroke();
  if (l.id === 'station') {
    c.fillStyle = '#3d3468'; rr(c, -130, -118, 260, 150, 12); c.fill();
    c.strokeStyle = '#ffd166'; c.lineWidth = 4; rr(c, -130, -118, 260, 150, 12); c.stroke();
    c.fillStyle = '#574b90'; rr(c, -130, -118, 260, 44, 12); c.fill();
    c.font = 'bold 30px system-ui'; c.textAlign = 'center'; c.fillStyle = '#ffe9a3';
    c.shadowColor = '#ffd166'; c.shadowBlur = 16; c.fillText('GRAND STATION', 0, -84); c.shadowBlur = 0;
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#6ee7ff' : '#ffd166'; rr(c, -108 + i * 46, -52, 32, 58, 14); c.fill(); }
    c.fillStyle = '#e8ecff'; c.beginPath(); c.arc(0, -142, 25, 0, 7); c.fill();
    c.strokeStyle = '#22223b'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, -142); c.lineTo(0, -158); c.moveTo(0, -142); c.lineTo(13, -136); c.stroke();
  } else if (l.id === 'market') {
    const cols = ['#ff5d8f', '#ffd166', '#52e6a8', '#6ee7ff', '#c792ff', '#ff9f5a'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39, x = Math.cos(a) * 108, y = Math.sin(a) * 92;
      c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, x - 36, y - 18, 76, 52, 9); c.fill();
      c.fillStyle = '#3a2a5e'; rr(c, x - 38, y - 26, 76, 52, 9); c.fill();
      // striped canopy roof
      c.save(); rr(c, x - 42, y - 38, 84, 32, 8); c.clip();
      for (let s = 0; s < 6; s++) { c.fillStyle = s % 2 ? cols[i % cols.length] : '#fff3e0'; c.fillRect(x - 42 + s * 14, y - 38, 14, 32); }
      c.restore();
      c.strokeStyle = cols[i % cols.length]; c.lineWidth = 3; rr(c, x - 42, y - 38, 84, 32, 8); c.stroke();
      c.fillStyle = '#ffe9a3';
      for (let gI = 0; gI < 4; gI++) { c.beginPath(); c.arc(x - 30 + gI * 20, y + 14, 6, 0, 7); c.fill(); }
    }
    c.font = 'bold 28px system-ui'; c.textAlign = 'center'; c.fillStyle = '#ffb3c8';
    c.shadowColor = '#ff5d8f'; c.shadowBlur = 16; c.fillText('OLD MARKET', 0, 8); c.shadowBlur = 0;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.15;
      c.fillStyle = cols[i % cols.length];
      c.beginPath(); c.arc(Math.cos(a) * 62, Math.sin(a) * 52 - 26, 7, 0, 7); c.fill();
    }
  } else if (l.id === 'dome') {
    const g = c.createRadialGradient(-30, -50, 10, 0, 0, 140);
    g.addColorStop(0, 'rgba(160,255,215,0.95)'); g.addColorStop(0.6, 'rgba(46,160,120,0.9)'); g.addColorStop(1, 'rgba(18,80,64,0.95)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 132, 0, 7); c.fill();
    c.strokeStyle = 'rgba(220,255,240,0.75)'; c.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(0, 0, Math.abs(i) * 36 + 8, 132, 0, 0, 7); c.stroke(); }
    for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(0, 0, i * 36, 0, 7); c.stroke(); }
    c.fillStyle = '#14532d';
    for (let i = 0; i < 9; i++) { const a = i * 2.4; c.beginPath(); c.arc(Math.cos(a) * 78, Math.sin(a) * 78, 17, 0, 7); c.fill(); }
    c.font = 'bold 27px system-ui'; c.textAlign = 'center'; c.fillStyle = '#d9ffe9';
    c.shadowColor = '#52e6a8'; c.shadowBlur = 15; c.fillText('BOTANICAL DOME', 0, 158); c.shadowBlur = 0;
  } else if (l.id === 'tower') {
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(16, 30, 92, 30, 0, 0, 7); c.fill();
    const grad = c.createLinearGradient(0, -330, 0, 40);
    grad.addColorStop(0, festivalLit ? '#6ee7ff' : '#3a4a7a'); grad.addColorStop(1, '#232a52');
    c.fillStyle = grad;
    c.beginPath(); c.moveTo(-58, 40); c.lineTo(-16, -300); c.lineTo(16, -300); c.lineTo(58, 40); c.closePath(); c.fill();
    c.strokeStyle = festivalLit ? '#bffbff' : '#6ee7ff'; c.lineWidth = 4; c.stroke();
    for (let i = 0; i < 7; i++) {
      const y = -40 - i * 38, w = 48 - i * 5;
      c.strokeStyle = ['#ff5d8f', '#ffd166', '#52e6a8', '#6ee7ff'][i % 4];
      c.globalAlpha = festivalLit ? 0.95 : 0.4; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); c.stroke(); c.globalAlpha = 1;
    }
    const pulse = 12 + Math.sin(t * 3) * 4;
    c.save(); c.shadowColor = '#6ee7ff'; c.shadowBlur = festivalLit ? 46 : 18;
    c.fillStyle = '#dffaff'; c.beginPath(); c.arc(0, -318, pulse, 0, 7); c.fill(); c.restore();
    if (festivalLit) {
      c.strokeStyle = 'rgba(110,231,255,0.5)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, -318); c.lineTo(-190 + Math.sin(t) * 60, -470); c.stroke();
      c.beginPath(); c.moveTo(0, -318); c.lineTo(190 + Math.cos(t) * 60, -470); c.stroke();
    }
    c.font = 'bold 29px system-ui'; c.textAlign = 'center'; c.fillStyle = '#bffbff';
    c.shadowColor = '#6ee7ff'; c.shadowBlur = 16; c.fillText('AURORA TOWER', 0, 86); c.shadowBlur = 0;
  } else if (l.id === 'ferris') {
    c.strokeStyle = '#8d7fc2'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(-72, 96); c.lineTo(0, -30); c.lineTo(72, 96); c.stroke();
    c.save(); c.translate(0, -62); c.rotate(t * 0.16);
    c.strokeStyle = '#c792ff'; c.lineWidth = 6; c.shadowColor = '#c792ff'; c.shadowBlur = 14;
    c.beginPath(); c.arc(0, 0, 118, 0, 7); c.stroke(); c.shadowBlur = 0;
    const cols = ['#ff5d8f', '#ffd166', '#52e6a8', '#6ee7ff'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, x = Math.cos(a) * 118, y = Math.sin(a) * 118;
      c.strokeStyle = 'rgba(200,180,255,0.6)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke();
      c.fillStyle = cols[i % 4]; rr(c, x - 15, y - 4, 30, 26, 7); c.fill();
    }
    c.restore();
    c.fillStyle = '#e8ddff'; c.beginPath(); c.arc(0, -62, 13, 0, 7); c.fill();
    c.font = 'bold 28px system-ui'; c.textAlign = 'center'; c.fillStyle = '#e4d4ff';
    c.shadowColor = '#c792ff'; c.shadowBlur = 15; c.fillText('HARBOR WHEEL', 0, 132); c.shadowBlur = 0;
  } else if (l.id === 'lighthouse') {
    c.fillStyle = 'rgba(255,233,163,0.16)';
    c.beginPath(); c.moveTo(0, -168);
    c.lineTo(Math.cos(t * 0.5) * 430, -168 + Math.sin(t * 0.5) * 130);
    c.lineTo(Math.cos(t * 0.5 + 0.32) * 430, -168 + Math.sin(t * 0.5 + 0.32) * 130);
    c.closePath(); c.fill();
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#e63950' : '#f4f1de';
      const w0 = 52 - i * 6, w1 = 46 - i * 6, y0 = 44 - i * 40;
      c.beginPath(); c.moveTo(-w0, y0); c.lineTo(-w1, y0 - 40); c.lineTo(w1, y0 - 40); c.lineTo(w0, y0); c.closePath(); c.fill();
    }
    c.fillStyle = '#22223b'; rr(c, -26, -196, 52, 40, 6); c.fill();
    c.save(); c.shadowColor = '#ffe9a3'; c.shadowBlur = 34; c.fillStyle = '#fff3c4';
    c.beginPath(); c.arc(0, -176, 14, 0, 7); c.fill(); c.restore();
    c.font = 'bold 27px system-ui'; c.textAlign = 'center'; c.fillStyle = '#ffe9a3';
    c.shadowColor = '#ffd166'; c.shadowBlur = 14; c.fillText('LIGHTHOUSE PIER', 0, 86); c.shadowBlur = 0;
  }
  c.restore();
}

export function drawPerson(c, x, y, color, hat, t, moving, scale = 1, facing = 1) {
  c.save(); c.translate(x, y); c.scale(scale * facing, scale);
  c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 16, 15, 6, 0, 0, 7); c.fill();
  const bob = moving ? Math.abs(Math.sin(t * 11)) * 3 : Math.sin(t * 2 + x) * 1.2;
  const leg = moving ? Math.sin(t * 11) * 8 : 0;
  c.strokeStyle = '#23233f'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 2 - bob); c.lineTo(-6 + leg, 16); c.stroke();
  c.beginPath(); c.moveTo(0, 2 - bob); c.lineTo(6 - leg, 16); c.stroke();
  c.fillStyle = color; rr(c, -11, -20 - bob, 22, 26, 9); c.fill();
  c.strokeStyle = color; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-10, -14 - bob); c.lineTo(-16, -2 - bob + (moving ? -leg * 0.7 : 0)); c.stroke();
  c.beginPath(); c.moveTo(10, -14 - bob); c.lineTo(16, -2 - bob + (moving ? leg * 0.7 : 0)); c.stroke();
  c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(0, -30 - bob, 11, 0, 7); c.fill();
  c.fillStyle = hat; c.beginPath(); c.arc(0, -34 - bob, 12, Math.PI, 0); c.fill();
  c.fillRect(-14, -35 - bob, 28, 4);
  c.fillStyle = '#22223b'; c.beginPath(); c.arc(4, -30 - bob, 1.8, 0, 7); c.fill();
  c.restore();
}

export function drawScooter(c, x, y, angle, t, rider) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(1.22, 1.22);
  c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(2, 10, 40, 13, 0, 0, 7); c.fill();
  // headlight cone
  const g = c.createRadialGradient(38, 0, 4, 120, 0, 120);
  g.addColorStop(0, 'rgba(255,240,190,0.35)'); g.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(36, -6); c.lineTo(150, -42); c.lineTo(150, 42); c.lineTo(36, 6); c.closePath(); c.fill();
  c.fillStyle = '#14142a';
  c.beginPath(); c.arc(-28, 0, 13, 0, 7); c.fill();
  c.beginPath(); c.arc(30, 0, 13, 0, 7); c.fill();
  c.fillStyle = '#9aa3c7';
  c.beginPath(); c.arc(-28, 0, 5, 0, 7); c.fill();
  c.beginPath(); c.arc(30, 0, 5, 0, 7); c.fill();
  c.fillStyle = '#ff2e7e'; rr(c, -36, -11, 66, 22, 11); c.fill();
  c.fillStyle = '#ff7ab0'; rr(c, -30, -11, 44, 9, 5); c.fill();
  c.fillStyle = '#2b2d42'; rr(c, -34, -8, 30, 16, 7); c.fill(); // seat
  c.strokeStyle = '#e8ecff'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(26, 0); c.lineTo(36, -14); c.stroke();
  c.beginPath(); c.moveTo(36, -14); c.lineTo(30, -22); c.moveTo(36, -14); c.lineTo(42, -20); c.stroke();
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(38, 0, 6, 0, 7); c.fill();
  c.fillStyle = '#ff3355'; c.beginPath(); c.arc(-38, 0, 4.5, 0, 7); c.fill();
  if (rider) {
    c.strokeStyle = '#23233f'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(-12, -4); c.lineTo(8, 8); c.stroke();
    c.beginPath(); c.moveTo(-12, 4); c.lineTo(8, -8); c.stroke();
    c.fillStyle = '#ffd166'; rr(c, -22, -13, 26, 26, 10); c.fill(); // jacket
    c.strokeStyle = '#ffd166'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(-2, -9); c.lineTo(30, -20); c.stroke();
    c.beginPath(); c.moveTo(-2, 9); c.lineTo(32, 18); c.stroke();
    c.fillStyle = '#6ee7ff'; c.beginPath(); c.arc(-8, 0, 13, 0, 7); c.fill(); // helmet
    c.fillStyle = '#dffaff'; c.beginPath(); c.arc(-4, -4, 6, 0, 7); c.fill();
    c.fillStyle = '#ff2e7e'; c.fillRect(-20, -3, 10, 6); // scarf tail
  }
  c.restore();
}

export function drawCar(c, car, t) {
  c.save(); c.translate(car.x, car.y); c.rotate(car.angle);
  c.fillStyle = 'rgba(0,0,0,0.4)'; rr(c, -44, -18, 92, 42, 12); c.fill();
  const g = c.createRadialGradient(48, 0, 4, 130, 0, 130);
  g.addColorStop(0, 'rgba(255,240,190,0.28)'); g.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(46, -12); c.lineTo(160, -40); c.lineTo(160, 40); c.lineTo(46, 12); c.closePath(); c.fill();
  c.fillStyle = car.color; rr(c, -48, -22, 96, 44, 13); c.fill();
  c.fillStyle = 'rgba(180,230,255,0.9)'; rr(c, -18, -17, 38, 34, 8); c.fill();
  c.fillStyle = car.color; rr(c, -6, -19, 12, 38, 4); c.fill();
  c.fillStyle = '#14142a';
  for (const [wx, wy] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) { c.beginPath(); c.arc(wx, wy, 9, 0, 7); c.fill(); }
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(47, -13, 5, 0, 7); c.arc(47, 13, 5, 0, 7); c.fill();
  c.fillStyle = '#ff3355'; c.beginPath(); c.arc(-47, -13, 4.5, 0, 7); c.arc(-47, 13, 4.5, 0, 7); c.fill();
  if (car.taxi) {
    c.fillStyle = '#ffd166'; rr(c, -12, -8, 24, 16, 4); c.fill();
    c.fillStyle = '#22223b'; c.font = 'bold 11px system-ui'; c.textAlign = 'center'; c.fillText('TAXI', 0, 4);
  }
  c.restore();
}

export function drawRoute(c, from, to, t) {
  c.save();
  c.strokeStyle = '#ffd166'; c.lineWidth = 6; c.lineCap = 'round';
  c.setLineDash([4, 22]); c.lineDashOffset = -t * 90;
  c.shadowColor = '#ffd166'; c.shadowBlur = 10;
  c.beginPath();
  // L-shaped route along streets reads like a real navigation line
  c.moveTo(from.x, from.y);
  c.lineTo(to.x, from.y);
  c.lineTo(to.x, to.y);
  c.stroke();
  c.setLineDash([]); c.shadowBlur = 0;
  const bob = Math.sin(t * 4) * 7;
  c.fillStyle = '#ffd166';
  c.beginPath();
  c.moveTo(to.x, to.y - 58 + bob); c.lineTo(to.x - 17, to.y - 92 + bob);
  c.lineTo(to.x + 17, to.y - 92 + bob); c.closePath(); c.fill();
  c.beginPath(); c.arc(to.x, to.y - 104 + bob, 21, 0, 7); c.fill();
  c.fillStyle = '#7a4a00'; c.font = 'bold 24px system-ui'; c.textAlign = 'center';
  c.fillText('★', to.x, to.y - 96 + bob);
  c.restore();
}

export function drawRain(c, cam, vw, vh, t, drops) {
  c.save(); c.strokeStyle = 'rgba(170,215,255,0.4)'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath();
  for (const d of drops) {
    const x = cam.x + ((d.x + t * 130) % (vw + 80));
    const y = cam.y + ((d.y + t * 620) % (vh + 80));
    c.moveTo(x, y); c.lineTo(x - 7, y + 22);
  }
  c.stroke(); c.restore();
}
