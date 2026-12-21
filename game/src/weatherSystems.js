// weatherSystems.js — engineTemperature, crosswindModel, radioLog and
// maintenanceTurnaround: the smaller systems that make a sortie feel flown.
// Each reads the same flight state the HUD shows.

export function engineTemperature({ throttle, airspeedKt, ownedRefits = [], ambientC = 31 }) {
  let tempC = ambientC + 42 + throttle * throttle * 78 - Math.max(0, airspeedKt - 70) * 0.22;
  if (ownedRefits.includes('cowl-flaps')) tempC -= 18;
  if (ownedRefits.includes('oil-cooler')) tempC -= 14;
  tempC = Math.round(tempC);
  return {
    tempC,
    band: tempC < 118 ? 'good' : tempC < 138 ? 'hot' : 'overheat',
    warning: tempC >= 138 ? 'ENGINE OVERHEAT — throttle back' : tempC >= 118 ? 'engine hot' : '',
  };
}

export function crosswindModel({ windFromDeg, windKt, headingDeg, ownedRefits = [] }) {
  const relative = ((windFromDeg - headingDeg) * Math.PI) / 180;
  let crosswindKt = Math.sin(relative) * windKt;
  if (ownedRefits.includes('gust-damper')) crosswindKt *= 0.6;
  const headwindKt = Math.cos(relative) * windKt;
  return {
    crosswindKt: Math.round(crosswindKt * 10) / 10,
    headwindKt: Math.round(headwindKt * 10) / 10,
    driftDeg: Math.round(Math.atan2(crosswindKt, 90) * 180 / Math.PI * 10) / 10,
    label: `${Math.abs(Math.round(crosswindKt))} kt ${crosswindKt >= 0 ? 'stbd' : 'port'}`,
  };
}

// Deterministic delta weather per sortie: a sea breeze that freshens as the
// fronts arrive, so later sorties land in worse crosswinds.
export function sortieWeather(sortieNumber) {
  return {
    windFromDeg: (128 + sortieNumber * 17) % 360,
    windKt: 7 + sortieNumber * 1.6,
    visibilityKm: Math.max(6, 18 - sortieNumber),
  };
}

export function newRadioLog() { return { lines: [] }; }

export function radioCall(log, callsign, text) {
  log.lines.push(`${callsign}: ${text}`);
  if (log.lines.length > 6) log.lines.splice(0, log.lines.length - 6);
  return log;
}

export function townRadioLine(town, status, evacuationPercent) {
  if (status === 'CLOSED') {
    return `${town.name} to Floodline: strip is under water, ${evacuationPercent}% evacuated. ` +
      'Land on the flood beside the church tower if you can.';
  }
  if (status === 'AT RISK') {
    return `${town.name} to Floodline: water at the strip edge, ${evacuationPercent}% evacuated. Hurry.`;
  }
  return `${town.name} to Floodline: strip dry, ${evacuationPercent}% evacuated, ring is marked.`;
}

// Between sorties: repairs, refuel and the day the flood steals while you wait.
export function maintenanceTurnaround({ damageQuote, fuelLitres, capacityLitres, ownedRefits = [] }) {
  const fuelToAdd = Math.max(0, Math.round(capacityLitres - fuelLitres));
  const fuelCost = Math.round(fuelToAdd * 0.35);
  const days = ownedRefits.includes('quick-turnaround') ? 0.5 : 1;
  return {
    repairCost: damageQuote.totalCost,
    partsToRepair: damageQuote.rows.length,
    fuelToAddLitres: fuelToAdd,
    fuelCost,
    totalCost: damageQuote.totalCost + fuelCost,
    turnaroundDays: days,
    note: days < 1 ? 'Quick-turnaround kit: flying again by afternoon.'
      : 'A day on the slipway while the fronts advance.',
  };
}
