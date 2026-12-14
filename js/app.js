const { SOURCE_COLORS, WAVE_SPEEDS, formatSimulationTime, intensityLabel } = window.EarthquakeModel;
const Tsunami = window.TsunamiModel;
const { createEarthquakeMap } = window.EarthquakeMap;

const MAX_SOURCES = 8;
const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 3, 5, 10, 20, 50, 100, 1000, 10000, 60, 3600, 86400];
const speedText = speed => ({60:"1分/秒",3600:"1時間/秒",86400:"1日/秒",100:"100倍（1秒で100秒）",1000:"1,000倍（1秒で1,000秒）",10000:"10,000倍（1秒で10,000秒）"})[speed] || speed+"倍";

const elements = {
  sourceList: document.getElementById("source-list"),
  modeOverview: document.getElementById("mode-overview"),
  modeEarthquake: document.getElementById("mode-earthquake"), modeTsunami: document.getElementById("mode-tsunami"), modeVolcano: document.getElementById("mode-volcano"), modeTyphoon: document.getElementById("mode-typhoon"), modeRainFlood: document.getElementById("mode-rainflood"), modeLandslide: document.getElementById("mode-landslide"), modeStormSurge: document.getElementById("mode-stormsurge"), modeSnow: document.getElementById("mode-snow"), modeLive: document.getElementById("mode-live"),
  overviewControls: document.getElementById("overview-controls"),
  earthquakeControls: document.getElementById("earthquake-controls"), tsunamiControls: document.getElementById("tsunami-controls"), volcanoControls: document.getElementById("volcano-controls"), typhoonControls: document.getElementById("typhoon-controls"), rainFloodControls: document.getElementById("rainflood-controls"), landslideControls: document.getElementById("landslide-controls"), stormSurgeControls: document.getElementById("stormsurge-controls"), snowControls: document.getElementById("snow-controls"), liveControls: document.getElementById("live-controls"),
  overviewSummary: document.getElementById("overview-summary"),
  overviewEarthquakeOn: document.getElementById("overview-earthquake-on"), overviewTsunamiOn: document.getElementById("overview-tsunami-on"), overviewVolcanoOn: document.getElementById("overview-volcano-on"), overviewTyphoonOn: document.getElementById("overview-typhoon-on"), overviewRainFloodOn: document.getElementById("overview-rainflood-on"), overviewLandslideOn: document.getElementById("overview-landslide-on"), overviewStormSurgeOn: document.getElementById("overview-stormsurge-on"), overviewSnowOn: document.getElementById("overview-snow-on"),
  overviewEarthquakeDelay: document.getElementById("overview-earthquake-delay"), overviewTsunamiDelay: document.getElementById("overview-tsunami-delay"), overviewVolcanoDelay: document.getElementById("overview-volcano-delay"), overviewTyphoonDelay: document.getElementById("overview-typhoon-delay"),
  overviewEarthquakeUnit: document.getElementById("overview-earthquake-unit"), overviewTsunamiUnit: document.getElementById("overview-tsunami-unit"), overviewVolcanoUnit: document.getElementById("overview-volcano-unit"), overviewTyphoonUnit: document.getElementById("overview-typhoon-unit"), overviewRainFloodDelay: document.getElementById("overview-rainflood-delay"), overviewRainFloodUnit: document.getElementById("overview-rainflood-unit"), overviewLandslideDelay: document.getElementById("overview-landslide-delay"), overviewLandslideUnit: document.getElementById("overview-landslide-unit"), overviewStormSurgeDelay: document.getElementById("overview-stormsurge-delay"), overviewStormSurgeUnit: document.getElementById("overview-stormsurge-unit"), overviewSnowDelay: document.getElementById("overview-snow-delay"), overviewSnowUnit: document.getElementById("overview-snow-unit"),
  volcanoDurationUnit: document.getElementById("volcano-duration-unit"), typhoonDuration: document.getElementById("typhoon-duration"), typhoonDurationUnit: document.getElementById("typhoon-duration-unit"),
  sourceDepthUnit: document.getElementById("source-depth-unit"), sourceDelayUnit: document.getElementById("source-delay-unit"),
  tsunamiHeightUnit: document.getElementById("tsunami-height-unit"), tsunamiDepthUnit: document.getElementById("tsunami-depth-unit"), tsunamiDelayUnit: document.getElementById("tsunami-delay-unit"),
  timeUnit: document.getElementById("time-unit-select"), stepForward: document.getElementById("step-forward"),
  timelineLimitEnabled: document.getElementById("timeline-limit-enabled"), timelineLimitValue: document.getElementById("timeline-limit-value"), timelineLimitUnit: document.getElementById("timeline-limit-unit"),
  displayPanel: document.querySelector(".display-panel"), quakeDisplayOptions: document.getElementById("quake-display-options"), alertThresholdField: document.getElementById("alert-threshold-field"),
  tsunamiSourceMode: document.getElementById("tsunami-source-mode"), tsunamiLat: document.getElementById("tsunami-lat"), tsunamiLon: document.getElementById("tsunami-lon"),
  tsunamiHeight: document.getElementById("tsunami-height"), tsunamiWaterDepth: document.getElementById("tsunami-water-depth"), tsunamiDelay: document.getElementById("tsunami-delay"), tsunamiPick: document.getElementById("tsunami-pick"), tsunamiHint: document.getElementById("tsunami-mode-hint"),
  mapHeading: document.getElementById("map-heading"), mapSubheading: document.getElementById("map-subheading"), legendTitle: document.getElementById("legend-title"), waveLegend: document.getElementById("wave-legend"), legendScale: document.getElementById("legend-scale"), legendNote: document.getElementById("legend-note"), volcanoDuration: document.getElementById("volcano-duration"), maxLabel: document.getElementById("telemetry-max-label"), maxCaption: document.getElementById("telemetry-max-caption"),
  addSource: document.getElementById("add-source"),
  clearSources: document.getElementById("clear-sources"),
  fitJapan: document.getElementById("fit-japan"),
  position: document.getElementById("source-position"),
  chooseLocation: document.getElementById("choose-location"),
  coordinateHint: document.getElementById("coordinate-hint"),
  mapInstruction: document.getElementById("map-instruction"),
  mag: document.getElementById("source-mag"),
  depth: document.getElementById("source-depth"),
  delay: document.getElementById("source-delay"),
  showP: document.getElementById("show-p"),
  showS: document.getElementById("show-s"),
  showIntensity: document.getElementById("show-intensity"),
  redAlert: document.getElementById("red-alert"),
  soundEnabled: document.getElementById("sound-enabled"),
  regionalCount: document.getElementById("regional-count"),
  alertThreshold: document.getElementById("alert-threshold"),
  playPause: document.getElementById("play-pause"),
  playIcon: document.getElementById("play-icon"),
  playText: document.getElementById("play-text"),
  resetTime: document.getElementById("reset-time"),
  stepForward: document.getElementById("step-forward"),
  speed: document.getElementById("speed-select"),
  timeline: document.getElementById("timeline"),
  timelineCurrent: document.getElementById("timeline-current"),
  timelineEnd: document.getElementById("timeline-end"),
  simulationState: document.getElementById("simulation-state"),
  time: document.getElementById("telemetry-time"),
  sourceCount: document.getElementById("telemetry-sources"),
  maxIntensity: document.getElementById("telemetry-max"),
  waveCount: document.getElementById("telemetry-waves"),
  alertCard: document.getElementById("alert-card"),
  alertTitle: document.getElementById("alert-title"),
  alertDetail: document.getElementById("alert-detail")
};

const initialSource = () => ({
  id: "source-1",
  lat: 37.75,
  lon: 142.0,
  mag: 7.0,
  depth: 30,
  delay: 0
});

