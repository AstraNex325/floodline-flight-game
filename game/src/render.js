// render.js — bright daytime chase view over the Miren Delta: blue sky,
// turquoise floodwater, green field patchwork, bright-roofed towns, and the
// amphibian large in frame. Everything is projected from the same map the
// season screen uses, so the water you see is the water the fronts computed.

import { TOWNS } from './data.js';
import { waterDepthAtPoint, stripStatus } from './floodFront.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
const FOCAL = 640;
const HORIZON = 312;

function hash2(a, b) {
  let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

// Project a world point (km) to screen. Returns null behind the camera.
export function projectPoint(flight, x, y, heightKm = 0) {
  const h = (flight.headingDeg * Math.PI) / 180;
  const dx = x - flight.x, dy = y - flight.y;
  const fwd = dx * Math.sin(h) + dy * Math.cos(h);
  const right = dx * Math.cos(h) - dy * Math.sin(h);
  if (fwd < 0.25) return null;
  const camKm = flight.altFt * 0.0003048 + 0.14;
  return {
    x: VIEW_W / 2 + (right / fwd) * FOCAL,
    y: HORIZON - flight.pitch * 90 + ((camKm - heightKm) / fwd) * FOCAL,
    fwd, scale: FOCAL / fwd,
  };
}

export function drawSky(ctx, flight, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  grad.addColorStop(0, '#4aa8e8'); grad.addColorStop(0.55, '#8fd0f5'); grad.addColorStop(1, '#e3f5ff');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, HORIZON + 60);
  // Sun, upper right.
  const sun = ctx.createRadialGradient(1085, 92, 8, 1085, 92, 120);
  sun.addColorStop(0, 'rgba(255,246,200,0.95)'); sun.addColorStop(0.25, 'rgba(255,238,170,0.55)');
  sun.addColorStop(1, 'rgba(255,238,170,0)');
  ctx.fillStyle = sun; ctx.fillRect(940, 0, 340, 260);
  ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(1085, 92, 34, 0, Math.PI * 2); ctx.fill();
  // Clouds drift with heading parallax.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 263 - flight.headingDeg * 2.2) % 1500 + 1500) % 1500 - 110;
    const cy = 52 + (i % 4) * 46 + hash2(i, 7) * 18;
    const w = 90 + hash2(i, 3) * 110;
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.32, 6, 0.24], [0.34, 7, 0.26], [0.05, -12, 0.26]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * w, cy + oy, w * r, w * r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Distant green hills on the horizon.
  ctx.fillStyle = '#7fb069';
  ctx.beginPath(); ctx.moveTo(0, HORIZON + 26);
  for (let x = 0; x <= VIEW_W; x += 64) {
    const y = HORIZON + 8 - Math.abs(Math.sin((x + flight.headingDeg * 3) * 0.006)) * 44;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, HORIZON + 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#94c47d';
  ctx.beginPath(); ctx.moveTo(0, HORIZON + 34);
  for (let x = 0; x <= VIEW_W; x += 64) {
    const y = HORIZON + 22 - Math.abs(Math.cos((x + flight.headingDeg * 4) * 0.005)) * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, HORIZON + 34); ctx.closePath(); ctx.fill();
}

const FIELD_COLOURS = ['#69b44c', '#7cc24f', '#8fce62', '#a9d65c', '#5da244', '#c2d95e', '#79b657'];

