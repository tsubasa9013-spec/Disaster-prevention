(() => {
  // Educational shallow-water tsunami visualization. Not an operational forecast.
  const GRAVITY = 9.80665;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function waveSpeedKmS(waterDepthM) {
    return Math.sqrt(GRAVITY * clamp(Number(waterDepthM) || 4000, 100, 8000)) / 1000;
  }
  function travelRadiusKm(seconds, waterDepthM) {
    return Math.max(0, Number(seconds) || 0) * waveSpeedKmS(waterDepthM);
  }
  function heightAtDistance(sourceHeightM, distanceKm, attenuationKm) {
    const h = clamp(Number(sourceHeightM) || 0, 0, 20);
    const d = Math.max(0, Number(distanceKm) || 0);
    const scale = Math.max(30, Number(attenuationKm) || 600);
    return h * Math.exp(-d / scale);
  }
  function alertLevel(heightM) {
    if (heightM > 3) return { code: "major", label: "大津波警報", detail: "予想高さ 3m超" };
    if (heightM > 1) return { code: "warning", label: "津波警報", detail: "予想高さ 1m超～3m" };
    if (heightM >= 0.2) return { code: "advisory", label: "津波注意報", detail: "予想高さ 0.2m以上～1m" };
    return { code: "forecast", label: "津波予報", detail: "予想高さ 0.2m未満" };
  }
  function linkedSourceHeight(source) {
    // Heuristic scenario input only: magnitude/depth are not enough for real tsunami prediction.
    const magnitude = clamp(Number(source.mag) || 5, 1, 9.9);
    const depth = clamp(Number(source.depth) || 0, 0, 700);
    return clamp(Math.pow(10, (magnitude - 7.0) * 0.65) * Math.exp(-depth / 90) * 1.5, 0.1, 12);
  }
  window.TsunamiModel = { waveSpeedKmS, travelRadiusKm, heightAtDistance, alertLevel, linkedSourceHeight };
})();