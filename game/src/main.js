// main.js — FLOODLINE's sortie loop: season map, takeoff, the cargo stage,
// the flood decision when a strip drowns under you, the flight home, and the
// debrief where grade, recorder trace and refits close the loop. Keyboard and
// mouse fly her; localStorage keeps the season between visits.

import { AIRCRAFT, SORTIES, townById, HOME_TOWN, DIVERT_TOWN } from './data.js';
import { stripStatus, evacuationPercent, divertOptions, surgeDepthAtTown } from './floodFront.js';
import { tideGaugeReading, debrisStrikeChance } from './tideGauge.js';
import { cargoManifestFor, deliveredCargo, dropQuality } from './cargoManifest.js';
import { fuelPlanForSortie, fuelBurnTick, fuelGauge, fuelCapacityLitres } from './fuelPlan.js';
import { newDamageState, applyDamage, worstPart, repairQuote, repairAll } from './damageModel.js';
import { landingGrade, gradeLabel } from './landingGrade.js';
import { newFlightRecorder, recorderSample, recorderEvent, recorderTrace, seededRecorderTrace } from './flightRecorder.js';
import { newCareer, recordSortie, careerSummary, featBoard, totalDeltaPopulation } from './careerLog.js';
import { refitShopWindow, buyRefit } from './refitCatalog.js';
import { engineTemperature, crosswindModel, sortieWeather, newRadioLog, radioCall, townRadioLine, maintenanceTurnaround } from './weatherSystems.js';
import { drawSky, drawGround, drawAllTowns, drawTargetRing, drawStrip, drawAircraft } from './render.js';
import { drawCompassTape, drawFlightInstruments, drawSystemsGauges, drawDamagePanel, drawMiniMap, drawObjectiveBanner, drawRadioLine, drawControlsHint } from './hud.js';
import { drawSeasonMap, drawDecisionCard, drawDebrief } from './screens.js';
import { initAudio, engineSound, radioSquelch, dropThump, decisionAlarm, touchdownSound, featChime } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const SAVE_KEY = 'floodline-season-v1';
let career = newCareer();
let damage = newDamageState(AIRCRAFT[0]);
let screen = 'map';
let flight = null;
let run = null; // per-sortie runtime
let debrief = null;
let keys = new Set();
let mouseSteer = { bank: 0, pitch: 0, active: false };
let clock = 0;
let sampleTimer = 0;

function aircraft() { return AIRCRAFT.find((a) => a.id === career.aircraftId) || AIRCRAFT[0]; }
function currentSortie() { return SORTIES[Math.min(career.sortieIndex, SORTIES.length - 1)]; }
function bearingTo(from, to) {
  return ((Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI + 360) % 360;
}
function distanceKm(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function saveSeason() {
  if (shotMode) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ career, damage })); } catch { /* private mode */ }
}
function loadSeason() {
  if (shotMode) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.career && Array.isArray(saved.career.log)) career = saved.career;
    if (saved.damage && saved.damage.parts) damage = saved.damage;
  } catch { /* corrupted save: start fresh */ }
}

function manifestAndPlan(sortie) {
  const plane = aircraft();
  const town = townById(sortie.town);
  const manifest = cargoManifestFor(sortie, plane, career.ownedRefits);
  const fuelPlan = fuelPlanForSortie({
    aircraft: plane, home: HOME_TOWN, town, divertTown: DIVERT_TOWN,
    manifest, ownedRefits: career.ownedRefits,
  });
  return { plane, town, manifest, fuelPlan };
}

function startSortie() {
  const sortie = currentSortie();
  const { plane, town, manifest, fuelPlan } = manifestAndPlan(sortie);
  const weather = sortieWeather(sortie.n);
  flight = {
    x: HOME_TOWN.x, y: HOME_TOWN.y, headingDeg: bearingTo(HOME_TOWN, town),
    altFt: 0, speedKt: 0, throttle: 0, bank: 0, pitch: 0, verticalFpm: 0, onGround: true,
  };
  run = {
    sortie, town, manifest, fuelPlan, weather, stage: 1, t: 0,
    fuelLitres: fuelPlan.plannedLitres,
    recorder: newFlightRecorder(), radio: newRadioLog(),
    decisionShown: false, decision: null, delivered: null,
    surface: 'strip', grade: null, cargoAboardKg: Math.min(manifest.totalKg, manifest.capacityKg),
  };
  recorderEvent(run.recorder, 0, `takeoff from Port Sella for ${town.name}`);
  radioCall(run.radio, 'Port Sella tower',
    `Floodline, wind ${weather.windFromDeg} at ${Math.round(weather.windKt)} kt. ${town.name} is waiting.`);
  screen = 'flight';
  statusEl.textContent = `Sortie ${sortie.n}: fly medicine and sandbags to ${town.name}.`;
}