// Ground patchwork: 1 km field cells, repainted turquoise where the fronts
// have put them under water. Sorted far-to-near for a clean painter's order.
export function drawGround(ctx, flight, sortieNumber) {
  const groundGrad = ctx.createLinearGradient(0, HORIZON, 0, VIEW_H);
  groundGrad.addColorStop(0, '#8fce62'); groundGrad.addColorStop(0.5, '#69b44c'); groundGrad.addColorStop(1, '#57a047');
  ctx.fillStyle = groundGrad; ctx.fillRect(0, HORIZON + 20, VIEW_W, VIEW_H - HORIZON);
  const cells = [];
  const R = 15;
  for (let gx = Math.floor(flight.x) - R; gx < flight.x + R; gx++) {
    for (let gy = Math.floor(flight.y) - R; gy < flight.y + R; gy++) {
      const corners = [[gx, gy], [gx + 1, gy], [gx + 1, gy + 1], [gx, gy + 1]]
        .map(([x, y]) => projectPoint(flight, x, y));
      if (corners.some((c) => !c)) continue;
      const fwd = corners.reduce((s, c) => s + c.fwd, 0) / 4;
      cells.push({ gx, gy, corners, fwd });
    }
  }
  cells.sort((a, b) => b.fwd - a.fwd);
  for (const cell of cells) {
    const depth = waterDepthAtPoint(cell.gx + 0.5, cell.gy + 0.5, sortieNumber);
    ctx.beginPath();
    cell.corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
    ctx.closePath();
    if (depth > 0.35) ctx.fillStyle = depth > 1.6 ? '#159bb5' : '#2bb3c0';
    else if (depth > -0.6) ctx.fillStyle = '#57c4b8';
    else ctx.fillStyle = FIELD_COLOURS[Math.floor(hash2(cell.gx, cell.gy) * FIELD_COLOURS.length)];
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1; ctx.stroke();
    // Tree clumps on dry cells, debris flecks on flooded ones.
    const mid = projectPoint(flight, cell.gx + 0.5, cell.gy + 0.5);
    if (mid && cell.fwd < 9) {
      if (depth > 0.35) {
        ctx.fillStyle = 'rgba(120,84,50,0.85)';
        for (let i = 0; i < 3; i++) {
          const p = projectPoint(flight, cell.gx + hash2(cell.gx + i, cell.gy), cell.gy + hash2(cell.gx, cell.gy + i));
          if (p) ctx.fillRect(p.x, p.y, Math.max(2, p.scale * 0.012), 2);
        }
      } else {
        ctx.fillStyle = '#3e7d32';
        for (let i = 0; i < 3; i++) {
          const p = projectPoint(flight, cell.gx + 0.2 + hash2(cell.gx + i, cell.gy) * 0.6,
            cell.gy + 0.2 + hash2(cell.gx, cell.gy + i) * 0.6);
          if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, p.scale * 0.02), 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }
  }
  drawRiver(ctx, flight);
}

// The Miren channel itself, a bright ribbon through the delta.
export function drawRiver(ctx, flight) {
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x1 = 8 + i * 3.6, y1 = 44 + Math.sin(i * 0.55) * 9 - i * 0.12;
    const x2 = 8 + (i + 1) * 3.6, y2 = 44 + Math.sin((i + 1) * 0.55) * 9 - (i + 1) * 0.12;
    const a = projectPoint(flight, x1, y1), b = projectPoint(flight, x2, y2);
    if (!a || !b || a.fwd < 0.9 || b.fwd < 0.9) continue;
    ctx.strokeStyle = 'rgba(31,168,201,0.9)';
    ctx.lineWidth = Math.min(26, Math.max(2, a.scale * 0.4));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, a.scale * 0.12);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 2); ctx.lineTo(b.x, b.y - 2); ctx.stroke();
  }
}