const state = {
  sources: [initialSource()],
  selectedId: "source-1",
  simulationTime: 0,
  playing: false,
  speed: 1,
  lastFrame: 0,
  lastRender: 0,
  currentMaxIntensity: -1,
  placingSourceId: null, mode: "earthquake", tsunamiPicking: false, typhoonPicking: false, rainFloodPicking: false, landslidePicking: false, stormSurgePicking: false, snowPicking: false, tsunamiSource: { lat: 37.75, lon: 142.0 }, tsunamiStats: null, lastTsunamiAlert: "forecast"
};

let nextSourceNumber = 2;
let earthquakeMap;
let audioContext = null;
let alertSoundPlayed = false;

function playAlertSound() {
  if (!elements.soundEnabled?.checked) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === "suspended") audioContext.resume();
  const now = audioContext.currentTime;
  // Original synthesized warning motif; it is not an official J-Alert recording.
  [880, 660, 880].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = now + index * 0.24;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.13, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
  });
}


function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function selectedSource() {
  return state.sources.find((source) => source.id === state.selectedId) || state.sources[0];
}

function readUnitValue(input, unitSelect, factors, fallback = 0) {
  const value = Number(input?.value);
  if (!Number.isFinite(value)) return fallback;
  return value * (factors[unitSelect?.value] ?? 1);
}

function overviewDelay(kind) {
  return readUnitValue(elements["overview"+kind+"Delay"],elements["overview"+kind+"Unit"],{sec:1,min:60,hour:3600,day:86400});
}
function timelineEndSeconds() {
  const latestDelay = state.sources.reduce((max, source) => Math.max(max, Number(source.delay) || 0), 0);
  const tsunamiDelay = readUnitValue(elements.tsunamiDelay, elements.tsunamiDelayUnit, {sec:1,min:60,hour:3600});
  let automaticEnd;
  if (state.mode === "overview") {
    const qe = elements.overviewEarthquakeOn.checked ? overviewDelay("Earthquake") + latestDelay + 600 : 0;
    const te = elements.overviewTsunamiOn.checked ? overviewDelay("Tsunami") + tsunamiDelay + 86400 : 0;
    const ve = elements.overviewVolcanoOn.checked && window.disasterVolcanoScenario ? overviewDelay("Volcano") + window.disasterVolcanoScenario.durationMin * 60 : 0;
    const ye = elements.overviewTyphoonOn.checked && window.disasterTyphoonScenario ? overviewDelay("Typhoon") + window.disasterTyphoonScenario.durationHours * 3600 : 0;
    const re = elements.overviewRainFloodOn.checked && window.disasterRainFloodScenario ? overviewDelay("RainFlood") + window.disasterRainFloodScenario.durationHours * 3600 : 0;
    const le = elements.overviewLandslideOn.checked && window.disasterLandslideScenario ? overviewDelay("Landslide") + window.disasterLandslideScenario.durationHours * 3600 : 0;
    const se = elements.overviewStormSurgeOn.checked ? overviewDelay("StormSurge") + (window.disasterStormSurgeDurationSeconds?.() || 86400) : 0;
    const sne = elements.overviewSnowOn.checked && window.disasterSnowScenario ? overviewDelay("Snow") + window.disasterSnowScenario.durationHours * 3600 : 0;
    automaticEnd = Math.min(7776000, Math.max(600, qe, te, ve, ye, re, le, se, sne));
  } else {
    const volcanoDuration = state.mode === "volcano" ? readUnitValue(elements.volcanoDuration, elements.volcanoDurationUnit, {min:60,hour:3600,day:86400}) : 0;
    const typhoonDuration = state.mode === "typhoon" && window.disasterTyphoonScenario ? window.disasterTyphoonScenario.durationHours * 3600 : 0;
    const rainFloodDuration = state.mode === "rainflood" && window.disasterRainFloodScenario ? window.disasterRainFloodScenario.durationHours * 3600 : 0;
    const landslideDuration = state.mode === "landslide" && window.disasterLandslideScenario ? window.disasterLandslideScenario.durationHours * 3600 : 0;
    const snowDuration = state.mode === "snow" && window.disasterSnowScenario ? window.disasterSnowScenario.durationHours * 3600 : 0;
    const stormSurgeDuration = state.mode === "stormsurge" ? (window.disasterStormSurgeDurationSeconds?.() || 86400) : 0;
    automaticEnd = Math.min(7776000, Math.max(600, latestDelay + tsunamiDelay + 600, volcanoDuration, typhoonDuration, rainFloodDuration, landslideDuration, stormSurgeDuration, snowDuration));
  }
  if (elements.timelineLimitEnabled?.checked) {
    const entered = Number(elements.timelineLimitValue?.value);
    const factor = {min:60,hour:3600,day:86400}[elements.timelineLimitUnit?.value] || 60;
    const customEnd = Number.isFinite(entered) && entered > 0 ? entered * factor : 600;
    return clamp(customEnd, 6, 7776000);
  }
  return automaticEnd;
}

function formatDisplayTime(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const selected = elements.timeUnit?.value || "auto";
  if (selected === "sec") return safe.toFixed(1) + "秒";
  if (selected === "min") return (safe / 60).toFixed(2) + "分";
  if (selected === "hour") return (safe / 3600).toFixed(2) + "時間";
  if (selected === "day") return (safe / 86400).toFixed(2) + "日";
  if (safe >= 86400) return Math.floor(safe / 86400) + "日 " + Math.floor((safe % 86400) / 3600) + "時間";
  if (safe >= 3600) return Math.floor(safe / 3600) + "時間 " + Math.floor((safe % 3600) / 60) + "分";
  return formatSimulationTime(safe);
}

function syncTimelineRange() {
  const end = timelineEndSeconds();
  elements.timeline.max = String(end);
  elements.timelineEnd.textContent = formatDisplayTime(end);
  if (state.simulationTime > end) state.simulationTime = end;
  elements.timeline.value = String(state.simulationTime);
}

function syncSourceForm() {
  const source = selectedSource();
  if (!source) return;
  elements.position.textContent = "北緯 " + source.lat.toFixed(3) + "° / 東経 " + source.lon.toFixed(3) + "°";
  elements.mag.value = source.mag.toFixed(1);
  elements.depth.value = String(elements.sourceDepthUnit?.value === "m" ? source.depth * 1000 : source.depth);
  const delayFactor = {sec:1,min:60,hour:3600}[elements.sourceDelayUnit?.value || "sec"];
  elements.delay.value = String(source.delay / delayFactor);
}

function renderSourceList() {
  elements.sourceList.replaceChildren();
  state.sources.forEach((source, index) => {
    const item = document.createElement("div");
    item.className = "source-item" + (source.id === state.selectedId ? " selected" : "");
    item.dataset.sourceId = source.id;
    item.tabIndex = 0;
    item.setAttribute("role", "button");
    item.setAttribute("aria-pressed", source.id === state.selectedId ? "true" : "false");

    const dot = document.createElement("span");
    dot.className = "source-dot";
    dot.style.color = SOURCE_COLORS[index % SOURCE_COLORS.length];
    dot.style.background = SOURCE_COLORS[index % SOURCE_COLORS.length];

    const copy = document.createElement("span");
    copy.className = "source-copy";
    const title = document.createElement("strong");
    title.textContent = "震源 " + (index + 1) + (source.id === state.selectedId ? " · 選択中" : "");
    const detail = document.createElement("small");
    detail.textContent = "M" + Number(source.mag).toFixed(1)
      + " / 深さ " + source.depth + "km / +" + source.delay + "s";
    copy.append(title, detail);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-source";
    remove.dataset.removeSource = source.id;
    remove.textContent = "×";
    remove.title = "この震源を削除";
    remove.setAttribute("aria-label", "震源 " + (index + 1) + " を削除");

    item.append(dot, copy, remove);
    elements.sourceList.append(item);
  });
  elements.addSource.disabled = state.sources.length >= MAX_SOURCES;
  elements.addSource.title = state.sources.length >= MAX_SOURCES ? "震源は最大8個です" : "震源を追加";
  elements.sourceCount.textContent = String(state.sources.length).padStart(2, "0");
}

