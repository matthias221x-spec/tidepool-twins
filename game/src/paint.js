// paint.js — procedural illustration for both panels. Each scene is
// painted twice from the same code: side 0 is the original, side 1 is
// the twin, where `diff(id)` flips exactly the seven details listed in
// scenes.js. Decor is seeded, so both panels share every bubble,
// speckle and background fish; only the differences move.

import { PANEL_W as W, PANEL_H as H } from './scenes.js';

/** Deterministic PRNG so the two panels get identical decor. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, width, cap = 'round') {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = cap; c.stroke();
}
function vgrad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

/** A rounded fish facing `dir` (+1 right, −1 left), with optional stripes. */
function fish(c, x, y, s, body, fin, dir = 1, stripes = 0, stripeCol = '#ffffff') {
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  // tail
  poly(c, [[-26, 0], [-46, -17], [-40, 0], [-46, 17]], fin);
  // body
  const g = c.createLinearGradient(0, -20, 0, 20);
  g.addColorStop(0, body); g.addColorStop(1, fin);
  ellipse(c, 0, 0, 34, 20, g);
  // dorsal fin
  poly(c, [[-12, -16], [4, -27], [16, -14]], fin);
  // stripes, clipped to the body
  if (stripes > 0) {
    c.save();
    c.beginPath(); c.ellipse(0, 0, 34, 20, 0, 0, TAU); c.clip();
    c.fillStyle = stripeCol;
    const xs = stripes === 3 ? [-16, 0, 16] : stripes === 2 ? [-10, 12] : [2];
    for (const sx of xs) {
      c.beginPath();
      c.moveTo(sx - 5, -22); c.quadraticCurveTo(sx + 4, 0, sx - 5, 22);
      c.lineTo(sx + 4, 22); c.quadraticCurveTo(sx + 12, 0, sx + 4, -22);
      c.closePath(); c.fill();
    }
    c.restore();
  }
  // pectoral fin + eye + mouth
  ellipse(c, 2, 7, 11, 6, fin, 0.6);
  circle(c, 20, -5, 4.6, '#ffffff');
  circle(c, 21.5, -5, 2.6, '#12303e');
  circle(c, 22.5, -6.2, 0.9, '#ffffff');
  c.beginPath(); c.arc(29, 3, 4.5, 0.4, 2.2);
  c.strokeStyle = 'rgba(18,48,62,0.65)'; c.lineWidth = 1.8; c.stroke();
  c.restore();
}

/** Branching staghorn coral from a base point. */
function coralBranch(c, x, y, h, color, tip, rand, lean = 0) {
  c.save(); c.translate(x, y);
  const branch = (bx, by, len, ang, w, depth) => {
    const ex = bx + Math.sin(ang) * len, ey = by - Math.cos(ang) * len;
    line(c, bx, by, ex, ey, color, w);
    circle(c, ex, ey, w * 0.62, depth === 0 ? tip : color);
    if (depth === 0) return;
    branch(ex, ey, len * 0.72, ang - 0.42 - rand() * 0.25, w * 0.72, depth - 1);
    branch(ex, ey, len * 0.78, ang + 0.36 + rand() * 0.25, w * 0.72, depth - 1);
    if (rand() > 0.55) branch(ex, ey, len * 0.6, ang + (rand() - 0.5) * 0.3, w * 0.6, depth - 1);
  };
  branch(0, 0, h * 0.42, lean, 11, 3);
  c.restore();
}

/** Wavy seaweed / kelp blade. */
function blade(c, x, yBase, h, w, color, t, phase) {
  c.beginPath();
  const seg = 7;
  for (let i = 0; i <= seg; i++) {
    const yy = yBase - (h * i) / seg;
    const sway = Math.sin(t * 0.9 + phase + i * 0.55) * (3 + i * 2.2);
    const xx = x + sway - w / 2 + (w * i) / (seg * 2.4);
    i ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
  }
  for (let i = seg; i >= 0; i--) {
    const yy = yBase - (h * i) / seg;
    const sway = Math.sin(t * 0.9 + phase + i * 0.55) * (3 + i * 2.2);
    c.lineTo(x + sway + w / 2 - (w * i) / (seg * 2.4), yy);
  }
  c.closePath(); c.fillStyle = color; c.fill();
}

/** Five-armed starfish with dotted texture. */
function starfish(c, x, y, r, color, dot, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * TAU - Math.PI / 2;
    const rad = i % 2 ? r * 0.48 : r;
    const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = color; c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2; c.stroke();
  circle(c, 0, 0, r * 0.16, dot);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU - Math.PI / 2;
    circle(c, Math.cos(ang) * r * 0.55, Math.sin(ang) * r * 0.55, r * 0.09, dot);
    circle(c, Math.cos(ang) * r * 0.82, Math.sin(ang) * r * 0.82, r * 0.07, dot);
  }
  c.restore();
}

/** A rock with a lit top edge. */
function rock(c, x, y, rx, ry, base, light) {
  ellipse(c, x, y, rx, ry, base);
  ellipse(c, x - rx * 0.18, y - ry * 0.38, rx * 0.72, ry * 0.55, light);
  ellipse(c, x + rx * 0.3, y + ry * 0.25, rx * 0.4, ry * 0.4, base);
}

/** Rising bubble field (seeded, identical on both panels). */
function bubbles(c, rand, t, n, x0, x1, yTop, yBot, tint = 'rgba(255,255,255,') {
  for (let i = 0; i < n; i++) {
    const bx = x0 + rand() * (x1 - x0);
    const speed = 14 + rand() * 26;
    const span = yBot - yTop;
    const by = yBot - ((rand() * span + t * speed) % span);
    const r = 2 + rand() * 5.5;
    c.beginPath(); c.arc(bx, by, r, 0, TAU);
    c.strokeStyle = tint + '0.55)'; c.lineWidth = 1.4; c.stroke();
    circle(c, bx - r * 0.35, by - r * 0.35, r * 0.28, tint + '0.8)');
  }
}

/** Speckled sand bed along the bottom. */
function sandBed(c, rand, y, top, bottom, speck) {
  c.fillStyle = vgrad(c, y, H, [[0, top], [1, bottom]]);
  c.beginPath(); c.moveTo(0, y + 14);
  for (let x = 0; x <= W; x += 38) c.quadraticCurveTo(x + 19, y + (rand() * 16 - 4), x + 38, y + 12);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  for (let i = 0; i < 260; i++) {
    const sx = rand() * W, sy = y + 16 + rand() * (H - y - 18);
    circle(c, sx, sy, 1 + rand() * 2.2, speck);
  }
}

/** Small background fish school. */
function school(c, rand, t, n, color, yBase, dir = 1) {
  for (let i = 0; i < n; i++) {
    const fx = 40 + rand() * (W - 80);
    const fy = yBase + (rand() - 0.5) * 90 + Math.sin(t * 1.4 + i * 1.7) * 4;
    const s = 0.32 + rand() * 0.3;
    c.save(); c.globalAlpha = 0.5 + rand() * 0.4;
    fish(c, fx, fy, s, color, color, dir);
    c.restore();
  }
}

