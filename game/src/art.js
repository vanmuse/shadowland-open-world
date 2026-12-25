// SHADOWLAND art: every sprite is drawn with layered gradients, rim light and
// carved detail in code — blinding salt, glossy shadow-land, colossal statues.

import { hash2, pointInPolygon, CLIFF, HOUSES } from './world.js';

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// ---- the salt sea: white-gold, faceted, sparkling, never flat ----
export function drawSalt(ctx, view, t) {
  const g = ctx.createLinearGradient(view.x, view.y, view.x + view.w, view.y + view.h);
  g.addColorStop(0, '#fff9e8');
  g.addColorStop(0.45, '#fbeecb');
  g.addColorStop(0.78, '#f4d9a8');
  g.addColorStop(1, '#eec98f');
  ctx.fillStyle = g;
  ctx.fillRect(view.x, view.y, view.w, view.h);

  const cell = 300;
  const x0 = Math.floor(view.x / cell), x1 = Math.floor((view.x + view.w) / cell);
  const y0 = Math.floor(view.y / cell), y1 = Math.floor((view.y + view.h) / cell);
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      const r1 = hash2(cx, cy), r2 = hash2(cy + 40, cx - 17), r3 = hash2(cx - 9, cy + 23);
      const px = cx * cell + r1 * cell, py = cy * cell + r2 * cell;
      // soft dune sheen
      const rg = ctx.createRadialGradient(px, py, 8, px, py, 190 + r3 * 130);
      rg.addColorStop(0, r3 > 0.5 ? 'rgba(255,255,255,0.34)' : 'rgba(232,186,110,0.22)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(px, py, 260, 130, r1 * 3, 0, Math.PI * 2); ctx.fill();
      // crystal facets
      for (let k = 0; k < 4; k++) {
        const fx = cx * cell + hash2(cx * 7 + k, cy) * cell;
        const fy = cy * cell + hash2(cx, cy * 7 + k) * cell;
        const s = 10 + hash2(k, cx + cy) * 26;
        ctx.beginPath();
        ctx.moveTo(fx, fy - s * 0.5); ctx.lineTo(fx + s, fy + s * 0.3); ctx.lineTo(fx - s * 0.7, fy + s * 0.45);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(214,164,92,0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,140,70,0.25)'; ctx.lineWidth = 1; ctx.stroke();
      }
      // salt cracks
      ctx.strokeStyle = 'rgba(176,128,66,0.30)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      let lx = px - 90, ly = py + 40;
      ctx.moveTo(lx, ly);
      for (let k = 0; k < 5; k++) { lx += 34 + hash2(cx + k, cy) * 30; ly += (hash2(cy, cx + k) - 0.5) * 44; ctx.lineTo(lx, ly); }
      ctx.stroke();
      // twinkling sparkles
      for (let k = 0; k < 7; k++) {
        const sx = cx * cell + hash2(cx * 13 + k, cy * 3) * cell;
        const sy = cy * cell + hash2(cx * 3, cy * 13 + k) * cell;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + hash2(k, cx * cy + 1) * 9));
        ctx.fillStyle = `rgba(255,255,255,${0.75 * tw})`;
        const s = 2.2 * tw + 0.8;
        ctx.beginPath();
        ctx.moveTo(sx, sy - s * 2); ctx.lineTo(sx + s * 0.6, sy); ctx.lineTo(sx, sy + s * 2); ctx.lineTo(sx - s * 0.6, sy);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

// ---- a shadow continent: deep indigo land with a glowing shoreline ----
export function drawShadowLand(ctx, pts, seed, t) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const g = ctx.createLinearGradient(minX, minY, maxX, maxY);
  g.addColorStop(0, '#232c52');
  g.addColorStop(0.4, '#141b38');
  g.addColorStop(0.75, '#1c2a4d');
  g.addColorStop(1, '#0a0e24');
  poly(ctx, pts);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  poly(ctx, pts);
  ctx.clip();
  // moonlit moss + buried star-speckle, fixed to the land grid
  const step = 52;
  for (let gx = Math.floor(minX / step); gx * step < maxX; gx++) {
    for (let gy = Math.floor(minY / step); gy * step < maxY; gy++) {
      const r = hash2(gx + seed * 31, gy - seed * 17);
      if (r < 0.42) continue;
      const px = gx * step + r * 34, py = gy * step + hash2(gy, gx) * 34;
      if (!pointInPolygon(px, py, pts)) continue;
      if (r > 0.93) { // gold firefly-moss
        const glow = 0.5 + 0.5 * Math.sin(t * 2.6 + r * 40);
        ellipse(ctx, px, py, 5 + glow * 3, 3.4 + glow * 2, `rgba(255,205,92,${0.25 + glow * 0.4})`);
      } else if (r > 0.72) { // teal moss patch
        ellipse(ctx, px, py, 9 + r * 11, 4.5 + r * 4.5, 'rgba(46,160,140,0.16)');
        ellipse(ctx, px - 4, py - 2, 5.5, 2.8, 'rgba(110,230,200,0.13)');
      } else { // grass tuft strokes
        ctx.strokeStyle = 'rgba(96,200,170,0.42)'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let b = -2; b <= 2; b++) { ctx.moveTo(px + b * 3, py); ctx.lineTo(px + b * 4.4, py - 9 - Math.abs(b) * -1.5); }
        ctx.stroke();
      }
    }
  }
  // glossy sheen sweeping the continent
  const sheen = ctx.createLinearGradient(minX, minY, maxX, minY + (maxY - minY) * 0.6);
  sheen.addColorStop(0, 'rgba(150,190,255,0.14)');
  sheen.addColorStop(0.5, 'rgba(150,190,255,0)');
  sheen.addColorStop(1, 'rgba(255,190,110,0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  ctx.restore();

  // shoreline: layered glow so the edge reads as surfable surf
  poly(ctx, pts);
  ctx.strokeStyle = 'rgba(94,234,212,0.20)'; ctx.lineWidth = 13; ctx.stroke();
  poly(ctx, pts);
  ctx.strokeStyle = 'rgba(127,240,212,0.85)'; ctx.lineWidth = 3; ctx.stroke();
  poly(ctx, pts);
  ctx.strokeStyle = 'rgba(255,220,140,0.35)'; ctx.lineWidth = 1.2;
  ctx.setLineDash([16, 22]); ctx.lineDashOffset = -t * 26; ctx.stroke();
  ctx.setLineDash([]);
}

