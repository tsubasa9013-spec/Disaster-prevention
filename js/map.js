(() => {
const { SOURCE_COLORS, currentIntensityAt, intensityIndex, INTENSITY_LABELS, waveRadiusKm, WAVE_SPEEDS } = window.EarthquakeModel;

const INTENSITY_COLORS = [
  "#d9e5e9", "#92d8ee", "#6ecb9a", "#e2dc70", "#f3ae54",
  "#ee8750", "#e85e4d", "#c94c83", "#9565bd", "#6045a7"
];



function createEarthquakeMap(onMapClick, onSelectSource) {
const IntensityCanvasLayer = L.Layer.extend({
  initialize(options) {
    L.setOptions(this, options);
    this._sources = [];
    this._simulationTime = 0;
    this._visible = true;
    this._onStats = null;
  },
  onAdd(map) {
    this._map = map;
    this._canvas = L.DomUtil.create("canvas", "intensity-canvas-overlay");
    this._canvas.style.position = "absolute";
    this._canvas.style.left = "0";
    this._canvas.style.top = "0";
    this._canvas.style.pointerEvents = "none";
    this._canvas.style.zIndex = "420";
    map.getPanes().overlayPane.appendChild(this._canvas);
    map.on("moveend zoomend resize", this.redraw, this);
    this.redraw();
  },
  onRemove(map) {
    map.off("moveend zoomend resize", this.redraw, this);
    L.DomUtil.remove(this._canvas);
    this._canvas = null;
    this._map = null;
  },
  setState(sources, simulationTime, visible, onStats) {
    this._sources = sources;
    this._simulationTime = simulationTime;
    this._visible = visible;
    this._onStats = onStats;
    this.redraw();
  },
  redraw() {
    if (!this._map || !this._canvas) return;
    const map = this._map;
    const size = map.getSize();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const topLeft = map.containerPointToLayerPoint([0, 0]);

    this._canvas.width = Math.max(1, Math.round(size.x * ratio));
    this._canvas.height = Math.max(1, Math.round(size.y * ratio));
    this._canvas.style.width = size.x + "px";
    this._canvas.style.height = size.y + "px";
    L.DomUtil.setPosition(this._canvas, topLeft);

    const ctx = this._canvas.getContext("2d", { alpha: true });
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);

    if (!this._visible || this._sources.length === 0) {
      if (this._onStats) this._onStats(-1);
      return;
    }

    const bounds = map.getBounds();
    const south = Math.max(24, bounds.getSouth());
    const north = Math.min(48, bounds.getNorth());
    const west = Math.max(120, bounds.getWest());
    const east = Math.min(154, bounds.getEast());
    const zoom = map.getZoom();
    const step = zoom < 5.5 ? 0.44 : zoom < 7.5 ? 0.25 : zoom < 9.5 ? 0.14 : 0.08;
    let maxIntensity = -1;

    for (let lat = Math.floor(south / step) * step; lat <= north; lat += step) {
      for (let lon = Math.floor(west / step) * step; lon <= east; lon += step) {
        const latCenter = lat + step / 2;
        const lonCenter = lon + step / 2;
        const center = map.latLngToLayerPoint([latCenter, lonCenter]);
        const x = center.x - topLeft.x;
        const y = center.y - topLeft.y;
        if (x < -20 || x > size.x + 20 || y < -20 || y > size.y + 20) continue;

        const intensity = currentIntensityAt(this._sources, latCenter, lonCenter, this._simulationTime);
        if (intensity < 0.5) continue;
        maxIntensity = Math.max(maxIntensity, intensity);
        const index = intensityIndex(intensity);
        if (index < 0) continue;

        const left = map.latLngToLayerPoint([latCenter, lon]);
        const right = map.latLngToLayerPoint([latCenter, lon + step]);
        const top = map.latLngToLayerPoint([lat + step, lonCenter]);
        const bottom = map.latLngToLayerPoint([lat, lonCenter]);
        const cellWidth = Math.max(2, Math.abs(right.x - left.x));
        const cellHeight = Math.max(2, Math.abs(bottom.y - top.y));

        ctx.fillStyle = INTENSITY_COLORS[index];
        ctx.globalAlpha = 0.53;
        ctx.fillRect(x - cellWidth / 2, y - cellHeight / 2, cellWidth, cellHeight);
      }
    }
    ctx.globalAlpha = 1;
    if (this._onStats) this._onStats(maxIntensity);
  }
});
  const map = L.map("map", {
    zoomControl: true,
    preferCanvas: true,
    minZoom: 4,
    maxZoom: 17,
    zoomSnap: 0.5
  }).setView([36.4, 138.0], 5.2);

  L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png", {
    minZoom: 4,
    maxZoom: 18,
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院・地理院タイル</a>',
    updateWhenIdle: true,
    keepBuffer: 2
  }).addTo(map);

  // Natural Earth 1:50m land polygons, clipped to the Japan simulation region.
  // Try the site-relative path first (GitHub Pages / local web server), then
  // the repository's raw file as a fallback (for nested hosting paths).
  let landMaskData = null;
  async function loadLandMask() {
    const urls = [
      "./data/japan-region-land.geojson",
      "https://raw.githubusercontent.com/tsubasa9013-spec/Disaster-prevention/main/data/japan-region-land.geojson"
    ];
    let lastError = null;
    for (const url of urls) {
      try {
        const response = await fetch(url, { cache: "force-cache" });
        if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
        const data = await response.json();
        if (data?.type !== "FeatureCollection" || !Array.isArray(data.features) || data.features.length === 0) {
          throw new Error("Invalid land-mask GeoJSON from " + url);
        }
        landMaskData = data;
        window.disasterAppRender?.();
        return data;
      } catch (error) {
        lastError = error;
        console.warn("陸地判定データの読み込み先を切り替えます:", url, error);
      }
    }
    throw lastError || new Error("No land-mask source available");
  }
  const landMaskPromise = loadLandMask().catch(error => {
    console.error("津波波源用の陸地判定データを読み込めませんでした", error);
    return null;
  });
  function pointInRing(lon, lat, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      const crosses = ((yi > lat) !== (yj > lat)) &&
        (lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
      if (crosses) inside = !inside;
    }
    return inside;
  }
  async function isLandAt(latlng) {
    const land = await landMaskPromise;
    if (!land) return null;
    const lon = Number(latlng.lng), lat = Number(latlng.lat);
    for (const feature of land.features) {
      const rings = feature.geometry?.coordinates;
      if (!rings?.length || !pointInRing(lon, lat, rings[0])) continue;
      let inHole = false;
      for (let i = 1; i < rings.length; i++) {
        if (pointInRing(lon, lat, rings[i])) { inHole = true; break; }
      }
      if (!inHole) return true;
    }
    return false;
  }
  map.on("click", (event) => onMapClick(event.latlng));
  const mapContainer = map.getContainer();
  function setPlacementMode(active) {
    mapContainer.classList.toggle("placing-source", Boolean(active));
  }
  const resizeObserver = new ResizeObserver(() => {
    map.invalidateSize({ pan: false, debounceMoveend: true });
    intensityLayer.redraw();
  });
  resizeObserver.observe(mapContainer);
  const intensityLayer = new IntensityCanvasLayer();
  intensityLayer.addTo(map);
  const tsunamiLayers = { rings: [], markers: [] };
  const volcanoLayers = [];
  const typhoonLayers = [];
  const liveLayers = [];
  const markerLayers = new Map();
  const waveLayers = new Map();
  // Prefecture reference centers. Multiple display points are placed around each center.
  const prefectures = [
    ["北海道",43.0618,141.3545],["青森県",40.8246,140.7400],["岩手県",39.7036,141.1527],
    ["宮城県",38.2682,140.8694],["秋田県",39.7186,140.1024],["山形県",38.2404,140.3633],
    ["福島県",37.7503,140.4676],["茨城県",36.3659,140.4714],["栃木県",36.5658,139.8836],
    ["群馬県",36.3895,139.0634],["埼玉県",35.8617,139.6455],["東京都",35.6762,139.6503],
    ["千葉県",35.6073,140.1063],["神奈川県",35.4437,139.6380],["新潟県",37.9161,139.0364],
    ["富山県",36.6953,137.2113],["石川県",36.5613,136.6562],["福井県",36.0652,136.2216],
    ["山梨県",35.6642,138.5684],["長野県",36.6513,138.1810],["岐阜県",35.4233,136.7607],
    ["静岡県",34.9756,138.3828],["愛知県",35.1815,136.9066],["三重県",34.7303,136.5086],
    ["滋賀県",35.0045,135.8686],["京都府",35.0116,135.7681],["大阪府",34.6937,135.5023],
    ["兵庫県",34.6901,135.1955],["奈良県",34.6851,135.8048],["和歌山県",34.2260,135.1675],
    ["鳥取県",35.5011,134.2351],["島根県",35.4723,133.0505],["岡山県",34.6618,133.9344],
    ["広島県",34.3853,132.4553],["山口県",34.1861,131.4705],["徳島県",34.0658,134.5593],
    ["香川県",34.3428,134.0466],["愛媛県",33.8416,132.7657],["高知県",33.5597,133.5311],
    ["福岡県",33.5902,130.4017],["佐賀県",33.2494,130.2988],["長崎県",32.7503,129.8777],
    ["熊本県",32.8031,130.7079],["大分県",33.2382,131.6126],["宮崎県",31.9077,131.4202],
    ["鹿児島県",31.5966,130.5571],["沖縄県",26.2124,127.6809]
  ];
  // Display points are spread around each prefecture reference center.
  // Layout changes with the selected count so 2/3/4 points do not collapse around one corner.
  function pointLayout(count) {
    const n = Math.max(1, Math.min(20, Number(count) || 3));
    if (n === 1) return [[0, 0]];
    // Sunflower distribution keeps points separated while remaining near each prefecture centre.
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    return Array.from({length:n}, (_, i) => {
      const radius = 0.48 * Math.sqrt((i + 0.5) / n);
      const angle = i * goldenAngle;
      return [Math.sin(angle) * radius, Math.cos(angle) * radius];
    });
  }
  const prefectureSpread = {
    "北海道": 1.8, "青森県": 1.2, "岩手県": 1.35, "秋田県": 1.2, "山形県": 1.1,
    "福島県": 1.25, "新潟県": 1.2, "長野県": 1.2, "東京都": 0.55, "神奈川県": 0.7,
    "大阪府": 0.55, "香川県": 0.65, "沖縄県": 1.1
  };
  const regionalMarkers = new Map();

  function updateSources(sources, selectedId, simulationTime, displayOptions, onStats) {
    const currentIds = new Set(sources.map((source) => source.id));

    for (const [id, marker] of markerLayers) {
      if (!currentIds.has(id)) {
        map.removeLayer(marker);
        markerLayers.delete(id);
      }
    }
    for (const [id, layers] of waveLayers) {
      if (!currentIds.has(id)) {
        if (map.hasLayer(layers.p)) map.removeLayer(layers.p);
        if (map.hasLayer(layers.s)) map.removeLayer(layers.s);
        waveLayers.delete(id);
      }
    }

    sources.forEach((source, index) => {
      const color = SOURCE_COLORS[index % SOURCE_COLORS.length];
      let marker = markerLayers.get(source.id);
      if (!marker) {
        marker = L.circleMarker([source.lat, source.lon], {
          radius: 7, color: "#ffffff", weight: 2, fillColor: color, fillOpacity: 1
        }).addTo(map);
        marker.on("click", (event) => {
          L.DomEvent.stopPropagation(event);
          onSelectSource(source.id);
        });
        markerLayers.set(source.id, marker);
      } else {
        marker.setLatLng([source.lat, source.lon]);
      }
      marker.setStyle({
        color: selectedId === source.id ? "#ffffff" : "#172333",
        weight: selectedId === source.id ? 3 : 2,
        fillColor: color,
        fillOpacity: 1,
        radius: selectedId === source.id ? 9 : 7
      });
      marker.unbindTooltip();
      marker.bindTooltip("震源 " + (index + 1) + " / M" + Number(source.mag).toFixed(1), {
        direction: "top", offset: [0, -8]
      });

      let rings = waveLayers.get(source.id);
      if (!rings) {
        rings = {
          p: L.circle([source.lat, source.lon], {
            radius: 1, color: "#12a9d4", weight: 2, opacity: 0.92,
            fill: false, dashArray: "5 7", interactive: false
          }),
          s: L.circle([source.lat, source.lon], {
            radius: 1, color: "#e88e28", weight: 2.5, opacity: 0.95,
            fill: false, dashArray: "9 5", interactive: false
          })
        };
        waveLayers.set(source.id, rings);
      }

      const age = simulationTime - Math.max(0, Number(source.delay) || 0);
      const depth = Math.max(0, Number(source.depth) || 0);
      const pRadius = age > 0 ? waveRadiusKm(age, depth, WAVE_SPEEDS.p) * 1000 : 0;
      const sRadius = age > 0 ? waveRadiusKm(age, depth, WAVE_SPEEDS.s) * 1000 : 0;

      rings.p.setLatLng([source.lat, source.lon]);
      rings.s.setLatLng([source.lat, source.lon]);
      if (displayOptions.showP && pRadius > 1000) {
        rings.p.setRadius(pRadius);
        if (!map.hasLayer(rings.p)) rings.p.addTo(map);
      } else if (map.hasLayer(rings.p)) {
        map.removeLayer(rings.p);
      }
      if (displayOptions.showS && sRadius > 1000) {
        rings.s.setRadius(sRadius);
        if (!map.hasLayer(rings.s)) rings.s.addTo(map);
      } else if (map.hasLayer(rings.s)) {
        map.removeLayer(rings.s);
      }
    });

    if (displayOptions.showIntensity) {
      const pointCount = Math.max(1, Math.min(20, Number(displayOptions.regionalCount) || 3));
      const activeKeys = new Set();
      prefectures.forEach(([prefecture, baseLat, baseLon]) => {
        const spread = prefectureSpread[prefecture] || 1;
        const layout = pointLayout(pointCount);
        layout.forEach(([latOffset, lonOffset], pointIndex) => {
          const key = prefecture + "-" + pointIndex;
          activeKeys.add(key);
          const lat = baseLat + latOffset * spread;
          const lon = baseLon + lonOffset * spread;
          const value = currentIntensityAt(sources, lat, lon, simulationTime);
          const index = intensityIndex(value);
          let marker = regionalMarkers.get(key);
          if (index < 0) {
            if (marker && map.hasLayer(marker)) map.removeLayer(marker);
            return;
          }
          const label = INTENSITY_LABELS[index];
          const icon = L.divIcon({
            className: "regional-intensity-icon",
            html: '<span class="intensity-bubble intensity-' + index + '">' + label + '</span>',
            iconSize: [28, 28], iconAnchor: [14, 14]
          });
          if (!marker) {
            marker = L.marker([lat, lon], { icon, interactive: false, keyboard: false, zIndexOffset: 650 });
            regionalMarkers.set(key, marker);
          } else {
            marker.setLatLng([lat, lon]);
            marker.setIcon(icon);
          }
          marker.bindTooltip(prefecture + "・地点" + (pointIndex + 1) + "：震度" + label + "相当（推定）", { direction: "top", offset: [0, -10] });
          if (!map.hasLayer(marker)) marker.addTo(map);
        });
      });
      regionalMarkers.forEach((marker, key) => {
        if (!activeKeys.has(key) && map.hasLayer(marker)) map.removeLayer(marker);
      });
    } else {
      regionalMarkers.forEach((marker) => { if (map.hasLayer(marker)) map.removeLayer(marker); });
    }
    intensityLayer.setState(sources, simulationTime, displayOptions.showIntensity, onStats);
  }

  function fitJapan() {
    map.fitBounds([[24.0, 122.0], [46.5, 154.0]], { padding: [18, 18] });
  }

  function segmentCrossesLand(a, b) {
    if (!landMaskData?.features) return false;
    for (let i = 1; i <= 28; i++) {
      const t = i / 29;
      const lat = a.lat + (b.lat - a.lat) * t;
      const lon = a.lon + (b.lon - a.lon) * t;
      for (const feature of landMaskData.features) {
        const rings = feature.geometry?.coordinates;
        if (rings?.length && pointInRing(lon, lat, rings[0])) {
          let hole = false;
          for (let h = 1; h < rings.length; h++) if (pointInRing(lon, lat, rings[h])) { hole = true; break; }
          if (!hole) return true;
        }
      }
    }
    return false;
  }
  function clearTsunami() {
    tsunamiLayers.rings.forEach(layer => { if (map.hasLayer(layer)) map.removeLayer(layer); });
    tsunamiLayers.markers.forEach(layer => { if (map.hasLayer(layer)) map.removeLayer(layer); });
    tsunamiLayers.rings = []; tsunamiLayers.markers = [];
  }
  function updateTsunami(source, elapsedSeconds, waterDepthM, sourceHeightM) {
    clearTsunami();
    if (!source) return { maxHeight: 0, nearest: null, radiusKm: 0, speed: 0, reachedCount: 0, nextArrival: null };
    const depth = Math.max(100, Number(waterDepthM) || 4000);
    const speed = window.TsunamiModel.waveSpeedKmS(depth);
    const elapsed = Math.max(0, Number(elapsedSeconds) || 0);
    const radiusKm = window.TsunamiModel.travelRadiusKm(elapsed, depth);
    const ring = L.circle([source.lat, source.lon], { radius: Math.max(1000, radiusKm * 1000), color: "#18b9d5", weight: 3, opacity: .9, fillColor: "#24c9df", fillOpacity: .06, dashArray: "10 8", interactive: false }).addTo(map);
    tsunamiLayers.rings.push(ring);
    const coast = [
      ["北海道太平洋沿岸",42.98,144.38],["青森県太平洋沿岸",40.82,140.74],["岩手県沿岸",39.64,141.96],["宮城県沿岸",38.43,141.31],
      ["福島県沿岸",37.05,140.90],["茨城県沿岸",36.37,140.62],["千葉県九十九里・外房",35.74,140.86],["東京湾内湾",35.45,139.85],
      ["伊豆諸島",34.75,139.40],["静岡県沿岸",34.68,138.95],["愛知県外海",34.65,137.10],["三重県南部",34.07,136.19],
      ["和歌山県沿岸",34.23,135.15],["徳島県沿岸",34.07,134.56],["高知県沿岸",33.50,133.57],["愛媛県宇和海",33.00,132.50],
      ["大分県瀬戸内海沿岸",33.27,131.70],["宮崎県沿岸",31.91,131.42],["鹿児島県東部",31.60,130.56],["沖縄本島地方",26.21,127.68],
      ["北海道日本海沿岸",43.20,140.50],["秋田県沿岸",39.72,140.10],["山形県沿岸",38.90,139.83],["新潟県上中下越",37.92,139.05],
      ["富山県沿岸",36.80,137.20],["石川県能登",37.20,136.90],["福井県沿岸",35.90,136.00],["京都府沿岸",35.60,135.20],
      ["兵庫県北部",35.65,134.85],["鳥取県沿岸",35.50,134.20],["島根県沿岸",35.47,133.05],["山口県日本海沿岸",34.60,131.40],
      ["福岡県日本海沿岸",33.95,130.40],["長崎県西方",32.75,129.88],["熊本県天草",32.45,130.20],["佐賀県北部",33.50,129.80]
    ];
    let maxHeight = 0, nearest = null, reachedCount = 0, nextArrival = null;
    coast.forEach(([name, lat, lon]) => {
      const dLat = (lat - source.lat) * Math.PI / 180;
      const dLon = (lon - source.lon) * Math.PI / 180;
      const a = Math.sin(dLat/2)**2 + Math.cos(source.lat*Math.PI/180)*Math.cos(lat*Math.PI/180)*Math.sin(dLon/2)**2;
      const distance = 6371 * 2 * Math.asin(Math.sqrt(a));
      const blocked = segmentCrossesLand({lat:source.lat,lon:source.lon},{lat,lon});
      const automaticAttenuationKm = Math.max(180, Math.min(1100, 260 + Math.sqrt(depth) * 13));
      const height = window.TsunamiModel.heightAtDistance(sourceHeightM, distance, blocked ? 90 : automaticAttenuationKm) * (blocked ? 0.025 : 1);
      const arrival = blocked ? Infinity : window.TsunamiModel.travelTimeSeconds(distance, depth);
      const reached = Number.isFinite(arrival) && elapsed >= arrival;
      const level = window.TsunamiModel.alertLevel(height);
      maxHeight = Math.max(maxHeight, height);
      if (!nearest || height > nearest.height) nearest = { name, height, distance, arrival, reached };
      if (!reached && Number.isFinite(arrival) && height >= 0.2 && (!nextArrival || arrival < nextArrival.arrival)) nextArrival = { name, arrival, height };
      if (reached) reachedCount += 1;
      const color = level.code === "major" ? "#d72e43" : level.code === "warning" ? "#f07836" : level.code === "advisory" ? "#e4c447" : "#45a9ce";
      const badgeLevel=level.code==="major"?5:level.code==="warning"?4:level.code==="advisory"?2:1;
      const marker=regionalBadge(lat,lon,height.toFixed(1)+"m",badgeLevel,name+"：予想 "+height.toFixed(2)+"m / "+level.label+" / "+(reached?"到達想定":"到達まで約"+Math.max(0,Math.ceil((arrival-elapsed)/60))+"分")).addTo(map);
      marker.bindTooltip(name + "：予想 " + height.toFixed(2) + "m / " + level.label + " / " + (reached ? "到達想定" : "到達まで約" + Math.max(0, Math.ceil((arrival-elapsed)/60)) + "分"));
      tsunamiLayers.markers.push(marker);
    });
    return { maxHeight, nearest, radiusKm, speed, reachedCount, nextArrival };
  }
  function clearVolcano() { volcanoLayers.forEach(layer => { if (map.hasLayer(layer)) map.removeLayer(layer); }); volcanoLayers.length = 0; }
  function updateVolcano(scenario, elapsedSeconds = 0) {
    clearVolcano();
    if (!scenario) return;
    const center = [scenario.lat, scenario.lon];
    const progress = Math.max(0, Math.min(1, elapsedSeconds / Math.max(1, scenario.durationMin * 60)));
    const radiusKm = scenario.style === "explosive" ? 8 + scenario.level * 1.5 : scenario.style === "effusive" ? 3 + scenario.level * .8 : 1.5;
    const danger = L.circle(center, {radius:radiusKm*1000,color:"#bd4939",weight:2,dashArray:"6 6",fillColor:"#d94a45",fillOpacity:.08,interactive:false}).addTo(map);
    danger.bindTooltip("火山周辺のシナリオ表示範囲（概念）");
    volcanoLayers.push(danger);
    const destination = (origin, bearingDeg, distance) => {
      const R=6371, br=bearingDeg*Math.PI/180, lat1=origin.lat*Math.PI/180, lon1=origin.lon*Math.PI/180, d=distance/R;
      const lat2=Math.asin(Math.sin(lat1)*Math.cos(d)+Math.cos(lat1)*Math.sin(d)*Math.cos(br));
      const lon2=lon1+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(lat1),Math.cos(d)-Math.sin(lat1)*Math.sin(lat2));
      return [lat2*180/Math.PI,lon2*180/Math.PI];
    };
    const marker=L.circleMarker(center,{radius:7,color:"#fff",weight:2,fillColor:"#e34b35",fillOpacity:1}).addTo(map);
    marker.bindPopup("<strong>"+String(scenario.name)+"</strong><br>噴火シナリオ / レベル"+scenario.level+"<br>経過 "+Math.floor(elapsedSeconds)+" 秒");
    volcanoLayers.push(marker);
    let visualLayer = null;
    if (scenario.style === "effusive") {
      // Schematic lava flow: a visible red channel grows as simulation time advances.
      const bearing = 135;
      const maxKm = 3 + scenario.level * 2.2;
      const lengthKm = Math.max(.08, maxKm * progress);
      const path = [center, destination(scenario,bearing,lengthKm*.35), destination(scenario,bearing,lengthKm*.7), destination(scenario,bearing,lengthKm)];
      const edge=L.polyline(path,{color:"#641d16",weight:13,opacity:.9,lineCap:"round",lineJoin:"round",interactive:false}).addTo(map);
      const lava=L.polyline(path,{color:"#f04424",weight:8,opacity:.98,lineCap:"round",lineJoin:"round",interactive:false}).addTo(map);
      const core=L.polyline(path,{color:"#ffb13b",weight:3,opacity:.95,lineCap:"round",lineJoin:"round",interactive:false}).addTo(map);
      volcanoLayers.push(edge,lava,core);
      visualLayer = edge;
      for(let i=1;i<=4;i++){
        const f=((progress*2.4+i*.23)%1);
        const p=destination(scenario,bearing,lengthKm*f);
        volcanoLayers.push(L.circleMarker(p,{radius:3+(i%2),color:"#ffcf69",weight:1,fillColor:"#ff4a20",fillOpacity:.95,interactive:false}).addTo(map));
      }
    } else {
      const bearing = Number(scenario.windDirection)||0;
      const maxKm = Math.max(5,Math.min(1200,scenario.windSpeed*3.6*(scenario.durationMin/60)*.65+scenario.plumeKm*2));
      const distanceKm = Math.max(.12,maxKm*progress);
      const left=destination(scenario,bearing-90,distanceKm*.18), tip=destination(scenario,bearing,distanceKm), right=destination(scenario,bearing+90,distanceKm*.18);
      const mid1=destination(scenario,bearing-90,distanceKm*.08), mid2=destination(scenario,bearing+90,distanceKm*.08);
      const ash=L.polygon([center,left,mid1,tip,mid2,right],{color:"#666a6d",weight:1,fillColor:"#85898c",fillOpacity:.48,interactive:false}).addTo(map);
      volcanoLayers.push(ash);
      visualLayer = ash;
      // Drifting ash particles make the wind direction and elapsed time legible.
      for(let i=0;i<9;i++){
        const f=((progress*1.7+i/9)%1);
        const p=destination(scenario,bearing,Math.max(.05,distanceKm*f));
        const spread=destination({lat:p[0],lon:p[1]},bearing+90,((i%3)-1)*Math.max(.2,distanceKm*.025));
        volcanoLayers.push(L.circleMarker(spread,{radius:2+(i%3),color:"#55595d",weight:1,fillColor:"#777d80",fillOpacity:.72,interactive:false}).addTo(map));
      }
      if(scenario.style==="explosive"){
        const burst=L.circle(center,{radius:Math.max(900,scenario.level*650),color:"#66534a",weight:2,fillColor:"#9a7b68",fillOpacity:.3,interactive:false}).addTo(map);
        volcanoLayers.push(burst);
      }
    }
    if(scenario.style!=="effusive"){
      const br=Number(scenario.windDirection)*Math.PI/180,windFactor=Math.max(.2,Number(scenario.windSpeed)||0),durationHours=Math.max(.1,Number(scenario.durationMin)||1)/60;
      prefectures.forEach(([prefName,baseLat,baseLon])=>{
        const spread=prefectureSpread[prefName]||1;
        (pointLayout(document.getElementById("regional-count")?.value)).forEach(([latOffset,lonOffset],pointIndex)=>{
          const lat=baseLat+latOffset*spread,lon=baseLon+lonOffset*spread,dx=(lon-scenario.lon)*111*Math.cos(scenario.lat*Math.PI/180),dy=(lat-scenario.lat)*111;
          const downwind=dx*Math.sin(br)+dy*Math.cos(br),crosswind=Math.abs(dx*Math.cos(br)-dy*Math.sin(br));
          const reach=Math.min(1800,windFactor*durationHours*.22+scenario.plumeKm*35);
          if(downwind<0||downwind>reach||crosswind>Math.max(30,downwind*.32))return;
          const ashCm=Math.max(0,scenario.level*1.2*Math.exp(-downwind/Math.max(25,reach*.42))*Math.exp(-crosswind/Math.max(15,reach*.16))*progress);
          if(ashCm<.05)return;
          const level=ashCm>=5?5:ashCm>=2?4:ashCm>=1?3:ashCm>=.3?2:1;
          volcanoLayers.push(regionalBadge(lat,lon,ashCm.toFixed(1)+"cm",level,prefName+"・地点"+(pointIndex+1)+"：降灰 "+ashCm.toFixed(2)+" cm（風下方向への概念推定）").addTo(map));
        });
      });
    }
    if (!scenario._fitted && visualLayer) {
      map.fitBounds(visualLayer.getBounds().pad(.18),{maxZoom:7});
      scenario._fitted=true;
    }
  }
  function clearTyphoon(){typhoonLayers.forEach(layer=>{if(map.hasLayer(layer))map.removeLayer(layer);});typhoonLayers.length=0;}
  function updateTyphoon(scenario,elapsedSeconds=0){
    clearTyphoon();if(!scenario)return;
    const destination=(origin,bearingDeg,distanceKm)=>{
      const R=6371,br=bearingDeg*Math.PI/180,lat1=origin.lat*Math.PI/180,lon1=origin.lon*Math.PI/180,d=distanceKm/R;
      const lat2=Math.asin(Math.sin(lat1)*Math.cos(d)+Math.cos(lat1)*Math.sin(d)*Math.cos(br));
      const lon2=lon1+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(lat1),Math.cos(d)-Math.sin(lat1)*Math.sin(lat2));
      return {lat:lat2*180/Math.PI,lon:lon2*180/Math.PI};
    };
    const durationSeconds=Math.max(1,scenario.durationHours*3600);
    const elapsed=Math.max(0,Math.min(durationSeconds,elapsedSeconds));
    const travelledKm=Math.max(0,scenario.trackSpeedKmh*elapsed/3600);
    const center=destination(scenario,scenario.direction,travelledKm);
    const steps=Math.max(1,Math.min(50,Math.ceil(travelledKm/40))),track=[];
    for(let i=0;i<=steps;i++){const p=destination(scenario,scenario.direction,travelledKm*i/steps);track.push([p.lat,p.lon]);}
    typhoonLayers.push(L.polyline(track,{color:"#287db7",weight:3,opacity:.9,interactive:false}).addTo(map));
    const remainingHours=Math.min(24,Math.max(0,scenario.durationHours-elapsed/3600));
    if(remainingHours>0){
      const future=destination(center,scenario.direction,scenario.trackSpeedKmh*remainingHours);
      typhoonLayers.push(L.polyline([[center.lat,center.lon],[future.lat,future.lon]],{color:"#287db7",weight:2,dashArray:"5 7",opacity:.55,interactive:false}).addTo(map));
      typhoonLayers.push(L.circle([future.lat,future.lon],{radius:Math.max(30000,scenario.trackSpeedKmh*remainingHours*1000*.22),color:"#287db7",weight:1,dashArray:"4 5",fillOpacity:0,interactive:false}).addTo(map));
    }
    const gale=L.circle([center.lat,center.lon],{radius:Math.max(0,scenario.galeRadiusKm)*1000,color:"#c39b2e",weight:2,dashArray:"6 5",fillColor:"#e8c34f",fillOpacity:.10,interactive:false}).addTo(map);
    const storm=L.circle([center.lat,center.lon],{radius:Math.max(0,scenario.stormRadiusKm)*1000,color:"#c8443c",weight:2,fillColor:"#d94b40",fillOpacity:.16,interactive:false}).addTo(map);
    typhoonLayers.push(gale,storm);
    prefectures.forEach(([prefName,baseLat,baseLon])=>{
      const spread=prefectureSpread[prefName]||1;
      (pointLayout(document.getElementById("regional-count")?.value)).forEach(([latOffset,lonOffset],pointIndex)=>{
        const lat=baseLat+latOffset*spread,lon=baseLon+lonOffset*spread,distance=pointDistanceKm(lat,lon,center.lat,center.lon);
        if(distance>Math.max(40,scenario.galeRadiusKm*1.5))return;
        const localWind=scenario.windSpeedMs*Math.exp(-distance/Math.max(20,scenario.galeRadiusKm*.48));
        if(localWind<5)return;
        const level=localWind>=40?5:localWind>=30?4:localWind>=25?3:localWind>=15?2:1;
        typhoonLayers.push(regionalBadge(lat,lon,Math.round(localWind)+"m/s",level,prefName+"・地点"+(pointIndex+1)+"：推定風速 "+localWind.toFixed(1)+" m/s（中心からの距離による簡易減衰）").addTo(map));
      });
    });
    const marker=L.circleMarker([center.lat,center.lon],{radius:9,color:"#fff",weight:2,fillColor:"#e35b3f",fillOpacity:1}).addTo(map);
    marker.bindPopup("<strong>台風シナリオ中心</strong><br>中心気圧："+scenario.pressureHpa+" hPa<br>最大風速："+scenario.windSpeedMs.toFixed(1)+" m/s<br>経過："+Math.floor(elapsed/3600)+"時間");
    marker.bindTooltip("台風中心 / "+scenario.pressureHpa+" hPa");typhoonLayers.push(marker);
    if(!scenario._fitted){
      const radius=Math.max(40,scenario.galeRadiusKm||0);
      const latPad=radius/111;
      const lonPad=radius/(111*Math.max(.15,Math.cos(center.lat*Math.PI/180)));
      const bounds=L.latLngBounds([center.lat-latPad,center.lon-lonPad],[center.lat+latPad,center.lon+lonPad]);
      track.forEach(point=>bounds.extend(point));
      map.fitBounds(bounds.pad(.18),{maxZoom:7});
      scenario._fitted=true;
    }
  }
  const rainFloodLayers = [];
  const stormSurgeLayers = [];
  const snowLayers = [];
  const landslideLayers = [];
  function pointDistanceKm(lat1,lon1,lat2,lon2){const r=Math.PI/180,dLat=(lat2-lat1)*r,dLon=(lon2-lon1)*r,q=Math.sin(dLat/2)**2+Math.cos(lat1*r)*Math.cos(lat2*r)*Math.sin(dLon/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,q))));}
  function regionalBadge(lat,lon,label,level,tooltip){const icon=L.divIcon({className:"hazard-point-icon",html:'<span class="hazard-badge hazard-level-'+level+'">'+label+'</span>',iconSize:[72,34],iconAnchor:[36,17]});const marker=L.marker([lat,lon],{icon,interactive:true,zIndexOffset:720});marker.bindTooltip(tooltip,{direction:"top",offset:[0,-12]});return marker;}
  function clearRainFlood() {
    rainFloodLayers.forEach(layer => { if (map.hasLayer(layer)) map.removeLayer(layer); });
    rainFloodLayers.length = 0;
  }
  function updateRainFlood(scenario, elapsedSeconds = 0) {
    clearRainFlood();
    if (!scenario) return { totalRainMm: 0, rainLabel: "—", floodLabel: "—", floodLevel: 0 };
    const elapsed = Math.max(0, Math.min(scenario.durationHours * 3600, Number(elapsedSeconds) || 0));
    const hours = elapsed / 3600;
    const totalRainMm = scenario.rainRateMmH * hours;
    const bearing = Number(scenario.direction) * Math.PI / 180;
    const distanceKm = scenario.driftSpeedKmh * hours;
    const R = 6371, lat1 = scenario.lat * Math.PI / 180, lon1 = scenario.lon * Math.PI / 180, d = distanceKm / R;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearing));
    const lon2 = lon1 + Math.atan2(Math.sin(bearing) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    const center = [lat2 * 180 / Math.PI, lon2 * 180 / Math.PI];
    const rain = scenario.rainRateMmH;
    const rainLabel = rain >= 80 ? "猛烈な雨" : rain >= 50 ? "非常に激しい雨" : rain >= 30 ? "激しい雨" : rain >= 20 ? "強い雨" : rain >= 10 ? "やや強い雨" : "弱い雨";
    const rainColor = rain >= 80 ? "#a34cbd" : rain >= 50 ? "#d04d91" : rain >= 30 ? "#287fc4" : rain >= 20 ? "#299fc4" : "#59b9d4";
    const path = L.polyline([[scenario.lat, scenario.lon], center], { color: "#2b83bd", weight: 2, dashArray: "5 6", opacity: .75, interactive: false }).addTo(map);
    rainFloodLayers.push(path);
    const rainOuter = L.circle(center, { radius: scenario.rainRadiusKm * 1000, color: rainColor, weight: 2, dashArray: "7 5", fillColor: rainColor, fillOpacity: .10, interactive: false }).addTo(map);
    const rainCore = L.circle(center, { radius: scenario.rainRadiusKm * 420, color: rainColor, weight: 1, fillColor: rainColor, fillOpacity: .20, interactive: false }).addTo(map);
    rainOuter.bindTooltip("雨域 / " + rain.toFixed(0) + " mm/h");
    rainFloodLayers.push(rainOuter, rainCore);
    let floodLevel = 0, floodLabel = "浸水表示なし", floodRadiusKm = 0;
    if (totalRainMm >= 50) {
      floodLevel = totalRainMm >= 200 ? 3 : totalRainMm >= 100 ? 2 : 1;
      floodLabel = floodLevel === 3 ? "高リスク（概念）" : floodLevel === 2 ? "警戒（概念）" : "注意（概念）";
      floodRadiusKm = Math.min(35, 1.5 + Math.sqrt(totalRainMm) * .72);
      const colors = ["#e7c84c", "#e88c36", "#d94b40"];
      const color = colors[floodLevel - 1];
      const zone = L.circle([scenario.lat, scenario.lon], { radius: floodRadiusKm * 1000, color, weight: 2, dashArray: "5 4", fillColor: color, fillOpacity: .19, interactive: false }).addTo(map);
      zone.bindTooltip("累積雨量 " + totalRainMm.toFixed(0) + " mm / " + floodLabel);
      rainFloodLayers.push(zone);
    }
    // Nationwide reference points: local hourly rainfall and accumulated rainfall are separate values.
    prefectures.forEach(([prefName,baseLat,baseLon])=>{
      const spread=prefectureSpread[prefName]||1;
      (pointLayout(document.getElementById("regional-count")?.value)).forEach(([latOffset,lonOffset],pointIndex)=>{
        const lat=baseLat+latOffset*spread,lon=baseLon+lonOffset*spread,distance=pointDistanceKm(lat,lon,center[0],center[1]);
        const localRate=rain*Math.exp(-.5*(distance/Math.max(1,scenario.rainRadiusKm*.58))**2);
        if(localRate<1)return;
        const localAccum=localRate*hours,level=localRate>=80?5:localRate>=50?4:localRate>=30?3:localRate>=20?2:1;
        rainFloodLayers.push(regionalBadge(lat,lon,Math.round(localRate)+"mm/h",level,prefName+"・地点"+(pointIndex+1)+"：推定 "+localRate.toFixed(1)+" mm/h / 累積 "+localAccum.toFixed(1)+" mm（概念値）").addTo(map));
      });
    });
    const marker = L.circleMarker([scenario.lat, scenario.lon], { radius: 7, color: "#fff", weight: 2, fillColor: "#247bb4", fillOpacity: 1 }).addTo(map);
    marker.bindPopup("<strong>豪雨・洪水シナリオ基準点</strong><br>1時間雨量：" + rain.toFixed(0) + " mm<br>累積雨量：" + totalRainMm.toFixed(1) + " mm<br>経過：" + hours.toFixed(1) + " 時間");
    rainFloodLayers.push(marker);
    if (!scenario._fitted) {
      const pad = Math.max(2, scenario.rainRadiusKm / 111);
      map.fitBounds([[scenario.lat - pad, scenario.lon - pad],[scenario.lat + pad, scenario.lon + pad]], { maxZoom: 7 });
      scenario._fitted = true;
    }
    return { totalRainMm, rainLabel, floodLabel, floodLevel, floodRadiusKm, center };
  }
  function clearStormSurge(){stormSurgeLayers.forEach(layer=>{if(map.hasLayer(layer))map.removeLayer(layer);});stormSurgeLayers.length=0;}
  function updateStormSurge(s){clearStormSurge();if(!s)return {maxHeight:0,affectedCount:0,nearest:null};const coast=[["北海道太平洋",42.98,144.38],["青森",40.82,140.74],["岩手",39.64,141.96],["宮城",38.43,141.31],["福島",37.05,140.90],["茨城",36.37,140.62],["千葉外房",35.74,140.86],["東京湾",35.45,139.85],["神奈川",35.25,139.55],["静岡",34.68,138.95],["愛知",34.65,137.10],["三重",34.07,136.19],["和歌山",34.23,135.15],["大阪湾",34.60,135.40],["徳島",34.07,134.56],["高知",33.50,133.57],["愛媛",33.00,132.50],["大分",33.27,131.70],["宮崎",31.91,131.42],["鹿児島",31.60,130.56],["沖縄",26.21,127.68],["秋田",39.72,140.10],["山形",38.90,139.83],["新潟",37.92,139.05],["富山",36.80,137.20],["石川",37.20,136.90],["福井",35.90,136.00],["京都",35.60,135.20],["兵庫",35.65,134.85],["鳥取",35.50,134.20],["島根",35.47,133.05],["山口",34.60,131.40],["福岡",33.95,130.40],["長崎",32.75,129.88],["熊本",32.45,130.20],["佐賀",33.50,129.80]];const p=Math.max(850,Math.min(1050,Number(s.pressureHpa)||1013)),w=Math.max(0,Math.min(100,Number(s.windSpeedMs)||0)),r=Math.max(30,Number(s.radiusKm)||250),d=Math.max(1,Number(s.durationHours)||12),dir=(Number(s.windDirection)||0)*Math.PI/180,base=Math.max(0,1013-p)*.01,df=Math.min(1,Math.sqrt(d/6));let maxHeight=0,affectedCount=0,nearest=null;coast.forEach(([n,lat,lon])=>{const dist=pointDistanceKm(lat,lon,s.lat,s.lon),decay=Math.exp(-dist/Math.max(35,r*.72)),bearing=Math.atan2(Math.sin((lon-s.lon)*Math.PI/180)*Math.cos(lat*Math.PI/180),Math.cos(s.lat*Math.PI/180)*Math.sin(lat*Math.PI/180)-Math.sin(s.lat*Math.PI/180)*Math.cos(lat*Math.PI/180)*Math.cos((lon-s.lon)*Math.PI/180)),align=.55+.45*Math.max(0,Math.cos(bearing-dir)),h=Math.min(5,base+1.35*Math.pow(w/50,2)*decay*df*align),level=h>=2?4:h>=1?3:h>=.5?2:1;if(h>=.5)affectedCount++;if(h>maxHeight){maxHeight=h;nearest={name:n,height:h,distance:dist};}stormSurgeLayers.push(regionalBadge(lat,lon,h.toFixed(1)+"m",level,n+"：高潮の概念推定 "+h.toFixed(2)+" m（公式予測ではありません）").addTo(map));});const marker=L.circleMarker([s.lat,s.lon],{radius:8,color:"#fff",weight:2,fillColor:"#3d9fbe",fillOpacity:1}).addTo(map);marker.bindTooltip("仮想台風中心 / "+p+" hPa / 最大風速 "+w.toFixed(1)+" m/s");stormSurgeLayers.push(marker);return {maxHeight,affectedCount,nearest};}
  function clearSnow(){snowLayers.forEach(layer=>{if(map.hasLayer(layer))map.removeLayer(layer);});snowLayers.length=0;}
  function updateSnow(s,elapsedSeconds=0){
    clearSnow();if(!s)return {maxDepthCm:0,affectedCount:0,blizzardLevel:0,blizzardLabel:"—"};
    const hours=Math.max(0,Math.min(s.durationHours,Number(elapsedSeconds)/3600||0)),rate=Math.max(0,Number(s.snowRateCmH)||0),radius=Math.max(20,Number(s.radiusKm)||150),wind=Math.max(0,Number(s.windSpeedMs)||0),dir=(Number(s.windDirection)||0)*Math.PI/180;
    const travel=Math.max(0,Number(s.driftSpeedKmh)||0)*hours,R=6371,d=travel/R,lat1=s.lat*Math.PI/180,lon1=s.lon*Math.PI/180;
    const lat2=Math.asin(Math.sin(lat1)*Math.cos(d)+Math.cos(lat1)*Math.sin(d)*Math.cos(dir)),lon2=lon1+Math.atan2(Math.sin(dir)*Math.sin(d)*Math.cos(lat1),Math.cos(d)-Math.sin(lat1)*Math.sin(lat2)),center=[lat2*180/Math.PI,lon2*180/Math.PI];
    snowLayers.push(L.circle(center,{radius:radius*1000,color:"#8bd9f2",weight:2,dashArray:"7 5",fillColor:"#bcecff",fillOpacity:.20,interactive:false}).addTo(map));
    const driftBearing=(dir+Math.PI)%(Math.PI*2),endLat=center[0]+Math.cos(driftBearing)*radius/111,endLon=center[1]+Math.sin(driftBearing)*radius/(111*Math.max(.2,Math.cos(center[0]*Math.PI/180)));
    snowLayers.push(L.polyline([center,[endLat,endLon]],{color:"#e7f7ff",weight:3,dashArray:"5 7",opacity:.8,interactive:false}).addTo(map));
    let maxDepthCm=0,affectedCount=0,maxBlizzard=0;
    prefectures.forEach(([name,lat,lon])=>{
      const dist=pointDistanceKm(lat,lon,center[0],center[1]),localRate=rate*Math.exp(-.5*(dist/Math.max(1,radius*.58))**2),depth=localRate*hours;
      maxDepthCm=Math.max(maxDepthCm,depth);
      const blizzard=wind>=18&&localRate>=3?3:wind>=15&&localRate>=1.5?2:wind>=10&&localRate>=.5?1:0;maxBlizzard=Math.max(maxBlizzard,blizzard);
      if(depth>=1){affectedCount++;const level=depth>=50?4:depth>=30?3:depth>=10?2:1,marker=regionalBadge(lat,lon,Math.round(depth)+"cm",level,name+"：積雪の概念推定 "+depth.toFixed(1)+" cm / 降雪 "+localRate.toFixed(1)+" cm/h / 吹雪区分 "+(blizzard===3?"強い":blizzard===2?"高い":blizzard===1?"あり":"なし"));snowLayers.push(marker.addTo(map));}
    });
    const blizzardLabel=["なし","吹雪の可能性","吹雪相当","強い吹雪相当"][maxBlizzard],centerMarker=L.circleMarker(center,{radius:8,color:"#fff",weight:2,fillColor:"#72c8e8",fillOpacity:1}).addTo(map);
    centerMarker.bindTooltip("降雪域中心 / "+rate.toFixed(1)+" cm/h / 風速 "+wind.toFixed(1)+" m/s");snowLayers.push(centerMarker);
    return {maxDepthCm,affectedCount,blizzardLevel:maxBlizzard,blizzardLabel,center};
  }
  function clearLandslide(){landslideLayers.forEach(layer=>{if(map.hasLayer(layer))map.removeLayer(layer);});landslideLayers.length=0;}
  function updateLandslide(scenario,elapsedSeconds=0){
    clearLandslide();if(!scenario)return {maxRisk:0,maxRiskLabel:"—",affectedCount:0,maxRainMmH:0,maxAccumulatedMm:0};
    const hours=Math.max(0,Math.min(scenario.durationHours*3600,Number(elapsedSeconds)||0))/3600,rate=Math.max(0,Number(scenario.rainRateMmH)||0),radius=Math.max(5,Number(scenario.radiusKm)||80),sensitivity=Math.max(.5,Number(scenario.sensitivity)||1),center=[scenario.lat,scenario.lon];
    landslideLayers.push(L.circle(center,{radius:radius*1000,color:"#c77a35",weight:2,dashArray:"6 5",fillColor:"#e8a34a",fillOpacity:.10,interactive:false}).addTo(map));
    let maxRisk=0,affectedCount=0,maxRainMmH=0,maxAccumulatedMm=0;
    prefectures.forEach(([prefName,baseLat,baseLon])=>{const spread=prefectureSpread[prefName]||1;(pointLayout(document.getElementById("regional-count")?.value)).forEach(([latOffset,lonOffset],pointIndex)=>{
      const lat=baseLat+latOffset*spread,lon=baseLon+lonOffset*spread,d=pointDistanceKm(lat,lon,center[0],center[1]),localRate=rate*Math.exp(-.5*(d/Math.max(1,radius*.58))**2),accumulated=localRate*hours;
      const score=(localRate/20)*Math.sqrt(Math.max(0,accumulated)/100)*sensitivity,risk=score<.45?0:score<.9?1:score<1.5?2:score<2.3?3:score<3.4?4:5;
      maxRisk=Math.max(maxRisk,risk);if(risk){affectedCount++;maxRainMmH=Math.max(maxRainMmH,localRate);maxAccumulatedMm=Math.max(maxAccumulatedMm,accumulated);const marker=regionalBadge(lat,lon,"土砂"+risk,risk,prefName+"・地点"+(pointIndex+1)+"："+["","注意","警戒","警戒","危険","非常に高い"][risk]+"相当 / 推定 "+localRate.toFixed(1)+" mm/h / 累積 "+accumulated.toFixed(0)+" mm").addTo(map);landslideLayers.push(marker);}
    });});
    const centerMarker=L.circleMarker(center,{radius:7,color:"#fff",weight:2,fillColor:"#c76b35",fillOpacity:1}).addTo(map);centerMarker.bindPopup("<strong>土砂災害シナリオ基準点</strong><br>雨量："+rate+" mm/h<br>経過："+hours.toFixed(1)+" 時間");landslideLayers.push(centerMarker);
    if(!scenario._fitted){const pad=Math.max(2,radius/111);map.fitBounds([[scenario.lat-pad,scenario.lon-pad],[scenario.lat+pad,scenario.lon+pad]],{maxZoom:7});scenario._fitted=true;}
    return {maxRisk,maxRiskLabel:["危険度なし","注意相当","警戒相当","警戒相当","危険相当","非常に高い危険度"][maxRisk],affectedCount,maxRainMmH,maxAccumulatedMm};
  }
  function clearLiveEvents() { liveLayers.forEach(layer => { if (map.hasLayer(layer)) map.removeLayer(layer); }); liveLayers.length = 0; }
  function updateLiveEvents(events) {
    clearLiveEvents();
    (events||[]).forEach(event => {
      if (!Number.isFinite(event.lat) || !Number.isFinite(event.lon)) return;
      const color=event.kind==="volcano"?"#c56b32":event.kind==="tsunami"?"#d33c55":event.kind==="typhoon"?"#df8d2b":"#2689bd";
      if(event.kind==="typhoon"&&Array.isArray(event.track)&&event.track.length>1){
        const track=L.polyline(event.track.map(p=>[p.lat,p.lon]),{color:"#df8d2b",weight:3,dashArray:"5 6",opacity:.8,interactive:false}).addTo(map);liveLayers.push(track);
      }
      const marker=L.circleMarker([event.lat,event.lon],{radius:8,color:"#fff",weight:2,fillColor:color,fillOpacity:.95}).addTo(map);
      marker.bindPopup("<strong>"+String(event.title||"気象庁発表").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+"</strong><br>"+String(event.updated||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])));
      liveLayers.push(marker);
    });
  }
  return { map, updateSources, updateTsunami, clearTsunami, fitJapan, setPlacementMode, isLandAt, updateVolcano, clearVolcano, updateTyphoon, clearTyphoon, updateRainFlood, clearRainFlood, updateStormSurge, clearStormSurge, updateSnow, clearSnow, updateLandslide, clearLandslide, updateLiveEvents, clearLiveEvents };
}


window.EarthquakeMap = { createEarthquakeMap };
})();