/* ================= Scene 1 · Coral Reef ================= */
function paintReef(c, t, diff) {
  const rand = rng(1101);
  c.fillStyle = vgrad(c, 0, H, [[0, '#7fe3f2'], [0.45, '#2fb3d8'], [1, '#1273a8']]);
  c.fillRect(0, 0, W, H);
  // sun rays
  c.save(); c.globalAlpha = 0.16; c.fillStyle = '#fffbe8';
  for (let i = 0; i < 6; i++) {
    const rx = 40 + i * 105 + Math.sin(t * 0.3 + i) * 8;
    poly(c, [[rx, 0], [rx + 42, 0], [rx + 120, H * 0.72], [rx + 30, H * 0.72]], '#fffbe8');
  }
  c.restore();
  glow(c, 500, 30, 190, 'rgba(255,250,200,0.55)');
  // distant reef silhouettes
  c.fillStyle = 'rgba(16,94,140,0.55)';
  c.beginPath(); c.moveTo(0, 430);
  for (let x = 0; x <= W; x += 44) c.quadraticCurveTo(x + 22, 372 + rand() * 46, x + 44, 428);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  school(c, rand, t, 14, '#bfeaf7', 120, 1);
  school(c, rand, t, 9, '#8fd4ee', 250, -1);

  // turtle cruising top-right
  const tx = 512 + Math.sin(t * 0.5) * 7, ty = 84 + Math.cos(t * 0.7) * 5;
  ellipse(c, tx - 34, ty + 16, 17, 8, '#3f9e6e', 0.7);
  ellipse(c, tx + 30, ty + 18, 17, 8, '#3f9e6e', -0.6);
  ellipse(c, tx, ty, 44, 27, '#2e7d57');
  ellipse(c, tx, ty - 4, 36, 20, '#57b47e');
  for (const [ox, oy] of [[-18, -8], [2, -13], [20, -6], [-6, 2], [14, 4]])
    poly(c, [[tx + ox, ty + oy - 8], [tx + ox + 9, ty + oy], [tx + ox, ty + oy + 8], [tx + ox - 9, ty + oy]], '#2e7d57');
  circle(c, tx + 52, ty - 4, 11, '#57b47e');
  circle(c, tx + 56, ty - 7, 2.4, '#12303e');

  // hero fish
  fish(c, 148, 196 + Math.sin(t * 1.6) * 4, 1.25, '#ff8c42', '#e56b1f', 1,
    diff('clown-stripes') ? 2 : 3);
  if (!diff('tang-gone'))
    fish(c, 452, 148 + Math.cos(t * 1.4) * 4, 1.05, '#ffd93b', '#f0b429', -1);
  fish(c, 300, 120 + Math.sin(t * 1.2 + 2) * 5, 0.85, '#4dc9ff', '#1f8fd0', 1, 1, '#e8fbff');
  fish(c, 540, 262 + Math.sin(t * 1.5 + 1) * 4, 0.8, '#ff6b9d', '#d63d73', -1, 2, '#ffe3ee');
  fish(c, 210, 300 + Math.cos(t * 1.3) * 4, 0.7, '#9b7bff', '#6d4bd8', 1);

  // seahorse (turns around in the twin)
  const shDir = diff('seahorse-turn') ? -1 : 1;
  c.save(); c.translate(96, 356 + Math.sin(t * 1.1) * 4); c.scale(shDir, 1);
  c.strokeStyle = '#ffb703'; c.lineCap = 'round';
  c.lineWidth = 15; c.beginPath();
  c.moveTo(6, -34); c.quadraticCurveTo(24, -6, 10, 22);
  c.quadraticCurveTo(-2, 44, -18, 38); c.stroke();
  c.lineWidth = 9; c.beginPath();
  c.moveTo(-18, 38); c.quadraticCurveTo(-32, 32, -26, 18); c.stroke();
  circle(c, 4, -40, 13, '#ffb703');
  poly(c, [[12, -46], [34, -38], [12, -32]], '#fb8500'); // snout
  poly(c, [[-6, -52], [2, -66], [8, -50]], '#fb8500');   // coronet
  ellipse(c, -14, -8, 13, 7, 'rgba(251,133,0,0.85)', -0.7); // fin
  circle(c, 8, -43, 3, '#12303e');
  c.strokeStyle = 'rgba(180,90,0,0.55)'; c.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.arc(12 - i * 3, -18 + i * 13, 9 - i, -0.6, 1.8); c.stroke();
  }
  c.restore();

  // sand + rocks + corals
  sandBed(c, rand, 452, '#f7e3ac', '#e0bd78', 'rgba(160,120,50,0.35)');
  rock(c, 70, 478, 86, 40, '#5b7d8c', '#87a7b5');
  rock(c, 548, 484, 92, 42, '#54707f', '#7e9dab');
  rock(c, 318, 500, 110, 34, '#628695', '#8fb0bd');
  coralBranch(c, 58, 478, 150, '#ff6b9d', '#ffc2d6', rand, -0.12);
  coralBranch(c, 118, 492, 105, '#ff9f45', '#ffe0b3', rand, 0.15);
  coralBranch(c, 556, 476, 165, '#b388ff', '#e3d4ff', rand, 0.1);
  coralBranch(c, 498, 494, 95, '#ff6b6b', '#ffc9c9', rand, -0.18);
  // fan coral
  c.save(); c.translate(408, 486);
  for (let i = -4; i <= 4; i++) {
    c.strokeStyle = 'rgba(255,140,90,0.8)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(i * 9, -34, i * 15, -62 + Math.abs(i) * 5); c.stroke();
  }
  c.restore();
  // tube sponges
  for (const [sx, sh, col] of [[168, 52, '#ffd166'], [190, 38, '#f4a259'], [438, 46, '#c77dff']]) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(sx - 11, 502); c.lineTo(sx - 8, 502 - sh);
    c.quadraticCurveTo(sx, 496 - sh, sx + 8, 502 - sh);
    c.lineTo(sx + 11, 502); c.closePath(); c.fill();
    ellipse(c, sx, 500 - sh, 8, 3.4, 'rgba(0,0,0,0.3)');
  }
  for (let i = 0; i < 9; i++)
    blade(c, 24 + rand() * (W - 48), 512, 44 + rand() * 60, 9, i % 2 ? '#1f9d74' : '#27b585', t, i * 1.3);

  // anemone with a coloured heart
  const ax = 318, ay = 452;
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * TAU;
    const sway = Math.sin(t * 2 + i) * 3;
    line(c, ax + Math.cos(ang) * 8, ay + Math.sin(ang) * 5,
      ax + Math.cos(ang) * (30 + (i % 3) * 6) + sway, ay - 16 + Math.sin(ang) * 12,
      i % 2 ? '#ff8fab' : '#ffb3c6', 6);
    circle(c, ax + Math.cos(ang) * (30 + (i % 3) * 6) + sway, ay - 16 + Math.sin(ang) * 12, 4, '#ffe5ec');
  }
  ellipse(c, ax, ay - 8, 17, 11, diff('anemone-heart') ? '#2ee6a8' : '#ff477e');
  ellipse(c, ax, ay - 10, 8, 5, 'rgba(255,255,255,0.55)');

  // shell with (or without) its pearl
  const shellOpen = !diff('pearl-shell');
  c.save(); c.translate(214, 500);
  ellipse(c, 0, 8, 34, 15, '#f2a7c3');
  for (let i = -3; i <= 3; i++) line(c, 0, 10, i * 10, -2, 'rgba(190,90,130,0.6)', 2.4);
  c.save(); c.rotate(shellOpen ? -0.85 : -0.06); c.translate(-4, -4);
  ellipse(c, 4, -8, 34, 15, '#ffc7da');
  for (let i = -3; i <= 3; i++) line(c, 4, -6, 4 + i * 10, -18, 'rgba(190,90,130,0.55)', 2.4);
  c.restore();
  if (shellOpen) {
    glow(c, 2, -4, 26, 'rgba(255,255,255,0.75)');
    circle(c, 2, -4, 10, '#ffffff');
    circle(c, -2, -8, 3.4, '#ffe9f4');
  }
  c.restore();

  // crab, one claw raised (or not)
  const cx = 392, cy = 508;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
    line(c, cx + s * 16, cy + 2 + i * 3, cx + s * (34 + i * 5), cy + 12 + i * 2, '#d64541', 5);
  ellipse(c, cx, cy, 27, 17, '#e8544e');
  ellipse(c, cx, cy - 5, 20, 11, '#f2766b');
  const claw = (s, raised) => {
    const hx = cx + s * 34, hy = raised ? cy - 34 : cy - 8;
    line(c, cx + s * 18, cy - 4, hx, hy + 8, '#d64541', 7);
    circle(c, hx, hy, 13, '#e8544e');
    poly(c, [[hx, hy - 4], [hx + s * 17, hy - 15], [hx + s * 8, hy + 3]], '#f2766b');
  };
  claw(-1, false);
  claw(1, !diff('crab-claw'));
  line(c, cx - 8, cy - 14, cx - 10, cy - 26, '#d64541', 4);
  line(c, cx + 8, cy - 14, cx + 10, cy - 26, '#d64541', 4);
  circle(c, cx - 10, cy - 28, 5, '#ffffff'); circle(c, cx + 10, cy - 28, 5, '#ffffff');
  circle(c, cx - 10, cy - 28, 2.4, '#12303e'); circle(c, cx + 10, cy - 28, 2.4, '#12303e');

  starfish(c, 478, 490, 27, diff('starfish-hue') ? '#9b5de5' : '#ff8c42', '#ffe8d6', 0.4);
  starfish(c, 128, 516, 17, '#ef476f', '#ffd6e0', -0.3);
  // little shells scattered
  for (let i = 0; i < 12; i++) {
    const sx = 30 + rand() * (W - 60), sy = 496 + rand() * 34;
    ellipse(c, sx, sy, 7, 5, i % 2 ? '#fff1d6' : '#ffd6e0', rand());
  }
  bubbles(c, rand, t, 26, 10, W - 10, 30, 470);
}

