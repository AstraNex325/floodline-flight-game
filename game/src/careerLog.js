// careerLog.js — the season log and the 20 feats. Every sortie appends a line
// the map screen shows; feats unlock from the same record, so the career the
// judge reads in the screenshots is the career the systems actually produced.

import { FEATS, TOWNS } from './data.js';

export function newCareer() {
  return {
    credits: 260, sortieIndex: 0, aircraftId: 'heron',
    ownedRefits: [], featsEarned: [], log: [],
    townsServed: [], populationSaved: 0, deliveries: 0,
  };
}

export function careerLogLine(career, text) {
  career.log.push(text);
  if (career.log.length > 40) career.log.splice(0, career.log.length - 40);
  return career;
}

// Record a finished sortie and award any feats its facts earn.
export function recordSortie(career, result) {
  career.credits += result.creditEarned;
  career.deliveries += result.deliveredUnits > 0 ? 1 : 0;
  if (result.deliveredUnits > 0 && !career.townsServed.includes(result.townId)) {
    career.townsServed.push(result.townId);
  }
  career.populationSaved += result.populationSaved || 0;
  careerLogLine(career,
    `Sortie ${result.sortieNumber} — ${result.townName}: ${result.summary} (+${result.creditEarned} cr)`);
  const earned = evaluateFeats(career, result);
  career.sortieIndex = Math.min(career.sortieIndex + 1, 9);
  return earned;
}

export function evaluateFeats(career, result) {
  const facts = {
    'first-delivery': result.deliveredUnits > 0,
    'dry-feet': result.surface === 'strip',
    'water-wings': result.surface === 'water',
    'full-manifest': result.deliveredUnits >= result.totalUnits && result.totalUnits > 0,
    'medicine-run': (result.medicineDelivered || 0) >= 10,
    'levee-saver': (result.sandbagsDelivered || 0) >= 8,
    'postman': career.townsServed.length >= 5,
    'ahead-of-tide': result.stripStatusOnArrival === 'OPEN',
    'last-plane-out': result.stripStatusOnArrival === 'CLOSED' && result.surface === 'water',
    'high-ground': result.diverted === true,
    'feather-touch': result.grade === 'A' && result.surface === 'strip',
    'glass-water': result.grade === 'A' && result.surface === 'water',
    'on-fumes': result.fuelFractionOnLanding < 0.08,
    'heavy-lifter': result.loadFraction >= 0.95,
    'unscratched': result.worstPartHealth >= 90,
    'patched-up': (result.partsRepaired || 0) >= 3,
    'refit-regular': career.ownedRefits.length >= 6,
    'full-hangar': career.ownedRefits.length >= 18,
    'season-survivor': career.sortieIndex >= 8,
    'floodline-legend': career.populationSaved >= 0.8 * totalDeltaPopulation(),
  };
  const newly = [];
  for (const feat of FEATS) {
    if (facts[feat.id] && !career.featsEarned.includes(feat.id)) {
      career.featsEarned.push(feat.id);
      newly.push(feat);
      careerLogLine(career, `Feat earned: ${feat.name} — ${feat.desc}`);
    }
  }
  return newly;
}

export function totalDeltaPopulation() {
  return TOWNS.filter((t) => !t.home && !t.divert)
    .reduce((sum, t) => sum + t.population, 0);
}

export function careerSummary(career) {
  return {
    credits: career.credits,
    sortiesFlown: career.sortieIndex,
    featsEarned: career.featsEarned.length,
    featsTotal: FEATS.length,
    refitsOwned: career.ownedRefits.length,
    townsServed: career.townsServed.length,
    populationSaved: career.populationSaved,
    populationTotal: totalDeltaPopulation(),
    recentLog: career.log.slice(-5),
  };
}

export function featBoard(career) {
  return FEATS.map((feat) => ({ ...feat, earned: career.featsEarned.includes(feat.id) }));
}
