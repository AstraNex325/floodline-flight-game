// floodFront.js — the three named flood fronts and the choice they force.
// A front is a sweeping line; when the water it carries stands deeper than a
// strip's elevation allows, that strip CLOSES, and the sortie's destination
// becomes a priced decision instead of a landing.

import { FLOOD_FRONTS, TOWNS, townById, DIVERT_TOWN } from './data.js';

// How far (map km along its axis) a front's water has reached by a sortie.
export function floodFrontReach(front, sortieNumber) {
  return front.baseReach + front.advancePerSortie * (sortieNumber - 1);
}

// A town's coordinate along a front's axis: the value the water must pass.
export function townAxisPosition(front, town) {
  if (front.axis === 'x') return town.x;
  if (front.axis === 'y') return town.y;
  return (town.x + town.y) * 0.72; // diagonal salt-tide axis
}

// Water depth standing on a town at a sortie: fronts that have passed it add
// their rise, less the town's elevation. Negative means dry ground.
export function waterDepthAtTown(town, sortieNumber) {
  if (town.home || town.divert) return -town.elevationM;
  let depth = -town.elevationM;
  for (const front of FLOOD_FRONTS) {
    const waterline = front.from + front.direction * floodFrontReach(front, sortieNumber);
    const passed = front.direction < 0
      ? townAxisPosition(front, town) > waterline
      : townAxisPosition(front, town) < waterline;
    if (passed) {
      const overshoot = Math.abs(townAxisPosition(front, town) - waterline);
      depth += front.waterRiseM * (1 + Math.min(overshoot, 30) / 18);
    }
  }
  return Math.round(depth * 100) / 100;
}

// Strip status for the season map chips: OPEN, AT RISK (closes within a sortie),
// or CLOSED (water over the strip — land on the floodwater or divert).
export function stripStatus(town, sortieNumber) {
  const depth = waterDepthAtTown(town, sortieNumber);
  if (depth > 0.35) return 'CLOSED';
  const nextDepth = waterDepthAtTown(town, sortieNumber + 1);
  if (depth > -0.6 || nextDepth > 0.35) return 'AT RISK';
  return 'OPEN';
}

export function stripStatusBoard(sortieNumber) {
  return TOWNS.map((town) => ({
    town: town.id, name: town.name,
    status: stripStatus(town, sortieNumber),
    depthM: waterDepthAtTown(town, sortieNumber),
  }));
}

// Evacuation climbs with water depth: a dry town waits, a drowned one empties.
// (Defined below surgeDepthAtTown's inputs; uses the en-route surge depth so a
// town flooding under you evacuates while you watch.)
export function evacuationPercent(town, sortieNumber) {
  const depth = surgeDepthAtTown(town, sortieNumber);
  if (depth <= -1) return 4;
  const pct = 18 + depth * 34;
  return Math.max(4, Math.min(97, Math.round(pct)));
}

// From sortie 4 the tide surge arrives while you are en route: a strip that was
// merely AT RISK on the map is under water by the time you reach it. That is the
// moment the disaster choice appears, mid-flight, with the town in sight.
export function surgeDepthAtTown(town, sortieNumber) {
  const depth = waterDepthAtTown(town, sortieNumber);
  if (town.home || town.divert || sortieNumber < 4) return depth;
  return Math.max(depth, Math.round((0.9 + (sortieNumber - 4) * 0.22) * 100) / 100);
}

export function destinationFloodsEnRoute(town, sortieNumber) {
  return surgeDepthAtTown(town, sortieNumber) > 0.35 &&
    stripStatus(town, sortieNumber) !== 'CLOSED';
}

// The disaster choice, priced before the player commits (keys 1 / 2 in flight).
// Landing on the floodwater delivers everything but risks hull and parts to
// debris; diverting to high ground burns fuel and time while the town evacuates.
export function divertOptions({ town, sortieNumber, cargoValue, fuelLitres, distanceHomeKm }) {
  const depth = Math.max(0, surgeDepthAtTown(town, sortieNumber));
  const evac = evacuationPercent(town, sortieNumber);
  const debrisRisk = Math.min(0.85, 0.22 + depth * 0.16);
  const divertKm = Math.hypot(town.x - DIVERT_TOWN.x, town.y - DIVERT_TOWN.y);
  return {
    town: town.name,
    depthM: depth,
    evacuationPercent: evac,
    waterLanding: {
      key: '1', label: 'LAND ON THE FLOODWATER',
      cargoDeliveredPercent: 100,
      credit: cargoValue,
      debrisRiskPercent: Math.round(debrisRisk * 100),
      expectedHullDamage: Math.round(6 + depth * 9),
      note: 'Full cargo to the rooftops. Debris in the water can tear the hull.',
    },
    divert: {
      key: '2', label: 'DIVERT TO HIGH GROUND',
      destination: DIVERT_TOWN.name,
      extraKm: Math.round(divertKm),
      extraFuelLitres: Math.round(divertKm * 1.9),
      cargoDeliveredPercent: 35,
      credit: Math.round(cargoValue * 0.35),
      evacuationAfterPercent: Math.min(99, evac + 22),
      fuelAfterLitres: Math.max(0, Math.round(fuelLitres - divertKm * 1.9)),
      note: 'Safe strip, partial credit. The town evacuates without its medicine.',
    },
    distanceHomeKm: Math.round(distanceHomeKm),
  };
}

// Water depth at any map point (for painting floodwater on the ground), using a
// typical delta elevation where no town stands.
export function waterDepthAtPoint(x, y, sortieNumber) {
  return waterDepthAtTown({ x, y, elevationM: 2.3 }, sortieNumber);
}

export function frontSummary(sortieNumber) {
  return FLOOD_FRONTS.map((front) => ({
    name: front.name,
    reachKm: Math.round(floodFrontReach(front, sortieNumber) * 10) / 10,
    colour: front.colour,
  }));
}

export { townById };
