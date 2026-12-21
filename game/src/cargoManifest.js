// cargoManifest.js — medicine, sandbags and mail weighed against the aircraft.
// Cargo weight is not decoration: it lengthens the water takeoff run, raises the
// stall, burns fuel faster, and decides what a flooded town actually receives.

import { CARGO_KINDS } from './data.js';

export function cargoManifestFor(sortie, aircraft, ownedRefits = []) {
  const capacityKg = aircraft.cargoKg + (ownedRefits.includes('cargo-rollers') ? 120 : 0);
  const rows = CARGO_KINDS.map((kind) => {
    const units = sortie.cargo[kind.id] || 0;
    return {
      id: kind.id, name: kind.name, units,
      kg: units * kind.kgPerUnit,
      credit: units * kind.creditPerUnit,
      colour: kind.colour,
    };
  }).filter((row) => row.units > 0);
  const totalKg = rows.reduce((sum, r) => sum + r.kg, 0);
  const totalCredit = rows.reduce((sum, r) => sum + r.credit, 0);
  return {
    rows, totalKg, totalCredit, capacityKg,
    loadFraction: Math.round((totalKg / capacityKg) * 1000) / 1000,
    overweight: totalKg > capacityKg,
    // Heavy cargo on water: longer run, lazier climb, thirstier engine.
    waterTakeoffRunM: Math.round(420 + totalKg * 1.15),
    climbPenaltyFpm: Math.round(totalKg * 0.42),
    fuelBurnFactor: Math.round((1 + totalKg / 2600) * 1000) / 1000,
  };
}

// What the town receives for a delivery quality (1 = everything, intact).
export function deliveredCargo(manifest, quality) {
  const rows = manifest.rows.map((row) => ({
    ...row,
    deliveredUnits: Math.floor(row.units * quality),
    credit: Math.round(row.credit * quality),
  }));
  return {
    rows,
    deliveredUnits: rows.reduce((sum, r) => sum + r.deliveredUnits, 0),
    totalUnits: manifest.rows.reduce((sum, r) => sum + r.units, 0),
    credit: rows.reduce((sum, r) => sum + r.credit, 0),
  };
}

// Drop accuracy: distance from the ring, altitude and the guided chute.
export function dropQuality(distanceM, altitudeFt, ownedRefits = []) {
  let drift = distanceM + Math.max(0, altitudeFt - 600) * 0.09;
  if (ownedRefits.includes('drop-chute')) drift *= 0.5;
  if (drift <= 60) return 1;
  if (drift <= 140) return 0.85;
  if (drift <= 260) return 0.6;
  if (drift <= 450) return 0.35;
  return 0.1;
}
