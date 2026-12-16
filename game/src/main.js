// main.js — Tidepool Twins game state and interaction.
// Two canvases show the original and its twin; a click (or the keyboard
// ring + Enter) on either panel marks a difference on both. Finds ring
// in gold with a check badge, misses cost points and seconds, hints
// pulse a sonar ring at −75. Five scenes, seven differences each,
// a countdown per scene, streaks, stars and a campaign score.

import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import { drawScene } from './paint.js';
import {
  playFound, playWrong, playHint, playWin, playTimeout, playClick,
  setSoundEnabled, soundEnabled,
} from './audio.js';

const $ = (id) => document.getElementById(id);
const canvases = [$('panel-a'), $('panel-b')];
const ctxs = canvases.map((cv) => cv.getContext('2d'));

const state = {
  sceneIndex: 0,
  found: new Set(),
  score: 0,
  sceneScore: 0,
  streak: 1,
  mistakes: 0,
  hintsLeft: 3,
  timeLeft: SCENES[0].timeLimit,
  playing: true,
  paused: false,
  finished: new Set(),
  stars: {},
  ring: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  hintMark: null,      // {x, y, until}
  wrongMarks: [],      // {panel, x, y, until}
  popMarks: [],        // {x, y, started} expanding ring on a find
  toastUntil: 0,
  frozenTime: null,    // screenshot mode pins the animation clock
};

const scene = () => SCENES[state.sceneIndex];
const remaining = () => scene().differences.length - state.found.size;

/* ---------------- HUD ---------------- */
function buildLevelSelect() {
  const nav = $('level-select');
  nav.innerHTML = '';
  SCENES.forEach((sc, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'level-pill' + (i === state.sceneIndex ? ' active' : '');
    btn.innerHTML = sc.short + (state.finished.has(i)
      ? ' <span class="done">' + '★'.repeat(state.stars[i] || 1) + '</span>' : '');
    btn.addEventListener('click', () => { playClick(); startScene(i); });
    nav.appendChild(btn);
  });
}

function refreshHud() {
  $('scene-name').textContent = scene().name;
  $('remaining-count').textContent = remaining();
  const dots = $('found-dots');
  dots.innerHTML = '';
  scene().differences.forEach((d) => {
    const dot = document.createElement('i');
    if (state.found.has(d.id)) dot.className = 'on';
    dots.appendChild(dot);
  });
  const t = Math.max(0, Math.ceil(state.timeLeft));
  $('timer').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  $('timer-fill').style.width = (100 * state.timeLeft / scene().timeLimit) + '%';
  $('hud-timer').classList.toggle('low', state.timeLeft <= 30 && state.playing);
  $('score').textContent = state.score.toLocaleString('en-US');
  $('streak').textContent = 'streak ×' + state.streak;
  $('btn-hint').disabled = state.hintsLeft <= 0 || !state.playing;
  $('btn-hint').innerHTML = '💡 Hint <small>(−75 · ' + state.hintsLeft + ' left)</small>';
  $('btn-pause').textContent = state.paused ? '▶ Resume' : '⏸ Pause';
}

let toastTimer = null;
function toast(text, bad = false) {
  const el = $('toast');
  el.textContent = text;
  el.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 2100);
}

/* ---------------- scene flow ---------------- */
function startScene(index) {
  state.sceneIndex = index;
  state.found = new Set();
  state.sceneScore = 0;
  state.streak = 1;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.timeLeft = scene().timeLimit;
  state.playing = true;
  state.paused = false;
  state.hintMark = null;
  state.wrongMarks = [];
  state.popMarks = [];
  $('overlay').hidden = true;
  buildLevelSelect();
  refreshHud();
  toast(scene().name + ' — find all 7 differences!');
}