function setPlaying(playing) {
  state.playing = playing;
  if (playing && elements.soundEnabled?.checked && audioContext?.state === "suspended") audioContext.resume();
  state.lastFrame = 0;
  elements.playIcon.textContent = playing ? "Ⅱ" : "▶";
  elements.playText.textContent = playing ? "一時停止" : "再生";
  elements.simulationState.textContent = playing ? "RUNNING · " + speedText(state.speed) : "PAUSED · READY";
}

function updateAlert() {
  const threshold = Number(elements.alertThreshold.value) || 4.5;
  const active = state.currentMaxIntensity >= threshold;
  if (active && !alertSoundPlayed && state.simulationTime > 0) { playAlertSound(); alertSoundPlayed = true; }
  if (!active) alertSoundPlayed = false;
  const red = elements.redAlert.checked && active;
  elements.alertCard.classList.toggle("active-red", red);
  elements.alertCard.classList.toggle("active-warning", active && !red);

  if (active) {
    elements.alertTitle.textContent = "強い揺れの推定";
    elements.alertDetail.textContent = "表示範囲内の最大 " + state.currentMaxIntensity.toFixed(1)
      + "（震度" + intensityLabel(state.currentMaxIntensity) + "相当）";
  } else if (state.simulationTime <= 0) {
    elements.alertTitle.textContent = "警戒情報なし";
    elements.alertDetail.textContent = "シミュレーション待機中";
  } else {
    elements.alertTitle.textContent = "しきい値未満";
    elements.alertDetail.textContent = "現在の表示範囲に強い揺れの推定なし";
  }
}

function updateTelemetry() {
  elements.time.textContent = formatDisplayTime(state.simulationTime);
  elements.timelineCurrent.textContent = formatDisplayTime(state.simulationTime);
  elements.timeline.value = String(state.simulationTime);
  elements.maxIntensity.textContent = state.currentMaxIntensity >= 0.5
    ? state.currentMaxIntensity.toFixed(1) + " / " + intensityLabel(state.currentMaxIntensity)
    : "—";

  let wavefrontCount = 0;
  for (const source of state.sources) {
    const age = state.simulationTime - source.delay;
    if (age > source.depth / WAVE_SPEEDS.p) wavefrontCount += 1;
    if (age > source.depth / WAVE_SPEEDS.s) wavefrontCount += 1;
  }
  elements.waveCount.textContent = String(wavefrontCount).padStart(2, "0");
  updateAlert();
}