// ---- stone with a lit west face, cool shade, cracks and moss ----
function stone(ctx, build, top, h) {
  const g = ctx.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, '#ecd3a4');
  g.addColorStop(0.35, '#cda878');
  g.addColorStop(0.72, '#9a7850');
  g.addColorStop(1, '#6e5138');
  ctx.beginPath();
  build(ctx);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(62,40,24,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function shadeSide(ctx, build, x, w, top, h) {
  ctx.save();
  ctx.beginPath(); build(ctx); ctx.clip();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(255,240,200,0.34)');
  g.addColorStop(0.42, 'rgba(255,240,200,0)');
  g.addColorStop(1, 'rgba(38,44,84,0.46)');
  ctx.fillStyle = g;
  ctx.fillRect(x, top, w, h);
  ctx.restore();
}

function cracks(ctx, x, y, s, seed) {
  ctx.strokeStyle = 'rgba(70,48,30,0.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    let px = x + (hash2(seed, i) - 0.5) * s * 1.5;
    let py = y + hash2(i, seed) * s * 0.7;
    ctx.beginPath(); ctx.moveTo(px, py);
    for (let k = 0; k < 4; k++) { px += (hash2(seed + k, i) - 0.5) * 26; py += 16 + hash2(i, seed + k) * 20; ctx.lineTo(px, py); }
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    ellipse(ctx, x + (hash2(seed + 9, i) - 0.5) * s * 1.7, y + hash2(i, seed + 4) * s,
      9 + hash2(i, seed) * 15, 5 + hash2(seed, i + 3) * 7, 'rgba(64,150,124,0.4)');
  }
}

function goldBand(ctx, x, y, w) {
  const g = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y);
  g.addColorStop(0, '#8a5f1e'); g.addColorStop(0.4, '#ffd97a'); g.addColorStop(1, '#9a6a24');
  ctx.fillStyle = g;
  ctx.fillRect(x - w / 2, y, w, 9);
  ctx.fillStyle = 'rgba(90,58,16,0.8)';
  for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * w / 5 - 2, y + 2, 4, 5);
}

function glowingEye(ctx, x, y, r, t) {
  const pulse = 0.75 + 0.25 * Math.sin(t * 1.8 + x * 0.01);
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 3.2);
  g.addColorStop(0, `rgba(255,226,150,${0.95 * pulse})`);
  g.addColorStop(0.35, `rgba(255,170,60,${0.5 * pulse})`);
  g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill();
  ellipse(ctx, x, y, r, r * 0.72, '#fff3c4');
}

