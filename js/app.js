const { SOURCE_COLORS, WAVE_SPEEDS, formatSimulationTime, intensityLabel } = window.EarthquakeModel;
const Tsunami = window.TsunamiModel;
const { createEarthquakeMap } = window.EarthquakeMap;

const MAX_SOURCES = 8;
const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 3, 5, 10, 20, 50, 100, 1000, 10000, 60, 3600, 86400];
const speedText = speed => ({60:"1分/秒",3600:"1時間/秒",86400:"1日/秒"})[speed] || speed+"倍速";

const elements = {
  sourceList: document.getElementById("source-list"),
  modeEarthquake: document.getElementById("mode-earthquake"), modeTsunami: document.getElementById("mode-tsunami"), modeVolcano: document.getElementById("mode-volcano"), modeLive: document.getElementById("mode-live"),
  earthquakeControls: document.getElementById("earthquake-controls"), tsunamiControls: document.getElementById("tsunami-controls"), volcanoControls: document.getElementById("volcano-controls"), liveControls: document.getElementById("live-controls"),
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
  placingSourceId: null, mode: "earthquake", tsunamiPicking: false, tsunamiSource: { lat: 37.75, lon: 142.0 }, tsunamiStats: null, lastTsunamiAlert: "forecast"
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

function timelineEndSeconds() {
  const latestDelay = state.sources.reduce((max, source) => Math.max(max, Number(source.delay) || 0), 0);
  const tsunamiDelay = Number(elements.tsunamiDelay?.value) || 0;
  const volcanoDuration = Number(elements.volcanoDuration?.value) || 0;
  return Math.min(2592000, Math.max(600, latestDelay + tsunamiDelay + 600, volcanoDuration * 60));
}

function formatClock(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safe / 60);
  const remainder = Math.floor(safe % 60);
  return String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
}

function syncTimelineRange() {
  const end = timelineEndSeconds();
  elements.timeline.max = String(end);
  elements.timelineEnd.textContent = formatClock(end);
  if (state.simulationTime > end) state.simulationTime = end;
  elements.timeline.value = String(state.simulationTime);
}

