// flightRecorder.js — the trace the debrief draws: altitude, speed, heading,
// fuel and the moments that mattered (drop, decision, touchdown), sampled
// through both stages of a sortie.

export function newFlightRecorder() {
  return { samples: [], events: [] };
}

export function recorderSample(recorder, t, flight) {
  recorder.samples.push({
    t: Math.round(t * 10) / 10,
    altFt: Math.round(flight.altFt), speedKt: Math.round(flight.speedKt),
    headingDeg: Math.round(flight.headingDeg), fuelLitres: Math.round(flight.fuelLitres),
  });
  if (recorder.samples.length > 900) recorder.samples.splice(0, recorder.samples.length - 900);
  return recorder;
}

export function recorderEvent(recorder, t, label) {
  recorder.events.push({ t: Math.round(t * 10) / 10, label });
  return recorder;
}

// A compact polyline summary for the debrief chart and the sim tests.
export function recorderTrace(recorder) {
  const s = recorder.samples;
  if (s.length === 0) return { points: [], maxAltFt: 0, minFuelLitres: 0, durationS: 0, events: [] };
  return {
    points: s.map((p) => ({ t: p.t, altFt: p.altFt, speedKt: p.speedKt })),
    maxAltFt: Math.max(...s.map((p) => p.altFt)),
    minFuelLitres: Math.min(...s.map((p) => p.fuelLitres)),
    durationS: s[s.length - 1].t - s[0].t,
    events: recorder.events.slice(),
  };
}

// Seed a believable trace for staged debriefs and tests: climb, cruise, descend
// to the flooded town, climb away, descend home.
export function seededRecorderTrace() {
  const recorder = newFlightRecorder();
  const profile = [
    [0, 0, 0], [18, 640, 88], [42, 1480, 112], [78, 1620, 116], [112, 940, 98],
    [128, 420, 76], [140, 60, 58], [168, 880, 104], [205, 1540, 114], [238, 720, 92],
    [262, 180, 68], [276, 0, 0],
  ];
  for (const [t, altFt, speedKt] of profile) {
    recorderSample(recorder, t, { altFt, speedKt, headingDeg: 84, fuelLitres: 300 - t * 0.62 });
  }
  recorderEvent(recorder, 128, 'flood decision: water landing');
  recorderEvent(recorder, 140, 'touchdown on floodwater');
  recorderEvent(recorder, 276, 'home at Port Sella');
  return recorder;
}