function renderSimulation() {
  syncTimelineRange();
  if(state.mode==="overview"){
    const t=state.simulationTime,active=[];
    const quake=elements.overviewEarthquakeOn.checked,tsunami=elements.overviewTsunamiOn.checked,volcano=elements.overviewVolcanoOn.checked,typhoon=elements.overviewTyphoonOn.checked,rainFlood=elements.overviewRainFloodOn.checked;
    if(quake){
      const shifted=state.sources.map(s=>({...s,delay:(Number(s.delay)||0)+overviewDelay("Earthquake")}));
      earthquakeMap.updateSources(shifted,state.selectedId,t,{showP:elements.showP.checked,showS:elements.showS.checked,showIntensity:elements.showIntensity.checked,regionalCount:Number(elements.regionalCount.value)},max=>{state.currentMaxIntensity=max;});
      active.push("地震");
    }else earthquakeMap.updateSources([],null,t,{showP:false,showS:false,showIntensity:false,regionalCount:1},()=>{});
    if(tsunami){
      const independent=elements.tsunamiSourceMode.value==="independent",source=independent?{...state.tsunamiSource}:(selectedSource()||initialSource());
      const delay=overviewDelay("Tsunami")+(independent?0:Number(source.delay||0))+readUnitValue(elements.tsunamiDelay,elements.tsunamiDelayUnit,{sec:1,min:60,hour:3600});
      const height=independent?readUnitValue(elements.tsunamiHeight,elements.tsunamiHeightUnit,{m:1,cm:.01}):Tsunami.linkedSourceHeight(source);
      const depth=readUnitValue(elements.tsunamiWaterDepth,elements.tsunamiDepthUnit,{m:1,km:1000},4000);
      earthquakeMap.updateTsunami(source,t-delay,depth,height);active.push("津波");
    }else earthquakeMap.clearTsunami();
    if(volcano&&window.disasterVolcanoScenario){
      const elapsed=t-overviewDelay("Volcano"),end=window.disasterVolcanoScenario.durationMin*60;
      if(elapsed>=0&&elapsed<end){earthquakeMap.updateVolcano(window.disasterVolcanoScenario,elapsed);active.push("火山噴火");}else earthquakeMap.clearVolcano();
    }else earthquakeMap.clearVolcano();
    if(typhoon&&window.disasterTyphoonScenario){
      const elapsed=t-overviewDelay("Typhoon"),end=window.disasterTyphoonScenario.durationHours*3600;
      if(elapsed>=0&&elapsed<end){earthquakeMap.updateTyphoon(window.disasterTyphoonScenario,elapsed);active.push("台風");}else earthquakeMap.clearTyphoon();
    }else earthquakeMap.clearTyphoon();
    if(rainFlood&&window.disasterRainFloodScenario){
      const elapsed=t-overviewDelay("RainFlood"),end=window.disasterRainFloodScenario.durationHours*3600;
      if(elapsed>=0&&elapsed<end){earthquakeMap.updateRainFlood(window.disasterRainFloodScenario,elapsed);active.push("豪雨・洪水");}else earthquakeMap.clearRainFlood();
    }else earthquakeMap.clearRainFlood();
    if(elements.overviewLandslideOn.checked&&window.disasterLandslideScenario){
      const elapsed=t-overviewDelay("Landslide"),end=window.disasterLandslideScenario.durationHours*3600;
      if(elapsed>=0&&elapsed<end){earthquakeMap.updateLandslide(window.disasterLandslideScenario,elapsed);active.push("土砂災害");}else earthquakeMap.clearLandslide();
    }else earthquakeMap.clearLandslide();
    if(elements.overviewStormSurgeOn.checked){const surge=window.disasterStormSurgeScenarioAt?.(t-overviewDelay("StormSurge"));if(surge){const stats=earthquakeMap.updateStormSurge(surge);if(stats.affectedCount)active.push("高潮");}else earthquakeMap.clearStormSurge();}else earthquakeMap.clearStormSurge();
    if(elements.overviewSnowOn.checked&&window.disasterSnowScenario){const elapsed=t-overviewDelay("Snow"),end=window.disasterSnowScenario.durationHours*3600;if(elapsed>=0&&elapsed<end){const snow=earthquakeMap.updateSnow(window.disasterSnowScenario,elapsed);if(snow.affectedCount)active.push("大雪・吹雪");}else earthquakeMap.clearSnow();}else earthquakeMap.clearSnow();
    elements.maxLabel.textContent="ACTIVE HAZARDS";elements.maxCaption.textContent="現在表示中の災害";
    elements.maxIntensity.textContent=active.join("・")||"—";
    elements.waveCount.parentElement.querySelector("span").textContent="HAZARD COUNT";
    elements.waveCount.parentElement.querySelector("small").textContent="現在表示中の災害数";
    elements.waveCount.textContent=active.length+"/8";
    elements.alertTitle.textContent=active.length?"総合シミュレーション再生中":"表示中の災害なし";
    elements.alertDetail.textContent=active.join(" / ")||"各災害のON設定・シナリオを確認してください";
    elements.alertCard.classList.remove("active-red","active-warning");
    elements.overviewSummary.textContent="現在表示中："+(active.join("・")||"なし")+"。開始遅延は総合設定を反映しています。";
    return;
  }
  if (state.mode === "snow") {
    const scenario=window.disasterSnowScenario;
    if(scenario&&state.simulationTime<scenario.durationHours*3600){
      const stats=earthquakeMap.updateSnow(scenario,state.simulationTime);
      elements.maxLabel.textContent="EST. SNOW DEPTH";elements.maxCaption.textContent="単純積算による地点別積雪";elements.maxIntensity.textContent=stats.maxDepthCm.toFixed(1)+" cm";
      elements.waveCount.parentElement.querySelector("span").textContent="BLIZZARD LEVEL";elements.waveCount.parentElement.querySelector("small").textContent="風速・降雪量による概念区分";elements.waveCount.textContent=stats.blizzardLabel;
      elements.alertTitle.textContent=stats.blizzardLabel;elements.alertDetail.textContent="降雪 "+scenario.snowRateCmH.toFixed(1)+" cm/h / 風速 "+scenario.windSpeedMs.toFixed(1)+" m/s";elements.alertCard.classList.toggle("active-red",stats.blizzardLevel>=3);elements.alertCard.classList.toggle("active-warning",stats.blizzardLevel===2);
    }else{earthquakeMap.clearSnow();elements.maxLabel.textContent="EST. SNOW DEPTH";elements.maxCaption.textContent="単純積算による地点別積雪";elements.maxIntensity.textContent="—";elements.waveCount.parentElement.querySelector("span").textContent="BLIZZARD LEVEL";elements.waveCount.parentElement.querySelector("small").textContent="風速・降雪量による概念区分";elements.waveCount.textContent="—";elements.alertTitle.textContent=scenario?"シナリオ終了":"大雪・吹雪シナリオ未設定";elements.alertDetail.textContent="条件を設定して計算してください";elements.alertCard.classList.remove("active-red","active-warning");}
    return;
  }
  if (state.mode === "landslide") {
    const scenario=window.disasterLandslideScenario;
    if(scenario&&state.simulationTime<scenario.durationHours*3600){
      const stats=earthquakeMap.updateLandslide(scenario,state.simulationTime);
      elements.maxLabel.textContent="LANDSLIDE RISK";elements.maxCaption.textContent="概念モデルによる地点別危険度";elements.maxIntensity.textContent=stats.maxRiskLabel;
      elements.waveCount.parentElement.querySelector("span").textContent="AFFECTED POINTS";elements.waveCount.parentElement.querySelector("small").textContent="危険度1以上の地点数";elements.waveCount.textContent=String(stats.affectedCount);
      elements.alertTitle.textContent=stats.maxRiskLabel;elements.alertDetail.textContent="最大地点の推定雨量 "+stats.maxRainMmH.toFixed(1)+" mm/h・累積 "+stats.maxAccumulatedMm.toFixed(0)+" mm";
      elements.alertCard.classList.toggle("active-red",stats.maxRisk>=4);elements.alertCard.classList.toggle("active-warning",stats.maxRisk===2||stats.maxRisk===3);
    }else{earthquakeMap.clearLandslide();elements.maxLabel.textContent="LANDSLIDE RISK";elements.maxCaption.textContent="概念モデルによる地点別危険度";elements.maxIntensity.textContent="—";elements.waveCount.parentElement.querySelector("span").textContent="AFFECTED POINTS";elements.waveCount.parentElement.querySelector("small").textContent="危険度1以上の地点数";elements.waveCount.textContent="0";elements.alertTitle.textContent=scenario?"シナリオ終了":"土砂災害シナリオ未設定";elements.alertDetail.textContent="条件を設定して計算してください";elements.alertCard.classList.remove("active-red","active-warning");}
    return;
  }
  if (state.mode === "rainflood") {
    const scenario=window.disasterRainFloodScenario;
    if(scenario && state.simulationTime < scenario.durationHours*3600){
      const stats=earthquakeMap.updateRainFlood(scenario,state.simulationTime);
      elements.maxLabel.textContent="ACCUMULATED RAIN";
      elements.maxCaption.textContent="設定雨量による累積雨量";
      elements.maxIntensity.textContent=stats.totalRainMm.toFixed(1)+" mm";
      elements.waveCount.parentElement.querySelector("span").textContent="FLOOD STAGE";
      elements.waveCount.parentElement.querySelector("small").textContent="概念的な浸水リスク段階";
      elements.waveCount.textContent=stats.floodLabel;
      elements.alertTitle.textContent=stats.floodLabel;
      elements.alertDetail.textContent="雨量 "+scenario.rainRateMmH+" mm/h / "+stats.rainLabel;
      elements.alertCard.classList.toggle("active-red",stats.floodLevel>=3);
      elements.alertCard.classList.toggle("active-warning",stats.floodLevel===2);
    }else{
      earthquakeMap.clearRainFlood();
      elements.maxLabel.textContent="ACCUMULATED RAIN";elements.maxCaption.textContent="設定雨量による累積雨量";elements.maxIntensity.textContent="—";
      elements.waveCount.parentElement.querySelector("span").textContent="FLOOD STAGE";elements.waveCount.parentElement.querySelector("small").textContent="概念的な浸水リスク段階";elements.waveCount.textContent="—";
      elements.alertTitle.textContent=scenario?"シナリオ終了":"豪雨シナリオ未設定";elements.alertDetail.textContent="条件を設定して計算してください";elements.alertCard.classList.remove("active-red","active-warning");
    }
    return;
  }
  if (state.mode === "volcano") {
    if (window.disasterVolcanoScenario && state.simulationTime < window.disasterVolcanoScenario.durationMin*60) earthquakeMap.updateVolcano(window.disasterVolcanoScenario,state.simulationTime);
    else earthquakeMap.clearVolcano();
    elements.maxLabel.textContent = "VOLCANO PROGRESS";
    elements.maxCaption.textContent = "噴火シナリオの経過時間";
    elements.maxIntensity.textContent = window.disasterVolcanoScenario ? formatDisplayTime(state.simulationTime) : "—";
    elements.waveCount.textContent = window.disasterVolcanoScenario ? Math.round(Math.min(100,state.simulationTime/(window.disasterVolcanoScenario.durationMin*60)*100))+"%" : "—";
    elements.waveCount.parentElement.querySelector("span").textContent = "ERUPTION";
    elements.waveCount.parentElement.querySelector("small").textContent = "設定時間に対する進行率";
    return;
  }
  if (state.mode === "typhoon") {
    const scenario=window.disasterTyphoonScenario;
    if(scenario && state.simulationTime < scenario.durationHours*3600)earthquakeMap.updateTyphoon(scenario,state.simulationTime);
    else earthquakeMap.clearTyphoon();
    elements.maxLabel.textContent="MAX WIND SPEED";
    elements.maxCaption.textContent="設定した最大風速（一定値）";
    elements.maxIntensity.textContent=scenario?scenario.windSpeedMs.toFixed(1)+" m/s":"—";
    elements.waveCount.parentElement.querySelector("span").textContent="TRACK PROGRESS";
    elements.waveCount.parentElement.querySelector("small").textContent="設定時間に対する進行率";
    elements.waveCount.textContent=scenario?Math.round(Math.min(100,state.simulationTime/(scenario.durationHours*3600)*100))+"%":"—";
    elements.alertTitle.textContent=scenario?"台風シナリオ再生中":"台風シナリオ未設定";
    elements.alertDetail.textContent=scenario?"中心気圧 "+scenario.pressureHpa+" hPa / 進行 "+scenario.direction+"°":"条件を設定して計算してください";
    elements.alertCard.classList.remove("active-red","active-warning");
    return;
  }
  if (state.mode === "live") return;
  if (state.mode === "stormsurge") {const surge=window.disasterStormSurgeScenarioAt?.(state.simulationTime),stats=surge?earthquakeMap.updateStormSurge(surge):null;if(!surge)earthquakeMap.clearStormSurge();elements.maxLabel.textContent="EST. SURGE HEIGHT";elements.maxCaption.textContent="沿岸代表地点の概念推定";elements.maxIntensity.textContent=stats&&stats.maxHeight>0?stats.maxHeight.toFixed(2)+" m":"—";elements.waveCount.parentElement.querySelector("span").textContent="AFFECTED COAST";elements.waveCount.parentElement.querySelector("small").textContent="0.5m以上の推定地点";elements.waveCount.textContent=stats?stats.affectedCount+"地点":"—";elements.alertTitle.textContent=surge?(stats.maxHeight>=2?"高潮シナリオ・高い推定値":stats.maxHeight>=.5?"高潮シナリオ再生中":"顕著な上昇なし"):"シナリオ未設定";elements.alertDetail.textContent=surge?("中心気圧 "+surge.pressureHpa+" hPa / 最大風速 "+surge.windSpeedMs.toFixed(1)+" m/s"):"台風連動または手動設定を選んでください";elements.alertCard.classList.toggle("active-red",!!stats&&stats.maxHeight>=2);elements.alertCard.classList.toggle("active-warning",!!stats&&stats.maxHeight>=.5&&stats.maxHeight<2);return;}
  if (state.mode === "tsunami") {
    earthquakeMap.updateSources([], null, state.simulationTime, { showP: false, showS: false, showIntensity: false, regionalCount: 3 }, () => {});
    const independent = elements.tsunamiSourceMode.value === "independent";
    const source = independent ? { ...state.tsunamiSource } : (selectedSource() || initialSource());
    const delay = (independent ? 0 : Number(source.delay || 0)) + readUnitValue(elements.tsunamiDelay, elements.tsunamiDelayUnit, {sec:1,min:60,hour:3600});
    const height = independent ? readUnitValue(elements.tsunamiHeight, elements.tsunamiHeightUnit, {m:1,cm:.01}) : Tsunami.linkedSourceHeight(source);
    const waterDepth = readUnitValue(elements.tsunamiWaterDepth, elements.tsunamiDepthUnit, {m:1,km:1000}, 4000);
    const stats = earthquakeMap.updateTsunami(source, state.simulationTime - delay, waterDepth, height);
    state.tsunamiStats = stats;
    const level = Tsunami.alertLevel(stats.maxHeight);
    if (state.simulationTime > 0 && level.code !== "forecast" && level.code !== state.lastTsunamiAlert) playAlertSound();
    state.lastTsunamiAlert = level.code;
    elements.maxIntensity.textContent = stats.maxHeight > 0 ? stats.maxHeight.toFixed(2) + " m" : "—";
    elements.maxLabel.textContent = "MAX EST. TSUNAMI";
    elements.maxCaption.textContent = "表示地点での簡易推定最大波高";
    elements.alertTitle.textContent = stats.maxHeight > 0 ? level.label : "津波到達前";
    elements.alertDetail.textContent = stats.nearest ? stats.nearest.name + "付近・推定 " + stats.nearest.height.toFixed(2) + "m（参考値）" : "沿岸表示地点に到達していません";
    elements.alertCard.classList.toggle("active-red", level.code === "major");
    elements.alertCard.classList.toggle("active-warning", level.code === "warning" || level.code === "advisory");
    elements.waveCount.textContent = stats.nextArrival ? stats.nextArrival.name + " " + Math.max(0, Math.ceil((stats.nextArrival.arrival - Math.max(0, state.simulationTime - delay)) / 60)) + "分" : (stats.reachedCount + "地点");
    elements.waveCount.parentElement.querySelector("span").textContent = "WAVE RADIUS";
    elements.waveCount.parentElement.querySelector("small").textContent = "簡易計算の波面半径";
    return;
  }
  elements.maxLabel.textContent = "MAX EST. INTENSITY";
  elements.maxCaption.textContent = "現在の最大震度相当";
  elements.waveCount.parentElement.querySelector("span").textContent = "WAVEFRONTS";
  elements.waveCount.parentElement.querySelector("small").textContent = "到達済み波面";
  earthquakeMap.clearTsunami();
  earthquakeMap.clearRainFlood();
  earthquakeMap.updateSources(
    state.sources,
    state.selectedId,
    state.simulationTime,
    {
      showP: elements.showP.checked,
      showS: elements.showS.checked,
      showIntensity: elements.showIntensity.checked,
      regionalCount: Number(elements.regionalCount.value)
    },
    (maxIntensity) => {
      state.currentMaxIntensity = maxIntensity;
      updateTelemetry();
    }
  );
  updateTelemetry();
}