/* ================= Scene 2 · Kelp Forest ================= */
function paintKelp(c, t, diff) {
  const rand = rng(2202);
  c.fillStyle = vgrad(c, 0, H, [[0, '#5fc9a7'], [0.5, '#1e7f74'], [1, '#0b4a52']]);
  c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.13; c.fillStyle = '#eaffea';
  for (let i = 0; i < 5; i++) {
    const rx = 70 + i * 120 + Math.sin(t * 0.25 + i * 2) * 10;
    poly(c, [[rx, 0], [rx + 36, 0], [rx + 100, H * 0.8], [rx + 16, H * 0.8]], '#eaffea');
  }
  c.restore();
  // far kelp silhouettes
  for (let i = 0; i < 12; i++)
    blade(c, 16 + i * 54 + rand() * 20, H, 330 + rand() * 170, 17, 'rgba(8,70,62,0.55)', t, i * 0.9);
  school(c, rand, t, 11, '#cdeeda', 96, -1);

  // jellyfish, spots or plain
  const jx = 150, jy = 138 + Math.sin(t * 0.9) * 6;
  glow(c, jx, jy, 74, 'rgba(255,183,213,0.4)');
  for (let i = -3; i <= 3; i++) {
    c.strokeStyle = 'rgba(255,158,199,0.85)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(jx + i * 11, jy + 18);
    c.bezierCurveTo(jx + i * 13 + Math.sin(t * 2 + i) * 6, jy + 48,
      jx + i * 9 - Math.sin(t * 2 + i) * 6, jy + 74, jx + i * 12, jy + 98);
    c.stroke();
  }
  c.beginPath(); c.arc(jx, jy + 16, 42, Math.PI, 0); c.closePath();
  c.fillStyle = 'rgba(255,158,199,0.92)'; c.fill();
  c.beginPath(); c.arc(jx, jy + 16, 42, Math.PI, 0);
  c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 3; c.stroke();
  if (!diff('jelly-spots'))
    for (const [ox, oy, r] of [[-22, -8, 7], [0, -20, 8], [22, -8, 7], [-11, 4, 5], [13, 4, 5]])
      circle(c, jx + ox, jy + oy, r, 'rgba(255,255,255,0.85)');
  ellipse(c, jx, jy + 14, 30, 8, 'rgba(214,64,130,0.5)');

  // hero fish + friends
  fish(c, 384, 182 + Math.sin(t * 1.5) * 4, 1.15, '#3a86ff', diff('fish-tail') ? '#ffbe0b' : '#ff5d8f', -1, 1, '#dbeafe');
  fish(c, 520, 120 + Math.cos(t * 1.3) * 4, 0.8, '#06d6a0', '#049e76', -1);
  fish(c, 268, 92 + Math.sin(t * 1.7 + 1) * 4, 0.72, '#ffd166', '#e09f3e', 1, 2, '#fff3d6');

  // anchor with a star badge
  c.save(); c.translate(542, 318); c.rotate(0.16);
  c.strokeStyle = '#5a4a3a'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -64); c.lineTo(0, 62); c.stroke();
  c.beginPath(); c.moveTo(-30, -38); c.lineTo(30, -38); c.stroke();
  c.beginPath(); c.arc(0, 6, 56, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
  poly(c, [[-58, 26], [-38, 20], [-46, 44]], '#5a4a3a');
  poly(c, [[58, 26], [38, 20], [46, 44]], '#5a4a3a');
  c.beginPath(); c.arc(0, -78, 13, 0, TAU);
  c.strokeStyle = '#7a6550'; c.lineWidth = 7; c.stroke();
  if (!diff('anchor-star')) starfish(c, 0, -14, 17, '#ffd166', '#fff3d6');
  c.restore();
  // rope trailing from the anchor ring
  c.strokeStyle = 'rgba(214,183,130,0.9)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(534, 238);
  c.bezierCurveTo(500, 190, 540, 150, 512, 104); c.stroke();

  // near kelp with air bladders
  for (let i = 0; i < 10; i++) {
    const kx = 26 + i * 64 + rand() * 22;
    blade(c, kx, H + 6, 380 + rand() * 150, 21, i % 2 ? '#14795c' : '#1b9468', t, i * 1.15);
    for (let b = 0; b < 4; b++) {
      const by = H - 70 - b * 92 - rand() * 30;
      ellipse(c, kx + Math.sin(t * 0.9 + i * 1.15 + b) * 9 + 12, by, 8, 11, '#e9c46a');
    }
  }
  // snail riding a kelp blade
  const snx = 252, sny = 300 + Math.sin(t * 0.9 + 2.2) * 3;
  ellipse(c, snx + 4, sny + 12, 26, 10, '#f4d8a0');
  circle(c, snx + 26, sny + 4, 8, '#f4d8a0');
  line(c, snx + 28, sny - 2, snx + 34, sny - 18, '#e0b978', 3.4);
  line(c, snx + 22, sny - 2, snx + 24, sny - 19, '#e0b978', 3.4);
  circle(c, snx + 34, sny - 19, 3.4, '#12303e');
  circle(c, snx + 24, sny - 20, 3.4, '#12303e');
  const shellCol = diff('snail-shell') ? '#3a86ff' : '#ef476f';
  circle(c, snx - 8, sny - 4, 21, shellCol);
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3.4;
  c.beginPath(); c.arc(snx - 8, sny - 4, 14, 0.4, 5.4); c.stroke();
  c.beginPath(); c.arc(snx - 8, sny - 4, 7.5, 2.2, 7.6); c.stroke();
  circle(c, snx - 8, sny - 4, 3, '#ffffff');

  // sea floor
  sandBed(c, rand, 470, '#cfe3b8', '#93b57e', 'rgba(70,110,60,0.35)');
  rock(c, 452, 492, 104, 44, '#4c6b5e', '#73907f');
  rock(c, 120, 500, 96, 38, '#54755f', '#7d9c85');
  rock(c, 300, 512, 80, 30, '#4c6b5e', '#73907f');
  for (let i = 0; i < 8; i++)
    blade(c, 30 + rand() * (W - 60), 526, 36 + rand() * 44, 8, '#1b9468', t, i * 1.6);

  // octopus on its rock
  const ox = 452, oy = 442;
  const octo = diff('octopus-hue') ? '#ff8c42' : '#9b5de5';
  const octoDark = diff('octopus-hue') ? '#e56b1f' : '#7b3fc9';
  for (let i = 0; i < 6; i++) {
    const sx = ox - 42 + i * 17;
    c.strokeStyle = octo; c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx, oy + 26);
    c.quadraticCurveTo(sx + Math.sin(t * 2 + i * 1.4) * 9, oy + 52, sx + (i - 2.5) * 7, oy + 66);
    c.stroke();
    circle(c, sx + (i - 2.5) * 7, oy + 66, 6.5, octoDark);
  }
  ellipse(c, ox, oy, 46, 42, octo);
  ellipse(c, ox - 12, oy - 20, 24, 16, 'rgba(255,255,255,0.28)', -0.4);
  for (const [px, py] of [[-26, -26], [18, -32], [30, -8], [-34, 2]])
    circle(c, ox + px, oy + py, 5, octoDark);
  circle(c, ox - 16, oy + 2, 9, '#ffffff'); circle(c, ox + 16, oy + 2, 9, '#ffffff');
  circle(c, ox - 15, oy + 3, 4.6, '#12303e'); circle(c, ox + 17, oy + 3, 4.6, '#12303e');
  circle(c, ox - 13.5, oy + 1, 1.6, '#ffffff'); circle(c, ox + 18.5, oy + 1, 1.6, '#ffffff');
  ellipse(c, ox - 30, oy + 14, 8, 5, 'rgba(255,150,170,0.75)');
  ellipse(c, ox + 30, oy + 14, 8, 5, 'rgba(255,150,170,0.75)');
  c.beginPath(); c.arc(ox, oy + 12, 9, 0.25, Math.PI - 0.25);
  c.strokeStyle = '#12303e'; c.lineWidth = 3; c.stroke();

  // clam with (or without) pearl
  c.save(); c.translate(150, 498);
  ellipse(c, 0, 10, 42, 17, '#8e6cc8');
  for (let i = -3; i <= 3; i++) line(c, 0, 12, i * 12, -2, 'rgba(70,40,120,0.55)', 2.6);
  c.save(); c.rotate(diff('clam-pearl') ? -0.08 : -0.8); c.translate(-6, -6);
  ellipse(c, 6, -10, 42, 17, '#b79ced');
  for (let i = -3; i <= 3; i++) line(c, 6, -8, 6 + i * 12, -22, 'rgba(70,40,120,0.5)', 2.6);
  c.restore();
  if (!diff('clam-pearl')) {
    glow(c, 2, -6, 30, 'rgba(255,255,255,0.8)');
    circle(c, 2, -6, 11, '#ffffff');
    circle(c, -2, -10, 3.6, '#e8f6ff');
  }
  c.restore();

  // urchins (one extra in the twin)
  const urchin = (ux, uy, r) => {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * TAU;
      line(c, ux, uy, ux + Math.cos(ang) * r, uy + Math.sin(ang) * r * 0.82, '#2b2140', 3.4);
    }
    circle(c, ux, uy, r * 0.42, '#46356b');
    circle(c, ux - 3, uy - 3, 2.2, '#cdbcf5');
  };
  urchin(248, 512, 24);
  urchin(560, 518, 20);
  if (diff('extra-urchin')) urchin(332, 502, 26);
  starfish(c, 70, 524, 16, '#ffd166', '#fff3d6', 0.2);
  bubbles(c, rand, t, 22, 10, W - 10, 26, 480);
}

