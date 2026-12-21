// hud.js — lit instruments over the bright delta: compass tape, ALT/SPD/HDG,
// fuel + cargo + tide gauges, engine temperature, crosswind, the per-part
// damage panel, objective banner and a mini-map with the flood fronts on it.

import { TOWNS, HOME_TOWN } from './data.js';
import { stripStatus, floodFrontReach } from './floodFront.js';
import { FLOOD_FRONTS } from './data.js';
import { damagePanelRows } from './damageModel.js';

export function hudPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(7,34,52,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    ctx.fillStyle = '#8fdcff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 19);
  }
}

export function gaugeBar(ctx, x, y, w, fraction, colour) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = colour;
  const fw = Math.max(0, Math.min(1, fraction)) * w;
  if (fw > 2) { ctx.beginPath(); ctx.roundRect(x, y, fw, 10, 5); ctx.fill(); }
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function drawCompassTape(ctx, headingDeg, targetBearingDeg) {
  const x = 380, y = 10, w = 520, h = 40;
  hudPanel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 3, w - 8, h - 6, 8); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -70; d <= 70; d += 5) {
    const heading = ((Math.round(headingDeg / 5) * 5 + d) % 360 + 360) % 360;
    const px = x + w / 2 + (d - (headingDeg - Math.round(headingDeg / 5) * 5)) * 3.4;
    if (heading % 45 === 0) {
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(COMPASS_POINTS[heading / 45], px, y + 27);
    } else if (heading % 15 === 0) {
      ctx.fillStyle = '#bfe9ff'; ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(String(heading).padStart(3, '0'), px, y + 26);
    } else {
      ctx.fillStyle = 'rgba(191,233,255,0.6)'; ctx.fillRect(px - 1, y + 24, 2, 8);
    }
  }
  // Target bearing caret.
  let rel = ((targetBearingDeg - headingDeg + 540) % 360) - 180;
  rel = Math.max(-72, Math.min(72, rel));
  const tx = x + w / 2 + rel * 3.4;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(tx - 8, y + 4); ctx.lineTo(tx + 8, y + 4); ctx.lineTo(tx, y + 16);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 7, y + h - 2); ctx.lineTo(x + w / 2 + 7, y + h - 2);
  ctx.lineTo(x + w / 2, y + h - 13); ctx.closePath(); ctx.fill();
}

export function drawFlightInstruments(ctx, flight) {
  const rows = [
    ['ALT', `${Math.round(flight.altFt)} ft`],
    ['SPD', `${Math.round(flight.speedKt)} kt`],
    ['HDG', `${String(Math.round(flight.headingDeg) % 360).padStart(3, '0')}°`],
    ['V/S', `${flight.verticalFpm >= 0 ? '+' : ''}${Math.round(flight.verticalFpm)} fpm`],
  ];
  hudPanel(ctx, 14, 86, 150, 240, 'FLIGHT');
  rows.forEach(([label, value], i) => {
    const y = 122 + i * 42;
    ctx.fillStyle = '#8fdcff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, 28, y);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(value, 152, y + 2);
  });
  // Throttle lever readout.
  ctx.fillStyle = '#8fdcff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('THROTTLE', 28, 296);
  gaugeBar(ctx, 28, 304, 122, flight.throttle, '#ffd23f');
}

export function drawSystemsGauges(ctx, view) {
  const x = 1072, w = 194;
  hudPanel(ctx, x, 86, w, 252, 'SYSTEMS');
  const rows = [
    ['FUEL', `${view.fuel.litres} / ${view.fuel.capacity} L`, view.fuel.fraction,
      view.fuel.band === 'critical' ? '#ff5a3c' : view.fuel.band === 'low' ? '#ffb03a' : '#39d98a'],
    ['CARGO', `${view.cargoKg} kg aboard`, view.cargoFraction, '#ffb03a'],
    ['TIDE', `${view.tide.depthM.toFixed(1)} m ${view.tide.trend}`, view.tide.gaugeFraction, '#2bb3c0'],
    ['ENGINE', `${view.engine.tempC} °C`, Math.min(1, view.engine.tempC / 150),
      view.engine.band === 'overheat' ? '#ff5a3c' : view.engine.band === 'hot' ? '#ffb03a' : '#39d98a'],
    ['X-WIND', view.crosswind.label, Math.min(1, Math.abs(view.crosswind.crosswindKt) / 24), '#c792ff'],
  ];
  rows.forEach(([label, value, fraction, colour], i) => {
    const y = 122 + i * 44;
    ctx.fillStyle = '#8fdcff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 12, y);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 12, y);
    gaugeBar(ctx, x + 12, y + 7, w - 24, fraction, colour);
  });
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`EVACUATION ${view.tide.evacuationPercent}%`, x + 12, 330);
}