function selectSource(id) {
  if (!state.sources.some((source) => source.id === id)) return;
  state.placingSourceId = null;
  if (earthquakeMap) earthquakeMap.setPlacementMode(false);
  if (elements.chooseLocation) elements.chooseLocation.textContent = "地図で位置を指定";
  if (elements.coordinateHint) elements.coordinateHint.textContent = "位置を変更する場合は、もう一度「地図で位置を指定」を押してください。";
  if (elements.mapInstruction) elements.mapInstruction.textContent = "震源を選択して「地図で位置を指定」";
  state.selectedId = id;
  syncSourceForm();
  renderSourceList();
  renderSimulation();
}

function updateSelectedSourceFromForm() {
  const source = selectedSource();
  if (!source) return;
  const magnitude = Number(elements.mag.value);
  if (Number.isFinite(magnitude)) source.mag = Number(clamp(magnitude, 1, 9.9).toFixed(1));
  const depthValue = Number(elements.depth.value);
  if (Number.isFinite(depthValue)) source.depth = clamp(elements.sourceDepthUnit?.value === "m" ? depthValue / 1000 : depthValue, 0, 700);
  const delayValue = Number(elements.delay.value);
  if (Number.isFinite(delayValue)) {
    const factor = {sec:1,min:60,hour:3600}[elements.sourceDelayUnit?.value || "sec"];
    source.delay = clamp(delayValue * factor, 0, 2592000);
  }
  renderSourceList();
  syncTimelineRange();
  renderSimulation();
}

function addSource() {
  if (state.sources.length >= MAX_SOURCES) return;
  const id = "source-" + nextSourceNumber;
  nextSourceNumber += 1;
  const reference = selectedSource() || initialSource();
  state.sources.push({
    id, lat: reference.lat, lon: reference.lon, mag: 6.0, depth: 20, delay: 30
  });
  selectSource(id);
  beginLocationPlacement(id);
}

function beginLocationPlacement(id) {
  if (!state.sources.some((source) => source.id === id)) return;
  state.placingSourceId = id;
  earthquakeMap.setPlacementMode(true);
  const index = state.sources.findIndex((source) => source.id === id) + 1;
  elements.chooseLocation.textContent = "地図をクリックして設置中…";
  elements.coordinateHint.textContent = "地図上をクリックすると、震源 " + index + " の位置が確定します。";
  elements.mapInstruction.textContent = "設置先をクリックしてください";
}

function removeSource(id) {
  if (state.sources.length <= 1) return;
  state.sources = state.sources.filter((source) => source.id !== id);
  if (state.selectedId === id) state.selectedId = state.sources[0].id;
  if (state.placingSourceId === id) { state.placingSourceId = null; earthquakeMap.setPlacementMode(false); }
  syncSourceForm();
  renderSourceList();
  syncTimelineRange();
  renderSimulation();
}

function resetSources() {
  setPlaying(false);
  state.sources = [initialSource()];
  state.selectedId = "source-1";
  state.placingSourceId = null;
  earthquakeMap.setPlacementMode(false);
  nextSourceNumber = 2;
  state.simulationTime = 0;
  syncSourceForm();
  renderSourceList();
  renderSimulation();
}

function setSimulationTime(seconds) {
  state.simulationTime = clamp(Number(seconds) || 0, 0, timelineEndSeconds());
  renderSimulation();
}