export function drawStatue(ctx, s, t) {
  const { x, y, h } = s;
  const top = y - h;
  // contact shadow + salt drift at the base
  ellipse(ctx, x + 16, y + 12, h * 0.42, h * 0.085, 'rgba(90,60,30,0.28)');
  ellipse(ctx, x - h * 0.18, y + 8, h * 0.3, h * 0.06, 'rgba(255,255,255,0.5)');

  if (s.kind === 'titan') {
    // eclipse halo disc behind the bowed head — the landmark you steer by
    const halo = ctx.createRadialGradient(x + h * 0.04, y - h * 0.88, 8, x + h * 0.04, y - h * 0.88, h * 0.34);
    halo.addColorStop(0, 'rgba(255,220,140,0.5)');
    halo.addColorStop(0.72, 'rgba(255,190,90,0.18)');
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x + h * 0.04, y - h * 0.88, h * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(233,189,92,0.85)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(x + h * 0.04, y - h * 0.88, h * 0.27, Math.PI * 0.65, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,190,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + h * 0.04, y - h * 0.88, h * 0.27, Math.PI * 0.8, Math.PI * 1.6); ctx.stroke();
    // kneeling shin + foot, stretched along the salt
    const shin = (c) => {
      c.moveTo(x - h * 0.46, y);
      c.quadraticCurveTo(x - h * 0.48, y - h * 0.13, x - h * 0.3, y - h * 0.17);
      c.lineTo(x + h * 0.02, y - h * 0.15);
      c.quadraticCurveTo(x + h * 0.1, y - h * 0.06, x + h * 0.06, y);
      c.closePath();
    };
    stone(ctx, shin, y - h * 0.17, h * 0.17); shadeSide(ctx, shin, x - h * 0.5, h * 0.62, y - h * 0.2, h * 0.2);
    // toes of the planted foot
    for (let i = 0; i < 3; i++) {
      ellipse(ctx, x - h * 0.44 + i * h * 0.055, y - h * 0.035, h * 0.032, h * 0.04, '#b28c5c');
    }
    // thigh rising to the hip
    const thigh = (c) => {
      c.moveTo(x - h * 0.3, y - h * 0.1);
      c.quadraticCurveTo(x - h * 0.34, y - h * 0.38, x - h * 0.14, y - h * 0.5);
      c.quadraticCurveTo(x + h * 0.06, y - h * 0.52, x + h * 0.08, y - h * 0.34);
      c.quadraticCurveTo(x + h * 0.04, y - h * 0.16, x - h * 0.04, y - h * 0.1);
      c.closePath();
    };
    stone(ctx, thigh, y - h * 0.52, h * 0.42); shadeSide(ctx, thigh, x - h * 0.36, h * 0.46, y - h * 0.55, h * 0.48);
    // torso leaning forward over the shadow it casts
    const torso = (c) => {
      c.moveTo(x - h * 0.2, y - h * 0.44);
      c.quadraticCurveTo(x - h * 0.3, y - h * 0.74, x - h * 0.16, y - h * 0.88);
      c.quadraticCurveTo(x - h * 0.02, y - h * 0.97, x + h * 0.14, y - h * 0.92);
      c.quadraticCurveTo(x + h * 0.26, y - h * 0.8, x + h * 0.22, y - h * 0.62);
      c.quadraticCurveTo(x + h * 0.16, y - h * 0.48, x + h * 0.04, y - h * 0.42);
      c.closePath();
    };
    stone(ctx, torso, y - h * 0.97, h * 0.55); shadeSide(ctx, torso, x - h * 0.32, h * 0.6, y - h, h * 0.6);
    // carved chest sun + pectoral seams
    ctx.strokeStyle = 'rgba(90,58,28,0.65)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + h * 0.03, y - h * 0.72, h * 0.085, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + h * 0.065, y - h * 0.75, h * 0.07, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.16, y - h * 0.58); ctx.quadraticCurveTo(x + h * 0.03, y - h * 0.52, x + h * 0.2, y - h * 0.58);
    ctx.stroke();
    goldBand(ctx, x - h * 0.02, y - h * 0.47, h * 0.34);
    // the long arm: shoulder to a fist planted in the salt, drawn in front
    const arm = (c) => {
      c.moveTo(x + h * 0.12, y - h * 0.86);
      c.quadraticCurveTo(x + h * 0.34, y - h * 0.78, x + h * 0.38, y - h * 0.52);
      c.quadraticCurveTo(x + h * 0.42, y - h * 0.28, x + h * 0.4, y - h * 0.1);
      c.lineTo(x + h * 0.24, y - h * 0.08);
      c.quadraticCurveTo(x + h * 0.22, y - h * 0.34, x + h * 0.18, y - h * 0.56);
      c.quadraticCurveTo(x + h * 0.1, y - h * 0.72, x + h * 0.12, y - h * 0.86);
      c.closePath();
    };
    stone(ctx, arm, y - h * 0.86, h * 0.78); shadeSide(ctx, arm, x + h * 0.08, h * 0.36, y - h * 0.9, h * 0.85);
    goldBand(ctx, x + h * 0.3, y - h * 0.24, h * 0.17);
    // fist with knuckle grooves
    const fist = (c) => {
      c.moveTo(x + h * 0.2, y);
      c.quadraticCurveTo(x + h * 0.16, y - h * 0.14, x + h * 0.3, y - h * 0.16);
      c.quadraticCurveTo(x + h * 0.46, y - h * 0.15, x + h * 0.47, y - h * 0.05);
      c.quadraticCurveTo(x + h * 0.47, y, x + h * 0.4, y);
      c.closePath();
    };
    stone(ctx, fist, y - h * 0.16, h * 0.16); shadeSide(ctx, fist, x + h * 0.16, h * 0.33, y - h * 0.18, h * 0.18);
    ctx.strokeStyle = 'rgba(70,46,26,0.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + h * (0.27 + i * 0.065), y - h * 0.145);
      ctx.quadraticCurveTo(x + h * (0.28 + i * 0.065), y - h * 0.07, x + h * (0.27 + i * 0.065), y - h * 0.01);
      ctx.stroke();
    }
    // bowed head in profile, distinct from the torso
    const head = (c) => {
      c.moveTo(x - h * 0.06, y - h * 0.9);
      c.quadraticCurveTo(x - h * 0.08, y - h * 1.06, x + h * 0.06, y - h * 1.1);
      c.quadraticCurveTo(x + h * 0.22, y - h * 1.09, x + h * 0.24, y - h * 0.97);
      c.quadraticCurveTo(x + h * 0.3, y - h * 0.92, x + h * 0.24, y - h * 0.88); // brow ledge
      c.quadraticCurveTo(x + h * 0.22, y - h * 0.8, x + h * 0.12, y - h * 0.79); // jaw
      c.quadraticCurveTo(x + h * 0.02, y - h * 0.8, x - h * 0.06, y - h * 0.9);
      c.closePath();
    };
    stone(ctx, head, y - h * 1.1, h * 0.31); shadeSide(ctx, head, x - h * 0.1, h * 0.42, y - h * 1.12, h * 0.36);
    // crown ring, tilted on the bowed head
    ctx.save(); ctx.translate(x + h * 0.07, y - h * 1.09); ctx.rotate(-0.2);
    ctx.strokeStyle = '#e9bd5c'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, 0, h * 0.16, h * 0.042, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,190,0.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -2, h * 0.16, h * 0.042, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.restore();
    glowingEye(ctx, x + h * 0.16, y - h * 0.94, 6, t);
    ctx.strokeStyle = 'rgba(70,46,26,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + h * 0.08, y - h * 0.83); ctx.quadraticCurveTo(x + h * 0.15, y - h * 0.815, x + h * 0.21, y - h * 0.835); ctx.stroke();
    cracks(ctx, x - h * 0.12, y - h * 0.82, h * 0.3, 11);
    cracks(ctx, x + h * 0.26, y - h * 0.6, h * 0.22, 19);
  } else if (s.kind === 'head') {
    const body = (c) => {
      c.moveTo(x - h * 0.34, y);
      c.quadraticCurveTo(x - h * 0.44, y - h * 0.5, x - h * 0.3, y - h * 0.82);
      c.quadraticCurveTo(x - h * 0.12, y - h * 1.02, x + h * 0.14, y - h * 0.98);
      c.quadraticCurveTo(x + h * 0.4, y - h * 0.9, x + h * 0.38, y - h * 0.62);
      c.quadraticCurveTo(x + h * 0.46, y - h * 0.44, x + h * 0.34, y - h * 0.34); // nose ledge
      c.quadraticCurveTo(x + h * 0.4, y - h * 0.16, x + h * 0.26, y);
      c.closePath();
    };
    stone(ctx, body, top, h); shadeSide(ctx, body, x - h * 0.45, h * 0.92, top, h);
    // closed carved eye + brow, ear spiral, mouth seam
    ctx.strokeStyle = 'rgba(70,46,26,0.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + h * 0.14, y - h * 0.68, h * 0.09, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x + h * 0.02, y - h * 0.78); ctx.quadraticCurveTo(x + h * 0.16, y - h * 0.83, x + h * 0.3, y - h * 0.77); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x - h * 0.2, y - h * 0.55, h * 0.07, 0, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - h * 0.2, y - h * 0.55, h * 0.035, 0, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + h * 0.1, y - h * 0.2); ctx.quadraticCurveTo(x + h * 0.22, y - h * 0.16, x + h * 0.32, y - h * 0.21); ctx.stroke();
    goldBand(ctx, x, y - h * 0.9, h * 0.52);
    glowingEye(ctx, x + h * 0.16, y - h * 0.66, 4.5, t + 2);
    cracks(ctx, x - h * 0.1, y - h * 0.8, h * 0.4, 23);
  } else if (s.kind === 'hand') {
    // wrist rising from salt, palm open to the sky, fingers of stone
    const fingers = [[-0.3, 0.62, 0.085], [-0.13, 0.86, 0.095], [0.05, 0.98, 0.1], [0.23, 0.8, 0.09], [0.38, 0.52, 0.08]];
    for (const [fx, fh, fw] of fingers) {
      const finger = (c) => {
        c.moveTo(x + h * (fx - fw), y - h * 0.3);
        c.quadraticCurveTo(x + h * (fx - fw * 1.1), y - h * fh, x + h * fx, y - h * (fh + 0.07));
        c.quadraticCurveTo(x + h * (fx + fw * 1.1), y - h * fh, x + h * (fx + fw), y - h * 0.3);
        c.closePath();
      };
      stone(ctx, finger, y - h * (fh + 0.07), h * fh);
      shadeSide(ctx, finger, x + h * (fx - fw), h * fw * 2.2, y - h, h);
      ctx.strokeStyle = 'rgba(70,46,26,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + h * (fx - fw * 0.8), y - h * fh * 0.66); ctx.lineTo(x + h * (fx + fw * 0.8), y - h * fh * 0.66); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + h * (fx - fw * 0.8), y - h * fh * 0.42); ctx.lineTo(x + h * (fx + fw * 0.8), y - h * fh * 0.42); ctx.stroke();
      ellipse(ctx, x + h * fx, y - h * (fh - 0.015), h * fw * 0.52, h * 0.045, 'rgba(246,227,194,0.85)');
      ctx.strokeStyle = 'rgba(110,80,48,0.55)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(x + h * fx, y - h * (fh - 0.015), h * fw * 0.52, h * 0.045, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const palm = (c) => {
      c.moveTo(x - h * 0.34, y);
      c.quadraticCurveTo(x - h * 0.42, y - h * 0.34, x - h * 0.3, y - h * 0.44);
      c.quadraticCurveTo(x, y - h * 0.56, x + h * 0.34, y - h * 0.44);
      c.quadraticCurveTo(x + h * 0.44, y - h * 0.3, x + h * 0.36, y);
      c.closePath();
    };
    stone(ctx, palm, y - h * 0.56, h * 0.56); shadeSide(ctx, palm, x - h * 0.45, h * 0.9, y - h * 0.6, h * 0.6);
    // palm lines + a pool of eclipse light cupped in the hand
    ctx.strokeStyle = 'rgba(70,46,26,0.6)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - h * 0.22, y - h * 0.34); ctx.quadraticCurveTo(x, y - h * 0.44, x + h * 0.24, y - h * 0.32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - h * 0.18, y - h * 0.2); ctx.quadraticCurveTo(x + h * 0.02, y - h * 0.3, x + h * 0.2, y - h * 0.18); ctx.stroke();
    const pool = ctx.createRadialGradient(x, y - h * 0.4, 4, x, y - h * 0.4, h * 0.3);
    pool.addColorStop(0, `rgba(160,240,220,${0.5 + 0.18 * Math.sin(t * 2)})`);
    pool.addColorStop(1, 'rgba(160,240,220,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(x, y - h * 0.4, h * 0.3, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    goldBand(ctx, x, y - h * 0.1, h * 0.6);
    cracks(ctx, x, y - h * 0.42, h * 0.36, 37);
  } else if (s.kind === 'ribs') {
    // spine pillar with great curved ribs, a cathedral of bone-stone
    const spine = (c) => {
      c.moveTo(x - h * 0.09, y);
      c.quadraticCurveTo(x - h * 0.13, y - h * 0.55, x - h * 0.05, y - h * 0.94);
      c.quadraticCurveTo(x + h * 0.04, y - h * 1.0, x + h * 0.1, y - h * 0.92);
      c.quadraticCurveTo(x + h * 0.13, y - h * 0.5, x + h * 0.11, y);
      c.closePath();
    };
    stone(ctx, spine, top, h); shadeSide(ctx, spine, x - h * 0.14, h * 0.28, top, h);
    for (let i = 0; i < 6; i++) {
      const ry = y - h * (0.86 - i * 0.135);
      const reach = h * (0.34 + Math.sin(i / 5 * Math.PI) * 0.3);
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = i % 2 ? '#b28c5c' : '#cda878';
        ctx.lineWidth = h * 0.045; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, ry);
        ctx.quadraticCurveTo(x + dir * reach, ry + h * 0.05, x + dir * reach * 0.92, ry + h * 0.34);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,238,196,0.65)'; ctx.lineWidth = h * 0.014;
        ctx.beginPath();
        ctx.moveTo(x - dir * 3, ry - 5);
        ctx.quadraticCurveTo(x + dir * reach, ry, x + dir * reach * 0.92, ry + h * 0.3);
        ctx.stroke();
      }
      goldBand(ctx, x, ry - 4, h * 0.17);
    }
    glowingEye(ctx, x + h * 0.02, y - h * 0.93, 5, t + 4);
    cracks(ctx, x, y - h * 0.7, h * 0.2, 41);
  } else if (s.kind === 'sentinel') {
    const body = (c) => {
      c.moveTo(x - h * 0.2, y);
      c.lineTo(x - h * 0.15, y - h * 0.44);                    // legs together
      c.quadraticCurveTo(x - h * 0.26, y - h * 0.62, x - h * 0.22, y - h * 0.8); // torso
      c.quadraticCurveTo(x - h * 0.12, y - h * 0.9, x - h * 0.1, y - h * 0.97); // neck/head
      c.quadraticCurveTo(x, y - h * 1.04, x + h * 0.11, y - h * 0.97);
      c.quadraticCurveTo(x + h * 0.13, y - h * 0.9, x + h * 0.23, y - h * 0.8);
      c.quadraticCurveTo(x + h * 0.27, y - h * 0.6, x + h * 0.16, y - h * 0.44);
      c.lineTo(x + h * 0.21, y);
      c.closePath();
    };
    stone(ctx, body, top, h); shadeSide(ctx, body, x - h * 0.28, h * 0.56, top, h);
    // spear planted beside, banner snapping
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + h * 0.34, y); ctx.lineTo(x + h * 0.3, y - h * 1.06); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + h * 0.3, y - h * 1.18); ctx.lineTo(x + h * 0.36, y - h * 1.04); ctx.lineTo(x + h * 0.25, y - h * 1.04);
    ctx.closePath(); ctx.fillStyle = '#e9bd5c'; ctx.fill();
    const flap = Math.sin(t * 3.2) * 8;
    ctx.beginPath();
    ctx.moveTo(x + h * 0.315, y - h * 1.02);
    ctx.quadraticCurveTo(x + h * 0.52, y - h * 0.99 + flap, x + h * 0.6, y - h * 0.9 + flap);
    ctx.quadraticCurveTo(x + h * 0.46, y - h * 0.86, x + h * 0.325, y - h * 0.84);
    ctx.closePath();
    const bg = ctx.createLinearGradient(x, y - h, x + h * 0.6, y - h * 0.85);
    bg.addColorStop(0, '#c93b2e'); bg.addColorStop(1, '#8e241c');
    ctx.fillStyle = bg; ctx.fill();
    ellipse(ctx, x + h * 0.44, y - h * 0.93 + flap * 0.5, 11, 11, '#ffd97a');
    goldBand(ctx, x, y - h * 0.46, h * 0.36);
    goldBand(ctx, x, y - h * 0.78, h * 0.42);
    glowingEye(ctx, x - h * 0.045, y - h * 0.945, 4.4, t + 1);
    glowingEye(ctx, x + h * 0.055, y - h * 0.945, 4.4, t + 1);
    cracks(ctx, x - h * 0.06, y - h * 0.72, h * 0.26, 53);
  } else { // crown: a fallen circlet arch, half-buried, gems still lit
    const arch = (c) => {
      c.moveTo(x - h * 0.52, y);
      c.quadraticCurveTo(x - h * 0.5, y - h * 0.78, x - h * 0.05, y - h * 0.92);
      c.quadraticCurveTo(x + h * 0.42, y - h * 0.86, x + h * 0.5, y - h * 0.3);
      c.lineTo(x + h * 0.34, y - h * 0.24);
      c.quadraticCurveTo(x + h * 0.28, y - h * 0.62, x - h * 0.02, y - h * 0.68);
      c.quadraticCurveTo(x - h * 0.3, y - h * 0.6, x - h * 0.32, y);
      c.closePath();
    };
    stone(ctx, arch, top, h); shadeSide(ctx, arch, x - h * 0.55, h * 1.1, top, h);
    const gems = ['#ff5d73', '#5fd4c4', '#ffd97a', '#9b8cff', '#ff9a5c'];
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.92 - i * 0.21);
      const gx = x + Math.cos(a) * h * 0.44, gy = y - h * 0.18 - Math.sin(a) * h * 0.62;
      const pulse = 0.7 + 0.3 * Math.sin(t * 2.4 + i * 1.7);
      ellipse(ctx, gx, gy, 13 * pulse + 5, 13 * pulse + 5, gems[i] + '44');
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = gems[i]; ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-8, -8, 7, 7);
      ctx.restore();
      // crown spikes
      ctx.beginPath();
      ctx.moveTo(gx - 13, gy - 12); ctx.lineTo(gx, gy - 44 - (i === 2 ? 16 : 0)); ctx.lineTo(gx + 13, gy - 12);
      ctx.closePath(); ctx.fillStyle = '#dcb264'; ctx.fill();
      ctx.strokeStyle = 'rgba(90,58,16,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    cracks(ctx, x - h * 0.2, y - h * 0.6, h * 0.3, 67);
  }

  // circling salt-birds give the statues their scale
  ctx.strokeStyle = 'rgba(52,48,72,0.8)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = t * (0.24 + i * 0.05) + i * 2.2 + x * 0.001;
    const bx = x + Math.cos(a) * h * 0.52, by = top + h * 0.1 + Math.sin(a) * h * 0.09;
    const flap = Math.sin(t * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 3, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
  // name carved on a plinth stone
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  const label = s.name.toUpperCase();
  const tw = ctx.measureText(label).width + 30;
  ctx.fillStyle = 'rgba(16,20,44,0.72)';
  ctx.beginPath(); ctx.roundRect(x - tw / 2, y + 16, tw, 27, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(label, x, y + 35);
}

// ---- cliff + town: the one shadow that never moves ----
export function drawCliff(ctx, t) {
  const { x, y, w, h } = CLIFF;
  const strata = ['#8d7fa8', '#77688f', '#9788ad', '#685a82', '#85749c', '#5d5076'];
  for (let i = 0; i < 6; i++) {
    const sy = y + (h / 6) * i;
    ctx.beginPath();
    ctx.moveTo(x - 60, sy + 40);
    for (let k = 0; k <= 6; k++) {
      ctx.lineTo(x + (w / 6) * k + Math.sin(k * 2.1 + i) * 26, sy + Math.sin(k * 1.7 + i * 2) * 22);
    }
    ctx.lineTo(x + w + 30, sy + h / 6 + 30);
    ctx.lineTo(x - 60, sy + h / 6 + 30);
    ctx.closePath();
    const g = ctx.createLinearGradient(x, sy, x + w, sy);
    g.addColorStop(0, strata[i]);
    g.addColorStop(1, '#463d5e');
    ctx.fillStyle = g; ctx.fill();
  }
  // warm rim where sun grazes the cliff lip
  ctx.strokeStyle = 'rgba(255,214,150,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w - 26, y + 30);
  for (let k = 1; k <= 8; k++) ctx.lineTo(x + w - 26 + Math.sin(k * 1.9) * 30, y + (h / 8) * k);
  ctx.stroke();
  // carved windows + banners in the rock
  for (let i = 0; i < 14; i++) {
    const wx = x + 90 + hash2(i, 7) * (w - 170);
    const wy = y + 90 + hash2(7, i) * (h - 190);
    const lit = 0.6 + 0.4 * Math.sin(t * 1.6 + i * 2.4);
    ctx.fillStyle = `rgba(255,205,110,${0.55 + lit * 0.4})`;
    ctx.beginPath(); ctx.roundRect(wx, wy, 15, 22, 7); ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const bx = x + w - 70 - i * 130, by = y + 240 + i * 330;
    const flap = Math.sin(t * 2.6 + i * 2) * 7;
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.lineTo(bx + 54, by + 8 + flap); ctx.lineTo(bx + 48, by + 92 + flap); ctx.lineTo(bx, by + 84);
    ctx.closePath();
    ctx.fillStyle = ['#c93b2e', '#2e7d8c', '#e0a83c'][i]; ctx.fill();
    ellipse(ctx, bx + 25, by + 42 + flap * 0.5, 12, 12, 'rgba(255,240,200,0.92)');
    ellipse(ctx, bx + 30, by + 38 + flap * 0.5, 10, 10, ['#c93b2e', '#2e7d8c', '#e0a83c'][i]);
  }
}

export function drawHouse(ctx, house, t) {
  const { x, y, s } = house;
  ellipse(ctx, x + 6, y + 34 * s, 58 * s, 13 * s, 'rgba(4,6,20,0.4)');
  const wg = ctx.createLinearGradient(x - 44 * s, y, x + 44 * s, y);
  wg.addColorStop(0, '#f6e3c2'); wg.addColorStop(0.6, '#e3c69c'); wg.addColorStop(1, '#b99a72');
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.roundRect(x - 44 * s, y - 30 * s, 88 * s, 64 * s, 7 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(84,58,34,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  // timber beams
  ctx.strokeStyle = 'rgba(110,74,42,0.7)'; ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y - 2 * s); ctx.lineTo(x + 44 * s, y - 2 * s);
  ctx.moveTo(x - 22 * s, y - 30 * s); ctx.lineTo(x - 22 * s, y + 34 * s);
  ctx.moveTo(x + 22 * s, y - 30 * s); ctx.lineTo(x + 22 * s, y + 34 * s);
  ctx.stroke();
  // glossy roof
  const rg = ctx.createLinearGradient(x - 56 * s, y - 78 * s, x + 56 * s, y - 24 * s);
  rg.addColorStop(0, house.roof); rg.addColorStop(0.45, house.roof); rg.addColorStop(1, '#4a2430');
  ctx.beginPath();
  ctx.moveTo(x - 58 * s, y - 26 * s);
  ctx.quadraticCurveTo(x, y - 92 * s, x + 58 * s, y - 26 * s);
  ctx.quadraticCurveTo(x, y - 42 * s, x - 58 * s, y - 26 * s);
  ctx.closePath();
  ctx.fillStyle = rg; ctx.fill();
  ctx.strokeStyle = 'rgba(50,24,30,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ellipse(ctx, x, y - 66 * s, 7 * s, 7 * s, '#ffd97a');
  // door + glowing windows
  ctx.fillStyle = '#5d3d24';
  ctx.beginPath(); ctx.roundRect(x - 11 * s, y + 2 * s, 22 * s, 32 * s, 9 * s); ctx.fill();
  ellipse(ctx, x + 6 * s, y + 18 * s, 2.6 * s, 2.6 * s, '#ffd97a');
  for (const wx of [-33, 26]) {
    const lit = 0.75 + 0.25 * Math.sin(t * 2 + x * 0.01 + wx);
    const glow = ctx.createRadialGradient(x + wx * s, y - 14 * s, 2, x + wx * s, y - 14 * s, 30 * s);
    glow.addColorStop(0, `rgba(255,205,110,${0.5 * lit})`); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + wx * s, y - 14 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath(); ctx.roundRect(x + (wx - 8) * s, y - 24 * s, 16 * s, 20 * s, 4 * s); ctx.fill();
    ctx.strokeStyle = 'rgba(110,74,42,0.9)'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(x + wx * s, y - 24 * s); ctx.lineTo(x + wx * s, y - 4 * s);
    ctx.moveTo(x + (wx - 8) * s, y - 14 * s); ctx.lineTo(x + (wx + 8) * s, y - 14 * s);
    ctx.stroke();
  }
  // chimney smoke
  ctx.fillStyle = '#8a7a68';
  ctx.fillRect(x + 30 * s, y - 76 * s, 13 * s, 26 * s);
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.24 + i / 3 + x * 0.001) % 1;
    ellipse(ctx, x + 36 * s + ph * 26, y - 82 * s - ph * 44, 6 + ph * 13, 5 + ph * 9,
      `rgba(226,232,248,${0.4 * (1 - ph)})`);
  }
}