function objective() {
  if (!run) return { title: '', subtitle: '', target: HOME_TOWN };
  const dist = distanceKm(flight, run.town);
  if (run.stage === 1 && run.decision === 'water') {
    return { target: run.town, title: `LAND ON THE FLOODWATER — ${run.town.name.toUpperCase()}`,
      subtitle: `Descend beside the church tower · ${dist.toFixed(1)} km · slow to under 70 kt` };
  }
  if (run.stage === 1 && run.decision === 'divert') {
    return { target: DIVERT_TOWN, title: `DIVERTING TO HIGH KESTREL`,
      subtitle: `Land on the high strip · ${distanceKm(flight, DIVERT_TOWN).toFixed(1)} km · partial cargo credit` };
  }
  if (run.stage === 1) {
    return { target: run.town, title: `STAGE 1 — DELIVER TO ${run.town.name.toUpperCase()}`,
      subtitle: flight.onGround
        ? 'SHIFT for throttle, then W to lift off the Port Sella strip'
        : `${dist.toFixed(1)} km · SPACE drops cargo over the ring · or land on the strip` };
  }
  return { target: HOME_TOWN, title: 'STAGE 2 — BRING HER HOME TO PORT SELLA',
    subtitle: flight.onGround
      ? 'SHIFT for throttle, W to lift off the water'
      : `${distanceKm(flight, HOME_TOWN).toFixed(1)} km · descend and land on the home strip` };
}

function finishDelivery(quality, surface, summary) {
  run.delivered = deliveredCargo(run.manifest, quality);
  run.surface = surface;
  run.deliverySummary = summary;
  run.cargoAboardKg = 0;
  recorderEvent(run.recorder, run.t, summary);
  radioCall(run.radio, run.town.name, 'Cargo received, Floodline. God bless the delta post.');
  radioSquelch();
}

function touchdown(surface, targetTown) {
  const weather = run.weather;
  const cross = crosswindModel({
    windFromDeg: weather.windFromDeg, windKt: weather.windKt,
    headingDeg: flight.headingDeg, ownedRefits: career.ownedRefits,
  });
  const grade = landingGrade({
    sinkFpm: flight.verticalFpm, speedKt: flight.speedKt,
    alignmentDeg: ((flight.headingDeg - 90 + 540) % 360) - 180,
    crosswindKt: cross.crosswindKt, surface, ownedRefits: career.ownedRefits,
  });
  touchdownSound(surface === 'water');
  if (grade.damageSeverity > 0) {
    applyDamage(damage, surface === 'water' ? 'waterSlam' : 'hardLanding',
      grade.damageSeverity, career.ownedRefits);
  }
  recorderEvent(run.recorder, run.t, `touchdown (${surface}) grade ${grade.grade}`);
  flight.altFt = 0; flight.onGround = true; flight.verticalFpm = 0;
  return grade;
}

function completeSortie(homeGrade) {
  const town = run.town;
  const delivered = run.delivered || deliveredCargo(run.manifest, 0);
  const capacity = fuelCapacityLitres(aircraft(), career.ownedRefits);
  const medicine = delivered.rows.find((r) => r.id === 'medicine');
  const sandbags = delivered.rows.find((r) => r.id === 'sandbags');
  const result = {
    sortieNumber: run.sortie.n, townId: town.id, townName: town.name,
    summary: run.deliverySummary || 'no delivery',
    creditEarned: delivered.credit + (homeGrade.grade === 'A' ? 60 : homeGrade.grade === 'B' ? 30 : 0),
    deliveredUnits: delivered.deliveredUnits, totalUnits: delivered.totalUnits,
    medicineDelivered: medicine ? medicine.deliveredUnits : 0,
    sandbagsDelivered: sandbags ? sandbags.deliveredUnits : 0,
    surface: run.surface, grade: run.grade ? run.grade.grade : homeGrade.grade,
    stripStatusOnArrival: stripStatus(town, run.sortie.n),
    diverted: run.decision === 'divert',
    fuelFractionOnLanding: run.fuelLitres / capacity,
    fuelLitres: Math.round(run.fuelLitres),
    loadFraction: run.manifest.loadFraction,
    worstPartHealth: worstPart(damage).health,
    populationSaved: Math.round(town.population *
      (delivered.totalUnits ? delivered.deliveredUnits / delivered.totalUnits : 0) * 0.62),
    partsRepaired: 0,
  };
  const earned = recordSortie(career, result);
  if (earned.length) featChime();
  debrief = { result, grade: run.grade || homeGrade, earned };
  screen = 'debrief';
  saveSeason();
  statusEl.textContent = `Sortie ${result.sortieNumber} complete. Landing grade ${debrief.grade.grade}.`;
}