function syncSourceForm() {
  const source = selectedSource();
  if (!source) return;
  elements.position.textContent = "北緯 " + source.lat.toFixed(3) + "° / 東経 " + source.lon.toFixed(3) + "°";
  elements.mag.value = source.mag.toFixed(1);
  elements.depth.value = String(source.depth);
  elements.delay.value = String(source.delay);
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
  elements.time.textContent = formatSimulationTime(state.simulationTime);
  elements.timelineCurrent.textContent = formatSimulationTime(state.simulationTime);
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
  if (state.mode === "volcano") {
    if (window.disasterVolcanoScenario) earthquakeMap.updateVolcano(window.disasterVolcanoScenario,state.simulationTime);
    elements.maxLabel.textContent = "VOLCANO PROGRESS";
    elements.maxCaption.textContent = "噴火シナリオの経過時間";
    elements.maxIntensity.textContent = window.disasterVolcanoScenario ? Math.floor(state.simulationTime)+" s" : "—";
    elements.waveCount.textContent = window.disasterVolcanoScenario ? Math.round(Math.min(100,state.simulationTime/(window.disasterVolcanoScenario.durationMin*60)*100))+"%" : "—";
    elements.waveCount.parentElement.querySelector("span").textContent = "ERUPTION";
    elements.waveCount.parentElement.querySelector("small").textContent = "設定時間に対する進行率";
    return;
  }
  if (state.mode === "live") return;
  if (state.mode === "tsunami") {
    earthquakeMap.updateSources([], null, state.simulationTime, { showP: false, showS: false, showIntensity: false, regionalCount: 3 }, () => {});
    const independent = elements.tsunamiSourceMode.value === "independent";
    const source = independent ? { ...state.tsunamiSource } : (selectedSource() || initialSource());
    const delay = (independent ? 0 : Number(source.delay || 0)) + (Number(elements.tsunamiDelay.value) || 0);
    const height = independent ? Number(elements.tsunamiHeight.value) : Tsunami.linkedSourceHeight(source);
    const waterDepth = Number(elements.tsunamiWaterDepth.value) || 4000;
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
  const fields = [
    ["mag", elements.mag, 1, 9.9, 1],
    ["depth", elements.depth, 0, 700, 0],
    ["delay", elements.delay, 0, 7200, 0]
  ];
  for (const [key, input, min, max, precision] of fields) {
    const raw = input.value.trim();
    if (raw === "") continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    const bounded = clamp(value, min, max);
    source[key] = precision === 0 ? Math.round(bounded) : Number(bounded.toFixed(precision));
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
    state.mode = mode;
    elements.modeEarthquake.classList.toggle("active", mode === "earthquake");
    elements.modeTsunami.classList.toggle("active", mode === "tsunami");
    elements.modeVolcano.classList.toggle("active", mode === "volcano");
    elements.modeLive.classList.toggle("active", mode === "live");
    elements.modeEarthquake.setAttribute("aria-pressed", String(mode === "earthquake"));
    elements.modeTsunami.setAttribute("aria-pressed", String(mode === "tsunami"));
    elements.modeVolcano.setAttribute("aria-pressed", String(mode === "volcano"));
    elements.modeLive.setAttribute("aria-pressed", String(mode === "live"));
    elements.earthquakeControls.hidden = mode !== "earthquake";
    elements.tsunamiControls.hidden = mode !== "tsunami";
    elements.volcanoControls.hidden = mode !== "volcano";
    elements.liveControls.hidden = mode !== "live";
    elements.mapHeading.textContent = ({earthquake:"日本列島 / 地震動シミュレーション",tsunami:"日本列島 / 津波伝播シミュレーション",volcano:"日本列島 / 火山噴火シミュレーション",live:"日本列島 / 気象庁リアルタイム情報"})[mode];
    elements.mapSubheading.textContent = ({earthquake:"JAPAN REGION · EARTHQUAKE SIMULATION",tsunami:"JAPAN REGION · TSUNAMI SCENARIO",volcano:"JAPAN REGION · VOLCANO SCENARIO",live:"JAPAN REGION · JMA LIVE FEED"})[mode];
    elements.legendTitle.textContent = mode === "tsunami" ? "津波の予想区分（簡易推定）" : mode === "volcano" ? "火山噴火の表示色" : mode === "live" ? "気象庁発表の種類" : "各地の推定震度（丸印）";
    elements.waveLegend.hidden = mode !== "earthquake";
    const legends = {
      earthquake: ['<span class="legend-chip intensity-0">0</span><span class="legend-chip intensity-1">1</span><span class="legend-chip intensity-2">2</span><span class="legend-chip intensity-3">3</span><span class="legend-chip intensity-4">4</span><span class="legend-chip intensity-5l">5弱</span><span class="legend-chip intensity-5u">5強</span><span class="legend-chip intensity-6l">6弱</span><span class="legend-chip intensity-6u">6強</span><span class="legend-chip intensity-7">7</span>', '地震シミュレーションの推定震度'],
      tsunami: ['<span class="legend-chip" style="background:#bfe9f5">予報</span><span class="legend-chip" style="background:#f2dc70">注意</span><span class="legend-chip" style="background:#f39a43">警報</span><span class="legend-chip" style="background:#d83d50;color:white">大津波</span>', '沿岸地点の推定波高に応じた区分'],
      volcano: ['<span class="legend-chip" style="background:#85898c">降灰</span><span class="legend-chip" style="background:#9a7b68">噴煙</span><span class="legend-chip" style="background:#f04424;color:white">溶岩</span><span class="legend-chip" style="background:#d94a45;color:white">危険域</span>', '時間制御に合わせて表示範囲が伸びます'],
      live: ['<span class="legend-chip" style="background:#2689bd;color:white">地震</span><span class="legend-chip" style="background:#d33c55;color:white">津波</span><span class="legend-chip" style="background:#c56b32;color:white">火山</span><span class="legend-chip" style="background:#64748b;color:white">その他</span>', 'リアルタイム情報の分類']
    };
    const legend = legends[mode];
    elements.legendScale.innerHTML = legend[0];
    elements.legendNote.textContent = legend[1];
    if (mode !== "volcano") earthquakeMap.clearVolcano();
    if (mode !== "live") earthquakeMap.clearLiveEvents();
    if (mode === "volcano" || mode === "live") {
      earthquakeMap.updateSources([], null, 0, {showP:false,showS:false,showIntensity:false,regionalCount:1}, () => {});
      earthquakeMap.clearTsunami();
    }
    renderSimulation();
  }
  elements.modeEarthquake.addEventListener("click", () => setMode("earthquake"));
  elements.modeTsunami.addEventListener("click", () => setMode("tsunami"));
  elements.modeVolcano.addEventListener("click", () => setMode("volcano"));
  elements.modeLive.addEventListener("click", () => setMode("live"));
  window.disasterAppSetMode = setMode;
  elements.tsunamiSourceMode.addEventListener("change", () => {
    const linked = elements.tsunamiSourceMode.value === "linked";
    elements.tsunamiHint.textContent = linked ? "地震モードで選択中の震源を波源位置として使用します。波高は規模・深さからの仮定値で、実際の津波予測ではありません。" : "単独津波として、波源位置・初期水位・水深・遅延を手動設定します。";
    renderSimulation();
  });
  [elements.tsunamiHeight, elements.tsunamiWaterDepth, elements.tsunamiDelay].forEach((el) => {
    el.addEventListener("change", renderSimulation);
  });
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
  elements.stepForward.addEventListener("click", () => {
    setPlaying(false);
    setSimulationTime(state.simulationTime + 1);
  });
  elements.speed.addEventListener("change", () => {
    const selectedSpeed = Number(elements.speed.value);
    state.speed = SPEED_OPTIONS.includes(selectedSpeed) ? selectedSpeed : 1;
    if (state.playing) elements.simulationState.textContent = "RUNNING · " + speedText(state.speed);
  });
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
      }
    }
    state.lastFrame = timestamp;

    if (timestamp - state.lastRender >= 160) {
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