function showOverlay({ stars = 0, title, text, buttons }) {
  $('overlay-stars').textContent = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
  $('overlay-title').textContent = title;
  $('overlay-text').innerHTML = text;
  const box = $('overlay-buttons');
  box.innerHTML = '';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = b.label;
    if (b.alt) btn.className = 'alt';
    btn.addEventListener('click', () => { playClick(); b.action(); });
    box.appendChild(btn);
  }
  $('overlay').hidden = false;
  const first = box.querySelector('button');
  if (first) first.focus();
}

function sceneCleared() {
  state.playing = false;
  const timeBonus = Math.round(state.timeLeft) * 2;
  state.score += timeBonus;
  state.sceneScore += timeBonus;
  const stars = state.mistakes === 0 && state.hintsLeft === 3 ? 3
    : state.mistakes <= 3 ? 2 : 1;
  state.finished.add(state.sceneIndex);
  state.stars[state.sceneIndex] = Math.max(state.stars[state.sceneIndex] || 0, stars);
  buildLevelSelect();
  refreshHud();
  const last = state.sceneIndex === SCENES.length - 1;
  const allDone = state.finished.size === SCENES.length;
  playWin(allDone);
  if (allDone) {
    const totalStars = Object.values(state.stars).reduce((a, b) => a + b, 0);
    showOverlay({
      stars: 3,
      title: '🏆 Tidepool Champion!',
      text: 'All five scenes cleared with <b>' + totalStars + ' / 15 stars</b>.<br>' +
        'Final score <b>' + state.score.toLocaleString('en-US') + '</b>. ' +
        'The twins concede: your eyes miss nothing.',
      buttons: [
        { label: 'Play again', action: () => { state.score = 0; state.finished.clear(); state.stars = {}; startScene(0); } },
        { label: 'Replay this scene', alt: true, action: () => startScene(state.sceneIndex) },
      ],
    });
  } else {
    showOverlay({
      stars,
      title: scene().short + ' cleared!',
      text: 'All 7 differences found · time bonus <b>+' + timeBonus + '</b><br>' +
        'Scene score <b>' + state.sceneScore.toLocaleString('en-US') + '</b> · ' +
        'total <b>' + state.score.toLocaleString('en-US') + '</b>',
      buttons: [
        { label: last ? 'Back to scene 1 →' : 'Next scene →', action: () => startScene((state.sceneIndex + 1) % SCENES.length) },
        { label: 'Replay', alt: true, action: () => startScene(state.sceneIndex) },
      ],
    });
  }
}

function timeOut() {
  state.playing = false;
  playTimeout();
  refreshHud();
  showOverlay({
    title: '⏰ The tide came in…',
    text: 'Time ran out with <b>' + remaining() + ' difference' + (remaining() === 1 ? '' : 's') +
      '</b> still hiding in ' + scene().short + '.<br>The twins are smug, but a fresh tide resets the clock.',
    buttons: [
      { label: 'Try again', action: () => startScene(state.sceneIndex) },
      { label: 'Pick another scene', alt: true, action: () => { $('overlay').hidden = true; } },
    ],
  });
}

/* ---------------- marking differences ---------------- */
function markAt(panel, x, y) {
  if (!state.playing || state.paused) return;
  const hit = scene().differences.find((d) =>
    !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 14);
  if (hit) {
    state.found.add(hit.id);
    const points = 150 + (state.streak - 1) * 25;
    state.score += points;
    state.sceneScore += points;
    state.popMarks.push({ x: hit.x, y: hit.y, started: performance.now() });
    playFound(state.streak);
    state.streak = Math.min(8, state.streak + 1);
    toast('✓ Found it — ' + hit.label + '  (+' + points + ')');
    refreshHud();
    if (remaining() === 0) setTimeout(sceneCleared, 650);
  } else {
    state.mistakes++;
    state.streak = 1;
    state.score = Math.max(0, state.score - 25);
    state.sceneScore = Math.max(0, state.sceneScore - 25);
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.wrongMarks.push({ panel, x, y, until: performance.now() + 900 });
    playWrong();
    toast('✗ Nothing different there — −25 pts, −5s', true);
    refreshHud();
    if (state.timeLeft <= 0) timeOut();
  }
}