function updateFlight(dt) {
  const plane = aircraft();
  run.t += dt;
  const turnInput = (keys.has('a') || keys.has('arrowleft') ? -1 : 0) +
    (keys.has('d') || keys.has('arrowright') ? 1 : 0) + (mouseSteer.active ? mouseSteer.bank : 0);
  const pitchInput = (keys.has('w') || keys.has('arrowup') ? 1 : 0) +
    (keys.has('s') || keys.has('arrowdown') ? -1 : 0) + (mouseSteer.active ? mouseSteer.pitch : 0);
  if (keys.has('shift')) flight.throttle = Math.min(1, flight.throttle + dt * 0.55);
  if (keys.has('control')) flight.throttle = Math.max(0, flight.throttle - dt * 0.55);
  flight.bank += (Math.max(-1, Math.min(1, turnInput)) - flight.bank) * Math.min(1, dt * 3.2);
  flight.pitch += (Math.max(-1, Math.min(1, pitchInput)) - flight.pitch) * Math.min(1, dt * 2.6);
  const turnRate = flight.bank * (career.ownedRefits.includes('big-rudder') ? 26 : 20);
  if (!flight.onGround) flight.headingDeg = (flight.headingDeg + turnRate * dt + 360) % 360;
  const targetSpeed = flight.throttle * plane.cruiseKt * 1.18 - Math.max(0, flight.pitch) * 14;
  flight.speedKt += (targetSpeed - flight.speedKt) * Math.min(1, dt * 0.55);
  if (flight.onGround) {
    if (flight.speedKt > 56 && flight.pitch > 0.25) {
      flight.onGround = false;
      flight.altFt = 24;
      recorderEvent(run.recorder, run.t, 'airborne');
    } else {
      flight.altFt = 0; flight.verticalFpm = 0;
    }
  } else {
    const climb = flight.pitch * (plane.climbFpm - run.manifest.climbPenaltyFpm * (run.cargoAboardKg > 0 ? 1 : 0.3));
    const stallSink = flight.speedKt < 52 ? (52 - flight.speedKt) * 26 : 0;
    flight.verticalFpm = climb - stallSink;
    flight.altFt += (flight.verticalFpm / 60) * dt * 6; // time compressed for play
    if (flight.altFt > 4200) flight.altFt = 4200;
  }
  const h = (flight.headingDeg * Math.PI) / 180;
  const kmPerSecond = (flight.speedKt * 1.852) / 3600 * 6;
  flight.x = Math.max(2, Math.min(98, flight.x + Math.sin(h) * kmPerSecond * dt));
  flight.y = Math.max(2, Math.min(68, flight.y + Math.cos(h) * kmPerSecond * dt));
  run.fuelLitres = fuelBurnTick({
    litres: run.fuelLitres, throttle: flight.throttle,
    manifest: run.cargoAboardKg > 0 ? run.manifest : null,
    tankHoled: damage.parts.hull < 45, ownedRefits: career.ownedRefits,
  }, dt);
  if (run.fuelLitres <= 0) { flight.throttle = 0; }
  const engine = engineTemperature({
    throttle: flight.throttle, airspeedKt: flight.speedKt, ownedRefits: career.ownedRefits,
  });
  if (engine.band === 'overheat' && Math.random() < dt * 0.25) {
    applyDamage(damage, 'overheat', 2, career.ownedRefits);
  }
  sampleTimer += dt;
  if (sampleTimer > 0.5) {
    sampleTimer = 0;
    recorderSample(run.recorder, run.t, { ...flight, fuelLitres: run.fuelLitres });
  }
  engineSound(flight.throttle, !flight.onGround);
  // The flood decision: the destination strip drowns while you approach.
  if (run.stage === 1 && !run.decisionShown && !flight.onGround &&
      surgeDepthAtTown(run.town, run.sortie.n) > 0.35 &&
      distanceKm(flight, run.town) < 7.5) {
    run.decisionShown = true;
    screen = 'decision';
    decisionAlarm(); radioSquelch();
    radioCall(run.radio, run.town.name,
      townRadioLine(run.town, 'CLOSED', evacuationPercent(run.town, run.sortie.n)));
    statusEl.textContent = `${run.town.name} strip is flooded. Press 1 to land on the floodwater, 2 to divert.`;
    return;
  }
  // Touchdowns.
  if (!flight.onGround && flight.altFt <= 6 && flight.verticalFpm < 60) {
    if (run.stage === 1 && run.decision === 'water' && distanceKm(flight, run.town) < 2.4) {
      run.grade = touchdown('water', run.town);
      const depth = surgeDepthAtTown(run.town, run.sortie.n);
      if (Math.random() < debrisStrikeChance(depth, career.ownedRefits)) {
        applyDamage(damage, 'debrisStrike', 7 + depth * 5, career.ownedRefits);
        radioCall(run.radio, 'Floodline', 'Debris strike on the hull — she is still floating.');
      }
      finishDelivery(1, 'water', 'landed on the floodwater, full cargo delivered');
      run.stage = 2;
    } else if (run.stage === 1 && run.decision === 'divert' && distanceKm(flight, DIVERT_TOWN) < 1.8) {
      run.grade = touchdown('strip', DIVERT_TOWN);
      finishDelivery(0.35, 'strip', 'diverted to High Kestrel, partial cargo forwarded');
      run.stage = 2;
    } else if (run.stage === 1 && !run.decision && distanceKm(flight, run.town) < 1.8) {
      run.grade = touchdown('strip', run.town);
      finishDelivery(1, 'strip', 'landed on the strip, full cargo delivered');
      run.stage = 2;
    } else if (run.stage === 2 && distanceKm(flight, HOME_TOWN) < 1.9) {
      const homeGrade = touchdown('strip', HOME_TOWN);
      completeSortie(homeGrade);
    } else if (flight.altFt <= 0) {
      // Rough arrival away from any strip: bounce off, pay in hull.
      applyDamage(damage, 'hardLanding', 6, career.ownedRefits);
      flight.altFt = 160; flight.verticalFpm = 300;
      radioCall(run.radio, 'Floodline', 'That was not a strip. Climbing away.');
    }
  }
}

