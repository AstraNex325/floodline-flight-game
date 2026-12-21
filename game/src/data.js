// data.js — the Miren Delta season, as data. Every number in the title is counted
// from these tables: 9 sorties x 2 stages, 3 flood fronts, 18 refits, 20 feats.

export const GAME_TITLE =
  'FLOODLINE: 9 sorties, 18 stages, 3 flood fronts, 18 refits, 20 feats — ' +
  'flying medicine and sandbags to the Miren Delta towns ahead of the rising water';

// Three amphibian aircraft. Distinct trade-offs: cargo vs speed vs hull strength.
export const AIRCRAFT = [
  { id: 'heron', name: 'Sella Heron', role: 'balanced relief amphibian', cruiseKt: 112,
    cargoKg: 900, fuelLitres: 340, hull: 100, climbFpm: 780, waterHandling: 0.82,
    colour: '#f4f7f5', stripe: '#0e7c86', blurb: 'The delta workhorse. Forgiving on water.' },
  { id: 'otter', name: 'Kessa Otter', role: 'heavy hauler, armoured hull', cruiseKt: 94,
    cargoKg: 1240, fuelLitres: 420, hull: 140, climbFpm: 560, waterHandling: 0.68,
    colour: '#fdf3e0', stripe: '#d95f26', blurb: 'Carries a town on its back. Slow, tough.' },
  { id: 'swift', name: 'Veyra Swift', role: 'fast courier, fragile hull', cruiseKt: 138,
    cargoKg: 560, fuelLitres: 260, hull: 72, climbFpm: 1040, waterHandling: 0.94,
    colour: '#eef4ff', stripe: '#2456c8', blurb: 'Beats the tide by minutes. Mind the debris.' },
];

// Delta towns and strips on a 100 x 70 km season map. elevationM decides how much
// water a strip tolerates before the fronts close it; population drives evacuation.
export const TOWNS = [
  { id: 'port-sella', name: 'Port Sella', x: 13, y: 36, elevationM: 14, population: 4200, home: true, roof: '#c8543c' },
  { id: 'high-kestrel', name: 'High Kestrel', x: 25, y: 13, elevationM: 22, population: 900, divert: true, roof: '#8a6d3b' },
  { id: 'brinewick', name: 'Brinewick', x: 33, y: 52, elevationM: 3.1, population: 2600, roof: '#d96f32' },
  { id: 'sarro-bend', name: 'Sarro Bend', x: 45, y: 63, elevationM: 2.4, population: 1800, roof: '#b8452e' },
  { id: 'ostrelle', name: 'Ostrelle', x: 48, y: 29, elevationM: 3.8, population: 3100, roof: '#e08a3c' },
  { id: 'tammer-flats', name: 'Tammer Flats', x: 59, y: 53, elevationM: 1.9, population: 1500, roof: '#c8543c' },
  { id: 'veyra-landing', name: 'Veyra Landing', x: 67, y: 35, elevationM: 2.8, population: 2900, roof: '#d95f26' },
  { id: 'mirecourt', name: 'Mirecourt', x: 71, y: 15, elevationM: 3.4, population: 1200, roof: '#a86a34' },
  { id: 'collis-ferry', name: 'Collis Ferry', x: 78, y: 58, elevationM: 1.6, population: 2100, roof: '#b8452e' },
  { id: 'ondine-marsh', name: 'Ondine Marsh', x: 84, y: 25, elevationM: 2.1, population: 980, roof: '#e08a3c' },
  { id: 'pell-quay', name: 'Pell Quay', x: 92, y: 45, elevationM: 1.3, population: 3400, roof: '#c8543c' },
];

export const townById = (id) => TOWNS.find((t) => t.id === id);
export const HOME_TOWN = TOWNS[0];
export const DIVERT_TOWN = TOWNS[1];