// A delta town: cream walls, bright roofs, a church tower, rooftops above water.
export function drawTown(ctx, flight, town, sortieNumber) {
  const centre = projectPoint(flight, town.x, town.y);
  if (!centre || centre.fwd > 16) return;
  const flooded = stripStatus(town, sortieNumber) === 'CLOSED';
  const buildings = [];
  for (let i = 0; i < 26; i++) {
    const ang = hash2(i, town.x) * Math.PI * 2;
    const rad = 0.25 + hash2(i, town.y) * 1.15;
    buildings.push({
      x: town.x + Math.cos(ang) * rad, y: town.y + Math.sin(ang) * rad * 0.7,
      w: 0.1 + hash2(i, 5) * 0.13, h: 0.028 + hash2(i, 9) * 0.045,
      roof: [town.roof, '#d96f32', '#b8452e', '#e08a3c', '#8a5a2b'][i % 5],
    });
  }
  buildings.sort((a, b) => Math.hypot(b.x - flight.x, b.y - flight.y) - Math.hypot(a.x - flight.x, a.y - flight.y));
  for (const b of buildings) {
    const base = projectPoint(flight, b.x, b.y);
    if (!base) continue;
    const wPx = Math.max(3, b.w * base.scale);
    const hPx = Math.max(3, b.h * base.scale);
    const waterline = flooded ? hPx * 0.42 : 0;
    ctx.fillStyle = '#f7ecd4';
    ctx.fillRect(base.x - wPx / 2, base.y - hPx + waterline, wPx, hPx - waterline);
    ctx.fillStyle = b.roof;
    ctx.beginPath();
    ctx.moveTo(base.x - wPx * 0.62, base.y - hPx + waterline);
    ctx.lineTo(base.x, base.y - hPx - wPx * 0.34 + waterline);
    ctx.lineTo(base.x + wPx * 0.62, base.y - hPx + waterline);
    ctx.closePath(); ctx.fill();
    if (wPx > 16) {
      ctx.fillStyle = '#3a5a78';
      ctx.fillRect(base.x - wPx * 0.28, base.y - hPx * 0.62 + waterline, wPx * 0.18, hPx * 0.3);
      ctx.fillRect(base.x + wPx * 0.12, base.y - hPx * 0.62 + waterline, wPx * 0.18, hPx * 0.3);
    }
  }
  // Church tower: the landmark the radio keeps naming.
  const tower = projectPoint(flight, town.x + 0.18, town.y + 0.12);
  if (tower) {
    const wPx = Math.max(4, 0.11 * tower.scale), hPx = Math.max(8, 0.16 * tower.scale);
    ctx.fillStyle = '#fdf6e3'; ctx.fillRect(tower.x - wPx / 2, tower.y - hPx, wPx, hPx);
    ctx.fillStyle = '#2456c8';
    ctx.beginPath(); ctx.moveTo(tower.x - wPx * 0.7, tower.y - hPx);
    ctx.lineTo(tower.x, tower.y - hPx - wPx * 1.1); ctx.lineTo(tower.x + wPx * 0.7, tower.y - hPx);
    ctx.closePath(); ctx.fill();
  }
  if (centre.fwd < 7) {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,40,60,0.75)';
    const label = town.name.toUpperCase();
    const w = ctx.measureText(label).width + 16;
    ctx.beginPath(); ctx.roundRect(centre.x - w / 2, centre.y - 96, w, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillText(label, centre.x, centre.y - 79);
  }
}

export function drawAllTowns(ctx, flight, sortieNumber) {
  const sorted = TOWNS.slice().sort((a, b) =>
    Math.hypot(b.x - flight.x, b.y - flight.y) - Math.hypot(a.x - flight.x, a.y - flight.y));
  for (const town of sorted) drawTown(ctx, flight, town, sortieNumber);
}

// The cargo-drop target ring / water-landing lane ahead of the aircraft.
export function drawTargetRing(ctx, flight, town, t, flooded) {
  const p = projectPoint(flight, town.x, town.y - 0.9);
  if (!p) return;
  const rx = Math.max(14, 0.42 * p.scale), ry = rx * 0.3;
  const pulse = 1 + Math.sin(t * 3.2) * 0.05;
  ctx.save();
  ctx.strokeStyle = flooded ? '#ffd23f' : '#ff5a3c';
  ctx.lineWidth = Math.max(3, p.scale * 0.02);
  ctx.setLineDash([16, 10]);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = flooded ? '#ffd23f' : '#ff5a3c';
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(3, p.scale * 0.02), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The destination strip, dry or drowned, with its threshold markings.
export function drawStrip(ctx, flight, town, flooded) {
  const corners = [[-1.5, -1.15], [1.5, -1.15], [1.5, -0.72], [-1.5, -0.72]]
    .map(([dx, dy]) => projectPoint(flight, town.x + dx, town.y + dy));
  if (corners.some((c) => !c)) return;
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath();
  ctx.fillStyle = flooded ? 'rgba(27,154,170,0.88)' : '#5a6672';
  ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  const mid = projectPoint(flight, town.x, town.y - 0.94);
  if (mid) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = -3; i <= 3; i++) {
      const dash = projectPoint(flight, town.x + i * 0.38, town.y - 0.94);
      if (dash) ctx.fillRect(dash.x - 8, dash.y - 2, 16, 4);
    }
  }
}

