(() => {
// Earthquake model for the Disaster Prevention Lab.
// This is an educational approximation, not the JMA operational calculation.

const WAVE_SPEEDS = Object.freeze({ p: 6.0, s: 3.5 }); // km/s, simplified average values
const INTENSITY_THRESHOLDS = Object.freeze([0.5, 1.5, 2.5, 3.5, 4.5, 5.0, 5.5, 6.0, 6.5]);
const INTENSITY_LABELS = Object.freeze(["0", "1", "2", "3", "4", "5弱", "5強", "6弱", "6強", "7"]);
const SOURCE_COLORS = Object.freeze(["#e04f63", "#8a62d6", "#2d94c7", "#d28a31", "#299c80", "#cb5caa", "#738c3d", "#657caa"]);

const EARTH_RADIUS_KM = 6371.0088;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smoothstep = (value) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(clamp(a, 0, 1)));
}

function hypocentralDistanceKm(source, lat, lon) {
  const horizontal = haversineKm(source.lat, source.lon, lat, lon);
  return Math.hypot(horizontal, Math.max(0, Number(source.depth) || 0));
}

/**
 * Si & Midorikawa (1999) / JMA EEW-style simplified PGV estimate.
 * Input magnitude is treated as JMA magnitude Mjma. The reference site is
 * stiff ground (Vs30 ~= 600 m/s); no local site amplification is applied.
 */
function estimatePeakPgv(source, lat, lon) {
  const mjma = clamp(Number(source.mag) || 0, 1, 9.9);
  const depth = clamp(Number(source.depth) || 0, 0, 700);
  const mw = mjma - 0.171;
  const hypocentralDistance = hypocentralDistanceKm(source, lat, lon);
  const estimatedFaultLength = 10 ** (0.5 * mw - 1.85);
  const faultDistance = Math.max(3, hypocentralDistance - estimatedFaultLength / 2);

  const logPgv600 = 0.58 * mw
    + 0.0038 * depth
    - 1.29
    - Math.log10(faultDistance + 0.0028 * (10 ** (0.5 * mw)))
    - 0.002 * faultDistance;

  const pgv600 = 10 ** logPgv600;
  return {
    pgv: pgv600 * 0.9,
    pgv600,
    hypocentralDistance,
    faultDistance,
    mw
  };
}

function estimatedIntensityFromPgv(pgv) {
  if (!Number.isFinite(pgv) || pgv <= 0) return -1;
  return 2.68 + 1.72 * Math.log10(pgv);
}

function intensityIndex(intensity) {
  if (!Number.isFinite(intensity) || intensity < 0.5) return -1;
  for (let i = 0; i < INTENSITY_THRESHOLDS.length; i += 1) {
    if (intensity < INTENSITY_THRESHOLDS[i]) return i;
  }
  return 9;
}

function intensityLabel(intensity) {
  const index = intensityIndex(intensity);
  return index < 0 ? "0未満" : INTENSITY_LABELS[index];
}

function waveRadiusKm(elapsedSeconds, depthKm, velocityKmPerSecond) {
  if (elapsedSeconds <= 0) return 0;
  const travelDistance = elapsedSeconds * velocityKmPerSecond;
  if (travelDistance <= depthKm) return 0;
  return Math.sqrt(travelDistance ** 2 - depthKm ** 2);
}

/**
 * A smooth time envelope for visualising the arrival and decay of shaking.
 * The peak PGV is empirical; the envelope is a display approximation.
 */
function currentPgvForSource(source, lat, lon, simulationTimeSeconds) {
  const age = simulationTimeSeconds - Math.max(0, Number(source.delay) || 0);
  if (age <= 0) return 0;

  const distance = hypocentralDistanceKm(source, lat, lon);
  const pArrival = distance / WAVE_SPEEDS.p;
  const sArrival = distance / WAVE_SPEEDS.s;
  if (age < sArrival) return 0;

  const peak = estimatePeakPgv(source, lat, lon).pgv;
  const magnitude = clamp(Number(source.mag) || 5, 1, 9.9);
  const riseDuration = 7 + magnitude * 1.45;
  const strongMotionDuration = 18 + magnitude * 5.5;
  const sinceS = age - sArrival;

  const rise = smoothstep(sinceS / riseDuration);
  const decayStart = riseDuration + strongMotionDuration;
  const decay = sinceS <= decayStart
    ? 1
    : 1 - smoothstep((sinceS - decayStart) / (24 + magnitude * 2.5));

  return peak * rise * decay;
}

function combinedCurrentPgv(sources, lat, lon, simulationTimeSeconds) {
  let squaredSum = 0;
  for (const source of sources) {
    const pgv = currentPgvForSource(source, lat, lon, simulationTimeSeconds);
    squaredSum += pgv * pgv;
  }
  return Math.sqrt(squaredSum);
}

function currentIntensityAt(sources, lat, lon, simulationTimeSeconds) {
  return estimatedIntensityFromPgv(combinedCurrentPgv(sources, lat, lon, simulationTimeSeconds));
}

function formatSimulationTime(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const wholeSeconds = Math.floor(safeSeconds % 60);
  const tenths = Math.floor((safeSeconds % 1) * 10);
  return String(minutes).padStart(2, "0") + ":" + String(wholeSeconds).padStart(2, "0") + "." + tenths;
}


window.EarthquakeModel = {
  SOURCE_COLORS, WAVE_SPEEDS, INTENSITY_THRESHOLDS, INTENSITY_LABELS,
  haversineKm, hypocentralDistanceKm, estimatePeakPgv,
  estimatedIntensityFromPgv, intensityIndex, intensityLabel,
  waveRadiusKm, currentPgvForSource, combinedCurrentPgv,
  currentIntensityAt, formatSimulationTime
};
})();