export function drawDamagePanel(ctx, damageState) {
  const x = 14, y = 540, w = 216, h = 196;
  hudPanel(ctx, x, y, w, h, 'AIRCRAFT DAMAGE');
  damagePanelRows(damageState).forEach((row, i) => {
    const ry = y + 42 + i * 21;
    ctx.fillStyle = '#d9f2ff'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(row.name, x + 12, ry);
    gaugeBar(ctx, x + 96, ry - 9, 74, row.health / 100,
      row.band === 'good' ? '#39d98a' : row.band === 'worn' ? '#ffb03a' : '#ff5a3c');
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`${row.health}%`, x + w - 10, ry);
  });
}

export function drawMiniMap(ctx, flight, destination, sortieNumber) {
  const x = 1052, y = 592, w = 214, h = 158;
  hudPanel(ctx, x, y, w, h, 'DELTA — FLOOD FRONTS');
  const mx = (wx) => x + 10 + (wx / 100) * (w - 20);
  const my = (wy) => y + h - 12 - (wy / 70) * (h - 44);
  ctx.fillStyle = '#bfe6c8';
  ctx.beginPath(); ctx.roundRect(x + 8, y + 26, w - 16, h - 36, 6); ctx.fill();
  // Floodwater creeping in from the east (Miren channel front).
  const miren = FLOOD_FRONTS[1];
  const waterlineX = miren.from + miren.direction * floodFrontReach(miren, sortieNumber);
  ctx.fillStyle = 'rgba(27,154,170,0.75)';
  ctx.fillRect(mx(Math.max(0, waterlineX)), y + 26, mx(100) - mx(Math.max(0, waterlineX)), h - 36);
  const kessa = FLOOD_FRONTS[0];
  const waterlineY = kessa.from + kessa.direction * floodFrontReach(kessa, sortieNumber);
  ctx.fillStyle = 'rgba(18,130,162,0.55)';
  ctx.fillRect(x + 8, y + 26, w - 16, Math.max(0, my(waterlineY) - (y + 26)));
  // Route home -> destination.
  ctx.strokeStyle = '#d95f26'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(mx(HOME_TOWN.x), my(HOME_TOWN.y));
  ctx.lineTo(mx(destination.x), my(destination.y)); ctx.stroke(); ctx.setLineDash([]);
  for (const town of TOWNS) {
    const status = stripStatus(town, sortieNumber);
    ctx.fillStyle = town.home ? '#2456c8' : status === 'CLOSED' ? '#e23b3b'
      : status === 'AT RISK' ? '#ffb03a' : '#2e7d32';
    ctx.beginPath(); ctx.arc(mx(town.x), my(town.y), town.id === destination.id ? 5 : 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // Player arrow.
  const px = mx(flight.x), py = my(flight.y);
  const headingRad = (flight.headingDeg * Math.PI) / 180;
  ctx.fillStyle = '#10222e';
  ctx.save(); ctx.translate(px, py); ctx.rotate(headingRad);
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawObjectiveBanner(ctx, title, subtitle) {
  ctx.font = 'bold 21px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(title).width, 420) + 44;
  const x = 640 - w / 2, y = 58;
  ctx.fillStyle = 'rgba(7,34,52,0.85)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 56, 10); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.fillText(title, 640, y + 26);
  ctx.fillStyle = '#bfe9ff'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(subtitle, 640, y + 47);
}

export function drawRadioLine(ctx, line) {
  if (!line) return;
  ctx.font = 'italic 15px system-ui, sans-serif';
  const w = ctx.measureText(line).width + 36;
  const x = 640 - w / 2, y = 748;
  ctx.fillStyle = 'rgba(7,34,52,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 34, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
  ctx.fillText(line, 640, y + 22);
}

export function drawControlsHint(ctx, text) {
  ctx.fillStyle = 'rgba(7,34,52,0.75)';
  ctx.beginPath(); ctx.roundRect(14, 748, 330, 34, 8); ctx.fill();
  ctx.fillStyle = '#d9f2ff'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(text, 26, 770);
}
