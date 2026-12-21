// tideGauge.js — waterState for the HUD gauge: how deep the water stands at the
// destination, whether it is rising, and what that means for a water landing.

import { surgeDepthAtTown, evacuationPercent } from './floodFront.js';

export function tideGaugeReading(town, sortieNumber, tidePhase = 0.5) {
  const depthM = surgeDepthAtTown(town, sortieNumber);
  const rising = tidePhase < 0.62;
  const swingM = Math.sin(tidePhase * Math.PI * 2) * 0.28;
  const effectiveM = Math.round((depthM + swingM) * 100) / 100;
  return {
    town: town.name,
    depthM: effectiveM,
    trend: rising ? 'RISING' : 'FALLING',
    evacuationPercent: evacuationPercent(town, sortieNumber),
    waterState: waterStateForDepth(effectiveM),
    gaugeFraction: Math.max(0, Math.min(1, (effectiveM + 2) / 5)),
  };
}

export function waterStateForDepth(depthM) {
  if (depthM <= -1) return 'DRY STRIP';
  if (depthM <= 0.35) return 'STRIP AWASH';
  if (depthM <= 1.2) return 'FLOODWATER LANDING';
  if (depthM <= 2.4) return 'DEEP FLOOD — DEBRIS';
  return 'OPEN WATER — TOWN GONE';
}

// Debris density the hull meets on a water landing, softened by refits.
export function debrisStrikeChance(depthM, ownedRefits = []) {
  let chance = Math.min(0.85, 0.18 + Math.max(0, depthM) * 0.17);
  if (ownedRefits.includes('debris-guard')) chance *= 0.5;
  if (ownedRefits.includes('depth-sounder')) chance *= 0.75;
  return Math.round(chance * 1000) / 1000;
}