/* ================= Scene 3 · Harbor Dawn ================= */
function paintHarbor(c, t, diff) {
  const rand = rng(3303);
  c.fillStyle = vgrad(c, 0, H, [[0, '#8ec9ee'], [0.42, '#f9d9a8'], [0.62, '#f7b98a'], [1, '#2e7fa8']]);
  c.fillRect(0, 0, W, H);
  // rising sun + glow
  glow(c, 452, 300, 210, 'rgba(255,214,140,0.75)');
  circle(c, 452, 300, 44, '#ffd97a');
  circle(c, 452, 300, 36, '#ffe9ad');
  // clouds
  const cloud = (x, y, s, col) => {
    c.fillStyle = col;
    for (const [ox, oy, r] of [[0, 0, 26], [26, 4, 20], [-27, 5, 19], [8, -12, 20]])
      circle(c, x + ox * s, y + oy * s, r * s, col);
    ellipse(c, x, y + 9 * s, 44 * s, 13 * s, col);
  };
  cloud(150 + Math.sin(t * 0.12) * 6, 74, 1, 'rgba(255,244,230,0.95)');
  cloud(420 + Math.cos(t * 0.1) * 7, 56, 0.8, 'rgba(255,238,224,0.9)');
  cloud(556, 150, 0.62, 'rgba(255,230,214,0.85)');
  cloud(268, 128, 0.55, 'rgba(255,240,226,0.8)');
  // distant headland
  c.fillStyle = 'rgba(94,116,152,0.75)';
  c.beginPath(); c.moveTo(0, 330);
  c.quadraticCurveTo(150, 268, 330, 322);
  c.quadraticCurveTo(480, 358, W, 330);
  c.lineTo(W, 380); c.lineTo(0, 380); c.closePath(); c.fill();

  // gulls (one missing in the twin)
  const gull = (x, y, s, flap) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.6 * s; c.lineCap = 'round';
    const lift = Math.sin(flap) * 7 * s;
    c.beginPath(); c.moveTo(x - 20 * s, y + lift);
    c.quadraticCurveTo(x - 8 * s, y - 8 * s, x, y);
    c.quadraticCurveTo(x + 8 * s, y - 8 * s, x + 20 * s, y + lift);
    c.stroke();
    ellipse(c, x, y + 2 * s, 9 * s, 4.6 * s, '#ffffff');
    circle(c, x + 10 * s, y, 3.6 * s, '#ffffff');
    poly(c, [[x + 13 * s, y - 1], [x + 20 * s, y + 1], [x + 13 * s, y + 2.4]], '#ffb703');
  };
  gull(180, 150 + Math.sin(t * 1.6) * 4, 1, t * 6);
  gull(262, 104 + Math.cos(t * 1.4) * 4, 0.8, t * 6 + 2);
  if (!diff('gull-gone')) gull(472, 108 + Math.sin(t * 1.5 + 1) * 4, 1.05, t * 6 + 4);
  gull(548, 196 + Math.sin(t * 1.3 + 3) * 4, 0.7, t * 6 + 1);

  // sea
  c.fillStyle = vgrad(c, 356, H, [[0, '#3d9bc4'], [1, '#16648f']]);
  c.fillRect(0, 356, W, H - 356);
  // sun glitter path
  for (let i = 0; i < 46; i++) {
    const gy = 364 + rand() * 150;
    const spread = 26 + (gy - 356) * 0.55;
    const gx = 452 + (rand() - 0.5) * spread * 2;
    c.strokeStyle = 'rgba(255,224,150,' + (0.35 + rand() * 0.45) + ')';
    c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(gx - 9 - rand() * 12, gy); c.lineTo(gx + 9 + rand() * 12, gy); c.stroke();
  }
  // wave crests
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const wx = rand() * W, wy = 372 + rand() * 150;
    const off = Math.sin(t * 1.6 + i * 2.1) * 5;
    c.beginPath(); c.arc(wx + off, wy, 13 + rand() * 12, Math.PI * 1.08, Math.PI * 1.72); c.stroke();
  }

  // lighthouse on its rock
  rock(c, 98, 396, 96, 40, '#5d6d7e', '#8595a6');
  const lx = 98;
  for (let i = 0; i < 5; i++) {
    const yTop = 150 + i * 42, wTop = 30 - i * 1.6, wBot = 30 - (i + 1) * 1.6;
    let col = i % 2 ? '#ffffff' : '#e63946';
    if (diff('lighthouse-band') && i === 1) col = '#1d7fb8';
    poly(c, [[lx - wTop, yTop], [lx + wTop, yTop], [lx + wBot, yTop + 42], [lx - wBot, yTop + 42]], col);
  }
  // lamp room
  c.fillStyle = '#274156'; c.fillRect(lx - 24, 126, 48, 10);
  glow(c, lx, 112, 52, 'rgba(255,240,180,0.8)');
  c.fillStyle = '#ffe9a3'; c.fillRect(lx - 15, 96, 30, 30);
  c.strokeStyle = '#274156'; c.lineWidth = 3.4; c.strokeRect(lx - 15, 96, 30, 30);
  line(c, lx, 96, lx, 126, '#274156', 3);
  poly(c, [[lx - 22, 96], [lx, 70], [lx + 22, 96]], '#c1121f');
  circle(c, lx, 66, 5, '#274156');
  // door + window on the tower
  c.fillStyle = '#274156';
  c.beginPath(); c.arc(lx, 348, 11, Math.PI, 0); c.rect(lx - 11, 348, 22, 22); c.fill();
  c.fillStyle = '#ffe9a3'; c.fillRect(lx - 7, 268, 14, 18);
  c.strokeStyle = '#274156'; c.lineWidth = 2.6; c.strokeRect(lx - 7, 268, 14, 18);

  // cottages on the quay (right)
  const cottage = (x, y, w, h, wall, roof, litWindows) => {
    c.fillStyle = wall; c.fillRect(x, y - h, w, h);
    poly(c, [[x - 7, y - h], [x + w / 2, y - h - 30], [x + w + 7, y - h]], roof);
    c.fillStyle = '#6b4a2f'; c.fillRect(x + w - 20, y - h - 26, 11, 22);
    for (let i = 0; i < litWindows.length; i++) {
      const wx = x + 11 + i * (w - 34) / Math.max(1, litWindows.length - 1 || 1);
      c.fillStyle = litWindows[i] ? '#ffd97a' : '#33566e';
      c.fillRect(wx, y - h + 18, 17, 21);
      c.strokeStyle = 'rgba(39,65,86,0.9)'; c.lineWidth = 2.4;
      c.strokeRect(wx, y - h + 18, 17, 21);
      line(c, wx + 8.5, y - h + 18, wx + 8.5, y - h + 39, 'rgba(39,65,86,0.9)', 2);
    }
    c.fillStyle = '#5b3a24'; c.fillRect(x + w / 2 - 9, y - 34, 18, 34);
    circle(c, x + w / 2 + 5, y - 17, 2.2, '#ffd97a');
  };
  cottage(478, 424, 96, 86, '#fdf0d5', '#c1121f', [!diff('window-light'), true]);
  cottage(392, 430, 78, 68, '#d8ecf7', '#1d7fb8', [true, true]);
  // quay + dock planks
  c.fillStyle = '#8a6a4a'; c.fillRect(360, 424, 252, 14);
  c.fillStyle = '#75573c'; c.fillRect(120, 452, 330, 13);
  for (let x = 132; x < 446; x += 34) line(c, x, 452, x, 465, 'rgba(60,40,20,0.55)', 2.4);
  for (const px of [150, 250, 350, 430]) {
    c.fillStyle = '#5f4630'; c.fillRect(px, 465, 11, 44);
  }
  // crates & barrels on the dock
  for (const [bx, by] of [[160, 452], [196, 452], [178, 420]]) {
    c.fillStyle = '#c98f4e'; c.fillRect(bx, by - 32, 34, 32);
    c.strokeStyle = '#8a5a28'; c.lineWidth = 2.6; c.strokeRect(bx, by - 32, 34, 32);
    line(c, bx, by - 32, bx + 34, by, '#8a5a28', 2.2);
    line(c, bx + 34, by - 32, bx, by, '#8a5a28', 2.2);
  }
  for (const bx of [252, 282]) {
    ellipse(c, bx, 436, 15, 17, '#7a4a2b');
    c.strokeStyle = '#4e2e18'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(bx - 15, 428); c.lineTo(bx + 15, 428); c.stroke();
    c.beginPath(); c.moveTo(bx - 15, 445); c.lineTo(bx + 15, 445); c.stroke();
  }

  // sailboat with emblem + flag
  const bx = 332, by = 396 + Math.sin(t * 1.2) * 3;
  line(c, bx, by - 8, bx, by - 196, '#5b3a24', 6);
  // flag at the masthead
  c.fillStyle = diff('mast-flag') ? '#2a9d8f' : '#e63946';
  c.beginPath(); c.moveTo(bx, by - 196);
  c.quadraticCurveTo(bx + 20, by - 190 + Math.sin(t * 5) * 3, bx + 38, by - 184);
  c.quadraticCurveTo(bx + 18, by - 178, bx, by - 172);
  c.closePath(); c.fill();
  // main sail
  c.beginPath(); c.moveTo(bx + 6, by - 186);
  c.quadraticCurveTo(bx + 78, by - 110, bx + 66, by - 26);
  c.lineTo(bx + 6, by - 26); c.closePath();
  c.fillStyle = '#fff8ea'; c.fill();
  c.strokeStyle = 'rgba(180,140,90,0.7)'; c.lineWidth = 2.4; c.stroke();
  // emblem: sun vs crescent moon
  const ex = bx + 34, ey = by - 96;
  if (diff('sail-emblem')) {
    circle(c, ex, ey, 17, '#35507a');
    circle(c, ex + 8, ey - 5, 14, '#fff8ea');
    starfish(c, ex + 16, ey + 12, 7, '#35507a', '#35507a');
  } else {
    circle(c, ex, ey, 14, '#ffb703');
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU;
      line(c, ex + Math.cos(ang) * 18, ey + Math.sin(ang) * 18,
        ex + Math.cos(ang) * 25, ey + Math.sin(ang) * 25, '#fb8500', 4);
    }
    circle(c, ex - 4, ey - 2, 2.2, '#7a4d00'); circle(c, ex + 5, ey - 2, 2.2, '#7a4d00');
    c.beginPath(); c.arc(ex, ey + 2, 6, 0.3, Math.PI - 0.3);
    c.strokeStyle = '#7a4d00'; c.lineWidth = 2.2; c.stroke();
  }
  // jib sail
  c.beginPath(); c.moveTo(bx - 6, by - 178);
  c.quadraticCurveTo(bx - 58, by - 104, bx - 52, by - 26);
  c.lineTo(bx - 6, by - 26); c.closePath();
  c.fillStyle = '#ffe3b3'; c.fill(); c.stroke();
  // hull
  poly(c, [[bx - 78, by - 22], [bx + 84, by - 22], [bx + 58, by + 16], [bx - 50, by + 16]], '#9d4a2f');
  poly(c, [[bx - 78, by - 22], [bx + 84, by - 22], [bx + 78, by - 8], [bx - 70, by - 8]], '#c96f4a');
  for (const px of [-38, -6, 26]) circle(c, bx + px, by + 2, 7, '#ffe9a3');
  ellipse(c, bx, by + 22, 86, 7, 'rgba(255,255,255,0.4)');

  // small fishing boat left
  const fx = 196, fy = 420 + Math.cos(t * 1.35) * 3;
  poly(c, [[fx - 52, fy], [fx + 56, fy], [fx + 38, fy + 24], [fx - 34, fy + 24]], '#1d7fb8');
  poly(c, [[fx - 52, fy], [fx + 56, fy], [fx + 50, fy + 9], [fx - 45, fy + 9]], '#ffffff');
  line(c, fx + 6, fy, fx + 6, fy - 52, '#5b3a24', 4.4);
  poly(c, [[fx + 10, fy - 50], [fx + 42, fy - 6], [fx + 10, fy - 6]], '#fdf0d5');
  ellipse(c, fx, fy + 30, 58, 6, 'rgba(255,255,255,0.38)');

  // buoy bobbing
  const ux = 182, uy = 470 + Math.sin(t * 1.8) * 4;
  ellipse(c, ux, uy + 20, 30, 6, 'rgba(255,255,255,0.45)');
  poly(c, [[ux - 17, uy + 18], [ux + 17, uy + 18], [ux + 10, uy - 16], [ux - 10, uy - 16]],
    diff('buoy-hue') ? '#2a9d8f' : '#e63946');
  c.fillStyle = '#ffffff'; c.fillRect(ux - 13, uy - 2, 26, 9);
  circle(c, ux, uy - 24, 7, '#ffd97a');
  line(c, ux, uy - 16, ux, uy - 19, '#274156', 4);

  // harbor cat sitting on the dock, wearing a scarf
  const kx = 432, ky = 452;
  c.strokeStyle = '#3c3c46'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(kx + 16, ky - 4);
  c.quadraticCurveTo(kx + 42, ky - 8, kx + 38, ky - 34 + Math.sin(t * 2.2) * 4); c.stroke();
  ellipse(c, kx, ky - 20, 19, 24, '#454552');
  ellipse(c, kx - 2, ky - 14, 11, 15, '#6a6a78');
  circle(c, kx, ky - 52, 16, '#454552');
  poly(c, [[kx - 14, ky - 60], [kx - 16, ky - 78], [kx - 3, ky - 66]], '#454552');
  poly(c, [[kx + 14, ky - 60], [kx + 16, ky - 78], [kx + 3, ky - 66]], '#454552');
  poly(c, [[kx - 12, ky - 63], [kx - 13, ky - 73], [kx - 6, ky - 65]], '#ff9eb5');
  poly(c, [[kx + 12, ky - 63], [kx + 13, ky - 73], [kx + 6, ky - 65]], '#ff9eb5');
  circle(c, kx - 6, ky - 54, 2.8, '#ffd97a'); circle(c, kx + 6, ky - 54, 2.8, '#ffd97a');
  poly(c, [[kx - 2.4, ky - 47], [kx + 2.4, ky - 47], [kx, ky - 44]], '#ff9eb5');
  // scarf
  c.fillStyle = diff('cat-scarf') ? '#2a9d8f' : '#e63946';
  c.beginPath(); c.ellipse(kx, ky - 38, 15, 6.5, 0, 0, TAU); c.fill();
  poly(c, [[kx + 9, ky - 36], [kx + 19, ky - 34], [kx + 17, ky - 14], [kx + 8, ky - 17]], c.fillStyle);
  ellipse(c, kx - 12, ky - 2, 10, 5, '#454552');
  ellipse(c, kx + 12, ky - 2, 10, 5, '#454552');
}

