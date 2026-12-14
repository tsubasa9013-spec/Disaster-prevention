(() => {
 const $=id=>document.getElementById(id),ids=["landslide-lat","landslide-lon","landslide-rate","landslide-duration","landslide-radius","landslide-sensitivity","landslide-position","landslide-summary"];
 if(ids.some(id=>!$(id)))return;
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
 function apply(){
  const scenario={lat:clamp($("landslide-lat").value,20,50),lon:clamp($("landslide-lon").value,120,155),rainRateMmH:clamp($("landslide-rate").value,0,200),durationHours:clamp($("landslide-duration").value,.1,72),radiusKm:clamp($("landslide-radius").value,5,300),sensitivity:clamp($("landslide-sensitivity").value,.5,2),_fitted:false};
  window.disasterLandslideScenario=scenario;$("landslide-position").textContent="北緯 "+scenario.lat.toFixed(3)+"° / 東経 "+scenario.lon.toFixed(3)+"°";
  $("landslide-summary").textContent="仮想降雨 "+scenario.rainRateMmH+" mm/h / 継続 "+scenario.durationHours+" 時間 / 影響半径 "+scenario.radiusKm+" km。地点別危険度は雨量と設定感受性から算出した概念値です。";
  window.disasterAppSetMode?.("landslide");window.disasterAppRender?.();
 }
 window.disasterLandslideApply=apply;
 $("landslide-pick").addEventListener("click",()=>{if(!window.disasterAppState)return;window.disasterAppState.landslidePicking=true;window.disasterAppMap?.setPlacementMode(true);$("landslide-summary").textContent="地図をクリックして想定雨域の中心を指定してください。";});
 $("landslide-run").addEventListener("click",apply);
 $("landslide-reset").addEventListener("click",()=>{window.disasterAppMap?.clearLandslide();window.disasterLandslideScenario=null;$("landslide-summary").textContent="土砂災害シナリオ表示を消去しました。";window.disasterAppRender?.();});
 ["landslide-lat","landslide-lon","landslide-rate","landslide-duration","landslide-radius","landslide-sensitivity"].forEach(id=>$(id).addEventListener("change",()=>{if(window.disasterAppState?.mode==="landslide")apply();}));
})();