function useHint() {
  if (!state.playing || state.paused || state.hintsLeft <= 0) return;
  const left = scene().differences.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  state.hintsLeft--;
  state.score = Math.max(0, state.score - 75);
  state.sceneScore = Math.max(0, state.sceneScore - 75);
  state.streak = 1;
  state.hintMark = { x: pick.x, y: pick.y, until: performance.now() + 2600 };
  playHint();
  toast('💡 Sonar ping… something differs inside the ring (−75)');
  refreshHud();
}

function togglePause() {
  if (!state.playing) return;
  state.paused = !state.paused;
  refreshHud();
  if (state.paused) toast('⏸ Paused — the twins wait politely');
}

/* ---------------- input ---------------- */
function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * PANEL_W,
    y: (event.clientY - rect.top) / rect.height * PANEL_H,
  };
}
canvases.forEach((canvas, panel) => {
  canvas.addEventListener('pointerdown', (event) => {
    const p = panelPoint(canvas, event);
    state.ring = { panel, x: p.x, y: p.y, visible: true };
    markAt(panel, p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = panelPoint(canvas, event);
    state.ring = { panel, x: p.x, y: p.y, visible: true };
  });
});

const KEY_DIRS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};
document.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'Tab') {
    event.preventDefault();
    state.ring.panel = 1 - state.ring.panel;
    state.ring.visible = true;
    canvases[state.ring.panel].focus();
    return;
  }
  const dir = KEY_DIRS[key] || KEY_DIRS[key.toLowerCase()];
  if (dir) {
    event.preventDefault();
    const step = event.shiftKey ? 42 : 15;
    state.ring.x = Math.min(PANEL_W - 8, Math.max(8, state.ring.x + dir[0] * step));
    state.ring.y = Math.min(PANEL_H - 8, Math.max(8, state.ring.y + dir[1] * step));
    state.ring.visible = true;
    return;
  }
  if (key === 'Enter' || key === ' ') {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    event.preventDefault();
    state.ring.visible = true;
    markAt(state.ring.panel, state.ring.x, state.ring.y);
  } else if (key === 'h' || key === 'H') useHint();
  else if (key === 'p' || key === 'P') togglePause();
  else if (key === 'r' || key === 'R') startScene(state.sceneIndex);
  else if (key === 'm' || key === 'M') toggleSound();
  else if (/^[1-5]$/.test(key)) startScene(Number(key) - 1);
});

function toggleSound() {
  setSoundEnabled(!soundEnabled());
  $('btn-sound').textContent = soundEnabled() ? '🔊 Sound' : '🔇 Muted';
  $('btn-sound').setAttribute('aria-pressed', String(soundEnabled()));
  if (soundEnabled()) playClick();
}
$('btn-hint').addEventListener('click', useHint);
$('btn-pause').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', () => { playClick(); startScene(state.sceneIndex); });
$('btn-sound').addEventListener('click', toggleSound);