export function drawTown(ctx, t) {
  drawCliff(ctx, t);
  // market square: rug rings + lanterns
  for (const [r, col] of [[150, 'rgba(201,59,46,0.20)'], [112, 'rgba(255,217,122,0.20)'], [74, 'rgba(94,234,212,0.18)']]) {
    ellipse(ctx, 1010, 1810, r, r * 0.62, col);
  }
  ctx.strokeStyle = 'rgba(255,233,176,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(1010, 1810, 150, 93, 0, 0, Math.PI * 2); ctx.stroke();
  for (const house of HOUSES) drawHouse(ctx, house, t);
  // lantern posts around the square
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.4;
    const lx = 1010 + Math.cos(a) * 185, ly = 1810 + Math.sin(a) * 118;
    ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx, ly + 26); ctx.lineTo(lx, ly - 34); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly - 42, 2, lx, ly - 42, 42);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)'); glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly - 42, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath(); ctx.roundRect(lx - 7, ly - 52, 14, 19, 5); ctx.fill();
    ctx.strokeStyle = '#7a5a24'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'center';
  const label = 'CLIFFSHADOW TOWN';
  const tw = ctx.measureText(label).width + 34;
  ctx.fillStyle = 'rgba(16,20,44,0.74)';
  ctx.beginPath(); ctx.roundRect(1010 - tw / 2, 2118, tw, 30, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffe9b0'; ctx.fillText(label, 1010, 2139);
}

