(() => {
  const volcanoes = [
    ["知床硫黄山",44.133,145.161],["羅臼岳",44.075,145.122],["雌阿寒岳",43.386,144.008],["十勝岳",43.418,142.686],["樽前山",42.688,141.376],["有珠山",42.544,140.839],["北海道駒ヶ岳",42.063,140.677],
    ["岩木山",40.656,140.303],["八甲田山",40.658,140.877],["十和田",40.510,140.880],["秋田焼山",39.964,140.758],["岩手山",39.852,141.001],["秋田駒ヶ岳",39.761,140.799],["栗駒山",38.961,140.788],["蔵王山",38.144,140.440],["吾妻山",37.735,140.244],["安達太良山",37.621,140.287],["磐梯山",37.601,140.072],
    ["那須岳",37.125,139.963],["草津白根山",36.643,138.528],["浅間山",36.406,138.523],["新潟焼山",36.922,138.036],["焼岳",36.227,137.587],["御嶽山",35.893,137.480],["富士山",35.360,138.727],["箱根山",35.233,139.021],["伊豆大島",34.724,139.394],["三宅島",34.094,139.526],["八丈島",33.140,139.766],["青ヶ島",32.458,139.763],
    ["九重山",33.085,131.240],["阿蘇山",32.884,131.104],["雲仙岳",32.761,130.299],["霧島山",31.934,130.862],["桜島",31.580,130.657],["薩摩硫黄島",30.793,130.305],["口永良部島",30.443,130.217],["諏訪之瀬島",29.638,129.714]
  ];
  const $ = id => document.getElementById(id);
  const select=$("volcano-select"), level=$("volcano-level"), style=$("volcano-style"), plume=$("volcano-plume"), wind=$("volcano-wind-speed"), direction=$("volcano-wind-dir"), duration=$("volcano-duration"), summary=$("volcano-summary");
  if (!select || !window.disasterAppMap) return;
  volcanoes.forEach((v,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=v[0];select.appendChild(o);});
  select.value=String(volcanoes.findIndex(v=>v[0]==="富士山"));
  function run(){
    summary.dataset.started="1";
    const v=volcanoes[Number(select.value)]||volcanoes[0], l=Number(level.value);
    const pf={km:1,m:.001}[$("volcano-plume-unit")?.value||"km"];
    const wf={mps:1,kmh:1/3.6}[$("volcano-wind-unit")?.value||"mps"];
    const df={min:1,hour:60,day:1440}[$("volcano-duration-unit")?.value||"min"];
    const p=Math.max(.5,Math.min(30,(Number(plume.value)||5)*pf));
    const w=Math.max(0,Math.min(150,(Number(wind.value)||0)*wf));
    const d=Math.max(1,Math.min(43200,(Number(duration.value)||60)*df)), dir=Number(direction.value);
    const radius=[0,2,3,5,8,12][l];
    window.disasterVolcanoScenario={name:v[0],lat:v[1],lon:v[2],level:l,plumeKm:p,windSpeed:w,windDirection:dir,durationMin:d,style:style.value,radiusKm:radius};
    window.disasterAppMap.updateVolcano(window.disasterVolcanoScenario,window.disasterAppState?.simulationTime||0);
    const directionNames=["北","北東","東","南東","南","南西","西","北西"];
    const styleName=style.value==="explosive"?"爆発的噴火":style.value==="effusive"?"溶岩流出（概念）":"噴煙・降灰";
    summary.textContent=v[0]+" / "+styleName+" / 警戒レベル"+l+" / 噴煙高度"+p+"km。灰は"+directionNames[(dir/45)%8]+"方向へ流れる設定です。危険円は火山別ハザードマップではありません。";
    const heading=document.getElementById("telemetry-max"); if(heading) heading.textContent=p.toFixed(1)+" km";
    const label=document.getElementById("telemetry-max-label"); if(label) label.textContent="PLUME HEIGHT";
    const caption=document.getElementById("telemetry-max-caption"); if(caption) caption.textContent="設定した噴煙高度";
    const alertTitle=document.getElementById("alert-title"); if(alertTitle) alertTitle.textContent="噴火シナリオ：レベル"+l;
    const alertDetail=document.getElementById("alert-detail"); if(alertDetail) alertDetail.textContent=v[0]+" / "+styleName;
    const alertCard=document.getElementById("alert-card"); if(alertCard){alertCard.classList.toggle("active-red",l>=4);alertCard.classList.toggle("active-warning",l===3);}
    if(window.disasterAppSetMode) window.disasterAppSetMode("volcano");
  }
  window.disasterVolcanoApply=run;
  window.disasterBindUnit?.(plume,$("volcano-plume-unit"),{km:1,m:.001},run);
  window.disasterBindUnit?.(wind,$("volcano-wind-unit"),{mps:1,kmh:1/3.6},run);
  window.disasterBindUnit?.(duration,$("volcano-duration-unit"),{min:1,hour:60,day:1440},run);
  $("volcano-run").addEventListener("click",run);
  $("volcano-reset").addEventListener("click",()=>{window.disasterAppMap.clearVolcano();window.disasterVolcanoScenario=null;summary.textContent="火山シナリオ表示を消去しました。";});
  [select,level,style,plume,wind,direction,duration].forEach(el=>el.addEventListener("change",()=>{if(window.disasterAppState?.mode==="volcano")run();}));
  $("mode-volcano").addEventListener("click",()=>{window.disasterAppSetMode?.("volcano");run();});
})();