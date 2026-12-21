// screens.js — the three screens that prove the depth: the season map with the
// flood fronts closing strips, the mid-flight disaster decision priced on both
// sides, and the debrief with landing grade, flight-recorder trace and refits.

import { TOWNS, HOME_TOWN, FLOOD_FRONTS, AIRCRAFT } from './data.js';
import { stripStatus, floodFrontReach } from './floodFront.js';
import { gaugeBar } from './hud.js';

function lightPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(18,80,110,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    ctx.fillStyle = '#0b4a63'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 16, y + 26);
  }
}

export function drawScreenBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#79c4ef'); grad.addColorStop(0.45, '#cdeffd'); grad.addColorStop(1, '#a8dcb0');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, w] of [[180, 60, 170], [620, 42, 210], [1080, 66, 180], [420, 96, 130]]) {
    for (const [ox, oy, r] of [[0, 0, 0.34], [-0.34, 8, 0.25], [0.36, 9, 0.27]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * w, cy + oy, w * r, w * r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawTitleBar(ctx, career, sortieNumber) {
  ctx.fillStyle = 'rgba(7,52,74,0.92)';
  ctx.beginPath(); ctx.roundRect(24, 18, 1232, 74, 14); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('FLOODLINE', 44, 62);
  ctx.font = '16px system-ui, sans-serif'; ctx.fillStyle = '#bfe9ff';
  ctx.fillText('9 sorties · 18 stages · 3 flood fronts · 18 refits · 20 feats — medicine and sandbags to the Miren Delta', 300, 44);
  ctx.fillText('ahead of the rising water', 300, 68);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`SORTIE ${Math.min(sortieNumber, 9)} / 9`, 1236, 46);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`${career.credits} relief credits · ${career.featsEarned.length}/20 feats`, 1236, 72);
}

