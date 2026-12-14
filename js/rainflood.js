(() => {
  const $ = id => document.getElementById(id);
  const ids = ["rainflood-lat","rainflood-lon","rainflood-rate","rainflood-duration","rainflood-radius","rainflood-direction","rainflood-drift","rainflood-position","rainflood-summary"];
  if (ids.some(id => !$(id))) return;
  const summary = $("rainflood-summary"), position = $("rainflood-position");
  const clamp = (v,min,max) => Math.min(max,Math.max(min,Number(v)||0));
  function rainLabel(rate) {
    return rate >= 80 ? "猛烈な雨" : rate >= 50 ? "非常に激しい雨" : rate >= 30 ? "激しい雨" : rate >= 20 ? "強い雨" : rate >= 10 ? "やや強い雨" : "弱い雨";
  }
  function run() {
    const scenario = {
      lat: clamp($("rainflood-lat").value,20,50),
      lon: clamp($("rainflood-lon").value,120,155),
      rainRateMmH: clamp($("rainflood-rate").value,0,200),
      durationHours: clamp($("rainflood-duration").value,.1,72),
      rainRadiusKm: clamp($("rainflood-radius").value,5,300),
      direction: Number($("rainflood-direction").value)||0,
      driftSpeedKmh: clamp($("rainflood-drift").value,0,80),
      _fitted: false
    };
    window.disasterRainFloodScenario = scenario;
    position.textContent = "北緯 "+scenario.lat.toFixed(3)+"° / 東経 "+scenario.lon.toFixed(3)+"°";
    summary.textContent = "仮想豪雨 / "+scenario.rainRateMmH+" mm/h（"+rainLabel(scenario.rainRateMmH)+"） / 継続 "+scenario.durationHours+" 時間 / 雨域半径 "+scenario.rainRadiusKm+" km。時間制御で雨雲の移動と累積雨量を再生します。";
    window.disasterAppSetMode?.("rainflood");
    window.disasterAppRender?.();
  }
  window.disasterRainFloodApply = run;
  $("rainflood-pick").addEventListener("click", () => {
    if (!window.disasterAppState) return;
    window.disasterAppState.rainFloodPicking = true;
    window.disasterAppMap?.setPlacementMode(true);
    summary.textContent = "地図をクリックして雨域の基準位置を指定してください。";
  });
  $("rainflood-run").addEventListener("click", run);
  $("rainflood-reset").addEventListener("click", () => {
    window.disasterAppMap?.clearRainFlood();
    window.disasterRainFloodScenario = null;
    summary.textContent = "豪雨・洪水シナリオ表示を消去しました。";
    window.disasterAppRender?.();
  });
  ["rainflood-lat","rainflood-lon","rainflood-rate","rainflood-duration","rainflood-radius","rainflood-direction","rainflood-drift"].forEach(id => $(id).addEventListener("change", () => {
    if (window.disasterAppState?.mode === "rainflood") run();
  }));
})();