async function handleMapClick(latlng) {
  if (state.mode === "snow" && state.snowPicking) {const lat=clamp(Number(latlng.lat),20,50),lon=clamp(Number(latlng.lng),120,155);document.getElementById("snow-lat").value=lat.toFixed(3);document.getElementById("snow-lon").value=lon.toFixed(3);state.snowPicking=false;earthquakeMap.setPlacementMode(false);window.disasterSnowApply?.();return;}
  if (state.mode === "stormsurge" && state.stormSurgePicking) {const lat=clamp(Number(latlng.lat),0,50),lon=clamp(Number(latlng.lng),120,180);document.getElementById("stormsurge-lat").value=lat.toFixed(3);document.getElementById("stormsurge-lon").value=lon.toFixed(3);state.stormSurgePicking=false;earthquakeMap.setPlacementMode(false);window.disasterStormSurgeApply?.();return;}
  if (state.mode === "landslide" && state.landslidePicking) {
    const lat=clamp(Number(latlng.lat),20,50),lon=clamp(Number(latlng.lng),120,155);
    document.getElementById("landslide-lat").value=lat.toFixed(3);document.getElementById("landslide-lon").value=lon.toFixed(3);
    state.landslidePicking=false;earthquakeMap.setPlacementMode(false);window.disasterLandslideApply?.();return;
  }
  if (state.mode === "rainflood" && state.rainFloodPicking) {
    const lat=clamp(Number(latlng.lat),20,50), lon=clamp(Number(latlng.lng),120,155);
    const latInput=document.getElementById("rainflood-lat"),lonInput=document.getElementById("rainflood-lon");
    if(latInput&&lonInput){latInput.value=lat.toFixed(3);lonInput.value=lon.toFixed(3);}
    state.rainFloodPicking=false;earthquakeMap.setPlacementMode(false);
    window.disasterRainFloodApply?.();
    return;
  }
  if (state.mode === "typhoon" && state.typhoonPicking) {
    const lat=clamp(Number(latlng.lat),0,45), lon=clamp(Number(latlng.lng),100,180);
    document.getElementById("typhoon-lat").value=lat.toFixed(3);
    document.getElementById("typhoon-lon").value=lon.toFixed(3);
    state.typhoonPicking=false;earthquakeMap.setPlacementMode(false);
    window.disasterTyphoonApply?.();
    return;
  }
  if (state.mode === "tsunami" && state.tsunamiPicking) {
    const land = await earthquakeMap.isLandAt(latlng);
    if (!state.tsunamiPicking || state.mode !== "tsunami") return;
    if (land === null) {
      elements.tsunamiHint.textContent = "陸地判定データを読み込めません。通信状態を確認して再読み込みしてください。";
      return;
    }
    if (land) {
      elements.tsunamiHint.textContent = "そこは陸地です。津波の波源は海上に指定してください。";
      return;
    }
    state.tsunamiSource = { lat: Number(latlng.lat.toFixed(3)), lon: Number(latlng.lng.toFixed(3)) };
    elements.tsunamiLat.value = state.tsunamiSource.lat;
    elements.tsunamiLon.value = state.tsunamiSource.lon;
    state.tsunamiPicking = false;
    earthquakeMap.setPlacementMode(false);
    elements.tsunamiHint.textContent = "海上に波源を設定しました。";
    renderSimulation();
    return;
  }
  if (!state.placingSourceId) return;
  const source = state.sources.find((item) => item.id === state.placingSourceId);
  if (!source) return;
  source.lat = Number(latlng.lat.toFixed(3));
  source.lon = Number(latlng.lng.toFixed(3));
  state.placingSourceId = null;
  earthquakeMap.setPlacementMode(false);
  elements.chooseLocation.textContent = "地図で位置を指定";
  elements.coordinateHint.textContent = "位置を変更する場合は、もう一度「地図で位置を指定」を押してください。";
  elements.mapInstruction.textContent = "震源を選択して「地図で位置を指定」";
  syncSourceForm();
  renderSourceList();
  renderSimulation();
}