// shadow-pines that drift with their continent
export function drawTree(ctx, x, y, s, t, seed) {
  const sway = Math.sin(t * 1.4 + seed * 7) * 3 * s;
  ellipse(ctx, x + 5 * s, y + 4 * s, 22 * s, 7 * s, 'rgba(3,5,18,0.45)');
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway * 0.4, y - 26 * s, x + sway, y - 44 * s); ctx.stroke();
  const layers = [[34, -38, '#14524a'], [27, -58, '#1a6a5c'], [19, -76, '#23806c']];
  for (const [r, dy, col] of layers) {
    const g = ctx.createRadialGradient(x + sway - r * s * 0.4, y + dy * s - r * s * 0.4, 3, x + sway, y + dy * s, r * s * 1.25);
    g.addColorStop(0, '#5fd4b5'); g.addColorStop(0.35, col); g.addColorStop(1, '#0b2e33');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + sway, y + (dy - r * 1.15) * s);
    ctx.quadraticCurveTo(x + sway + r * s, y + dy * s, x + sway + r * 0.72 * s, y + (dy + r * 0.55) * s);
    ctx.quadraticCurveTo(x + sway, y + (dy + r * 0.3) * s, x + sway - r * 0.72 * s, y + (dy + r * 0.55) * s);
    ctx.quadraticCurveTo(x + sway - r * s, y + dy * s, x + sway, y + (dy - r * 1.15) * s);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const gx = x + sway + (hash2(seed, i) - 0.5) * 40 * s;
    const gy = y - (46 + hash2(i, seed) * 44) * s;
    ellipse(ctx, gx, gy, 3.2 * s, 3.2 * s, `rgba(255,217,122,${0.55 + 0.4 * Math.sin(t * 2.6 + i * 2 + seed)})`);
  }
}

