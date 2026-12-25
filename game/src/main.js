// SHADOWLAND — land exists only in shadow.
// Sail a red shadow-skiff across a blinding salt sea, surf the moving
// shorelines of colossal statues' shadows, and carry three stranded
// salt-walkers home to Cliffshadow Town before the eclipse turns.

import {
  WORLD, STATUES, TOWN, TOWNFOLK, WALKERS, CHARTS, ROUTE,
  clamp, dist, lerp, hash2, sunAt, shadowPolygon, cliffShadowPolygon,
  pointInPolygon, walkerPos,
} from './world.js';
import {
  drawSalt, drawShadowLand, drawStatue, drawTown, drawTree,
  drawPerson, drawSkiff, drawSaltDevil, drawChart,
} from './art.js';
import { startAudio, setWind, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') ? Number(params.get('shot')) : 0;

const keys = new Set();
let mouse = { x: W / 2, y: H / 2, down: false };

function freshState() {
  return {
    t: 14, playTime: 0, started: false, over: '', paused: false, help: false, map: false,
    player: { x: 1045, y: 1875, vx: 0, vy: 0, angle: -0.4, face: 1, walking: false },
    skiff: { x: 1215, y: 1935, angle: -0.5 },
    aboard: false, waypoint: null,
    hull: 100, boostMeter: 100, boosting: false, saltTime: 0, hurtCd: 0,
    score: 0, charts: CHARTS.map((c) => ({ ...c, got: false })),
    walkers: WALKERS.map((w) => ({ ...w, state: 'waiting' })), // waiting|aboard|home
    delivered: 0, edgeTime: 0, edgeScoreCd: 0,
    toast: '', toastUntil: 0, dialogue: '', dialogueUntil: 0,
    particles: [], popups: [],
    cam: { x: 0, y: 0, zoom: 0.92 },
    devils: [
      { cx: 2350, cy: 1620, r: 260, sp: 0.11, ph: 0 }, { cx: 3450, cy: 1650, r: 320, sp: 0.09, ph: 2 },
      { cx: 2050, cy: 2620, r: 280, sp: 0.1, ph: 4 }, { cx: 4650, cy: 2250, r: 240, sp: 0.12, ph: 1 },
      { cx: 3300, cy: 760, r: 230, sp: 0.13, ph: 3 },
    ],
  };
}
let S = freshState();

function toast(msg, dur = 4.2) { S.toast = msg; S.toastUntil = S.t + dur; }
function say(msg, dur = 5) { S.dialogue = msg; S.dialogueUntil = S.t + dur; }
function popup(x, y, text, color = '#ffd97a') {
  S.popups.push({ x, y, text, color, born: S.t });
}
function burst(x, y, n, colors, speed = 130, life = 0.9, size = 4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    S.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      born: S.t, life: life * (0.6 + Math.random() * 0.7),
      color: colors[i % colors.length], size: size * (0.6 + Math.random()),
    });
  }
}

function currentObjective(sun) {
  const aboard = S.walkers.find((w) => w.state === 'aboard');
  if (aboard) return { kind: 'deliver', walker: aboard, x: TOWN.x, y: TOWN.y, label: `Carry ${aboard.name} home to Cliffshadow Town` };
  const next = S.walkers.find((w) => w.state === 'waiting');
  if (next) {
    const p = walkerPos(next, sun);
    const statue = STATUES.find((s) => s.id === next.statue);
    return { kind: 'rescue', walker: next, x: p.x, y: p.y, label: `Rescue ${next.name} in the ${statue.name}'s shadow` };
  }
  return { kind: 'done', x: TOWN.x, y: TOWN.y, label: 'Everyone is home. The town bells ring for you.' };
}

function shadowPolys(sun) {
  return [cliffShadowPolygon(), ...STATUES.map((s) => shadowPolygon(s, sun))];
}
function inShadow(x, y, polys) { return polys.some((p) => pointInPolygon(x, y, p)); }
function onEdge(x, y, polys) {
  let inside = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (inShadow(x + Math.cos(a) * 52, y + Math.sin(a) * 52, polys)) inside++;
  }
  return inside > 0 && inside < 8;
}

function devilPos(d, t) {
  return { x: d.cx + Math.cos(t * d.sp + d.ph) * d.r, y: d.cy + Math.sin(t * d.sp * 1.3 + d.ph) * d.r * 0.62 };
}

// ---------- interaction ----------
function interact(sun) {
  if (S.over) return;
  const p = S.player;
  const obj = currentObjective(sun);
  if (!S.aboard && dist(p.x, p.y, S.skiff.x, S.skiff.y) < 110) {
    S.aboard = true; p.x = S.skiff.x; p.y = S.skiff.y;
    sfx.board(); toast('Aboard the shadow-skiff. WASD sails, SPACE rides the edge-wind, click sets a course.');
    burst(p.x, p.y + 16, 16, ['#7ff0d4', '#ffd97a', '#ffffff'], 110);
    return;
  }
  if (obj.kind === 'rescue' && dist(p.x, p.y, obj.x, obj.y) < 150) {
    obj.walker.state = 'aboard';
    S.score += 1000;
    sfx.rescue();
    say(`${obj.walker.name}: “${obj.walker.line}”`);
    popup(obj.x, obj.y - 90, `${obj.walker.name} rescued  +1000`);
    burst(obj.x, obj.y - 30, 34, ['#ffd97a', '#7ff0d4', '#ff9a5c'], 170, 1.1);
    if (!S.aboard) toast(`${obj.walker.name} follows you. Board the skiff and sail home.`);
    return;
  }
  if (obj.kind === 'deliver' && dist(p.x, p.y, TOWN.x, TOWN.y) < 330) {
    obj.walker.state = 'home';
    S.delivered++;
    S.score += 1500;
    S.hull = Math.min(100, S.hull + 30);
    sfx.deliver();
    popup(TOWN.x, TOWN.y - 170, `${obj.walker.name} is home  +1500`, '#7ff0d4');
    burst(TOWN.x, TOWN.y - 80, 46, ['#ffd97a', '#7ff0d4', '#ff8fab', '#ffffff'], 220, 1.4);
    if (S.delivered >= 3) {
      S.over = 'win';
      S.score += Math.max(0, 2400 - Math.floor(S.playTime) * 4);
      sfx.win();
    } else {
      say(`Mayor Umbra: “${obj.walker.name} is safe. ${3 - S.delivered} still out in the turning shadows.”`);
    }
    return;
  }
  if (S.aboard) {
    S.aboard = false;
    p.x = S.skiff.x + 56; p.y = S.skiff.y + 34; p.vx = 0; p.vy = 0;
    toast('Ashore. The salt burns outside shadow — keep to the dark land.');
  }
}