function bindEvents() {
  function setMode(mode) {
    if (state.mode === "stormsurge" && mode !== "stormsurge") { state.stormSurgePicking = false; earthquakeMap.setPlacementMode(false); }
    if (state.mode === "snow" && mode !== "snow") { state.snowPicking = false; earthquakeMap.setPlacementMode(false); }
    if (state.mode === "landslide" && mode !== "landslide" && mode !== "overview") {
      earthquakeMap.clearLandslide();
      state.landslidePicking = false;
      earthquakeMap.setPlacementMode(false);
    }
    state.mode = mode;
    // A typhoon covers hundreds or thousands of kilometres over many hours.
    // Start this mode at one simulated hour per real second so movement is visible.
    if ((mode === "typhoon" || mode === "rainflood" || mode === "landslide" || mode === "stormsurge" || mode === "snow") && state.speed < 60) {
      state.speed = 3600;
      elements.speed.value = "3600";
    }
    elements.modeOverview.classList.toggle("active",mode==="overview");
    elements.modeOverview.setAttribute("aria-pressed",String(mode==="overview"));
    elements.modeEarthquake.classList.toggle("active", mode === "earthquake");
    elements.modeTsunami.classList.toggle("active", mode === "tsunami");
    elements.modeVolcano.classList.toggle("active", mode === "volcano");
    elements.modeTyphoon.classList.toggle("active", mode === "typhoon");
    elements.modeRainFlood.classList.toggle("active", mode === "rainflood");
    elements.modeLandslide.classList.toggle("active", mode === "landslide");
    elements.modeStormSurge.classList.toggle("active", mode === "stormsurge");
    elements.modeSnow.classList.toggle("active", mode === "snow");
    elements.modeLive.classList.toggle("active", mode === "live");
    elements.modeEarthquake.setAttribute("aria-pressed", String(mode === "earthquake"));
    elements.modeTsunami.setAttribute("aria-pressed", String(mode === "tsunami"));
    elements.modeVolcano.setAttribute("aria-pressed", String(mode === "volcano"));
    elements.modeTyphoon.setAttribute("aria-pressed", String(mode === "typhoon"));
    elements.modeRainFlood.setAttribute("aria-pressed", String(mode === "rainflood"));
    elements.modeLandslide.setAttribute("aria-pressed", String(mode === "landslide"));
    elements.modeStormSurge.setAttribute("aria-pressed", String(mode === "stormsurge"));
    elements.modeSnow.setAttribute("aria-pressed", String(mode === "snow"));
    elements.modeLive.setAttribute("aria-pressed", String(mode === "live"));
    elements.overviewControls.hidden = mode !== "overview";
    elements.displayPanel.hidden = mode === "live";
    elements.quakeDisplayOptions.hidden = !["earthquake","overview"].includes(mode);
    elements.alertThresholdField.hidden = !["earthquake","overview"].includes(mode);
    elements.earthquakeControls.hidden = mode !== "earthquake";
    elements.tsunamiControls.hidden = mode !== "tsunami";
    elements.volcanoControls.hidden = mode !== "volcano";
    elements.typhoonControls.hidden = mode !== "typhoon";
    elements.rainFloodControls.hidden = mode !== "rainflood";
    elements.landslideControls.hidden = mode !== "landslide";
    elements.stormSurgeControls.hidden = mode !== "stormsurge";
    elements.snowControls.hidden = mode !== "snow";
    elements.liveControls.hidden = mode !== "live";
    elements.mapHeading.textContent = ({overview:"日本列島 / 総合自然災害シミュレーション",earthquake:"日本列島 / 地震動シミュレーション",tsunami:"日本列島 / 津波伝播シミュレーション",volcano:"日本列島 / 火山噴火シミュレーション",typhoon:"日本列島 / 台風進路シミュレーション",rainflood:"日本列島 / 豪雨・洪水シミュレーション",landslide:"日本列島 / 土砂災害シミュレーション",stormsurge:"日本列島 / 高潮シミュレーション",snow:"日本列島 / 大雪・吹雪シミュレーション",live:"日本列島 / 気象庁リアルタイム情報"})[mode];
    elements.mapSubheading.textContent = ({overview:"JAPAN REGION · ALL HAZARDS OVERVIEW",earthquake:"JAPAN REGION · EARTHQUAKE SIMULATION",tsunami:"JAPAN REGION · TSUNAMI SCENARIO",volcano:"JAPAN REGION · VOLCANO SCENARIO",typhoon:"JAPAN REGION · TYPHOON SCENARIO",rainflood:"JAPAN REGION · HEAVY RAIN / FLOOD SCENARIO",landslide:"JAPAN REGION · LANDSLIDE SCENARIO",stormsurge:"JAPAN REGION · STORM SURGE SCENARIO",snow:"JAPAN REGION · HEAVY SNOW / BLIZZARD SCENARIO",live:"JAPAN REGION · JMA LIVE FEED"})[mode];
    elements.legendTitle.textContent = mode === "overview" ? "総合表示（災害別の色分け）" : mode === "tsunami" ? "津波の予想区分（簡易推定）" : mode === "volcano" ? "火山噴火の表示色" : mode === "typhoon" ? "台風の風域（概念表示）" : mode === "rainflood" ? "地点別雨量（mm/h・累積mm）" : mode === "landslide" ? "地点別の土砂災害危険度（概念）" : mode === "stormsurge" ? "沿岸地点の高潮推定（概念）" : mode === "snow" ? "地点別の積雪・吹雪（概念）" : mode === "live" ? "気象庁発表の種類" : "各地の推定震度（丸印）";
    elements.waveLegend.hidden = mode !== "earthquake";
    const legends = {
      earthquake: ['<span class="legend-chip intensity-0">0</span><span class="legend-chip intensity-1">1</span><span class="legend-chip intensity-2">2</span><span class="legend-chip intensity-3">3</span><span class="legend-chip intensity-4">4</span><span class="legend-chip intensity-5l">5弱</span><span class="legend-chip intensity-5u">5強</span><span class="legend-chip intensity-6l">6弱</span><span class="legend-chip intensity-6u">6強</span><span class="legend-chip intensity-7">7</span>', '地震シミュレーションの推定震度'],
      tsunami: ['<span class="legend-chip" style="background:#bfe9f5">予報</span><span class="legend-chip" style="background:#f2dc70">注意</span><span class="legend-chip" style="background:#f39a43">警報</span><span class="legend-chip" style="background:#d83d50;color:white">大津波</span>', '沿岸地点の推定波高に応じた区分'],
      volcano: ['<span class="legend-chip" style="background:#85898c">降灰</span><span class="legend-chip" style="background:#9a7b68">噴煙</span><span class="legend-chip" style="background:#f04424;color:white">溶岩</span><span class="legend-chip" style="background:#d94a45;color:white">危険域</span>', '時間制御に合わせて表示範囲が伸びます'],
      typhoon: ['<span class="legend-chip" style="background:#d94b40;color:white">暴風域</span><span class="legend-chip" style="background:#e8c34f;color:#26313a">強風域</span><span class="legend-chip" style="background:#3183b8;color:white">進路</span>', '設定値による円形の概念表示'],
      rainflood: ['<span class="legend-chip" style="background:#2388bd;color:white">雨域</span><span class="legend-chip" style="background:#e7c84c;color:#26313a">浸水イメージ</span><span class="legend-chip" style="background:#d94b40;color:white">高リスク</span>', '雨雲の移動と累積雨量の変化（概念表示）'],
      stormsurge: ['<span class="legend-chip" style="background:#45a9ce">0.5m未満</span><span class="legend-chip" style="background:#e4c447">0.5〜1m</span><span class="legend-chip" style="background:#f07836">1〜2m</span><span class="legend-chip" style="background:#d72e43;color:white">2m以上</span>', '気圧低下・風による簡易推定値。公式警報区分ではありません'],
      snow: ['<span class="legend-chip" style="background:#45a9ce">1cm以上</span><span class="legend-chip" style="background:#e4c447">10cm以上</span><span class="legend-chip" style="background:#f07836">30cm以上</span><span class="legend-chip" style="background:#d72e43;color:white">50cm以上</span>', '降雪量の単純積算。吹雪区分も概念値です'],
      overview: ['<span class="legend-chip" style="background:#2689bd;color:white">地震</span><span class="legend-chip" style="background:#d33c55;color:white">津波</span><span class="legend-chip" style="background:#85898c;color:white">降灰</span><span class="legend-chip" style="background:#f04424;color:white">溶岩</span><span class="legend-chip" style="background:#d94b40;color:white">台風</span><span class="legend-chip" style="background:#2388bd;color:white">豪雨</span>', '各災害のON/OFFと開始遅延を総合制御'],
      live: ['<span class="legend-chip" style="background:#2689bd;color:white">地震</span><span class="legend-chip" style="background:#d33c55;color:white">津波</span><span class="legend-chip" style="background:#c56b32;color:white">火山</span><span class="legend-chip" style="background:#df8d2b;color:white">台風</span><span class="legend-chip" style="background:#64748b;color:white">その他</span>', 'リアルタイム情報の分類']
    };
    const legend = legends[mode];
    elements.legendScale.innerHTML = legend[0];
    elements.legendNote.textContent = legend[1];
    if (mode !== "volcano" && mode !== "overview") earthquakeMap.clearVolcano();
    if (mode !== "typhoon" && mode !== "overview") earthquakeMap.clearTyphoon();
    if (mode !== "stormsurge" && mode !== "overview") earthquakeMap.clearStormSurge();
    if (mode !== "snow" && mode !== "overview") earthquakeMap.clearSnow();
    if (mode !== "live") earthquakeMap.clearLiveEvents();
    if (mode !== "rainflood" && mode !== "overview") earthquakeMap.clearRainFlood();
    if (mode === "volcano" || mode === "typhoon" || mode === "rainflood" || mode === "stormsurge" || mode === "snow" || mode === "live") {
      earthquakeMap.updateSources([], null, 0, {showP:false,showS:false,showIntensity:false,regionalCount:1}, () => {});
      earthquakeMap.clearTsunami();
    }
    renderSimulation();
  }
  elements.modeOverview.addEventListener("click",()=>setMode("overview"));
  elements.modeEarthquake.addEventListener("click", () => setMode("earthquake"));
  elements.modeTsunami.addEventListener("click", () => setMode("tsunami"));
  elements.modeVolcano.addEventListener("click", () => setMode("volcano"));
  elements.modeTyphoon.addEventListener("click", () => { setMode("typhoon"); window.disasterTyphoonApply?.(); });
  elements.modeRainFlood.addEventListener("click", () => { setMode("rainflood"); window.disasterRainFloodApply?.(); });
  elements.modeLandslide.addEventListener("click", () => { setMode("landslide"); window.disasterLandslideApply?.(); });
  elements.modeStormSurge.addEventListener("click", () => { setMode("stormsurge"); window.disasterStormSurgeApply?.(); });
  elements.modeSnow.addEventListener("click", () => { setMode("snow"); window.disasterSnowApply?.(); });
  elements.modeLive.addEventListener("click", () => setMode("live"));
  window.disasterAppSetMode = setMode;
  ["Earthquake","Tsunami","Volcano","Typhoon","RainFlood","Landslide","StormSurge","Snow"].forEach(kind=>[elements["overview"+kind+"On"],elements["overview"+kind+"Delay"],elements["overview"+kind+"Unit"]].forEach(el=>el?.addEventListener("change",()=>{if(state.mode==="overview"){syncTimelineRange();renderSimulation();}})));
  elements.tsunamiSourceMode.addEventListener("change", () => {
    const linked = elements.tsunamiSourceMode.value === "linked";
    elements.tsunamiHint.textContent = linked ? "地震モードで選択中の震源を波源位置として使用します。波高は規模・深さからの仮定値で、実際の津波予測ではありません。" : "単独津波として、波源位置・初期水位・水深・遅延を手動設定します。";
    renderSimulation();
  });
  [elements.tsunamiHeight, elements.tsunamiWaterDepth, elements.tsunamiDelay].forEach((el) => {
    el.addEventListener("change", renderSimulation);
  });
  const bindUnitSwitch=(input,selector,factors,onChange=renderSimulation)=>{
    if(!input||!selector)return;
    let previousFactor=factors[selector.value]||1;
    selector.addEventListener("change",()=>{
      const nextFactor=factors[selector.value]||1,current=Number(input.value);
      if(Number.isFinite(current))input.value=String(Number((current*previousFactor/nextFactor).toPrecision(7)));
      previousFactor=nextFactor;onChange();
    });
  };
  window.disasterBindUnit=bindUnitSwitch;
  bindUnitSwitch(elements.depth,elements.sourceDepthUnit,{km:1,m:.001},()=>syncSourceForm());
  bindUnitSwitch(elements.delay,elements.sourceDelayUnit,{sec:1,min:60,hour:3600},updateSelectedSourceFromForm);
  bindUnitSwitch(elements.tsunamiHeight,elements.tsunamiHeightUnit,{m:1,cm:.01});
  bindUnitSwitch(elements.tsunamiWaterDepth,elements.tsunamiDepthUnit,{m:1,km:1000});
  bindUnitSwitch(elements.tsunamiDelay,elements.tsunamiDelayUnit,{sec:1,min:60,hour:3600});
  async function validateManualTsunamiCoordinates() {
    const proposed = {
      lat: clamp(Number(elements.tsunamiLat.value) || 37.75, 20, 50),
      lon: clamp(Number(elements.tsunamiLon.value) || 142, 120, 155)
    };
    const land = await earthquakeMap.isLandAt({ lat: proposed.lat, lng: proposed.lon });
    if (land === null) {
      elements.tsunamiHint.textContent = "陸地判定データを読み込めません。通信状態を確認してください。";
      elements.tsunamiLat.value = state.tsunamiSource.lat;
      elements.tsunamiLon.value = state.tsunamiSource.lon;
      return;
    }
    if (land) {
      elements.tsunamiHint.textContent = "入力した座標は陸地です。海上の座標を入力してください。";
      elements.tsunamiLat.value = state.tsunamiSource.lat;
      elements.tsunamiLon.value = state.tsunamiSource.lon;
      return;
    }
    state.tsunamiSource = proposed;
    elements.tsunamiHint.textContent = "海上の波源座標を更新しました。";
    renderSimulation();
  }
  [elements.tsunamiLat, elements.tsunamiLon].forEach(el => el.addEventListener("change", validateManualTsunamiCoordinates));
  document.getElementById("typhoon-pick").addEventListener("click",()=>{
    state.typhoonPicking=true;earthquakeMap.setPlacementMode(true);
    document.getElementById("typhoon-summary").textContent="地図上の位置をクリックして台風中心を設定してください。";
  });
  elements.tsunamiPick.addEventListener("click", () => {
    state.tsunamiPicking = true;
    earthquakeMap.setPlacementMode(true);
    elements.tsunamiHint.textContent = "地図上の海をクリックしてください。陸地は波源に設定できません。";
  });
  elements.addSource.addEventListener("click", addSource);
  elements.clearSources.addEventListener("click", resetSources);
  elements.fitJapan.addEventListener("click", earthquakeMap.fitJapan);
  elements.chooseLocation.addEventListener("click", () => { const source = selectedSource(); if (source) beginLocationPlacement(source.id); });
  elements.sourceList.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-source]");
    if (removeButton) {
      event.stopPropagation();
      removeSource(removeButton.dataset.removeSource);
      return;
    }
    const item = event.target.closest("[data-source-id]");
    if (item) { selectSource(item.dataset.sourceId); elements.chooseLocation.textContent = "地図で位置を指定"; elements.coordinateHint.textContent = "位置を変更する場合は、もう一度「地図で位置を指定」を押してください。"; elements.mapInstruction.textContent = "震源を選択して「地図で位置を指定」"; }
  });
  elements.sourceList.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-source-id]")) {
      event.preventDefault();
      selectSource(event.target.dataset.sourceId);
    }
  });

  [elements.mag, elements.depth, elements.delay].forEach((input) => {
    input.addEventListener("change", updateSelectedSourceFromForm);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        input.blur();
        updateSelectedSourceFromForm();
      }
    });
  });

  [elements.showP, elements.showS, elements.showIntensity, elements.redAlert, elements.alertThreshold, elements.regionalCount, elements.volcanoDuration].filter(Boolean).forEach((input) => {
    input.addEventListener("change", renderSimulation);
  });

  elements.playPause.addEventListener("click", () => {
    if (!state.playing && elements.soundEnabled.checked) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass && !audioContext) audioContext = new AudioContextClass();
      if (audioContext?.state === "suspended") audioContext.resume();
    }
    setPlaying(!state.playing);
  });
  elements.resetTime.addEventListener("click", () => {
    setPlaying(false);
    alertSoundPlayed = false;
    setSimulationTime(0);
  });
  elements.stepForward.addEventListener("click",()=>{
    setPlaying(false);
    const unit=elements.timeUnit?.value||"auto";
    const amount=({auto:1,sec:1,min:60,hour:3600,day:86400})[unit]||1;
    setSimulationTime(state.simulationTime+amount);
  });
  const syncStepLabel=()=>{
    const unit=elements.timeUnit?.value||"auto";
    elements.stepForward.textContent="＋1"+({auto:"秒",sec:"秒",min:"分",hour:"時間",day:"日"})[unit];
  };
  elements.timeUnit?.addEventListener("change",()=>{syncStepLabel();renderSimulation();});
  syncStepLabel();
  elements.speed.addEventListener("change", () => {
    const selectedSpeed = Number(elements.speed.value);
    state.speed = SPEED_OPTIONS.includes(selectedSpeed) ? selectedSpeed : 1;
    if (state.playing) elements.simulationState.textContent = "RUNNING · " + speedText(state.speed);
  });
  const syncLimitControls = () => {
    const manual = !!elements.timelineLimitEnabled?.checked;
    elements.timelineLimitValue.disabled = !manual;
    elements.timelineLimitUnit.disabled = !manual;
    syncTimelineRange();
    renderSimulation();
  };
  elements.timelineLimitEnabled?.addEventListener("change", syncLimitControls);
  [elements.timelineLimitValue, elements.timelineLimitUnit].forEach(el => el?.addEventListener("change", () => {
    if (elements.timelineLimitEnabled.checked) syncLimitControls();
  }));
  elements.timeline.addEventListener("input", () => {
    setPlaying(false);
    setSimulationTime(Number(elements.timeline.value));
  });
}