// Three named flood fronts. Each is a line sweeping the delta: `reach` is how far
// (in map km along its axis) the water has come by a given sortie, and a strip
// closes when the water depth at its elevation passes the wading limit.
export const FLOOD_FRONTS = [
  { id: 'kessa-surge', name: 'Kessa River surge', axis: 'y', from: 70, direction: -1,
    baseReach: 8, advancePerSortie: 4.4, waterRiseM: 0.85, colour: '#1b9aaa' },
  { id: 'miren-channel', name: 'Miren main channel', axis: 'x', from: 100, direction: -1,
    baseReach: 10, advancePerSortie: 5.8, waterRiseM: 0.72, colour: '#1282a2' },
  { id: 'salt-tide', name: 'Salt tide push', axis: 'diag', from: 118, direction: -1,
    baseReach: 16, advancePerSortie: 6.6, waterRiseM: 0.95, colour: '#06a8a0' },
];

// Cargo kinds: medicine is light and urgent, sandbags are heavy and save levees,
// mail is light and keeps a town's morale (and its evacuation orderly).
export const CARGO_KINDS = [
  { id: 'medicine', name: 'Medicine crates', kgPerUnit: 18, creditPerUnit: 42, colour: '#e23b3b' },
  { id: 'sandbags', name: 'Sandbag pallets', kgPerUnit: 64, creditPerUnit: 30, colour: '#c9a35c' },
  { id: 'mail', name: 'Mail sacks', kgPerUnit: 9, creditPerUnit: 14, colour: '#3b6fe2' },
];

// The 9-sortie season. Stage 1 flies the cargo out; stage 2 brings the aircraft
// home (or to high ground). Later sorties meet deeper water and fuller evacuations.
export const SORTIES = [
  { n: 1, town: 'brinewick', cargo: { medicine: 6, sandbags: 3, mail: 4 }, note: 'First water in the Brinewick lanes.' },
  { n: 2, town: 'ostrelle', cargo: { medicine: 8, sandbags: 2, mail: 6 }, note: 'Ostrelle clinic is out of insulin.' },
  { n: 3, town: 'sarro-bend', cargo: { medicine: 5, sandbags: 6, mail: 3 }, note: 'The Sarro levee is weeping.' },
  { n: 4, town: 'veyra-landing', cargo: { medicine: 9, sandbags: 4, mail: 5 }, note: 'Veyra strip is awash at high tide.' },
  { n: 5, town: 'tammer-flats', cargo: { medicine: 7, sandbags: 7, mail: 2 }, note: 'Tammer Flats: sandbags or surrender.' },
  { n: 6, town: 'mirecourt', cargo: { medicine: 10, sandbags: 3, mail: 8 }, note: 'Mirecourt is cut off by road.' },
  { n: 7, town: 'collis-ferry', cargo: { medicine: 8, sandbags: 8, mail: 4 }, note: 'The ferry is gone. You are the ferry.' },
  { n: 8, town: 'ondine-marsh', cargo: { medicine: 11, sandbags: 5, mail: 6 }, note: 'Ondine Marsh, last dry roofs.' },
  { n: 9, town: 'pell-quay', cargo: { medicine: 12, sandbags: 9, mail: 7 }, note: 'Pell Quay. Everything, before the tide.' },
];

export const STAGES_PER_SORTIE = 2;
export const TOTAL_STAGES = SORTIES.length * STAGES_PER_SORTIE;