// The season map: fronts as translucent water, strips with status chips, the
// route to the next town, and every system the sortie will use, priced beside it.
export function drawSeasonMap(ctx, view) {
  drawScreenBackdrop(ctx);
  drawTitleBar(ctx, view.career, view.sortie.n);
  const mx0 = 24, my0 = 108, mw = 688, mh = 512;
  lightPanel(ctx, mx0, my0, mw, mh, 'MIREN DELTA — SEASON MAP');
  const mx = (wx) => mx0 + 22 + (wx / 100) * (mw - 44);
  const my = (wy) => my0 + mh - 30 - (wy / 70) * (mh - 84);
  // Field patchwork.
  const greens = ['#8fce62', '#a9d65c', '#79b657', '#c2d95e', '#69b44c'];
  for (let gx = 0; gx < 20; gx++) for (let gy = 0; gy < 14; gy++) {
    ctx.fillStyle = greens[(gx * 7 + gy * 13) % greens.length];
    ctx.fillRect(mx(gx * 5), my(gy * 5 + 5), mx(gx * 5 + 5) - mx(gx * 5), my(gy * 5) - my(gy * 5 + 5));
  }
  // The three fronts as advancing water.
  const miren = FLOOD_FRONTS[1];
  const mirenX = miren.from + miren.direction * floodFrontReach(miren, view.sortie.n);
  ctx.fillStyle = 'rgba(18,150,180,0.62)';
  ctx.fillRect(mx(Math.max(0, mirenX)), my(70), mx(100) - mx(Math.max(0, mirenX)), my(0) - my(70));
  const kessa = FLOOD_FRONTS[0];
  const kessaY = kessa.from + kessa.direction * floodFrontReach(kessa, view.sortie.n);
  ctx.fillStyle = 'rgba(27,154,170,0.5)';
  ctx.fillRect(mx(0), my(70), mw - 44, Math.max(0, my(kessaY) - my(70)));
  const salt = FLOOD_FRONTS[2];
  const saltReach = floodFrontReach(salt, view.sortie.n);
  ctx.fillStyle = 'rgba(6,168,160,0.42)';
  ctx.beginPath();
  ctx.moveTo(mx(100), my(70)); ctx.lineTo(mx(100), my(0));
  ctx.lineTo(mx(Math.max(0, 100 - saltReach * 0.8)), my(0));
  ctx.lineTo(mx(100), my(Math.min(70, saltReach * 0.9)));
  ctx.closePath(); ctx.fill();
  // River ribbon.
  ctx.strokeStyle = '#1fa8c9'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const x = 8 + i * 3.6, y = 44 + Math.sin(i * 0.55) * 9 - i * 0.12;
    if (i === 0) ctx.moveTo(mx(x), my(y)); else ctx.lineTo(mx(x), my(y));
  }
  ctx.stroke();
  // Front labels.
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#075a70';
  ctx.fillText('Kessa River surge ↓', mx(30), my(66));
  ctx.save(); ctx.translate(mx(Math.min(97, mirenX + 3)), my(54)); ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center'; ctx.fillText('Miren main channel', 0, 0); ctx.restore();
  ctx.fillText('Salt tide push', mx(78), my(6));
  // Route to the next town.
  ctx.strokeStyle = '#d95f26'; ctx.lineWidth = 3.5; ctx.setLineDash([9, 7]);
  ctx.beginPath(); ctx.moveTo(mx(HOME_TOWN.x), my(HOME_TOWN.y));
  ctx.quadraticCurveTo(mx((HOME_TOWN.x + view.town.x) / 2), my(Math.max(HOME_TOWN.y, view.town.y) + 9),
    mx(view.town.x), my(view.town.y));
  ctx.stroke(); ctx.setLineDash([]);
  // Towns with status chips.
  for (const town of TOWNS) {
    const status = stripStatus(town, view.sortie.n);
    const px = mx(town.x), py = my(town.y);
    ctx.fillStyle = town.roof;
    ctx.beginPath(); ctx.arc(px, py, town.id === view.town.id ? 10 : 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#12303f'; ctx.font = 'bold 13.5px system-ui, sans-serif';
    const flip = town.x > 76;
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(town.name, flip ? px - 12 : px + 12, py - 2);
    const chip = town.home ? 'HOME' : town.divert ? 'HIGH GROUND' : status;
    ctx.font = 'bold 11px system-ui, sans-serif';
    const cw = ctx.measureText(chip).width + 12;
    ctx.fillStyle = chip === 'CLOSED' ? '#e23b3b' : chip === 'AT RISK' ? '#f59e0b'
      : chip === 'OPEN' ? '#2e9e4f' : '#2456c8';
    ctx.beginPath(); ctx.roundRect(flip ? px - 11 - cw : px + 11, py + 4, cw, 17, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.fillText(chip, (flip ? px - 11 - cw : px + 11) + 6, py + 16.5);
  }
  // Right column: next sortie, manifest, fuel plan.
  const rx = 728, rw = 528;
  lightPanel(ctx, rx, 108, rw, 292, `NEXT SORTIE ${view.sortie.n} — ${view.town.name.toUpperCase()}`);
  ctx.fillStyle = '#24404f'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(view.sortie.note, rx + 16, 156);
  ctx.fillText(`Strip ${view.townStatus} on the map · evacuation ${view.evacuation}% · surge tide ${view.tide.depthM.toFixed(1)} m ${view.tide.trend}`, rx + 16, 178);
  ctx.fillStyle = '#0b4a63'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('CARGO MANIFEST', rx + 16, 204);
  view.manifest.rows.forEach((row, i) => {
    const y = 226 + i * 24;
    ctx.fillStyle = row.colour; ctx.beginPath(); ctx.roundRect(rx + 16, y - 13, 16, 16, 4); ctx.fill();
    ctx.fillStyle = '#12303f'; ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`${row.units} × ${row.name}`, rx + 42, y);
    ctx.textAlign = 'right'; ctx.fillText(`${row.kg} kg · ${row.credit} cr`, rx + rw - 16, y); ctx.textAlign = 'left';
  });
  const my2 = 226 + view.manifest.rows.length * 24 + 4;
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.fillStyle = '#12303f';
  ctx.fillText(`Total ${view.manifest.totalKg} / ${view.manifest.capacityKg} kg` +
    (view.manifest.overweight ? ' — OVERWEIGHT, excess stays behind' : ''), rx + 16, my2);
  gaugeBar(ctx, rx + 16, my2 + 10, rw - 32, Math.min(1, view.manifest.loadFraction),
    view.manifest.overweight ? '#e23b3b' : '#f59e0b');
  ctx.fillStyle = '#0b4a63'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('FUEL PLAN', rx + 16, my2 + 44);
  ctx.fillStyle = '#12303f'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${view.fuelPlan.kmOut} km out (${view.fuelPlan.legOutLitres} L) · home ${view.fuelPlan.legHomeLitres} L · ` +
    `divert reserve ${view.fuelPlan.divertReserveLitres} L`, rx + 16, my2 + 66);
  ctx.fillText(`Plan ${view.fuelPlan.plannedLitres} / ${view.fuelPlan.capacityLitres} L — ${view.fuelPlan.verdict}`, rx + 16, my2 + 88);
  // Aircraft choice.
  lightPanel(ctx, rx, 408, rw, 110, 'AIRCRAFT — press C to change');
  AIRCRAFT.forEach((plane, i) => {
    const cx = rx + 14 + i * 170, cy = 442, cw = 158, ch = 64;
    const chosen = plane.id === view.aircraft.id;
    ctx.fillStyle = chosen ? '#dff3ff' : '#f4f8fa';
    ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 10); ctx.fill();
    ctx.strokeStyle = chosen ? plane.stripe : 'rgba(18,80,110,0.3)'; ctx.lineWidth = chosen ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = plane.stripe; ctx.fillRect(cx, cy, cw, 8);
    ctx.fillStyle = '#12303f'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(plane.name, cx + 10, cy + 28);
    ctx.font = '12.5px system-ui, sans-serif'; ctx.fillStyle = '#3d5a6b';
    ctx.fillText(`${plane.cruiseKt} kt · ${plane.cargoKg} kg`, cx + 10, cy + 45);
    ctx.fillText(`hull ${plane.hull} · ${plane.fuelLitres} L`, cx + 10, cy + 59);
  });
  // Career log.
  lightPanel(ctx, rx, 526, rw, 94, 'CAREER LOG — SEASON SO FAR');
  ctx.font = '13.5px system-ui, sans-serif'; ctx.fillStyle = '#24404f';
  const lines = view.career.log.slice(-3);
  if (lines.length === 0) lines.push('No sorties yet. The delta is waiting, and the water is not.');
  lines.forEach((line, i) => ctx.fillText(line.slice(0, 74), rx + 16, 578 + i * 20));
  // Bottom controls bar.
  ctx.fillStyle = 'rgba(7,52,74,0.92)';
  ctx.beginPath(); ctx.roundRect(24, 636, 1232, 148, 14); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('ENTER — take off    ·    C — change aircraft    ·    A/D or ←/→ turn    ·    W/S climb & descend', 48, 676);
  ctx.font = '16px system-ui, sans-serif'; ctx.fillStyle = '#bfe9ff';
  ctx.fillText('SHIFT / CTRL throttle · mouse steers · SPACE drops cargo over the ring · 1 / 2 answer the flood decision', 48, 706);
  ctx.fillText('Stage 1: fly the cargo out. Stage 2: bring her home. If the strip floods under you, choose — the prices are on screen.', 48, 736);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Population saved so far: ${view.career.populationSaved.toLocaleString('en-US')} · refits fitted: ${view.career.ownedRefits.length}/18`, 48, 764);
}