function animationLoop(timestamp) {
  if (state.playing) {
    if (state.lastFrame > 0) {
      const elapsed = Math.min(0.25, (timestamp - state.lastFrame) / 1000);
      state.simulationTime += elapsed * state.speed;
      if (state.simulationTime >= timelineEndSeconds()) {
        state.simulationTime = timelineEndSeconds();
        setPlaying(false);
        renderSimulation();
      }
    }
    state.lastFrame = timestamp;

    if (timestamp - state.lastRender >= 80) {
      state.lastRender = timestamp;
      renderSimulation();
    }
  }
  requestAnimationFrame(animationLoop);
}

function start(attempt = 0) {
  if (!window.L) {
    if (attempt < 40) {
      window.setTimeout(() => start(attempt + 1), 100);
      return;
    }
    document.getElementById("map").innerHTML =
      '<div class="map-error">地図ライブラリを読み込めませんでした。インターネット接続を確認して再読み込みしてください。</div>';
    return;
  }

  earthquakeMap = createEarthquakeMap(handleMapClick, selectSource);
  window.disasterAppMap = earthquakeMap;
  window.disasterAppState = state;
  window.disasterAppRender = renderSimulation;
  bindEvents();
  syncSourceForm();
  renderSourceList();
  syncTimelineRange();
  renderSimulation();
  requestAnimationFrame(animationLoop);
}

start();
