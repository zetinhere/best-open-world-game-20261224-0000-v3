// City map + minimap, drawn from the same world data as the streets.
import { WORLD, ROADS_X, ROADS_Y, LANDMARKS } from './world.js';
import { rr } from './render.js';

function drawCity(c, ox, oy, w, h, detailed) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const X = (v) => ox + v * sx, Y = (v) => oy + v * sy;
  c.fillStyle = '#141736'; rr(c, ox, oy, w, h, 14); c.fill();
  c.save(); rr(c, ox, oy, w, h, 14); c.clip();
  c.fillStyle = '#1d2148'; c.fillRect(ox, oy, w, h * 0.885);
  // district tint blocks between avenues
  const tints = ['#262a5e', '#2e2150', '#1c3350', '#33204e', '#1e2a52', '#2a1e4a'];
  const xs = [0, ...ROADS_X, 3800], ys = [0, ...ROADS_Y, 2480];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    c.fillStyle = tints[(i * 2 + j) % tints.length];
    c.fillRect(X(xs[i]) + 5, Y(ys[j]) + 5, X(xs[i + 1]) - X(xs[i]) - 10, Y(ys[j + 1]) - Y(ys[j]) - 10);
    if (detailed) {
      c.fillStyle = 'rgba(255,214,130,0.75)';
      for (let k = 0; k < 7; k++) c.fillRect(X(xs[i]) + 12 + ((k * 53 + i * 29) % Math.max(12, X(xs[i + 1]) - X(xs[i]) - 26)), Y(ys[j]) + 12 + ((k * 37 + j * 23) % Math.max(12, Y(ys[j + 1]) - Y(ys[j]) - 26)), 5, 5);
    }
  }
  c.fillStyle = '#0e2c4e'; c.fillRect(ox, Y(2480), w, h - (Y(2480) - oy));
  c.fillStyle = '#4a508c';
  for (const x of ROADS_X) c.fillRect(X(x) - 4, oy, 8, Y(2480) - oy);
  for (const y of ROADS_Y) c.fillRect(ox, Y(y) - 4, w, 8);
  if (detailed) {
    c.font = '800 19px system-ui'; c.textAlign = 'center'; c.fillStyle = 'rgba(110,231,255,0.85)';
    c.fillText('🌊  N E O N   H A R B O R  🌊', ox + w / 2, Y(2480) + (h - (Y(2480) - oy)) / 2 + 7);
    c.font = '700 14px system-ui'; c.fillStyle = 'rgba(200,210,255,0.55)';
    c.fillText('STATION QUARTER', X(780), Y(330));
    c.fillText('GLASS GARDENS', X(2580), Y(330));
    c.fillText('LANTERN MARKET', X(1380), Y(930));
    c.fillText('SKYLINE HEIGHTS', X(3180), Y(930));
  }
  for (const l of LANDMARKS) {
    c.fillStyle = l.color; c.beginPath(); c.arc(X(l.x), Y(l.y), detailed ? 9 : 5, 0, 7); c.fill();
    c.strokeStyle = '#0b1026'; c.lineWidth = 2; c.stroke();
    if (detailed) {
      c.font = 'bold 17px system-ui'; c.textAlign = 'center';
      c.fillStyle = '#0b1026';
      const tw = c.measureText(l.name).width + 16;
      rr(c, X(l.x) - tw / 2, Y(l.y) - 38, tw, 24, 8); c.fill();
      c.fillStyle = l.color; c.fillText(l.name, X(l.x), Y(l.y) - 21);
    }
  }
  c.restore();
  c.strokeStyle = 'rgba(140,160,255,0.55)'; c.lineWidth = 2; rr(c, ox, oy, w, h, 14); c.stroke();
  return { X, Y };
}

export function drawMinimap(c, W, state, target) {
  const w = 232, h = 172, ox = W - w - 18, oy = 18;
  const { X, Y } = drawCity(c, ox, oy, w, h, false);
  if (target) {
    c.strokeStyle = '#ffd166'; c.lineWidth = 2.5; c.setLineDash([5, 5]);
    c.beginPath(); c.moveTo(X(state.x), Y(state.y)); c.lineTo(X(target.x), Y(state.y)); c.lineTo(X(target.x), Y(target.y)); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#ffd166'; c.font = 'bold 16px system-ui'; c.textAlign = 'center';
    c.fillText('★', X(target.x), Y(target.y) + 6);
  }
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(state.x), Y(state.y), 6, 0, 7); c.fill();
  c.strokeStyle = '#ff2e7e'; c.lineWidth = 3; c.stroke();
  c.font = 'bold 12px system-ui'; c.textAlign = 'left'; c.fillStyle = 'rgba(230,236,255,0.9)';
  c.fillText('NEON HARBOR  ·  M = map', ox + 10, oy + h - 9);
}

export function drawFullMap(c, W, H, state, target, questTitle) {
  c.fillStyle = 'rgba(5,8,24,0.86)'; c.fillRect(0, 0, W, H);
  const h = Math.min(H - 150, 560), w = h * (WORLD.w / WORLD.h);
  const ox = (W - w) / 2, oy = (H - h) / 2 + 16;
  c.font = '900 36px system-ui'; c.textAlign = 'center'; c.fillStyle = '#e8ecff';
  c.fillText('🗺  NEON HARBOR — CITY MAP', W / 2, oy - 22);
  const { X, Y } = drawCity(c, ox, oy, w, h, true);
  if (target) {
    c.strokeStyle = '#ffd166'; c.lineWidth = 4; c.setLineDash([9, 8]);
    c.beginPath(); c.moveTo(X(state.x), Y(state.y)); c.lineTo(X(target.x), Y(state.y)); c.lineTo(X(target.x), Y(target.y)); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#ffd166'; c.font = 'bold 30px system-ui'; c.fillText('★', X(target.x), Y(target.y) + 11);
  }
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(state.x), Y(state.y), 9, 0, 7); c.fill();
  c.strokeStyle = '#ff2e7e'; c.lineWidth = 4; c.stroke();
  c.font = 'bold 15px system-ui'; c.fillStyle = '#ffffff'; c.fillText('YOU', X(state.x), Y(state.y) - 16);
  c.font = '600 19px system-ui'; c.fillStyle = '#ffd166';
  c.fillText(`Quest: ${questTitle}      ·      Press M to close`, W / 2, oy + h + 38);
}