/* ================= Scene 4 · Mangrove Dusk ================= */
function paintMangrove(c, t, diff) {
  const rand = rng(4404);
  c.fillStyle = vgrad(c, 0, H, [[0, '#3b2d63'], [0.45, '#8e4a7a'], [0.68, '#e88ca0'], [1, '#1d4e5e']]);
  c.fillRect(0, 0, W, H);
  // stars fading in
  for (let i = 0; i < 70; i++) {
    const sx = rand() * W, sy = rand() * 210;
    c.globalAlpha = 0.25 + rand() * 0.7;
    circle(c, sx, sy, 1 + rand() * 1.7, '#fff6e0');
  }
  c.globalAlpha = 1;
  // moon: crescent vs full
  glow(c, 520, 88, 96, 'rgba(255,240,200,0.5)');
  circle(c, 520, 88, 34, '#fff3cf');
  if (!diff('moon-phase')) circle(c, 538, 76, 30, '#46356e');
  else for (const [ox, oy, r] of [[-12, -8, 6], [8, 10, 8], [14, -14, 5]])
    circle(c, 520 + ox, 88 + oy, r, '#ecd9a8');
  // dusk clouds
  const duskCloud = (x, y, s) => {
    for (const [ox, oy, r] of [[0, 0, 24], [26, 4, 18], [-26, 5, 17], [6, -11, 18]])
      circle(c, x + ox * s, y + oy * s, r * s, 'rgba(90,58,110,0.75)');
    ellipse(c, x, y + 8 * s, 42 * s, 11 * s, 'rgba(90,58,110,0.75)');
  };
  duskCloud(140, 84, 1); duskCloud(340, 60, 0.75); duskCloud(452, 150, 0.6);
  // far treeline
  c.fillStyle = 'rgba(38,44,74,0.85)';
  c.beginPath(); c.moveTo(0, 348);
  for (let x = 0; x <= W; x += 36) c.quadraticCurveTo(x + 18, 300 + rand() * 34, x + 36, 346);
  c.lineTo(W, 380); c.lineTo(0, 380); c.closePath(); c.fill();

  // water
  c.fillStyle = vgrad(c, 360, H, [[0, '#7a5a8e'], [0.25, '#2e6b7a'], [1, '#123f4e']]);
  c.fillRect(0, 360, W, H - 360);
  // moon glitter
  for (let i = 0; i < 34; i++) {
    const gy = 372 + rand() * 140;
    const gx = 520 + (rand() - 0.5) * (30 + (gy - 360) * 0.7);
    c.strokeStyle = 'rgba(255,240,200,' + (0.3 + rand() * 0.4) + ')';
    c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(gx - 8 - rand() * 10, gy); c.lineTo(gx + 8 + rand() * 10, gy); c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const wx = rand() * W, wy = 380 + rand() * 140;
    c.beginPath(); c.arc(wx + Math.sin(t * 1.4 + i * 2) * 5, wy, 12 + rand() * 12, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
  }

  // mangrove trees with stilt roots
  const mangrove = (x, s, flip) => {
    c.save(); c.translate(x, 392); c.scale(flip * s, s);
    c.strokeStyle = '#3a2b33'; c.lineCap = 'round';
    for (const [rx, bend] of [[-46, -18], [-26, -8], [0, 0], [26, 8], [46, 18]]) {
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(rx * 0.35, -64);
      c.quadraticCurveTo(rx * 0.8 + bend, -24, rx, 26); c.stroke();
    }
    c.lineWidth = 15;
    c.beginPath(); c.moveTo(0, -58); c.quadraticCurveTo(8, -118, 2, -168); c.stroke();
    c.lineWidth = 9;
    c.beginPath(); c.moveTo(4, -140); c.quadraticCurveTo(-44, -168, -74, -196); c.stroke();
    c.beginPath(); c.moveTo(4, -152); c.quadraticCurveTo(48, -182, 78, -204); c.stroke();
    // canopy blobs
    for (const [ox, oy, r] of [[-72, -208, 44], [0, -238, 54], [76, -216, 46], [-30, -196, 38], [38, -192, 36]]) {
      circle(c, ox, oy, r, '#1e5c46');
      circle(c, ox - r * 0.25, oy - r * 0.3, r * 0.62, '#2a7a5a');
      circle(c, ox + r * 0.3, oy - r * 0.45, r * 0.34, '#3a9a72');
    }
    c.restore();
  };
  mangrove(86, 0.92, 1);
  mangrove(548, 0.8, -1);
  mangrove(306, 0.58, 1);
  // hanging vines
  c.strokeStyle = 'rgba(42,122,90,0.9)'; c.lineWidth = 3.4; c.lineCap = 'round';
  for (const [vx, vy, len] of [[30, 190, 90], [140, 170, 70], [500, 196, 84], [586, 176, 66], [262, 240, 52]]) {
    c.beginPath(); c.moveTo(vx, vy);
    c.quadraticCurveTo(vx + Math.sin(t * 0.8 + vx) * 8, vy + len * 0.55, vx + Math.sin(t * 0.8 + vx) * 12, vy + len);
    c.stroke();
    for (let i = 1; i <= 3; i++)
      ellipse(c, vx + Math.sin(t * 0.8 + vx) * i * 3 + (i % 2 ? 8 : -8), vy + (len * i) / 3.4, 8, 4.4, '#2a7a5a', i % 2 ? 0.6 : -0.6);
  }

  // heron standing in the shallows, fish in beak (or not)
  const hx = 122, hy = 330;
  line(c, hx - 4, hy + 34, hx - 6, hy + 74, '#e8b04b', 4.4);
  line(c, hx + 12, hy + 34, hx + 16, hy + 74, '#e8b04b', 4.4);
  ellipse(c, hx, hy + 12, 40, 25, '#b8c9d9', -0.18);
  ellipse(c, hx - 6, hy + 6, 30, 17, '#8fa9c4', -0.3);
  for (let i = 0; i < 4; i++)
    line(c, hx - 30 + i * 8, hy - 2 + i * 3, hx - 46 + i * 4, hy + 16 + i * 3, '#6e8cae', 4);
  c.strokeStyle = '#b8c9d9'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx + 30, hy);
  c.quadraticCurveTo(hx + 52, hy - 26, hx + 40, hy - 52); c.stroke();
  ellipse(c, hx + 44, hy - 56, 15, 10, '#cddce9', 0.3);
  poly(c, [[hx + 56, hy - 60], [hx + 96, hy - 50], [hx + 56, hy - 46]], '#f2a541');
  circle(c, hx + 48, hy - 59, 3, '#12303e');
  line(c, hx + 36, hy - 64, hx + 18, hy - 76, '#3c3c46', 3.4);
  if (!diff('heron-fish'))
    fish(c, hx + 84, hy - 38 + Math.sin(t * 7) * 2, 0.52, '#ffd166', '#e09f3e', -1);
  ellipse(c, hx + 4, hy + 78, 52, 6, 'rgba(255,255,255,0.3)');

  // dragonfly over the water
  const dx = 302 + Math.sin(t * 1.1) * 12, dy = 178 + Math.cos(t * 1.7) * 7;
  const wing = diff('dragonfly-wings') ? 'rgba(255,150,200,0.75)' : 'rgba(170,230,255,0.75)';
  const flap = Math.sin(t * 26) * 0.35;
  for (const s of [-1, 1]) {
    ellipse(c, dx + s * 30, dy - 8, 32, 9, wing, s * (-0.42 + flap));
    ellipse(c, dx + s * 26, dy + 6, 26, 8, wing, s * (0.34 - flap));
  }
  ellipse(c, dx, dy + 16, 7, 34, '#118ab2');
  for (let i = 0; i < 4; i++) line(c, dx - 6, dy + 2 + i * 11, dx + 6, dy + 2 + i * 11, '#0b6e8f', 2.6);
  circle(c, dx, dy - 16, 10, '#06d6a0');
  circle(c, dx - 6, dy - 19, 4.6, '#12303e');
  circle(c, dx + 6, dy - 19, 4.6, '#12303e');

  // fireflies (the brightest one leaves in the twin)
  for (let i = 0; i < 26; i++) {
    const fx = 30 + rand() * (W - 60), fy = 190 + rand() * 230;
    const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 2.4));
    c.globalAlpha = pulse;
    glow(c, fx, fy, 13, 'rgba(255,240,150,0.85)');
    circle(c, fx, fy, 2.4, '#fff7ae');
  }
  c.globalAlpha = 1;
  if (!diff('firefly-gone')) {
    glow(c, 232, 238, 34, 'rgba(255,240,150,0.95)');
    circle(c, 232, 238, 5, '#fffbd6');
    ellipse(c, 226, 232, 7, 3.4, 'rgba(255,255,255,0.8)', -0.6);
    ellipse(c, 238, 232, 7, 3.4, 'rgba(255,255,255,0.8)', 0.6);
  }

  // lily pads + lotus + frog
  const pad = (x, y, r) => {
    c.beginPath(); c.moveTo(x, y);
    c.arc(x, y, r, 0.5, TAU - 0.5); c.closePath();
    c.fillStyle = '#2a9d6e'; c.fill();
    c.strokeStyle = 'rgba(20,90,60,0.7)'; c.lineWidth = 2.2;
    for (let i = 0; i < 5; i++) {
      const ang = 0.8 + i * 1.15;
      line(c, x, y, x + Math.cos(ang) * r * 0.88, y + Math.sin(ang) * r * 0.88, 'rgba(20,90,60,0.5)', 2);
    }
  };
  pad(170, 452, 52); pad(352, 482, 58); pad(90, 500, 38); pad(452, 508, 42); pad(258, 514, 34);
  // lotus flower, pink or white
  const lotusCol = diff('lotus-hue') ? '#ffffff' : '#ff8fab';
  const lotusDeep = diff('lotus-hue') ? '#e8e2f2' : '#ff5d8f';
  for (const [ox, rot] of [[-26, -0.75], [-13, -0.38], [0, 0], [13, 0.38], [26, 0.75]]) {
    c.save(); c.translate(352 + ox, 476); c.rotate(rot);
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(-11, -20, 0, -36);
    c.quadraticCurveTo(11, -20, 0, 0);
    c.fillStyle = lotusCol; c.fill();
    c.strokeStyle = lotusDeep; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  circle(c, 352, 462, 8, '#ffd166');
  // frog on its pad, spots or plain
  const gx = 170, gy = 438;
  ellipse(c, gx - 26, gy + 14, 17, 9, '#3aa655', 0.5);
  ellipse(c, gx + 26, gy + 14, 17, 9, '#3aa655', -0.5);
  ellipse(c, gx, gy, 30, 24, '#4cc96f');
  ellipse(c, gx, gy + 9, 19, 14, '#d8f3c0');
  if (!diff('frog-spots'))
    for (const [ox, oy, r] of [[-18, -12, 5], [14, -16, 6], [22, -2, 4.4], [-24, 0, 4.4]])
      circle(c, gx + ox, gy + oy, r, '#2a7a45');
  circle(c, gx - 14, gy - 24, 10, '#4cc96f');
  circle(c, gx + 14, gy - 24, 10, '#4cc96f');
  circle(c, gx - 14, gy - 25, 6, '#ffffff');
  circle(c, gx + 14, gy - 25, 6, '#ffffff');
  circle(c, gx - 13, gy - 24, 3.2, '#12303e');
  circle(c, gx + 15, gy - 24, 3.2, '#12303e');
  c.beginPath(); c.arc(gx, gy - 6, 13, 0.35, Math.PI - 0.35);
  c.strokeStyle = '#1e5c34'; c.lineWidth = 3; c.stroke();
  ellipse(c, gx - 24, gy - 6, 7, 4.4, 'rgba(255,150,170,0.8)');
  ellipse(c, gx + 24, gy - 6, 7, 4.4, 'rgba(255,150,170,0.8)');

  // little boat with a lantern (lit or dark)
  const bx2 = 482, by2 = 452 + Math.sin(t * 1.15) * 3;
  poly(c, [[bx2 - 66, by2], [bx2 + 70, by2], [bx2 + 46, by2 + 26], [bx2 - 42, by2 + 26]], '#6b4a2f');
  poly(c, [[bx2 - 66, by2], [bx2 + 70, by2], [bx2 + 62, by2 + 10], [bx2 - 58, by2 + 10]], '#8a623e');
  line(c, bx2, by2, bx2, by2 - 58, '#4e3520', 5);
  line(c, bx2, by2 - 58, bx2 + 22, by2 - 48, '#4e3520', 4);
  const lit = !diff('boat-lantern');
  if (lit) glow(c, bx2 + 24, by2 - 34, 52, 'rgba(255,200,110,0.9)');
  c.fillStyle = lit ? '#ffd97a' : '#5a6a7a';
  c.beginPath(); c.ellipse(bx2 + 24, by2 - 34, 13, 16, 0, 0, TAU); c.fill();
  c.strokeStyle = '#8a4a2b'; c.lineWidth = 2.4;
  for (const off of [-8, 0, 8]) {
    c.beginPath(); c.ellipse(bx2 + 24, by2 - 34, Math.abs(off) + 3, 16, 0, 0, TAU); c.stroke();
  }
  c.fillStyle = '#8a4a2b';
  c.fillRect(bx2 + 16, by2 - 54, 16, 6);
  c.fillRect(bx2 + 16, by2 - 20, 16, 6);
  ellipse(c, bx2, by2 + 34, 74, 7, 'rgba(255,255,255,0.28)');
  // reeds at the edges
  for (let i = 0; i < 14; i++) {
    const rx = i < 7 ? 8 + rand() * 60 : W - 68 + rand() * 60;
    blade(c, rx, H + 4, 90 + rand() * 90, 7, i % 2 ? '#1e6b52' : '#2a8562', t, i * 1.4);
  }
}