// The amphibian, large in frame, seen from behind and above: boat hull, high
// wing, floats, tail closest to camera, propeller disc at the nose.
export function drawAircraft(ctx, flight, aircraft, t) {
  const cx = VIEW_W / 2 + flight.bank * -26;
  const cy = 588 + flight.pitch * 34 + Math.sin(t * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.bank * 0.42);
  const body = aircraft.colour, stripe = aircraft.stripe;
  // Main wing (high wing, slight dihedral), behind the fuselage top.
  ctx.fillStyle = body;
  ctx.strokeStyle = 'rgba(20,50,70,0.35)'; ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 26, -58);
    ctx.lineTo(side * 252, -92);
    ctx.lineTo(side * 262, -66);
    ctx.lineTo(side * 30, -30);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.moveTo(side * 218, -86); ctx.lineTo(side * 252, -92);
    ctx.lineTo(side * 262, -66); ctx.lineTo(side * 226, -62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = body;
    // Wing struts down to the hull.
    ctx.strokeStyle = '#33566b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 150, -70); ctx.lineTo(side * 34, 6); ctx.stroke();
    // Floats on struts.
    ctx.strokeStyle = '#33566b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 128, -64); ctx.lineTo(side * 118, 26); ctx.stroke();
    ctx.fillStyle = stripe;
    ctx.beginPath(); ctx.ellipse(side * 118, 44, 17, 46, side * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(side * 112, 30, 6, 30, side * 0.06, 0, Math.PI * 2); ctx.fill();
  }
  // Fuselage: boat hull tapering from tail (near) to nose (far, up-screen).
  const hullGrad = ctx.createLinearGradient(-52, 0, 52, 0);
  hullGrad.addColorStop(0, '#cfdde6'); hullGrad.addColorStop(0.5, body); hullGrad.addColorStop(1, '#b9cdd9');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-30, 92);
  ctx.bezierCurveTo(-54, 30, -50, -44, -34, -96);
  ctx.bezierCurveTo(-24, -128, -12, -142, 0, -142);
  ctx.bezierCurveTo(12, -142, 24, -128, 34, -96);
  ctx.bezierCurveTo(50, -44, 54, 30, 30, 92);
  ctx.bezierCurveTo(16, 108, -16, 108, -30, 92);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,70,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  // Cheatline stripe along the hull.
  ctx.fillStyle = stripe;
  ctx.beginPath();
  ctx.moveTo(-47, -6); ctx.quadraticCurveTo(0, 8, 47, -6);
  ctx.lineTo(50, 14); ctx.quadraticCurveTo(0, 28, -50, 14);
  ctx.closePath(); ctx.fill();
  // Cockpit glass.
  ctx.fillStyle = '#173f5f';
  ctx.beginPath(); ctx.ellipse(0, -104, 25, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,220,255,0.85)';
  ctx.beginPath(); ctx.ellipse(-8, -114, 10, 16, -0.3, 0, Math.PI * 2); ctx.fill();
  // Cabin windows.
  ctx.fillStyle = '#2a5a7f';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.roundRect(side * 34 - 7, -66 + i * 26, 14, 17, 4); ctx.fill();
  }
  // Engine nacelle + spinning propeller disc at the nose.
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath(); ctx.ellipse(0, -140, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(0, -148);
  ctx.fillStyle = 'rgba(30,45,60,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 0, 84, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(t * 40) * 0.04);
  ctx.fillStyle = 'rgba(30,45,60,0.75)';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 52, 0, 46, 6, side * 0.05, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = stripe;
  ctx.beginPath(); ctx.arc(0, -148, 9, 0, Math.PI * 2); ctx.fill();
  // Tail: vertical fin + horizontal stabiliser, closest to the camera.
  ctx.fillStyle = stripe;
  ctx.beginPath();
  ctx.moveTo(-7, 96); ctx.lineTo(-7, 30); ctx.quadraticCurveTo(0, 16, 7, 30); ctx.lineTo(7, 96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FL-9', 0, 74);
  ctx.fillStyle = body;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 14, 88); ctx.lineTo(side * 118, 72);
    ctx.lineTo(side * 122, 92); ctx.lineTo(side * 16, 104);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,70,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = stripe;
    ctx.fillRect(side > 0 ? 96 : -120, 76, 24, 14);
    ctx.fillStyle = body;
  }
  ctx.restore();
}