export function drawPerson(ctx, x, y, cloak, t, opts = {}) {
  const s = opts.scale || 1;
  const bob = opts.walking ? Math.abs(Math.sin(t * 9)) * 3.4 : Math.sin(t * 2 + x * 0.01) * 1.2;
  const face = opts.face || 1;
  ellipse(ctx, x, y + 4 * s, 15 * s, 5.5 * s, 'rgba(10,10,30,0.38)');
  // flowing scarf
  ctx.beginPath();
  ctx.moveTo(x, y - 34 * s - bob);
  ctx.quadraticCurveTo(x - face * 20 * s, y - 31 * s - bob + Math.sin(t * 6 + x) * 3,
    x - face * 31 * s, y - 22 * s - bob + Math.sin(t * 6 + 1.4) * 5);
  ctx.quadraticCurveTo(x - face * 17 * s, y - 24 * s - bob, x, y - 25 * s - bob);
  ctx.closePath();
  ctx.fillStyle = opts.scarf || '#c93b2e'; ctx.fill();
  // cloak with glossy fold light
  const g = ctx.createLinearGradient(x - 15 * s, y - 40 * s, x + 16 * s, y);
  g.addColorStop(0, cloak); g.addColorStop(0.55, cloak); g.addColorStop(1, 'rgba(10,12,34,0.85)');
  ctx.beginPath();
  ctx.moveTo(x, y - 42 * s - bob);
  ctx.quadraticCurveTo(x + 16 * s, y - 30 * s - bob, x + 14 * s, y - 2 * s);
  ctx.quadraticCurveTo(x + 6 * s, y + 3 * s, x, y - 1 * s);
  ctx.quadraticCurveTo(x - 7 * s, y + 3 * s, x - 14 * s, y - 2 * s);
  ctx.quadraticCurveTo(x - 16 * s, y - 30 * s - bob, x, y - 42 * s - bob);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(12,14,36,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 7 * s, y - 34 * s - bob); ctx.quadraticCurveTo(x - 10 * s, y - 18 * s, x - 8 * s, y - 5 * s); ctx.stroke();
  // belt + satchel
  ctx.fillStyle = '#6e4a26'; ctx.fillRect(x - 11 * s, y - 17 * s - bob * 0.5, 22 * s, 4.4 * s);
  ellipse(ctx, x + 10 * s, y - 11 * s, 6 * s, 7 * s, '#8a5f34');
  // head + hood
  ellipse(ctx, x, y - 46 * s - bob, 9.5 * s, 10.5 * s, '#f2c49b');
  ctx.beginPath();
  ctx.arc(x, y - 48 * s - bob, 12 * s, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(x + 12 * s, y - 36 * s - bob, x + 7 * s, y - 34 * s - bob);
  ctx.lineTo(x - 7 * s, y - 34 * s - bob);
  ctx.quadraticCurveTo(x - 12 * s, y - 36 * s - bob, x - 12 * s, y - 48 * s - bob);
  ctx.fillStyle = cloak; ctx.fill();
  ellipse(ctx, x + face * 3.4 * s, y - 45 * s - bob, 1.7 * s, 2.3 * s, '#2b2030');
  ellipse(ctx, x + face * 6.4 * s, y - 41 * s - bob, 3 * s, 2 * s, 'rgba(232,120,110,0.55)');
  if (opts.name) {
    ctx.font = `700 ${13 * s}px Georgia, serif`; ctx.textAlign = 'center';
    const tw = ctx.measureText(opts.name).width + 16;
    ctx.fillStyle = 'rgba(16,20,44,0.72)';
    ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 82 * s - bob, tw, 20 * s, 10 * s); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.fillText(opts.name, x, y - 67.5 * s - bob);
  }
}