function promptText(sun) {
  const p = S.player, obj = currentObjective(sun);
  if (!S.aboard && dist(p.x, p.y, S.skiff.x, S.skiff.y) < 110) return 'E — board the red shadow-skiff';
  if (obj.kind === 'rescue' && dist(p.x, p.y, obj.x, obj.y) < 150) return `E — rescue ${obj.walker.name}`;
  if (obj.kind === 'deliver' && dist(p.x, p.y, TOWN.x, TOWN.y) < 330) return `E — bring ${obj.walker.name} home`;
  if (S.aboard) return 'E — step ashore';
  return '';
}

// ---------- update ----------
function update(dt) {
  if (S.paused || S.help) return;
  S.t += dt;
  if (!S.over) S.playTime += dt;
  const sun = sunAt(S.t);
  const polys = shadowPolys(sun);
  const p = S.player;

  let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let iy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if (ix || iy) S.waypoint = null;
  if (!ix && !iy && S.waypoint) {
    const dx = S.waypoint.x - p.x, dy = S.waypoint.y - p.y, d = Math.hypot(dx, dy);
    if (d < 42) S.waypoint = null;
    else { ix = dx / d; iy = dy / d; }
  }
  const mag = Math.hypot(ix, iy) || 1;
  ix /= mag; iy /= mag;

  const safe = inShadow(p.x, p.y, polys);
  const edge = safe && onEdge(p.x, p.y, polys);
  S.boosting = keys.has(' ') && S.boostMeter > 2 && (ix || iy);
  if (S.boosting) S.boostMeter = Math.max(0, S.boostMeter - dt * 34);
  else S.boostMeter = Math.min(100, S.boostMeter + dt * (edge ? 26 : 11));

  const sprint = keys.has('shift') && !S.aboard;
  let speed = S.aboard ? 405 : sprint ? 335 : 232;
  if (edge && S.aboard) speed *= 1.32;                 // edge-wind surf
  if (S.boosting) speed *= S.aboard ? 1.55 : 1.35;
  if (!safe) speed *= S.aboard ? 0.92 : 0.72;          // salt drags at feet and hull

  const accel = S.aboard ? 2.1 : 7;
  p.vx = lerp(p.vx, ix * speed, Math.min(1, accel * dt));
  p.vy = lerp(p.vy, iy * speed, Math.min(1, accel * dt));
  p.x = clamp(p.x + p.vx * dt, 60, WORLD.w - 60);
  p.y = clamp(p.y + p.vy * dt, 90, WORLD.h - 60);
  const moving = Math.hypot(p.vx, p.vy) > 26;
  p.walking = moving && !S.aboard;
  if (moving) {
    const target = Math.atan2(p.vy, p.vx);
    let diff = target - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.angle += diff * Math.min(1, dt * (S.aboard ? 2.6 : 9));
    if (Math.abs(p.vx) > 18) p.face = p.vx > 0 ? 1 : -1;
  }
  if (S.aboard) { S.skiff.x = p.x; S.skiff.y = p.y; S.skiff.angle = p.angle; }

  // wake / salt spray / footprints of light
  if (moving && Math.random() < (S.aboard ? 0.85 : 0.3)) {
    S.particles.push({
      x: p.x - Math.cos(p.angle) * 46 + (Math.random() - 0.5) * 26,
      y: p.y + 18 + (Math.random() - 0.5) * 14,
      vx: -p.vx * 0.24 + (Math.random() - 0.5) * 50,
      vy: -26 - Math.random() * 44,
      born: S.t, life: 0.75,
      color: edge ? '#7ff0d4' : safe ? '#bfe9ff' : '#ffffff',
      size: 2.6 + Math.random() * 3.6,
    });
  }

  // edge-surfing pays
  if (edge && S.aboard && moving) {
    S.edgeTime += dt;
    if (S.t > S.edgeScoreCd) {
      S.edgeScoreCd = S.t + 1.4;
      S.score += 25;
      popup(p.x, p.y - 118, 'edge-wind +25', '#7ff0d4');
      sfx.edge();
    }
  }

  // the salt outside shadow is lethal; the dark land heals
  S.hurtCd = Math.max(0, S.hurtCd - dt);
  if (!S.over) {
    if (safe) {
      S.saltTime = 0;
      S.hull = Math.min(100, S.hull + dt * 3.4);
    } else {
      S.saltTime += dt;
      if (S.saltTime > 1.15) {
        S.hull -= dt * (S.aboard ? 5.2 : 8.5);
        if (S.hurtCd <= 0) { S.hurtCd = 1.1; sfx.hurt(); }
        if (Math.random() < 0.5) burst(p.x, p.y - 8, 2, ['#ffffff', '#ffd97a'], 80, 0.55, 3);
      }
    }
    for (const d of S.devils) {
      const dp = devilPos(d, S.t);
      if (dist(p.x, p.y, dp.x, dp.y) < 74 && S.hurtCd <= 0) {
        S.hurtCd = 1.4;
        S.hull -= 11;
        const a = Math.atan2(p.y - dp.y, p.x - dp.x);
        p.vx += Math.cos(a) * 330; p.vy += Math.sin(a) * 330;
        popup(p.x, p.y - 110, 'salt devil!  hull −11', '#ff9a5c');
        sfx.hurt();
        burst(p.x, p.y, 22, ['#ffffff', '#f4d9a8'], 190);
      }
    }
    if (S.hull <= 0) {
      S.hull = 0; S.over = 'lose'; sfx.lose();
      burst(p.x, p.y, 50, ['#ffffff', '#ffd97a', '#c93b2e'], 240, 1.6);
    }
  }

  // eclipse charts
  for (const c of S.charts) {
    if (!c.got && dist(p.x, p.y, c.x, c.y) < 72) {
      c.got = true; S.score += 250; sfx.chart();
      popup(c.x, c.y - 64, 'eclipse chart  +250', '#7ff0d4');
      burst(c.x, c.y, 26, ['#7ff0d4', '#ffd97a', '#ffffff'], 150, 1);
      toast('Eclipse chart recovered — the next shadow-crossing is marked gold on your map.');
    }
  }

  // townfolk chatter
  if (!S.aboard && S.t > S.dialogueUntil) {
    for (const f of TOWNFOLK) {
      if (dist(p.x, p.y, f.x, f.y) < 92) {
        say(`${f.name}: “Land is only where the shadow falls, runner. Mind the turning.”`, 4);
        break;
      }
    }
  }

  S.particles = S.particles.filter((q) => S.t - q.born < q.life);
  S.popups = S.popups.filter((q) => S.t - q.born < 1.7);
  setWind(clamp(Math.hypot(p.vx, p.vy) / 520, 0, 1) + (safe ? 0 : 0.35));

  // camera follows with lookahead
  const zoom = S.cam.zoom;
  const tx = clamp(p.x + p.vx * 0.32 - W / zoom / 2, 0, WORLD.w - W / zoom);
  const ty = clamp(p.y + p.vy * 0.32 - H / zoom / 2, 0, WORLD.h - H / zoom);
  S.cam.x = lerp(S.cam.x, tx, Math.min(1, dt * 3.2));
  S.cam.y = lerp(S.cam.y, ty, Math.min(1, dt * 3.2));
}