function dropCargo() {
  if (screen !== 'flight' || !run || run.stage !== 1 || run.decision || flight.onGround) return;
  const distM = distanceKm(flight, run.town) * 1000;
  if (distM > 2600) {
    radioCall(run.radio, 'Floodline', 'Too far from the ring to drop.');
    return;
  }
  const quality = dropQuality(distM, flight.altFt, career.ownedRefits);
  dropThump();
  finishDelivery(quality, 'strip',
    `cargo dropped over the ring, ${Math.round(quality * 100)}% recovered`);
  run.stage = 2;
}

function chooseDecision(choice) {
  run.decision = choice;
  screen = 'flight';
  recorderEvent(run.recorder, run.t,
    choice === 'water' ? 'flood decision: land on the floodwater' : 'flood decision: divert to high ground');
  radioCall(run.radio, 'Floodline', choice === 'water'
    ? 'Landing on the floodwater beside the church tower.'
    : 'Diverting to High Kestrel. Sorry, ' + run.town.name + '.');
  radioSquelch();
}

function flightView() {
  const sortie = run.sortie;
  const capacity = fuelCapacityLitres(aircraft(), career.ownedRefits);
  const cross = crosswindModel({
    windFromDeg: run.weather.windFromDeg, windKt: run.weather.windKt,
    headingDeg: flight.headingDeg, ownedRefits: career.ownedRefits,
  });
  return {
    fuel: fuelGauge(run.fuelLitres, capacity),
    cargoKg: run.cargoAboardKg,
    cargoFraction: run.manifest.capacityKg ? run.cargoAboardKg / run.manifest.capacityKg : 0,
    tide: tideGaugeReading(run.town, sortie.n, (run.t % 40) / 40),
    engine: engineTemperature({ throttle: flight.throttle, airspeedKt: flight.speedKt, ownedRefits: career.ownedRefits }),
    crosswind: cross,
  };
}

