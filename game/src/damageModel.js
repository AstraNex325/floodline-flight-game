// damageModel.js — seven aircraft parts, each with its own health, failure
// effect and repair price. Floodwater debris, hard landings and crosswind
// gusts all write here; the HUD damage panel and the turnaround read here.

export const DAMAGE_PARTS = [
  { id: 'hull', name: 'Hull', failure: 'taking on water' },
  { id: 'propeller', name: 'Propeller', failure: 'thrust fading' },
  { id: 'engine', name: 'Engine', failure: 'power loss' },
  { id: 'leftWing', name: 'Left wing', failure: 'roll to port' },
  { id: 'rightWing', name: 'Right wing', failure: 'roll to starboard' },
  { id: 'tail', name: 'Tail', failure: 'yaw wandering' },
  { id: 'floats', name: 'Floats', failure: 'water handling gone' },
];

export function newDamageState(aircraft) {
  const parts = {};
  for (const part of DAMAGE_PARTS) parts[part.id] = 100;
  return { parts, hullMax: aircraft ? aircraft.hull : 100 };
}

// Apply a named insult; returns the per-part damage actually dealt.
export function applyDamage(state, kind, severity, ownedRefits = []) {
  const dealt = {};
  const hit = (id, amount) => {
    let dmg = Math.max(0, Math.round(amount));
    if (id === 'hull' && ownedRefits.includes('hull-plating')) dmg = Math.round(dmg * 0.65);
    state.parts[id] = Math.max(0, state.parts[id] - dmg);
    dealt[id] = (dealt[id] || 0) + dmg;
  };
  if (kind === 'debrisStrike') {
    hit('hull', severity * 1.6); hit('floats', severity); hit('propeller', severity * 0.5);
  } else if (kind === 'hardLanding') {
    hit('hull', severity); hit('floats', severity * 0.8); hit('tail', severity * 0.4);
  } else if (kind === 'waterSlam') {
    hit('hull', severity * 1.3); hit('leftWing', severity * 0.4); hit('rightWing', severity * 0.4);
  } else if (kind === 'gustStrike') {
    hit('leftWing', severity * 0.7); hit('tail', severity * 0.6);
  } else if (kind === 'overheat') {
    hit('engine', severity);
  } else if (kind === 'propStrike') {
    hit('propeller', severity * 1.8); hit('engine', severity * 0.5);
  }
  return dealt;
}

export function worstPart(state) {
  let worst = null;
  for (const part of DAMAGE_PARTS) {
    const health = state.parts[part.id];
    if (!worst || health < worst.health) worst = { ...part, health };
  }
  return worst;
}

export function damagePanelRows(state) {
  return DAMAGE_PARTS.map((part) => ({
    id: part.id, name: part.name, health: state.parts[part.id],
    band: state.parts[part.id] >= 75 ? 'good' : state.parts[part.id] >= 45 ? 'worn' : 'critical',
  }));
}

export function isAirworthy(state) {
  return state.parts.hull > 12 && state.parts.engine > 8 && state.parts.propeller > 8;
}

export function repairQuote(state, ownedRefits = []) {
  const rows = DAMAGE_PARTS
    .map((part) => ({ id: part.id, name: part.name, missing: 100 - state.parts[part.id] }))
    .filter((row) => row.missing > 0)
    .map((row) => {
      let cost = row.missing * 2;
      if (row.id === 'propeller' && ownedRefits.includes('spare-prop')) cost = 0;
      if (ownedRefits.includes('quick-turnaround')) cost = Math.round(cost / 2);
      return { ...row, cost };
    });
  return { rows, totalCost: rows.reduce((sum, r) => sum + r.cost, 0) };
}

export function repairAll(state, credits, ownedRefits = []) {
  const quote = repairQuote(state, ownedRefits);
  const paid = Math.min(credits, quote.totalCost);
  const fraction = quote.totalCost === 0 ? 1 : paid / quote.totalCost;
  for (const row of quote.rows) {
    state.parts[row.id] = Math.min(100, state.parts[row.id] + Math.round(row.missing * fraction));
  }
  return { paid, repairedParts: quote.rows.length, quote };
}
