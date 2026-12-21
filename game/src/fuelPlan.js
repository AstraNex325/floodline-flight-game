// fuelPlan.js — the next sortie's fuel, planned on the season map before takeoff:
// distance out, distance home, a divert reserve to high ground, and what heavy
// cargo does to the burn. Running dry over floodwater is a career-log entry.

export function fuelCapacityLitres(aircraft, ownedRefits = []) {
  return aircraft.fuelLitres + (ownedRefits.includes('long-range-tank') ? 90 : 0);
}

export function fuelPlanForSortie({ aircraft, home, town, divertTown, manifest, ownedRefits = [] }) {
  const capacity = fuelCapacityLitres(aircraft, ownedRefits);
  const kmOut = Math.hypot(town.x - home.x, town.y - home.y);
  const kmHome = kmOut;
  const kmDivert = Math.hypot(town.x - divertTown.x, town.y - divertTown.y);
  const burnPerKm = 1.55 * (manifest ? manifest.fuelBurnFactor : 1) * (112 / aircraft.cruiseKt);
  const legOut = kmOut * burnPerKm;
  const legHome = kmHome * burnPerKm * 0.86; // lighter without cargo
  const reserve = kmDivert * burnPerKm + 26;
  const planned = Math.min(capacity, Math.round(legOut + legHome + reserve));
  return {
    capacityLitres: capacity,
    plannedLitres: planned,
    kmOut: Math.round(kmOut), kmHome: Math.round(kmHome), kmDivert: Math.round(kmDivert),
    legOutLitres: Math.round(legOut), legHomeLitres: Math.round(legHome),
    divertReserveLitres: Math.round(reserve),
    burnPerKm: Math.round(burnPerKm * 100) / 100,
    marginLitres: Math.round(capacity - (legOut + legHome + reserve)),
    verdict: capacity >= legOut + legHome + reserve ? 'PLAN HOLDS' : 'TIGHT — TRADE CARGO OR REFIT',
  };
}

// One tick of burn. Full throttle and heavy cargo drink; a holed tank leaks
// unless the self-sealing refit is fitted.
export function fuelBurnTick({ litres, throttle, manifest, tankHoled, ownedRefits = [] }, dtSeconds) {
  let rate = 0.028 + throttle * throttle * 0.11;
  if (manifest) rate *= manifest.fuelBurnFactor;
  if (tankHoled && !ownedRefits.includes('self-sealing-tanks')) rate += 0.05;
  return Math.max(0, litres - rate * dtSeconds * 10);
}

export function fuelGauge(litres, capacity) {
  const fraction = capacity > 0 ? litres / capacity : 0;
  return {
    litres: Math.round(litres), capacity,
    fraction: Math.round(fraction * 1000) / 1000,
    band: fraction > 0.35 ? 'good' : fraction > 0.15 ? 'low' : 'critical',
  };
}