function drawFlight() {
  const sortie = run.sortie;
  drawSky(ctx, flight, clock);
  drawGround(ctx, flight, sortie.n);
  const flooded = surgeDepthAtTown(run.town, sortie.n) > 0.35;
  drawStrip(ctx, flight, run.town, flooded);
  drawAllTowns(ctx, flight, sortie.n);
  const obj = objective();
  drawTargetRing(ctx, flight, obj.target, clock, flooded && run.stage === 1);
  drawAircraft(ctx, flight, aircraft(), clock);
  drawCompassTape(ctx, flight.headingDeg, bearingTo(flight, obj.target));
  drawObjectiveBanner(ctx, obj.title, obj.subtitle);
  drawFlightInstruments(ctx, flight);
  drawSystemsGauges(ctx, flightView());
  drawDamagePanel(ctx, damage);
  drawMiniMap(ctx, flight, run.town, sortie.n);
  drawControlsHint(ctx, 'A/D turn · W/S climb · SPACE drop');
  drawRadioLine(ctx, run.radio.lines[run.radio.lines.length - 1] || '');
}

function drawMap() {
  const sortie = currentSortie();
  const { town, manifest, fuelPlan } = manifestAndPlan(sortie);
  drawSeasonMap(ctx, {
    career, sortie, town, manifest, fuelPlan, aircraft: aircraft(),
    townStatus: stripStatus(town, sortie.n),
    evacuation: evacuationPercent(town, sortie.n),
    tide: tideGaugeReading(town, sortie.n, 0.4),
  });
}

function drawDecision() {
  drawFlight();
  const options = divertOptions({
    town: run.town, sortieNumber: run.sortie.n,
    cargoValue: run.manifest.totalCredit, fuelLitres: run.fuelLitres,
    distanceHomeKm: distanceKm(flight, HOME_TOWN),
  });
  drawDecisionCard(ctx, options);
}

function drawDebriefScreen() {
  const quote = repairQuote(damage, career.ownedRefits);
  const turnaround = maintenanceTurnaround({
    damageQuote: quote, fuelLitres: run ? run.fuelLitres : 0,
    capacityLitres: fuelCapacityLitres(aircraft(), career.ownedRefits),
    ownedRefits: career.ownedRefits,
  });
  drawDebrief(ctx, {
    result: debrief.result, grade: debrief.grade,
    gradeLabel: gradeLabel(debrief.grade.grade, debrief.grade.surface),
    worstPart: worstPart(damage), turnaround,
    trace: recorderTrace(run.recorder),
    career, shop: refitShopWindow(career.ownedRefits, career.credits, 6),
    featBoard: featBoard(career), populationTotal: totalDeltaPopulation(),
    seasonDone: career.sortieIndex >= SORTIES.length,
  });
}

function render() {
  if (screen === 'map') drawMap();
  else if (screen === 'flight') drawFlight();
  else if (screen === 'decision') drawDecision();
  else if (screen === 'debrief') drawDebriefScreen();
}

