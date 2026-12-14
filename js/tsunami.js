(() => {
  // Simplified teaching model. It is not an operational tsunami forecast.
  const G = 9.80665;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
  const waveSpeedKmS = depth => Math.sqrt(G * clamp(depth, 100, 8000)) / 1000;
  const travelRadiusKm = (seconds, depth) => Math.max(0, Number(seconds) || 0) * waveSpeedKmS(depth);
  const travelTimeSeconds = (distanceKm, depth) => Math.max(0, distanceKm) / waveSpeedKmS(depth);
  function heightAtDistance(sourceHeightM, distanceKm, attenuationKm = 650) {
    return clamp(sourceHeightM, 0, 100) * Math.exp(-Math.max(0, distanceKm) / Math.max(30, attenuationKm));
  }
  function alertLevel(heightM) {
    const h = Math.max(0, Number(heightM) || 0);
    if (h > 10) return { code: "major", label: "大津波警報", forecast: "10m超", detail: "予想高さ 10m超" };
    if (h > 5) return { code: "major", label: "大津波警報", forecast: "10m", detail: "予想高さ 5m超～10m" };
    if (h > 3) return { code: "major", label: "大津波警報", forecast: "5m", detail: "予想高さ 3m超～5m" };
    if (h > 1) return { code: "warning", label: "津波警報", forecast: "3m", detail: "予想高さ 1m超～3m" };
    if (h >= 0.2) return { code: "advisory", label: "津波注意報", forecast: "1m", detail: "予想高さ 0.2m以上～1m" };
    return { code: "forecast", label: "津波予報", forecast: "0.2m未満", detail: "予想高さ 0.2m未満（若干の海面変動）" };
  }
  function linkedSourceHeight(source) {
    // Scenario-only heuristic. Magnitude and depth alone cannot predict tsunami height.
    const magnitude = clamp(source?.mag, 1, 9.9);
    const depth = clamp(source?.depth, 0, 700);
    return clamp(Math.pow(10, (magnitude - 7) * 0.65) * Math.exp(-depth / 90) * 1.5, 0.1, 30);
  }
  window.TsunamiModel = { waveSpeedKmS, travelRadiusKm, travelTimeSeconds, heightAtDistance, alertLevel, linkedSourceHeight };
})();