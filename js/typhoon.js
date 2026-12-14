(() => {
  const $=id=>document.getElementById(id);
  const ids=["typhoon-lat","typhoon-lon","typhoon-direction","typhoon-track-speed","typhoon-track-unit","typhoon-wind","typhoon-wind-unit","typhoon-pressure","typhoon-storm-radius","typhoon-radius-unit","typhoon-gale-radius","typhoon-gale-unit","typhoon-duration","typhoon-duration-unit"];
  if(ids.some(id=>!$(id)))return;
  const summary=$("typhoon-summary"),position=$("typhoon-position");
  const converted=(id,unitId,factors,fallback=0)=>{
    const raw=Number($(id).value);
    return (Number.isFinite(raw)?raw:fallback)*(factors[$(unitId).value]||1);
  };
  function run(){
    const lat=Math.max(0,Math.min(45,Number($("typhoon-lat").value)||20));
    const lon=Math.max(100,Math.min(180,Number($("typhoon-lon").value)||130));
    const direction=Number($("typhoon-direction").value)||0;
    const trackSpeedKmh=Math.max(0,Math.min(100,converted("typhoon-track-speed","typhoon-track-unit",{kmh:1,kt:1.852},25)));
    const windSpeedMs=Math.max(0,Math.min(150,converted("typhoon-wind","typhoon-wind-unit",{mps:1,kmh:1/3.6},45)));
    const pressureHpa=Math.max(850,Math.min(1050,Number($("typhoon-pressure").value)||950));
    const stormRadiusKm=Math.max(0,Math.min(1000,converted("typhoon-storm-radius","typhoon-radius-unit",{km:1,nm:1.852},90)));
    const galeRadiusKm=Math.max(stormRadiusKm,Math.min(2000,converted("typhoon-gale-radius","typhoon-gale-unit",{km:1,nm:1.852},250)));
    const durationHours=Math.max(1,Math.min(720,converted("typhoon-duration","typhoon-duration-unit",{hour:1,day:24},120)));
    window.disasterTyphoonScenario={lat,lon,direction,trackSpeedKmh,windSpeedMs,pressureHpa,stormRadiusKm,galeRadiusKm,durationHours};
    position.textContent="北緯 "+lat.toFixed(3)+"° / 東経 "+lon.toFixed(3)+"°";
    summary.textContent="仮想台風 / 中心気圧 "+pressureHpa+" hPa / 最大風速 "+windSpeedMs.toFixed(1)+" m/s / 移動 "+trackSpeedKmh.toFixed(1)+" km/h。一定の進行方向・速度で移動する概念シミュレーションです。";
    $("telemetry-max").textContent=windSpeedMs.toFixed(1)+" m/s";
    $("telemetry-max-label").textContent="MAX WIND SPEED";
    $("telemetry-max-caption").textContent="設定した最大風速（一定値）";
    $("alert-title").textContent="台風シナリオ";
    $("alert-detail").textContent="中心気圧 "+pressureHpa+" hPa / 最大風速 "+windSpeedMs.toFixed(1)+" m/s";
    window.disasterAppSetMode?.("typhoon");
    window.disasterAppMap?.updateTyphoon(window.disasterTyphoonScenario,window.disasterAppState?.simulationTime||0);
    window.disasterAppRender?.();
  }
  window.disasterTyphoonApply=run;
  window.disasterBindUnit?.($("typhoon-track-speed"),$("typhoon-track-unit"),{kmh:1,kt:1.852},run);
  window.disasterBindUnit?.($("typhoon-wind"),$("typhoon-wind-unit"),{mps:1,kmh:1/3.6},run);
  window.disasterBindUnit?.($("typhoon-storm-radius"),$("typhoon-radius-unit"),{km:1,nm:1.852},run);
  window.disasterBindUnit?.($("typhoon-gale-radius"),$("typhoon-gale-unit"),{km:1,nm:1.852},run);
  window.disasterBindUnit?.($("typhoon-duration"),$("typhoon-duration-unit"),{hour:1,day:24},run);
  $("typhoon-run").addEventListener("click",run);
  $("typhoon-reset").addEventListener("click",()=>{
    window.disasterAppMap?.clearTyphoon();
    window.disasterTyphoonScenario=null;
    summary.textContent="台風シナリオ表示を消去しました。";
    window.disasterAppRender?.();
  });
  ids.filter(id=>!id.endsWith("-unit")).forEach(id=>$(id).addEventListener("change",()=>{
    if(window.disasterAppState?.mode==="typhoon")run();
  }));
})();