// Deterministic staging for the four screenshots (?shot=1..4).
function stageShot(n) {
  career = newCareer();
  career.credits = 640;
  career.sortieIndex = 3; // sortie 4, Veyra Landing
  career.ownedRefits = ['debris-guard', 'tide-radar', 'cowl-flaps'];
  career.featsEarned = ['first-delivery', 'dry-feet', 'ahead-of-tide', 'postman', 'feather-touch'];
  career.populationSaved = 6120;
  career.townsServed = ['brinewick', 'ostrelle', 'sarro-bend'];
  career.log = [
    'Sortie 1 — Brinewick: cargo dropped over the ring (+412 cr)',
    'Sortie 2 — Ostrelle: landed on the strip, full cargo (+468 cr)',
    'Feat earned: Feather touch — Earn an A landing grade',
    'Sortie 3 — Sarro Bend: sandbags held the levee (+501 cr)',
  ];
  damage = newDamageState(AIRCRAFT[0]);
  Object.assign(damage.parts, { hull: 82, propeller: 88, engine: 94, leftWing: 91, rightWing: 96, tail: 89, floats: 76 });
  clock = 2.0;
  if (n === 1) { screen = 'map'; return; }
  startSortie();
  const town = run.town;
  flight.onGround = false;
  flight.throttle = 0.74;
  flight.speedKt = 104;
  flight.altFt = n === 3 ? 760 : 950;
  flight.verticalFpm = n === 3 ? -420 : -180;
  flight.bank = 0.12; flight.pitch = -0.08;
  const back = n === 3 ? 2.1 : 3.0;
  flight.headingDeg = 62;
  const h = (flight.headingDeg * Math.PI) / 180;
  flight.x = town.x - Math.sin(h) * back;
  flight.y = town.y - Math.cos(h) * back;
  run.fuelLitres = 214;
  run.t = 128;
  radioCall(run.radio, town.name,
    'Water over the strip — the church tower is your mark.');
  if (n === 2) { screen = 'flight'; return; }
  if (n === 3) { run.decisionShown = true; screen = 'decision'; return; }
  // Debrief after a floodwater delivery.
  run.recorder = seededRecorderTrace();
  run.fuelLitres = 96;
  run.surface = 'water';
  run.grade = landingGrade({ sinkFpm: -210, speedKt: 61, alignmentDeg: 4, crosswindKt: 11, surface: 'water', ownedRefits: career.ownedRefits });
  debrief = {
    grade: run.grade,
    result: {
      sortieNumber: 4, townName: 'Veyra Landing',
      summary: 'Landed on the floodwater beside the church tower — full cargo delivered',
      creditEarned: 628, deliveredUnits: 18, totalUnits: 18, fuelLitres: 96,
    },
  };
  career.sortieIndex = 4;
  career.credits = 1268;
  career.featsEarned.push('water-wings', 'full-manifest');
  career.log.push('Sortie 4 — Veyra Landing: floodwater landing, full cargo (+628 cr)');
  screen = 'debrief';
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  initAudio();
  keys.add(key === ' ' ? 'space' : key);
  if (shotMode) return;
  if (screen === 'map') {
    if (key === 'enter') startSortie();
    if (key === 'c') {
      const i = AIRCRAFT.findIndex((a) => a.id === career.aircraftId);
      career.aircraftId = AIRCRAFT[(i + 1) % AIRCRAFT.length].id;
      saveSeason();
    }
  } else if (screen === 'flight') {
    if (key === ' ') dropCargo();
  } else if (screen === 'decision') {
    if (key === '1') chooseDecision('water');
    if (key === '2') chooseDecision('divert');
  } else if (screen === 'debrief') {
    if (key === 'enter') {
      if (career.sortieIndex >= SORTIES.length) {
        const keepAircraft = career.aircraftId;
        career = newCareer(); career.aircraftId = keepAircraft;
        damage = newDamageState(aircraft());
      }
      screen = 'map'; saveSeason();
    }
    if (key === 'r') {
      const repaired = repairAll(damage, career.credits, career.ownedRefits);
      career.credits -= repaired.paid;
      saveSeason();
    }
    const shopIndex = Number(key) - 1;
    if (shopIndex >= 0 && shopIndex < 6) {
      const shop = refitShopWindow(career.ownedRefits, career.credits, 6);
      if (shop[shopIndex]) {
        const bought = buyRefit(career.ownedRefits, career.credits, shop[shopIndex].id);
        if (bought.ok) {
          career.ownedRefits = bought.ownedRefits;
          career.credits = bought.credits;
          featChime(); saveSeason();
        }
      }
    }
  }
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase() === ' ' ? 'space' : event.key.toLowerCase());
});
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  mouseSteer = { bank: Math.max(-1, Math.min(1, nx * 1.4)), pitch: Math.max(-1, Math.min(1, -ny * 1.2)), active: true };
});
canvas.addEventListener('click', () => { initAudio(); if (screen === 'map' && !shotMode) startSortie(); });

loadSeason();
if (shotMode) stageShot(Number(shotMode) || 1);
statusEl.textContent = 'FLOODLINE season map. Press Enter to take off.';
window.__floodline = { get screen() { return screen; }, summary: () => careerSummary(career) };
if (params.get('autotest') === 'enter') {
  setTimeout(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    document.title = `FLOODLINE autotest screen=${screen}`;
    statusEl.textContent = `autotest screen=${screen}`;
  }, 60);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    clock += dt;
    if (screen === 'flight') updateFlight(dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