// ---------- drawing helpers ----------
function panel(x, y, w, h, r = 16) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(22,28,58,0.88)');
  g.addColorStop(1, 'rgba(10,13,34,0.88)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(127,240,212,0.22)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, r - 3); ctx.stroke();
}
function text(str, x, y, size, color = '#f6ecd4', weight = 600, align = 'left', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function bar(x, y, w, frac, colors, label, value) {
  text(label, x, y - 5, 12.5, '#cfe3ff', 700, 'left', 'Verdana, sans-serif');
  text(value, x + w, y - 5, 12.5, '#ffe9b0', 700, 'right', 'Verdana, sans-serif');
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, Math.max(4, (w - 3) * clamp(frac, 0, 1)), 10, 5);
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.roundRect(x + 3, y + 2.5, Math.max(2, (w - 6) * clamp(frac, 0, 1)), 3.4, 2); ctx.fill();
}

function drawRouteAndObjective(sun, polys) {
  const obj = currentObjective(sun);
  // the surveyed eclipse route, faint under everything
  ctx.strokeStyle = 'rgba(255,217,122,0.34)';
  ctx.lineWidth = 3; ctx.setLineDash([4, 15]); ctx.lineCap = 'round';
  ctx.beginPath();
  ROUTE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke(); ctx.setLineDash([]);
  for (const [x, y] of ROUTE) {
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,233,176,0.75)'; ctx.fill();
  }
  // live course line from player to objective
  const p = S.player;
  const mx = (p.x + obj.x) / 2, my = (p.y + obj.y) / 2 - dist(p.x, p.y, obj.x, obj.y) * 0.08;
  ctx.strokeStyle = 'rgba(24,18,44,0.4)';
  ctx.lineWidth = 8; ctx.setLineDash([18, 15]); ctx.lineDashOffset = -S.t * 62;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); ctx.quadraticCurveTo(mx, my, obj.x, obj.y - 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,70,0.95)';
  ctx.lineWidth = 4.4; ctx.setLineDash([18, 15]); ctx.lineDashOffset = -S.t * 62;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); ctx.quadraticCurveTo(mx, my, obj.x, obj.y - 12); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); ctx.quadraticCurveTo(mx, my, obj.x, obj.y - 12); ctx.stroke();
  // waypoint flag
  if (S.waypoint) {
    const { x, y } = S.waypoint;
    ctx.strokeStyle = '#7ff0d4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.lineTo(x + 30, y - 37); ctx.lineTo(x, y - 28); ctx.closePath();
    ctx.fillStyle = '#2ec4a6'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, 20 + Math.sin(S.t * 4) * 4, 8, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(127,240,212,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  // objective beacon
  const pulse = 1 + Math.sin(S.t * 4.2) * 0.16;
  const glow = ctx.createRadialGradient(obj.x, obj.y - 46, 4, obj.x, obj.y - 46, 86 * pulse);
  glow.addColorStop(0, 'rgba(255,205,92,0.62)'); glow.addColorStop(1, 'rgba(255,205,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(obj.x, obj.y - 46, 86 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(obj.x, obj.y - 112 + Math.sin(S.t * 3.1) * 8);
  ctx.rotate(Math.PI / 4);
  const dg = ctx.createLinearGradient(-15, -15, 15, 15);
  dg.addColorStop(0, '#fff0bc'); dg.addColorStop(0.55, '#ffbe46'); dg.addColorStop(1, '#d97c1e');
  ctx.fillStyle = dg;
  ctx.beginPath(); ctx.roundRect(-15, -15, 30, 30, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120,66,10,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-11, -11, 9, 9);
  ctx.restore();
  const d = Math.round(dist(p.x, p.y, obj.x, obj.y) / 10);
  ctx.font = '700 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  const label = `${obj.kind === 'deliver' ? 'HOME' : obj.walker.name.toUpperCase()} · ${d}m`;
  const tw = ctx.measureText(label).width + 24;
  ctx.fillStyle = 'rgba(16,20,44,0.8)';
  ctx.beginPath(); ctx.roundRect(obj.x - tw / 2, obj.y - 160 + Math.sin(S.t * 3.1) * 8, tw, 26, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,92,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
  text(label, obj.x, obj.y - 142 + Math.sin(S.t * 3.1) * 8, 15, '#ffe9b0', 700, 'center', 'Verdana, sans-serif');
  return obj;
}

function drawWorld(sun) {
  const polys = shadowPolys(sun);
  const zoom = S.cam.zoom;
  const view = { x: S.cam.x - 60, y: S.cam.y - 60, w: W / zoom + 120, h: H / zoom + 120 };
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-S.cam.x, -S.cam.y);

  drawSalt(ctx, view, S.t);
  polys.forEach((poly, i) => drawShadowLand(ctx, poly, i + 1, S.t));

  // shadow-pines ride their continents
  const dir = { x: Math.cos(sun.angle), y: Math.sin(sun.angle) };
  const perp = { x: -dir.y, y: dir.x };
  const trees = [];
  STATUES.forEach((s, si) => {
    for (let i = 0; i < 15; i++) {
      const along = 190 + hash2(si * 7, i) * (s.len * sun.length - 330);
      const half = s.wid * 0.34 * (1 - along / (s.len * 1.5));
      const side = (hash2(i, si * 11) - 0.5) * 2 * half;
      trees.push({
        x: s.x + dir.x * along + perp.x * side,
        y: s.y + dir.y * along + perp.y * side,
        s: 0.75 + hash2(i * 3, si) * 0.75, seed: si * 20 + i,
      });
    }
  });
  // a grove in the cliff shadow
  for (let i = 0; i < 12; i++) {
    trees.push({ x: 560 + hash2(i, 99) * 760, y: 1180 + hash2(99, i) * 1240, s: 0.8 + hash2(i, 5) * 0.6, seed: 200 + i });
  }
  trees.sort((a, b) => a.y - b.y);
  for (const tr of trees) {
    if (tr.x < view.x - 80 || tr.x > view.x + view.w + 80 || tr.y < view.y - 130 || tr.y > view.y + view.h + 60) continue;
    drawTree(ctx, tr.x, tr.y, tr.s, S.t, tr.seed);
  }

  const obj = drawRouteAndObjective(sun, polys);
  for (const c of S.charts) if (!c.got) drawChart(ctx, c.x, c.y, S.t);

  drawTown(ctx, S.t);
  for (const f of TOWNFOLK) drawPerson(ctx, f.x, f.y, f.cloak, S.t, { name: f.name, scarf: '#f3e2c2' });

  // y-sorted actors + statues so the world overlaps honestly
  const actors = [];
  for (const s of STATUES) actors.push({ y: s.y, draw: () => drawStatue(ctx, s, S.t) });
  for (const d of S.devils) {
    const dp = devilPos(d, S.t);
    actors.push({ y: dp.y, draw: () => drawSaltDevil(ctx, dp.x, dp.y, S.t, d.ph * 3) });
  }
  for (const w of S.walkers) {
    if (w.state !== 'waiting') continue;
    const wp = walkerPos(w, sun);
    actors.push({
      y: wp.y,
      draw: () => {
        // stranded camp: crate, tattered shade-cloth, signal fire of gold moss
        ctx.fillStyle = '#8a5f34';
        ctx.beginPath(); ctx.roundRect(wp.x + 26, wp.y - 8, 34, 26, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(60,38,18,0.7)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wp.x - 44, wp.y + 4); ctx.lineTo(wp.x - 18, wp.y - 52); ctx.lineTo(wp.x + 16, wp.y + 2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(243,226,194,0.92)'; ctx.fill();
        ctx.strokeStyle = 'rgba(140,105,60,0.8)'; ctx.stroke();
        drawPerson(ctx, wp.x, wp.y, w.cloak, S.t, { name: `${w.name} — stranded`, scarf: '#fff3d0' });
      },
    });
  }
  const passengers = S.walkers.filter((w) => w.state === 'aboard').map((w) => w.cloak);
  actors.push({
    y: S.skiff.y,
    draw: () => drawSkiff(ctx, S.skiff.x, S.skiff.y, S.skiff.angle, S.t,
      { crew: S.aboard, passengers, boost: S.boosting }),
  });
  if (!S.aboard) {
    actors.push({
      y: S.player.y,
      draw: () => drawPerson(ctx, S.player.x, S.player.y, '#2e5f8c', S.t,
        { name: 'Sable', face: S.player.face, walking: S.player.walking, scarf: '#e8543f', scale: 1.06 }),
    });
    // rescued walker follows on foot until the skiff
    const following = S.walkers.find((w) => w.state === 'aboard');
    if (following) {
      actors.push({
        y: S.player.y - 6,
        draw: () => drawPerson(ctx, S.player.x - S.player.face * 44, S.player.y + 12, following.cloak, S.t,
          { face: S.player.face, walking: S.player.walking, scarf: '#fff3d0', scale: 0.94 }),
      });
    }
  }
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  // particles + popups
  for (const q of S.particles) {
    const age = S.t - q.born, u = age / q.life;
    ctx.globalAlpha = (1 - u) * 0.92;
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.arc(q.x + q.vx * age, q.y + q.vy * age + 90 * age * age, q.size * (1 - u * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const q of S.popups) {
    const age = S.t - q.born;
    ctx.globalAlpha = clamp(1.7 - age, 0, 1);
    text(q.text, q.x, q.y - age * 44, 21, q.color, 800, 'center', 'Verdana, sans-serif');
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  return { polys, obj };
}

// ---------- HUD ----------
function drawMinimap(sun, obj, x, y, w, h, big = false) {
  panel(x, y, w, h, big ? 22 : 16);
  const pad = big ? 26 : 12;
  const mx = x + pad, my = y + pad + (big ? 26 : 20);
  const mw = w - pad * 2, mh = h - pad * 2 - (big ? 62 : 32);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  const X = (wx) => mx + wx * sx, Y = (wy) => my + wy * sy;
  // parchment salt
  const g = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  g.addColorStop(0, '#fbeecb'); g.addColorStop(1, '#eec98f');
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.clip();
  // live shadow continents
  for (const poly of shadowPolys(sun)) {
    ctx.beginPath();
    poly.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
    ctx.closePath();
    ctx.fillStyle = 'rgba(20,27,56,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(127,240,212,0.85)'; ctx.lineWidth = big ? 2 : 1.2; ctx.stroke();
  }
  // eclipse route
  ctx.strokeStyle = 'rgba(190,120,30,0.85)';
  ctx.lineWidth = big ? 3 : 1.8; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -S.t * 24;
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(X(rx), Y(ry)) : ctx.moveTo(X(rx), Y(ry))));
  ctx.stroke(); ctx.setLineDash([]);
  // charts
  for (const c of S.charts) {
    if (c.got) continue;
    ctx.beginPath(); ctx.arc(X(c.x), Y(c.y), big ? 6 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#2ec4a6'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // landmarks
  for (const s of STATUES) {
    ctx.save();
    ctx.translate(X(s.x), Y(s.y)); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#cda878';
    const r = big ? 8 : 5;
    ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42);
    ctx.strokeStyle = '#6e5138'; ctx.lineWidth = 1.4; ctx.strokeRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42);
    ctx.restore();
    if (big) text(s.name, X(s.x), Y(s.y) - 16, 16, '#3d2c18', 700, 'center');
  }
  // town
  ctx.beginPath(); ctx.arc(X(TOWN.x), Y(TOWN.y), big ? 11 : 7, 0, Math.PI * 2);
  ctx.fillStyle = '#c93b2e'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.stroke();
  if (big) text('Cliffshadow Town', X(TOWN.x), Y(TOWN.y) + 32, 16, '#ffe9b0', 700, 'center');
  // objective pulse
  const pr = (big ? 17 : 11) + Math.sin(S.t * 4.2) * 3.4;
  ctx.beginPath(); ctx.arc(X(obj.x), Y(obj.y), pr, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(217,124,30,0.95)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(X(obj.x), Y(obj.y), big ? 7 : 4.6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffbe46'; ctx.fill();
  // player arrow
  ctx.save();
  ctx.translate(X(S.player.x), Y(S.player.y));
  ctx.rotate(S.player.angle);
  ctx.beginPath();
  ctx.moveTo(big ? 15 : 10, 0); ctx.lineTo(big ? -10 : -7, big ? 8 : 5.4); ctx.lineTo(big ? -5 : -3.4, 0); ctx.lineTo(big ? -10 : -7, big ? -8 : -5.4);
  ctx.closePath();
  ctx.fillStyle = '#e8543f'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.restore();
  text(big ? 'ECLIPSE MAP — the shadows are turning' : 'ECLIPSE MAP', x + w / 2, y + (big ? 38 : 24),
    big ? 22 : 14.5, '#ffe9b0', 800, 'center', 'Verdana, sans-serif');
  if (big) {
    text('Dark land is safe. White salt burns. Gold dashes: the surveyed shadow-crossings.  M — close map',
      x + w / 2, y + h - 18, 16.5, '#cfe3ff', 600, 'center', 'Verdana, sans-serif');
  }
}

function drawHUD(sun, polys, obj) {
  const safe = inShadow(S.player.x, S.player.y, polys);
  const edge = safe && onEdge(S.player.x, S.player.y, polys);

  // title + task card
  panel(16, 14, 356, 212);
  // eclipse mark
  ctx.beginPath(); ctx.arc(52, 52, 21, 0, Math.PI * 2); ctx.fillStyle = '#ffd97a'; ctx.fill();
  ctx.beginPath(); ctx.arc(62, 45, 18, 0, Math.PI * 2); ctx.fillStyle = '#161d3e'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(52, 52, 21, Math.PI * 0.7, Math.PI * 1.75); ctx.stroke();
  text('SHADOWLAND', 86, 52, 31, '#ffe9b0', 800);
  text('land exists only in shadow', 88, 74, 15.5, '#9fd8cb', 600, 'left', 'Verdana, sans-serif');
  text(`Score ${S.score.toLocaleString()}`, 34, 104, 16, '#ffffff', 800, 'left', 'Verdana, sans-serif');
  const mins = Math.floor(S.playTime / 60), secs = Math.floor(S.playTime % 60);
  text(`${mins}:${String(secs).padStart(2, '0')}`, 354, 104, 16, '#cfe3ff', 700, 'right', 'Verdana, sans-serif');
  // task list
  let ty = 130;
  for (const w of S.walkers) {
    const done = w.state === 'home', aboard = w.state === 'aboard';
    ctx.beginPath(); ctx.roundRect(34, ty - 13, 17, 17, 5);
    ctx.fillStyle = done ? '#2ec4a6' : aboard ? '#ffbe46' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,176,0.7)'; ctx.lineWidth = 1.3; ctx.stroke();
    if (done) text('✓', 42.5, ty + 1, 14, '#0b2e33', 900, 'center', 'Verdana, sans-serif');
    if (aboard) text('!', 42.5, ty + 1, 13, '#5d3a08', 900, 'center', 'Verdana, sans-serif');
    const statue = STATUES.find((s) => s.id === w.statue);
    text(done ? `${w.name} — home safe` : aboard ? `Carry ${w.name} home to town` : `Rescue ${w.name} · ${statue.name}`,
      60, ty + 1, 15.5, done ? '#8fe3cf' : '#f6ecd4', done ? 600 : 700, 'left', 'Verdana, sans-serif');
    ty += 25;
  }
  const gotCharts = S.charts.filter((c) => c.got).length;
  text(`Eclipse charts ${gotCharts}/5 · edge-surf ${Math.floor(S.edgeTime)}s`, 34, ty + 2, 13.5, '#9fd8cb', 600, 'left', 'Verdana, sans-serif');

  drawMinimap(sun, obj, 1006, 14, 258, 212);

  // hull / boost card
  panel(16, 566, 308, 138);
  const mode = S.aboard ? 'ABOARD SKIFF' : 'ON FOOT';
  text(mode, 34, 594, 14.5, '#ffe9b0', 800, 'left', 'Verdana, sans-serif');
  // safe / salt pill
  const pill = edge ? 'EDGE-WIND SURF!' : safe ? 'IN SHADOW — SAFE' : S.saltTime > 1.15 ? 'SALT BURNING!' : 'ON THE SALT…';
  const pillCol = edge ? '#2ec4a6' : safe ? '#33549e' : '#c93b2e';
  ctx.font = '800 12.5px Verdana, sans-serif';
  const pw = ctx.measureText(pill).width + 22;
  ctx.beginPath(); ctx.roundRect(306 - pw, 578, pw, 23, 12);
  ctx.fillStyle = pillCol; ctx.fill();
  text(pill, 306 - pw / 2, 594, 12.5, '#ffffff', 800, 'center', 'Verdana, sans-serif');
  bar(34, 626, 272, S.hull / 100,
    S.hull > 45 ? ['#ff8fab', '#e8543f', '#ffbe46'] : ['#c93b2e', '#ff5d43'],
    S.aboard ? 'HULL' : 'VIGOR', `${Math.ceil(S.hull)}`);
  bar(34, 668, 272, S.boostMeter / 100, ['#2e7d8c', '#2ec4a6', '#7ff0d4'], 'EDGE-WIND BOOST', 'SPACE');

  // sun-cycle dial
  panel(1086, 566, 178, 138);
  text('ECLIPSE TURN', 1175, 592, 13, '#ffe9b0', 800, 'center', 'Verdana, sans-serif');
  const cx = 1175, cy = 640;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#fbeecb'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + Math.cos(sun.cycle * Math.PI * 2) * 17, cy - 8 + Math.sin(sun.cycle * Math.PI * 2) * 6, 29, 0, Math.PI * 2);
  ctx.fillStyle = '#141b38'; ctx.fill();
  // shadow direction arrow
  ctx.save();
  ctx.translate(cx, cy + 2); ctx.rotate(sun.angle);
  ctx.strokeStyle = '#7ff0d4'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(40, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(30, -7); ctx.moveTo(40, 0); ctx.lineTo(30, 7); ctx.stroke();
  ctx.restore();
  text('shadows sweep →', 1175, 694, 12.5, '#9fd8cb', 600, 'center', 'Verdana, sans-serif');

  // controls strip
  const controls = S.aboard
    ? 'WASD sail · SPACE boost · click set course · E ashore · M map · H help'
    : 'WASD walk · SHIFT run · SPACE dash · E interact · click walk-to · M map · H help';
  ctx.font = '600 14.5px Verdana, sans-serif';
  const cw = ctx.measureText(controls).width + 40;
  ctx.beginPath(); ctx.roundRect(W / 2 - cw / 2, 676, cw, 32, 16);
  ctx.fillStyle = 'rgba(10,13,34,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(controls, W / 2, 697, 14.5, '#e8dfc8', 600, 'center', 'Verdana, sans-serif');

  // objective banner under the task card
  const d = Math.round(dist(S.player.x, S.player.y, obj.x, obj.y) / 10);
  const banner = `➤ ${obj.label} · ${d}m`;
  ctx.font = '700 16px Verdana, sans-serif';
  const bw = Math.min(760, ctx.measureText(banner).width + 44);
  ctx.beginPath(); ctx.roundRect(W / 2 - bw / 2, 16, bw, 38, 19);
  const bg = ctx.createLinearGradient(W / 2 - bw / 2, 16, W / 2 + bw / 2, 54);
  bg.addColorStop(0, 'rgba(126,31,24,0.9)'); bg.addColorStop(0.5, 'rgba(201,59,46,0.9)'); bg.addColorStop(1, 'rgba(217,124,30,0.9)');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(banner, W / 2, 41, 16, '#fff6e0', 700, 'center', 'Verdana, sans-serif');

  // context prompt
  const prompt = !S.over ? promptText(sun) : '';
  if (prompt) {
    ctx.font = '800 17px Verdana, sans-serif';
    const pw2 = ctx.measureText(prompt).width + 46;
    const bobY = 596 + Math.sin(S.t * 4) * 3;
    ctx.beginPath(); ctx.roundRect(W / 2 - pw2 / 2, bobY, pw2, 40, 20);
    ctx.fillStyle = 'rgba(255,190,70,0.95)'; ctx.fill();
    ctx.strokeStyle = '#fff0bc'; ctx.lineWidth = 2; ctx.stroke();
    text(prompt, W / 2, bobY + 27, 17, '#4a2c08', 800, 'center', 'Verdana, sans-serif');
  }

  // dialogue / toast
  const line = S.t < S.dialogueUntil ? S.dialogue : S.t < S.toastUntil ? S.toast : '';
  if (line) {
    ctx.font = '600 16.5px Georgia, serif';
    const words = line.split(' ');
    const lines = [];
    let cur = '';
    for (const word of words) {
      if (ctx.measureText(`${cur} ${word}`).width > 660 && cur) { lines.push(cur); cur = word; }
      else cur = cur ? `${cur} ${word}` : word;
    }
    if (cur) lines.push(cur);
    const bh = 30 + lines.length * 24;
    panel(W / 2 - 330, 548 - bh, 660, bh, 18);
    lines.forEach((l, i) => text(l, W / 2, 548 - bh + 36 + i * 24, 16.5, '#f6ecd4', 600, 'center'));
  }

  // salt glare vignette when exposed
  if (!safe && !S.over) {
    const u = clamp(S.saltTime / 1.6, 0.25, 1);
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.86);
    vg.addColorStop(0, 'rgba(255,246,220,0)');
    vg.addColorStop(1, `rgba(255,214,140,${0.55 * u})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (S.saltTime > 1.15) {
      text('THE SALT IS EATING THE HULL — GET TO SHADOW', W / 2, 92, 21, '#c93b2e', 900, 'center', 'Verdana, sans-serif');
    }
  }
  // soft cinematic vignette always
  const vg2 = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 1.02);
  vg2.addColorStop(0, 'rgba(10,12,34,0)');
  vg2.addColorStop(1, 'rgba(10,12,34,0.30)');
  ctx.fillStyle = vg2; ctx.fillRect(0, 0, W, H);

  if (S.map) {
    ctx.fillStyle = 'rgba(6,8,24,0.72)'; ctx.fillRect(0, 0, W, H);
    drawMinimap(sun, obj, 150, 62, 980, 596, true);
  }
  if (S.help || S.paused) drawHelp();
  if (S.over) drawEnd();
}

function drawHelp() {
  ctx.fillStyle = 'rgba(6,8,24,0.74)'; ctx.fillRect(0, 0, W, H);
  panel(290, 92, 700, 536, 24);
  text('SHADOWLAND', W / 2, 152, 40, '#ffe9b0', 800, 'center');
  text('Land exists only in shadow. The white salt sea kills.', W / 2, 186, 18, '#9fd8cb', 600, 'center');
  const rows = [
    ['WASD / arrows', 'walk and sail'],
    ['Mouse click', 'set a course — the skiff steers itself'],
    ['E', 'board, step ashore, rescue, bring home'],
    ['SPACE', 'edge-wind boost (refills fastest on a shoreline)'],
    ['SHIFT', 'run on foot'],
    ['M', 'eclipse map — watch the continents turn'],
    ['H / P', 'help / pause        N — sound on/off'],
  ];
  rows.forEach(([k, v], i) => {
    text(k, 560, 238 + i * 38, 17, '#ffd97a', 800, 'right', 'Verdana, sans-serif');
    text(v, 584, 238 + i * 38, 17, '#f6ecd4', 600, 'left', 'Verdana, sans-serif');
  });
  text('Surf a shadow shoreline for speed and score. Shadows sweep as the', W / 2, 528, 17, '#cfe3ff', 600, 'center');
  text('eclipse turns, so yesterday’s route is today’s salt. Rescue Ilo, Sef', W / 2, 554, 17, '#cfe3ff', 600, 'center');
  text('and Tam, carry each home, and mind the salt devils.', W / 2, 580, 17, '#cfe3ff', 600, 'center');
  text(S.paused && !S.help ? 'P — resume' : 'H — back to the salt sea', W / 2, 616, 15, '#9fd8cb', 700, 'center', 'Verdana, sans-serif');
}

function drawEnd() {
  ctx.fillStyle = S.over === 'win' ? 'rgba(8,20,30,0.62)' : 'rgba(30,10,10,0.66)';
  ctx.fillRect(0, 0, W, H);
  panel(340, 168, 600, 384, 26);
  if (S.over === 'win') {
    text('EVERYONE IS HOME', W / 2, 252, 42, '#ffe9b0', 800, 'center');
    text('Three walkers carried over the burning salt.', W / 2, 292, 19, '#cfe3ff', 600, 'center');
    text('Cliffshadow Town rings its bells as the eclipse turns —', W / 2, 322, 19, '#cfe3ff', 600, 'center');
    text('and the land, for tonight, holds.', W / 2, 350, 19, '#cfe3ff', 600, 'center');
  } else {
    text('TAKEN BY THE SALT', W / 2, 252, 42, '#ffb59a', 800, 'center');
    text('The glare closed over the red sail.', W / 2, 292, 19, '#f6ecd4', 600, 'center');
    text('Stay in shadow, surf the shorelines, and watch', W / 2, 322, 19, '#f6ecd4', 600, 'center');
    text('the eclipse map — the continents never sit still.', W / 2, 350, 19, '#f6ecd4', 600, 'center');
  }
  const mins = Math.floor(S.playTime / 60), secs = Math.floor(S.playTime % 60);
  text(`Score ${S.score.toLocaleString()}   ·   rescued ${S.delivered}/3   ·   charts ${S.charts.filter((c) => c.got).length}/5`,
    W / 2, 410, 19, '#ffd97a', 800, 'center', 'Verdana, sans-serif');
  text(`time ${mins}:${String(secs).padStart(2, '0')}   ·   edge-surfed ${Math.floor(S.edgeTime)}s`,
    W / 2, 442, 16, '#9fd8cb', 600, 'center', 'Verdana, sans-serif');
  ctx.beginPath(); ctx.roundRect(W / 2 - 150, 472, 300, 48, 24);
  ctx.fillStyle = '#c93b2e'; ctx.fill();
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2; ctx.stroke();
  text('R — sail again', W / 2, 504, 20, '#fff6e0', 800, 'center', 'Verdana, sans-serif');
}

function render() {
  const sun = sunAt(S.t);
  const { polys, obj } = drawWorld(sun);
  drawHUD(sun, polys, obj);
}

// ---------- staged screenshots (real game state, deterministic) ----------
function applyShot(n) {
  const sun = sunAt(S.t);
  const dir = { x: Math.cos(sun.angle), y: Math.sin(sun.angle) };
  const perp = { x: -dir.y, y: dir.x };
  const place = (statue, along, side) => ({
    x: statue.x + dir.x * along + perp.x * side,
    y: statue.y + dir.y * along + perp.y * side,
  });
  const camOn = (cx, cy, zoom) => {
    S.cam.zoom = zoom;
    S.cam.x = clamp(cx - W / zoom / 2, 0, WORLD.w - W / zoom);
    S.cam.y = clamp(cy - H / zoom / 2, 0, WORLD.h - H / zoom);
  };
  S.started = true;
  if (n === 1) {
    const titan = STATUES[0];
    const pos = place(titan, 560, -150);
    S.aboard = true;
    S.player.x = S.skiff.x = pos.x; S.player.y = S.skiff.y = pos.y;
    S.player.angle = S.skiff.angle = sun.angle - 0.24;
    S.player.vx = 300; S.player.vy = 130;
    S.score = 1250; S.hull = 88; S.charts[0].got = true; S.edgeTime = 23; S.playTime = 96;
    
    for (let i = 0; i < 42; i++) {
      S.particles.push({
        x: pos.x - 40 - Math.random() * 150, y: pos.y + 20 + (Math.random() - 0.5) * 44,
        vx: -70 - Math.random() * 90, vy: -30 - Math.random() * 70,
        born: S.t - Math.random() * 0.5, life: 1.1,
        color: ['#7ff0d4', '#ffffff', '#ffd97a'][i % 3], size: 3 + Math.random() * 4,
      });
    }
    popup(pos.x - 60, pos.y - 132, 'edge-wind +25', '#7ff0d4');
    camOn(1780, 898, 0.8);
  } else if (n === 2) {
    S.walkers[0].state = 'home'; S.delivered = 1; S.score = 3750; S.hull = 96; S.playTime = 214;
    S.charts[0].got = true; S.charts[3].got = true;
    S.player.x = 1002; S.player.y = 1848; S.player.face = -1;
    S.skiff.x = 1245; S.skiff.y = 1965; S.skiff.angle = -0.4;
    say('Mayor Umbra: “Ilo is safe. Sef still waits in the Open Hand’s shadow — mind the turning.”');
    camOn(1010, 1785, 0.94);
  } else if (n === 3) {
    S.walkers[0].state = 'home'; S.walkers[1].state = 'aboard'; S.delivered = 1;
    S.score = 6250; S.hull = 81; S.playTime = 402; S.edgeTime = 61;
    S.charts[0].got = true; S.charts[1].got = true; S.charts[3].got = true;
    const hand = STATUES[2];
    const pos = place(hand, 980, -60);
    S.aboard = true;
    S.player.x = S.skiff.x = pos.x; S.player.y = S.skiff.y = pos.y;
    S.player.angle = S.skiff.angle = 2.75;
    S.map = true;
    camOn(pos.x, pos.y, 0.9);
  } else if (n === 4) {
    S.walkers[0].state = 'home'; S.walkers[1].state = 'aboard'; S.delivered = 1;
    S.score = 7100; S.hull = 63; S.boostMeter = 38; S.playTime = 468; S.edgeTime = 84;
    S.charts[0].got = true; S.charts[1].got = true; S.charts[3].got = true;
    const hand = STATUES[2];
    const pos = place(hand, 430, -140);
    S.aboard = true; S.boosting = true;
    S.player.x = S.skiff.x = pos.x; S.player.y = S.skiff.y = pos.y;
    S.player.angle = S.skiff.angle = sun.angle - 0.18;
    S.devils[2].cx = pos.x + 360; S.devils[2].cy = pos.y - 150; S.devils[2].r = 12;
    popup(pos.x + 360, pos.y - 272, 'salt devil!', '#ff9a5c');
    for (let i = 0; i < 58; i++) {
      S.particles.push({
        x: pos.x - 46 - Math.random() * 210, y: pos.y + 22 + (Math.random() - 0.5) * 54,
        vx: -110 - Math.random() * 130, vy: -36 - Math.random() * 86,
        born: S.t - Math.random() * 0.55, life: 1.15,
        color: ['#7ff0d4', '#ffffff', '#ffd97a', '#ff9a5c'][i % 4], size: 3 + Math.random() * 4.6,
      });
    }
    popup(pos.x - 90, pos.y - 140, 'edge-wind +25', '#7ff0d4');
    camOn(2820, 1980, 0.82);
  }
}

// ---------- input ----------
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  startAudio();
  if (k === 'r' && (S.over || e.shiftKey)) { const shot = SHOT; S = freshState(); if (shot) applyShot(shot); return; }
  if (k === 'm') S.map = !S.map;
  if (k === 'h') S.help = !S.help;
  if (k === 'p') S.paused = !S.paused;
  if (k === 'n') toast(toggleMute() ? 'Sound off.' : 'Sound on — wind over salt.');
  if (k === 'e' && !e.repeat) interact(sunAt(S.t));
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (W / r.width);
  mouse.y = (e.clientY - r.top) * (H / r.height);
});
canvas.addEventListener('pointerdown', (e) => {
  startAudio();
  const r = canvas.getBoundingClientRect();
  const sx = (e.clientX - r.left) * (W / r.width);
  const sy = (e.clientY - r.top) * (H / r.height);
  if (S.map) { S.map = false; return; }
  S.waypoint = {
    x: clamp(S.cam.x + sx / S.cam.zoom, 60, WORLD.w - 60),
    y: clamp(S.cam.y + sy / S.cam.zoom, 90, WORLD.h - 90),
  };
  burst(S.waypoint.x, S.waypoint.y, 10, ['#7ff0d4', '#ffffff'], 90, 0.6, 3);
});

// ---------- boot ----------
if (SHOT) {
  applyShot(SHOT);
  render();
} else {
  S.cam.x = clamp(S.player.x - W / S.cam.zoom / 2, 0, WORLD.w - W / S.cam.zoom);
  S.cam.y = clamp(S.player.y - H / S.cam.zoom / 2, 0, WORLD.h - H / S.cam.zoom);
  say('Mayor Umbra: “Sable, three walkers are stranded as the shadows turn. Your skiff waits east of the square.”', 7);
  toast('WASD walk to the red skiff, E to board. Land exists only in shadow.');
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
