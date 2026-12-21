// landingGrade.js — every arrival is graded, strip or floodwater. Touchdown
// sink, speed, alignment and crosswind all count; a water landing beside a
// drowning town can still earn an A, and the debrief says exactly why.

export function landingGrade({ sinkFpm, speedKt, alignmentDeg, crosswindKt, surface, ownedRefits = [] }) {
  let score = 100;
  const notes = [];
  const sinkPenalty = Math.max(0, (Math.abs(sinkFpm) - 180) / 9);
  score -= sinkPenalty;
  if (sinkPenalty > 12) notes.push(`firm arrival, ${Math.round(Math.abs(sinkFpm))} fpm sink`);
  else if (Math.abs(sinkFpm) <= 180) notes.push('feathered onto the surface');
  const speedPenalty = Math.max(0, (speedKt - 62) * 0.9);
  score -= speedPenalty;
  if (speedPenalty > 10) notes.push(`fast at ${Math.round(speedKt)} kt`);
  const alignPenalty = Math.abs(alignmentDeg) * 0.8;
  score -= alignPenalty;
  if (alignPenalty > 8) notes.push(`${Math.round(Math.abs(alignmentDeg))}° off the strip heading`);
  const windPenalty = Math.max(0, (Math.abs(crosswindKt) - 8) * 0.7);
  score -= windPenalty;
  if (windPenalty > 6) notes.push(`crosswind ${Math.round(Math.abs(crosswindKt))} kt across the hull`);
  if (surface === 'water') {
    score -= 4;
    notes.push('floodwater arrival, debris watch');
    if (ownedRefits.includes('water-rudder')) { score += 6; notes.push('water rudder kept her straight'); }
    if (ownedRefits.includes('depth-sounder')) { score += 3; notes.push('depth sounder found the shallows'); }
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = score >= 88 ? 'A' : score >= 74 ? 'B' : score >= 58 ? 'C' : score >= 40 ? 'D' : 'E';
  return {
    grade, score, surface,
    metrics: {
      sinkFpm: Math.round(sinkFpm), speedKt: Math.round(speedKt),
      alignmentDeg: Math.round(alignmentDeg), crosswindKt: Math.round(crosswindKt),
    },
    notes,
    damageSeverity: grade === 'A' || grade === 'B' ? 0 : grade === 'C' ? 4 : grade === 'D' ? 10 : 20,
  };
}

export function gradeLabel(grade, surface) {
  const kind = surface === 'water' ? 'water landing' : 'strip landing';
  return { A: `A — textbook ${kind}`, B: `B — tidy ${kind}`, C: `C — firm ${kind}`,
    D: `D — rough ${kind}`, E: `E — survived the ${kind}` }[grade] || grade;
}