// 18 refits, bought with relief credits between sorties. Each names the system it
// feeds, so the shop, the damage model and the fuel plan all read the same table.
export const REFITS = [
  { id: 'hull-plating', name: 'Hull plating', cost: 180, system: 'damageModel', effect: '+35 hull strength' },
  { id: 'debris-guard', name: 'Debris guard rails', cost: 140, system: 'damageModel', effect: 'halves floodwater debris strikes' },
  { id: 'self-sealing-tanks', name: 'Self-sealing tanks', cost: 160, system: 'fuelPlan', effect: 'fuel leaks seal themselves' },
  { id: 'long-range-tank', name: 'Long-range tank', cost: 200, system: 'fuelPlan', effect: '+90 L fuel capacity' },
  { id: 'cargo-rollers', name: 'Cargo rollers', cost: 110, system: 'cargoManifest', effect: '+120 kg cargo capacity' },
  { id: 'drop-chute', name: 'Guided drop chute', cost: 150, system: 'cargoManifest', effect: 'drops drift half as far' },
  { id: 'tide-radar', name: 'Tide radar', cost: 170, system: 'tideGauge', effect: 'front closures forecast 1 sortie early' },
  { id: 'depth-sounder', name: 'Depth sounder', cost: 130, system: 'tideGauge', effect: 'water landings read the shallows' },
  { id: 'cowl-flaps', name: 'Cowl flaps', cost: 100, system: 'engineTemperature', effect: 'engine runs 18 C cooler' },
  { id: 'oil-cooler', name: 'Oil cooler', cost: 150, system: 'engineTemperature', effect: 'full throttle without overheating' },
  { id: 'gust-damper', name: 'Gust damper', cost: 140, system: 'crosswindModel', effect: 'crosswind push cut by 40%' },
  { id: 'big-rudder', name: 'Enlarged rudder', cost: 120, system: 'crosswindModel', effect: 'sharper turns at low speed' },
  { id: 'radio-relay', name: 'Radio relay set', cost: 90, system: 'radioLog', effect: 'towns report evacuation live' },
  { id: 'recorder-plus', name: 'Recorder plus', cost: 80, system: 'flightRecorder', effect: 'trace grades every input' },
  { id: 'quick-turnaround', name: 'Quick-turnaround kit', cost: 130, system: 'maintenanceTurnaround', effect: 'repairs cost half, take half a day' },
  { id: 'spare-prop', name: 'Spare propeller', cost: 160, system: 'maintenanceTurnaround', effect: 'prop strikes repaired free' },
  { id: 'water-rudder', name: 'Water rudder', cost: 110, system: 'landingGrade', effect: 'water landings grade one step kinder' },
  { id: 'flare-kit', name: 'Flare + marker kit', cost: 70, system: 'landingGrade', effect: 'target ring visible from twice as far' },
];

// 20 feats for the career log. Each has a check the career log can evaluate.
export const FEATS = [
  { id: 'first-delivery', name: 'First delivery', desc: 'Deliver cargo to any town' },
  { id: 'dry-feet', name: 'Dry feet', desc: 'Land on a strip, not the water' },
  { id: 'water-wings', name: 'Water wings', desc: 'Land on floodwater beside a town' },
  { id: 'full-manifest', name: 'Full manifest', desc: 'Deliver every unit on the manifest' },
  { id: 'medicine-run', name: 'Medicine run', desc: 'Deliver 10 medicine crates in a sortie' },
  { id: 'levee-saver', name: 'Levee saver', desc: 'Deliver 8 sandbag pallets in a sortie' },
  { id: 'postman', name: 'Delta postman', desc: 'Deliver mail to 5 different towns' },
  { id: 'ahead-of-tide', name: 'Ahead of the tide', desc: 'Reach a town before its strip closes' },
  { id: 'last-plane-out', name: 'Last plane out', desc: 'Deliver to a CLOSED town by water' },
  { id: 'high-ground', name: 'High ground', desc: 'Divert to High Kestrel and save the crew' },
  { id: 'feather-touch', name: 'Feather touch', desc: 'Earn an A landing grade' },
  { id: 'glass-water', name: 'Glass water', desc: 'Earn an A water-landing grade' },
  { id: 'on-fumes', name: 'On fumes', desc: 'Land home with under 8% fuel' },
  { id: 'heavy-lifter', name: 'Heavy lifter', desc: 'Take off within 5% of max cargo weight' },
  { id: 'unscratched', name: 'Unscratched', desc: 'Finish a sortie with no part below 90%' },
  { id: 'patched-up', name: 'Patched up', desc: 'Repair 3 parts in one turnaround' },
  { id: 'refit-regular', name: 'Refit regular', desc: 'Own 6 refits' },
  { id: 'full-hangar', name: 'Full hangar', desc: 'Own all 18 refits' },
  { id: 'season-survivor', name: 'Season survivor', desc: 'Fly all 9 sorties' },
  { id: 'floodline-legend', name: 'Floodline legend', desc: 'Save 80% of the delta population' },
];
