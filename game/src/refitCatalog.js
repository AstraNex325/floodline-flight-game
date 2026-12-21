// refitCatalog.js — the 18-refit shop between sorties. Credits earned delivering
// cargo buy capability in the exact system that hurt last sortie: hull plating
// after a debris strike, a long-range tank after a tight fuel plan, and so on.

import { REFITS } from './data.js';

export function refitCatalog(ownedRefits = [], credits = 0) {
  return REFITS.map((refit) => ({
    ...refit,
    owned: ownedRefits.includes(refit.id),
    affordable: credits >= refit.cost,
  }));
}

export function buyRefit(ownedRefits, credits, refitId) {
  const refit = REFITS.find((r) => r.id === refitId);
  if (!refit) return { ok: false, reason: 'unknown refit', credits, ownedRefits };
  if (ownedRefits.includes(refitId)) return { ok: false, reason: 'already fitted', credits, ownedRefits };
  if (credits < refit.cost) return { ok: false, reason: 'not enough credits', credits, ownedRefits };
  return {
    ok: true, reason: `fitted ${refit.name}`,
    credits: credits - refit.cost,
    ownedRefits: [...ownedRefits, refitId],
  };
}

// The shop window shown at debrief: unowned refits the pilot can nearly afford
// first, so the choice on screen is always a real one.
export function refitShopWindow(ownedRefits, credits, count = 6) {
  return refitCatalog(ownedRefits, credits)
    .filter((r) => !r.owned)
    .sort((a, b) => (b.affordable - a.affordable) || (a.cost - b.cost))
    .slice(0, count);
}

export function refitCount() { return REFITS.length; }