/* ================= Scene 5 · The Deep Trench ================= */
function paintTrench(c, t, diff) {
  const rand = rng(5505);
  c.fillStyle = vgrad(c, 0, H, [[0, '#0a2a52'], [0.55, '#061c3a'], [1, '#030f22']]);
  c.fillRect(0, 0, W, H);
  // faint god-ray from far above
  c.save(); c.globalAlpha = 0.07; c.fillStyle = '#bfe8ff';
  poly(c, [[210, 0], [400, 0], [520, H], [90, H]], '#bfe8ff');
  c.restore();
  // trench walls
  const wall = (flip) => {
    c.save(); if (flip) { c.translate(W, 0); c.scale(-1, 1); }
    c.fillStyle = '#0d2c47';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 0);
    c.quadraticCurveTo(58, 150, 84, 280);
    c.quadraticCurveTo(104, 400, 66, H);
    c.lineTo(0, H); c.closePath(); c.fill();
    c.fillStyle = '#123a5c';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(58, 0);
    c.quadraticCurveTo(34, 170, 56, 300);
    c.quadraticCurveTo(72, 420, 40, H);
    c.lineTo(0, H); c.closePath(); c.fill();
    c.restore();
  };
  wall(false); wall(true);
  // marine snow + plankton sparkle
  for (let i = 0; i < 110; i++) {
    const sx = rand() * W, sy = (rand() * H + t * (4 + rand() * 7)) % H;
    c.globalAlpha = 0.18 + rand() * 0.5;
    circle(c, sx, sy, 1 + rand() * 2, '#d6f2ff');
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 34; i++) {
    const px = 60 + rand() * (W - 120), py = 40 + rand() * 380;
    const pulse = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + i * 2.2));
    c.globalAlpha = pulse * 0.85;
    glow(c, px, py, 10, 'rgba(110,240,220,0.8)');
    circle(c, px, py, 1.9, '#c8fff2');
  }
  c.globalAlpha = 1;

  // striped jellyfish top-right
  const jx = 540, jy = 128 + Math.sin(t * 0.85) * 6;
  glow(c, jx, jy, 80, 'rgba(120,200,255,0.4)');
  for (let i = -3; i <= 3; i++) {
    c.strokeStyle = 'rgba(140,215,255,0.85)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(jx + i * 10, jy + 16);
    c.bezierCurveTo(jx + i * 12 + Math.sin(t * 2 + i) * 6, jy + 46,
      jx + i * 8 - Math.sin(t * 2 + i) * 6, jy + 72, jx + i * 11, jy + 94);
    c.stroke();
  }
  c.beginPath(); c.arc(jx, jy + 14, 40, Math.PI, 0); c.closePath();
  c.fillStyle = 'rgba(90,170,240,0.92)'; c.fill();
  if (!diff('jelly-stripes')) {
    c.save();
    c.beginPath(); c.arc(jx, jy + 14, 40, Math.PI, 0); c.closePath(); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 6;
    for (const off of [-26, -9, 9, 26]) {
      c.beginPath(); c.moveTo(jx + off, jy - 30);
      c.quadraticCurveTo(jx + off * 1.25, jy - 4, jx + off * 1.1, jy + 16); c.stroke();
    }
    c.restore();
  }
  ellipse(c, jx, jy + 12, 28, 7.5, 'rgba(30,90,170,0.55)');

  // squid with (or without) spots
  const sx2 = 432 + Math.sin(t * 0.9) * 6, sy2 = 180 + Math.cos(t * 1.2) * 5;
  for (let i = -3; i <= 3; i++) {
    c.strokeStyle = '#ff9e7a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx2 + i * 8, sy2 + 34);
    c.quadraticCurveTo(sx2 + i * 11 + Math.sin(t * 3 + i) * 6, sy2 + 62,
      sx2 + i * 9 + Math.cos(t * 3 + i) * 8, sy2 + 86);
    c.stroke();
  }
  poly(c, [[sx2 - 8, sy2 - 52], [sx2 - 40, sy2 - 84], [sx2 - 34, sy2 - 34]], '#ff7a59');
  poly(c, [[sx2 + 8, sy2 - 52], [sx2 + 40, sy2 - 84], [sx2 + 34, sy2 - 34]], '#ff7a59');
  c.beginPath();
  c.moveTo(sx2, sy2 - 78);
  c.quadraticCurveTo(sx2 + 34, sy2 - 40, sx2 + 28, sy2 + 22);
  c.quadraticCurveTo(sx2, sy2 + 40, sx2 - 28, sy2 + 22);
  c.quadraticCurveTo(sx2 - 34, sy2 - 40, sx2, sy2 - 78);
  c.fillStyle = '#ffab8a'; c.fill();
  if (!diff('squid-spots'))
    for (const [ox, oy, r] of [[-14, -46, 6], [12, -34, 7], [-6, -16, 5], [16, -6, 5], [-18, -4, 4.6]])
      circle(c, sx2 + ox, sy2 + oy, r, '#e85d3d');
  circle(c, sx2 - 14, sy2 + 16, 8.4, '#ffffff');
  circle(c, sx2 + 14, sy2 + 16, 8.4, '#ffffff');
  circle(c, sx2 - 13, sy2 + 17, 4.4, '#12303e');
  circle(c, sx2 + 15, sy2 + 17, 4.4, '#12303e');
  ellipse(c, sx2 - 24, sy2 + 28, 7, 4.4, 'rgba(255,120,150,0.8)');
  ellipse(c, sx2 + 24, sy2 + 28, 7, 4.4, 'rgba(255,120,150,0.8)');

  // anglerfish with its lure (yellow or cyan)
  const ax2 = 182 + Math.sin(t * 0.7) * 5, ay2 = 262 + Math.cos(t * 1.05) * 5;
  const lureCol = diff('angler-lure') ? '#4df3ff' : '#ffe45e';
  glow(c, ax2 + 44, ay2 - 62, 58, diff('angler-lure') ? 'rgba(77,243,255,0.75)' : 'rgba(255,228,94,0.8)');
  poly(c, [[ax2 - 62, ay2], [ax2 - 104, ay2 - 34], [ax2 - 96, ay2], [ax2 - 104, ay2 + 34]], '#2c4a72');
  ellipse(c, ax2, ay2, 72, 52, '#35597f');
  ellipse(c, ax2 + 14, ay2 + 16, 50, 32, '#466e96');
  for (const [ox, oy] of [[-40, -28], [-8, -40], [26, -30], [-52, 4]])
    circle(c, ax2 + ox, ay2 + oy, 5, '#27435f');
  // lure stalk + bulb
  c.strokeStyle = '#27435f'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ax2 + 6, ay2 - 48);
  c.quadraticCurveTo(ax2 + 30, ay2 - 86, ax2 + 44, ay2 - 64); c.stroke();
  circle(c, ax2 + 44, ay2 - 62, 11, lureCol);
  circle(c, ax2 + 40, ay2 - 66, 3.6, '#ffffff');
  // huge grin with needle teeth
  c.beginPath(); c.arc(ax2 + 34, ay2 + 6, 34, -0.5, 1.75);
  c.strokeStyle = '#16283e'; c.lineWidth = 6; c.stroke();
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) {
    const ang = -0.35 + i * 0.32;
    const txp = ax2 + 34 + Math.cos(ang) * 33, typ = ay2 + 6 + Math.sin(ang) * 33;
    poly(c, [[txp - 4, typ], [txp + 4, typ], [txp - Math.cos(ang) * 13, typ - Math.sin(ang) * 13 + 6]], '#ffffff');
  }
  circle(c, ax2 + 30, ay2 - 26, 7, '#ffe45e');
  circle(c, ax2 + 31, ay2 - 26, 3.4, '#12303e');
  ellipse(c, ax2 - 18, ay2 + 34, 20, 9, '#2c4a72', 0.5);
  // small lantern-fish companions
  for (const [lx2, ly2, s] of [[330, 118, 0.62], [120, 118, 0.52], [500, 300, 0.56]]) {
    const bob = Math.sin(t * 1.6 + lx2) * 4;
    glow(c, lx2 + 26 * s, ly2 + bob - 14 * s, 30 * s, 'rgba(140,255,220,0.7)');
    fish(c, lx2, ly2 + bob, s, '#5a7fa8', '#3c5a7d', 1);
    circle(c, lx2 + 26 * s, ly2 + bob - 14 * s, 4.6 * s + 1.6, '#a8ffe0');
  }

  // sea floor: dark silt, rocks
  sandBed(c, rand, 478, '#274b66', '#10293f', 'rgba(160,210,240,0.28)');
  rock(c, 120, 512, 96, 36, '#1b3a55', '#2c5478');
  rock(c, 500, 516, 104, 38, '#1b3a55', '#2c5478');
  rock(c, 322, 524, 84, 28, '#16324a', '#264c6e');

  // glowing crystal cluster (violet or teal)
  const cryMain = diff('crystal-hue') ? '#2ee6a8' : '#b388ff';
  const cryDeep = diff('crystal-hue') ? '#12a374' : '#7b4bd8';
  glow(c, 112, 468, 88, diff('crystal-hue') ? 'rgba(46,230,168,0.45)' : 'rgba(179,136,255,0.5)');
  const crystal = (x, y, h, w, lean) => {
    c.save(); c.translate(x, y); c.rotate(lean);
    poly(c, [[-w, 0], [-w * 0.7, -h * 0.72], [0, -h], [w * 0.7, -h * 0.72], [w, 0]], cryMain);
    poly(c, [[0, -h], [w * 0.7, -h * 0.72], [w, 0], [0, 0]], cryDeep);
    line(c, 0, -h, 0, 0, 'rgba(255,255,255,0.65)', 2.2);
    c.restore();
  };
  crystal(112, 506, 86, 21, 0);
  crystal(76, 508, 56, 15, -0.24);
  crystal(148, 508, 64, 16, 0.22);
  crystal(94, 510, 38, 11, -0.1);
  crystal(132, 510, 42, 12, 0.12);

  // shipwreck hull with a lit (or dark) porthole
  c.save(); c.translate(252, 492); c.rotate(-0.06);
  poly(c, [[-104, -44], [104, -44], [72, 22], [-70, 22]], '#4a3428');
  poly(c, [[-104, -44], [104, -44], [98, -28], [-96, -28]], '#64452f');
  for (let i = 0; i < 5; i++)
    line(c, -88 + i * 8, -24 + i * 9, 88 - i * 8, -24 + i * 9, 'rgba(30,18,10,0.55)', 3);
  line(c, -30, -44, -44, -118, '#3a2a1e', 8);
  poly(c, [[-44, -118], [-6, -64], [-38, -60]], 'rgba(230,220,200,0.75)');
  for (const px of [-58, 0, 58]) {
    circle(c, px, -6, 14, '#2c1e14');
    const lit = px === 0 ? !diff('porthole-light') : true;
    circle(c, px, -6, 10, lit ? '#ffd97a' : '#33566e');
    if (lit) glow(c, px, -6, 30, 'rgba(255,217,122,0.55)');
    c.strokeStyle = '#c9a227'; c.lineWidth = 3;
    c.beginPath(); c.arc(px, -6, 12.5, 0, TAU); c.stroke();
  }
  c.restore();

  // hydrothermal vent, bubbling (or silent)
  const vx = 322;
  poly(c, [[vx - 34, 528], [vx - 16, 448], [vx + 4, 436], [vx + 20, 452], [vx + 36, 528]], '#2e2a33');
  poly(c, [[vx - 16, 448], [vx + 4, 436], [vx + 12, 470], [vx - 8, 482]], '#453f4d');
  ellipse(c, vx - 4, 442, 15, 6, '#17141c');
  glow(c, vx - 4, 446, 44, 'rgba(255,140,80,0.5)');
  ellipse(c, vx - 4, 444, 9, 3.6, '#ff9a5c');
  if (!diff('vent-bubbles')) {
    for (let i = 0; i < 16; i++) {
      const rise = (rand() * 150 + t * (34 + rand() * 30)) % 150;
      const bx3 = vx - 4 + Math.sin(rise * 0.06 + i) * 10 + (rand() - 0.5) * 12;
      const by3 = 436 - rise;
      const r = 2.6 + rise * 0.045;
      c.beginPath(); c.arc(bx3, by3, r, 0, TAU);
      c.strokeStyle = 'rgba(220,245,255,0.75)'; c.lineWidth = 1.6; c.stroke();
      circle(c, bx3 - r * 0.35, by3 - r * 0.35, r * 0.3, 'rgba(255,255,255,0.9)');
    }
  }
  // tube worms around the vent
  for (let i = 0; i < 9; i++) {
    const wx = vx - 62 + i * 15 + rand() * 6;
    const wh = 26 + rand() * 26;
    line(c, wx, 532, wx + Math.sin(t * 1.8 + i) * 4, 532 - wh, '#e8e2d4', 5);
    circle(c, wx + Math.sin(t * 1.8 + i) * 4, 530 - wh, 5.4, '#ff5d5d');
  }

  // treasure chest, gem red or green
  const cx3 = 472, cy3 = 492;
  glow(c, cx3, cy3 - 26, 80, 'rgba(255,209,102,0.45)');
  c.save(); c.translate(cx3, cy3);
  c.fillStyle = '#6b4423'; c.fillRect(-52, -16, 104, 44);
  c.strokeStyle = '#3f2812'; c.lineWidth = 3; c.strokeRect(-52, -16, 104, 44);
  for (const off of [-34, 0, 34]) {
    c.fillStyle = '#c9a227'; c.fillRect(off - 6, -16, 12, 44);
  }
  // open lid
  c.save(); c.translate(-52, -16); c.rotate(-0.62);
  c.beginPath(); c.arc(52, 0, 52, Math.PI, 0); c.closePath();
  c.fillStyle = '#7d5128'; c.fill();
  c.strokeStyle = '#3f2812'; c.lineWidth = 3; c.stroke();
  for (const off of [18, 52, 86]) {
    c.fillStyle = '#c9a227'; c.fillRect(off - 6, -40, 12, 40);
  }
  c.restore();
  // gold mound + gems
  ellipse(c, 0, -18, 48, 17, '#ffd166');
  ellipse(c, -18, -24, 26, 12, '#ffe29a');
  for (let i = 0; i < 16; i++)
    circle(c, -42 + rand() * 84, -28 + rand() * 14, 4.4, i % 2 ? '#ffcf4d' : '#fff0b3');
  const gem = diff('chest-gem') ? '#2ee6a8' : '#ff477e';
  poly(c, [[0, -52], [15, -34], [0, -16], [-15, -34]], gem);
  poly(c, [[0, -52], [15, -34], [0, -34]], 'rgba(255,255,255,0.55)');
  poly(c, [[-34, -40], [-25, -28], [-34, -18], [-43, -28]], '#4dc9ff');
  poly(c, [[36, -42], [45, -30], [36, -20], [27, -30]], '#b388ff');
  // lock plate
  c.fillStyle = '#c9a227'; c.fillRect(-11, -12, 22, 26);
  circle(c, 0, -2, 5, '#3f2812');
  c.fillStyle = '#3f2812'; c.fillRect(-2.4, -2, 4.8, 9);
  c.restore();
  // scattered coins
  for (let i = 0; i < 14; i++)
    ellipse(c, 400 + rand() * 150, 520 + rand() * 14, 6, 3.4, i % 2 ? '#ffd166' : '#e0aa3e');
  bubbles(c, rand, t, 14, 70, W - 70, 60, 470);
}

const PAINTERS = {
  reef: paintReef,
  kelp: paintKelp,
  harbor: paintHarbor,
  mangrove: paintMangrove,
  trench: paintTrench,
};

/**
 * Paint one panel. `side` 0 = original, 1 = twin (differences applied).
 * `t` is seconds, driving sway, bobbing and bubbles.
 */
export function drawScene(ctx, scene, side, t) {
  const painter = PAINTERS[scene.id];
  const diff = (id) => side === 1 && scene.differences.some((d) => d.id === id);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  painter(ctx, t, diff);
  // soft vignette to seat the illustration in its frame
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(2,18,32,0.28)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