// The disaster decision, priced on both sides before the player commits.
export function drawDecisionCard(ctx, options) {
  const x = 190, y = 182, w = 900, h = 386;
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#e23b3b'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 27px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${options.town.toUpperCase()} STRIP IS UNDER ${options.depthM.toFixed(1)} m OF WATER`, 640, y + 44);
  ctx.fillStyle = '#24404f'; ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Evacuation ${options.evacuationPercent}% and climbing. The town is ahead of you. Choose, pilot.`, 640, y + 72);
  const cards = [
    { opt: options.waterLanding, cx: x + 28, colour: '#0e7c86',
      lines: [`Cargo delivered: ${options.waterLanding.cargoDeliveredPercent}%  (+${options.waterLanding.credit} cr)`,
        `Debris strike risk: ${options.waterLanding.debrisRiskPercent}%`,
        `Expected hull damage: ~${options.waterLanding.expectedHullDamage}`,
        'Then climb away and fly her home.'] },
    { opt: options.divert, cx: x + w / 2 + 14, colour: '#8a6d3b',
      lines: [`Cargo delivered: ${options.divert.cargoDeliveredPercent}%  (+${options.divert.credit} cr)`,
        `Extra ${options.divert.extraKm} km · burns ${options.divert.extraFuelLitres} L more`,
        `Fuel after divert: ${options.divert.fuelAfterLitres} L`,
        `Town evacuation reaches ${options.divert.evacuationAfterPercent}% without its medicine.`] },
  ];
  for (const card of cards) {
    const cw = w / 2 - 42, cy = y + 92, ch = 224;
    ctx.fillStyle = '#f4f9fb';
    ctx.beginPath(); ctx.roundRect(card.cx, cy, cw, ch, 12); ctx.fill();
    ctx.strokeStyle = card.colour; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = card.colour;
    ctx.beginPath(); ctx.arc(card.cx + 34, cy + 36, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(card.opt.key, card.cx + 34, cy + 45);
    ctx.fillStyle = '#12303f'; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(card.opt.label, card.cx + 66, cy + 44);
    ctx.font = '15.5px system-ui, sans-serif'; ctx.fillStyle = '#24404f';
    card.lines.forEach((line, i) => ctx.fillText(line, card.cx + 20, cy + 86 + i * 27));
    ctx.font = 'italic 13.5px system-ui, sans-serif'; ctx.fillStyle = '#5a7484';
    wrapText(ctx, card.opt.note, card.cx + 20, cy + 86 + card.lines.length * 27 + 4, cw - 40, 19);
  }
  ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Press 1 to land on the floodwater  ·  Press 2 to divert to high ground', 640, y + h - 24);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy); line = word; cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

// Debrief: grade, recorder trace, refit shop, feats and the season log.
export function drawDebrief(ctx, view) {
  drawScreenBackdrop(ctx);
  ctx.fillStyle = 'rgba(7,52,74,0.92)';
  ctx.beginPath(); ctx.roundRect(24, 18, 1232, 74, 14); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 32px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`SORTIE ${view.result.sortieNumber} DEBRIEF — ${view.result.townName.toUpperCase()}`, 44, 56);
  ctx.font = '16px system-ui, sans-serif'; ctx.fillStyle = '#bfe9ff';
  ctx.fillText(view.result.summary, 44, 80);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`+${view.result.creditEarned} credits`, 1236, 52);
  ctx.fillStyle = '#ffffff'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`balance ${view.career.credits} cr · feats ${view.career.featsEarned.length}/20`, 1236, 76);
  // Grade panel.
  lightPanel(ctx, 24, 108, 348, 452, 'LANDING GRADE');
  ctx.fillStyle = view.grade.grade === 'A' ? '#2e9e4f' : view.grade.grade === 'B' ? '#57a773'
    : view.grade.grade === 'C' ? '#f59e0b' : '#e23b3b';
  ctx.font = 'bold 118px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(view.grade.grade, 198, 246);
  ctx.fillStyle = '#12303f'; ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(view.gradeLabel, 198, 278);
  ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#24404f';
  const metrics = [
    `Touchdown sink ${view.grade.metrics.sinkFpm} fpm`,
    `Speed ${view.grade.metrics.speedKt} kt · alignment ${view.grade.metrics.alignmentDeg}°`,
    `Crosswind ${view.grade.metrics.crosswindKt} kt · score ${view.grade.score}/100`,
    `Cargo delivered ${view.result.deliveredUnits}/${view.result.totalUnits} units`,
    `Fuel on landing ${view.result.fuelLitres} L`,
    `Worst part: ${view.worstPart.name} at ${view.worstPart.health}%`,
    `Turnaround: repair ${view.turnaround.repairCost} cr + fuel ${view.turnaround.fuelCost} cr`,
    view.turnaround.note,
  ];
  metrics.forEach((line, i) => ctx.fillText(line, 198, 314 + i * 24));
  ctx.fillStyle = '#0b4a63'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('RECORDER NOTES', 198, 314 + metrics.length * 24 + 10);
  ctx.fillStyle = '#24404f'; ctx.font = 'italic 14px system-ui, sans-serif';
  view.grade.notes.slice(0, 2).forEach((note, i) =>
    ctx.fillText(note, 198, 314 + metrics.length * 24 + 34 + i * 20));
  // Recorder trace.
  lightPanel(ctx, 388, 108, 452, 268, 'FLIGHT RECORDER — ALTITUDE TRACE');
  drawRecorderTrace(ctx, view.trace, 412, 150, 404, 150);
  ctx.fillStyle = '#24404f'; ctx.font = '13.5px system-ui, sans-serif'; ctx.textAlign = 'left';
  view.trace.events.slice(0, 3).forEach((event, i) =>
    ctx.fillText(`t+${event.t}s  ${event.label}`, 412, 330 + i * 20));
  // Season log.
  lightPanel(ctx, 388, 388, 452, 172, 'CAREER LOG');
  ctx.font = '13.5px system-ui, sans-serif'; ctx.fillStyle = '#24404f';
  view.career.log.slice(-5).forEach((line, i) => ctx.fillText(line.slice(0, 62), 404, 442 + i * 23));
  // Refit shop.
  lightPanel(ctx, 856, 108, 400, 452, `REFIT SHOP — ${view.career.ownedRefits.length}/18 FITTED`);
  view.shop.forEach((refit, i) => {
    const y = 174 + i * 60;
    ctx.fillStyle = refit.affordable ? '#eef7ee' : '#f7f3ea';
    ctx.beginPath(); ctx.roundRect(872, y - 26, 368, 54, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(18,80,110,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#0e7c86'; ctx.beginPath(); ctx.arc(896, y + 1, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), 896, y + 6);
    ctx.fillStyle = '#12303f'; ctx.font = 'bold 15.5px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(refit.name, 920, y - 2);
    ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = '#3d5a6b';
    ctx.fillText(refit.effect, 920, y + 18);
    ctx.textAlign = 'right'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = refit.affordable ? '#2e9e4f' : '#b91c1c';
    ctx.fillText(`${refit.cost} cr`, 1228, y + 4);
    ctx.textAlign = 'left';
  });
  // Bottom bar: feats + next.
  ctx.fillStyle = 'rgba(7,52,74,0.92)';
  ctx.beginPath(); ctx.roundRect(24, 576, 1232, 208, 14); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`FEATS ${view.career.featsEarned.length}/20`, 48, 612);
  ctx.fillStyle = '#ffffff'; ctx.font = '15px system-ui, sans-serif';
  const featNames = view.featBoard.filter((f) => f.earned).map((f) => f.name);
  wrapText(ctx, featNames.length ? featNames.join(' · ') : 'None yet — the water is patient, be less so.',
    48, 642, 1180, 23);
  ctx.font = 'bold 19px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(view.seasonDone
    ? 'Season complete. ENTER — fly the season again'
    : 'ENTER — next sortie briefing    ·    1–6 — buy that refit    ·    R — repair all damage', 48, 716);
  ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#bfe9ff';
  ctx.fillText(`Population saved: ${view.career.populationSaved.toLocaleString('en-US')} of ${view.populationTotal.toLocaleString('en-US')} delta residents`, 48, 748);
}

export function drawRecorderTrace(ctx, trace, x, y, w, h) {
  ctx.fillStyle = '#0a2e42';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,0.35)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x, y + (h / 4) * i); ctx.lineTo(x + w, y + (h / 4) * i); ctx.stroke();
  }
  if (trace.points.length < 2) return;
  const maxAlt = Math.max(400, trace.maxAltFt);
  const maxT = Math.max(1, trace.durationS);
  const px = (p) => x + 12 + (p.t / maxT) * (w - 24);
  const py = (p) => y + h - 14 - (p.altFt / maxAlt) * (h - 34);
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath();
  trace.points.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.stroke();
  ctx.fillStyle = '#39d98a';
  for (const event of trace.events) {
    const p = trace.points.reduce((best, q) =>
      Math.abs(q.t - event.t) < Math.abs(best.t - event.t) ? q : best, trace.points[0]);
    ctx.beginPath(); ctx.arc(px(p), py(p), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = '#bfe9ff'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`max ${trace.maxAltFt} ft`, x + 12, y + 20);
  ctx.textAlign = 'right';
  ctx.fillText(`fuel low ${trace.minFuelLitres} L`, x + w - 12, y + 20);
  ctx.textAlign = 'left';
}