// the red-sailed shadow-skiff: hull, billowing sail, lantern, passengers
export function drawSkiff(ctx, x, y, angle, t, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 4, 20, 74, 17, 'rgba(30,24,50,0.34)');
  ctx.rotate(Math.sin(t * 1.7) * 0.022);
  const face = Math.cos(angle) < -0.25 ? -1 : 1;
  ctx.scale(face, 1);
  // hull with plank sheen
  const hg = ctx.createLinearGradient(0, -16, 0, 30);
  hg.addColorStop(0, '#a06a3c'); hg.addColorStop(0.5, '#7c4f28'); hg.addColorStop(1, '#4c2f18');
  ctx.beginPath();
  ctx.moveTo(-72, -8);
  ctx.quadraticCurveTo(-58, 26, -18, 31);
  ctx.quadraticCurveTo(38, 34, 74, -14);
  ctx.quadraticCurveTo(84, -26, 76, -30);
  ctx.quadraticCurveTo(30, -14, -30, -13);
  ctx.quadraticCurveTo(-62, -14, -72, -8);
  ctx.closePath();
  ctx.fillStyle = hg; ctx.fill();
  ctx.strokeStyle = 'rgba(40,22,10,0.7)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.4)'; ctx.lineWidth = 2;
  for (const py of [2, 13, 23]) {
    ctx.beginPath(); ctx.moveTo(-58 + py, py - 4); ctx.quadraticCurveTo(0, py + 5, 62 - py * 0.6, py - 8); ctx.stroke();
  }
  // gold trim + prow curl
  ctx.strokeStyle = '#e9bd5c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-70, -10); ctx.quadraticCurveTo(0, -20, 78, -28); ctx.stroke();
  ctx.beginPath(); ctx.arc(80, -34, 9, Math.PI * 0.4, Math.PI * 2.1); ctx.stroke();
  // mast + rigging
  ctx.strokeStyle = '#5d3d20'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-4, -128); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,44,30,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -126); ctx.lineTo(74, -24);
  ctx.moveTo(-4, -126); ctx.lineTo(-66, -10);
  ctx.stroke();
  // billowing red sail with eclipse emblem
  const billow = 16 + Math.sin(t * 2.3) * 5 + (opts.boost ? 14 : 0);
  const sg = ctx.createLinearGradient(-4, -126, 66, -30);
  sg.addColorStop(0, '#e8543f'); sg.addColorStop(0.45, '#c93b2e'); sg.addColorStop(1, '#7e1f18');
  ctx.beginPath();
  ctx.moveTo(-1, -126);
  ctx.quadraticCurveTo(38 + billow, -92, 62, -34);
  ctx.quadraticCurveTo(28, -44, -1, -36);
  ctx.closePath();
  ctx.fillStyle = sg; ctx.fill();
  ctx.strokeStyle = 'rgba(90,20,14,0.7)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,170,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(4, -118); ctx.quadraticCurveTo(34 + billow * 0.7, -90, 50, -44); ctx.stroke();
  // eclipse emblem: gold sun bitten by shadow
  ellipse(ctx, 26 + billow * 0.35, -82, 15, 15, '#ffd97a');
  ellipse(ctx, 33 + billow * 0.35, -86, 13, 13, '#b23227');
  // small fore-sail
  ctx.beginPath();
  ctx.moveTo(-8, -112);
  ctx.quadraticCurveTo(-38 - billow * 0.5, -78, -54, -26);
  ctx.quadraticCurveTo(-30, -34, -8, -32);
  ctx.closePath();
  ctx.fillStyle = '#f3e2c2'; ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,50,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
  ellipse(ctx, -30, -68, 8, 8, '#2e7d8c');
  // stern lantern
  const glow = ctx.createRadialGradient(-68, -34, 2, -68, -34, 40);
  glow.addColorStop(0, 'rgba(255,214,130,0.9)'); glow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(-68, -34, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d3d20'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-62, -12); ctx.quadraticCurveTo(-72, -26, -68, -38); ctx.stroke();
  ctx.fillStyle = '#ffe6a8';
  ctx.beginPath(); ctx.roundRect(-75, -48, 14, 19, 5); ctx.fill();
  ctx.strokeStyle = '#7a5a24'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  // crew drawn upright, not mirrored
  if (opts.crew) {
    drawPerson(ctx, x - 16, y - 14, '#2e5f8c', t, { scale: 0.92, face, scarf: '#e8543f', walking: false });
  }
  (opts.passengers || []).forEach((cloak, i) => {
    drawPerson(ctx, x + 24 + i * 30, y - 10, cloak, t + i, { scale: 0.82, face, scarf: '#f3e2c2' });
  });
}