/* ---------------- rendering ---------------- */
function drawMarkers(ctx, panel, now) {
  // found differences: gold ring + check badge on BOTH panels
  for (const d of scene().differences) {
    if (!state.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(now / 320 + d.x) * 0.045;
    ctx.save();
    ctx.beginPath(); ctx.arc(d.x, d.y, 34 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, 39 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 2.4; ctx.stroke();
    const bx = d.x + 27, by = d.y - 27;
    ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#2ee6a8'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 5.5, by + 0.5); ctx.lineTo(bx - 1.6, by + 4.6); ctx.lineTo(bx + 6, by - 4.6);
    ctx.strokeStyle = '#04382a'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
  // expanding pop ring right after a find
  state.popMarks = state.popMarks.filter((m) => now - m.started < 620);
  for (const m of state.popMarks) {
    const k = (now - m.started) / 620;
    ctx.beginPath(); ctx.arc(m.x, m.y, 20 + k * 66, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(46,230,168,' + (0.85 * (1 - k)) + ')';
    ctx.lineWidth = 5 * (1 - k) + 1; ctx.stroke();
  }
  // hint sonar
  if (state.hintMark && now < state.hintMark.until) {
    const { x, y } = state.hintMark;
    for (let i = 0; i < 3; i++) {
      const k = ((now / 780) + i / 3) % 1;
      ctx.beginPath(); ctx.arc(x, y, 14 + k * 58, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,' + (0.9 * (1 - k)) + ')';
      ctx.lineWidth = 3.6; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
  }
  // wrong-guess X, only on the panel that was clicked
  state.wrongMarks = state.wrongMarks.filter((m) => now < m.until);
  for (const m of state.wrongMarks) {
    if (m.panel !== panel) continue;
    const fade = Math.min(1, (m.until - now) / 350);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 15, m.y - 15); ctx.lineTo(m.x + 15, m.y + 15);
    ctx.moveTo(m.x + 15, m.y - 15); ctx.lineTo(m.x - 15, m.y + 15);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(m.x, m.y, 24, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,71,87,0.65)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  // keyboard / pointer ring
  if (state.ring.visible && state.ring.panel === panel && state.playing && !state.paused) {
    const { x, y } = state.ring;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -now / 28; ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 30, y + dy * 30);
      ctx.lineTo(x + dx * 39, y + dy * 39);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.restore();
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(3,24,40,0.55)';
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '900 44px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ Paused', PANEL_W / 2, PANEL_H / 2);
    ctx.font = '600 19px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9fc6dd';
    ctx.fillText('Press P or Resume — no peeking at the twins!', PANEL_W / 2, PANEL_H / 2 + 36);
  }
}

let lastTick = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (state.playing && !state.paused && state.frozenTime === null) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; refreshHud(); timeOut(); }
    else if (Math.floor(state.timeLeft) !== Math.floor(state.timeLeft + dt)) refreshHud();
  }
  const t = state.frozenTime !== null ? state.frozenTime : now / 1000;
  ctxs.forEach((ctx, panel) => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    drawScene(ctx, scene(), panel, t);
    drawMarkers(ctx, panel, state.frozenTime !== null ? 4200 : now);
  });
  requestAnimationFrame(frame);
}

/* ---------------- screenshot presets (?shot=1..4) ----------------
   Deterministic mid-game states so the entry screenshots show real
   gameplay: markers found, several differences still hiding, the
   remaining counter, timer and score all live. */
function applyShotPreset(n) {
  const presets = {
    1: { scene: 0, found: [0, 3, 4], score: 475, streak: 4, time: 132, ring: [1, 452, 148] },
    2: { scene: 2, found: [0, 4, 6], score: 1425, streak: 3, time: 104, ring: [0, 332, 302] },
    3: { scene: 4, found: [0, 1, 3, 5], score: 2650, streak: 5, time: 88, ring: [1, 432, 180] },
    4: { scene: 3, found: [1, 2], score: 1975, streak: 2, time: 121, ring: [0, 482, 418], hint: 0 },
  };
  const p = presets[n];
  if (!p) return false;
  state.sceneIndex = p.scene;
  state.found = new Set(p.found.map((i) => scene().differences[i].id));
  state.score = p.score;
  state.sceneScore = p.score;
  state.streak = p.streak;
  state.timeLeft = p.time;
  state.hintsLeft = p.hint !== undefined ? 2 : 3;
  state.ring = { panel: p.ring[0], x: p.ring[1], y: p.ring[2], visible: true };
  if (p.hint !== undefined) {
    const d = scene().differences[p.hint];
    state.hintMark = { x: d.x, y: d.y, until: Number.MAX_SAFE_INTEGER };
  }
  state.frozenTime = 7.35;
  state.playing = true;
  buildLevelSelect();
  refreshHud();
  toast('✓ ' + (p.found.length) + ' found — ' + remaining() + ' still hiding!');
  return true;
}

const shotParam = new URLSearchParams(location.search).get('shot');
if (!applyShotPreset(Number(shotParam))) startScene(0);
requestAnimationFrame(frame);