export function drawSaltDevil(ctx, x, y, t, seed) {
  ellipse(ctx, x, y + 8, 44, 13, 'rgba(150,110,60,0.35)');
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const w = 16 + u * 58;
    const sway = Math.sin(t * 5 + seed + u * 6) * (6 + u * 20);
    ctx.strokeStyle = `rgba(255,250,235,${0.75 - u * 0.45})`;
    ctx.lineWidth = 7 - u * 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(x + sway, y - u * 128, w, w * 0.3, Math.sin(t * 3 + i) * 0.24, Math.PI * 0.1, Math.PI * 1.25);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const a = t * 6 + i * 2.4 + seed;
    const r = 24 + (i % 4) * 15;
    ellipse(ctx, x + Math.cos(a) * r, y - 14 - (i * 13) % 105, 3.4, 3.4, 'rgba(232,190,120,0.85)');
  }
}

export function drawChart(ctx, x, y, t) {
  const bob = Math.sin(t * 2.4 + x * 0.01) * 5;
  const glow = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 52);
  glow.addColorStop(0, 'rgba(127,240,212,0.55)'); glow.addColorStop(1, 'rgba(127,240,212,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y + bob, 52, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 1.8 + x) * 0.14);
  const g = ctx.createLinearGradient(-20, -26, 20, 26);
  g.addColorStop(0, '#fff3d0'); g.addColorStop(1, '#e3c69c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(-20, -27, 40, 54, 5); ctx.fill();
  ctx.strokeStyle = '#9a7850'; ctx.lineWidth = 2; ctx.stroke();
  ellipse(ctx, 0, -8, 11, 11, '#e9bd5c');
  ellipse(ctx, 5, -11, 9.5, 9.5, '#f6e3c2');
  ctx.strokeStyle = 'rgba(70,90,140,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(-13, 20); ctx.quadraticCurveTo(0, 8, 13, 18); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
