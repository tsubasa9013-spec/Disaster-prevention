(() => {
const { SOURCE_COLORS, currentIntensityAt, intensityIndex, waveRadiusKm, WAVE_SPEEDS } = window.EarthquakeModel;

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
    const size = this._map.getSize();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this._canvas.width = Math.max(1, Math.round(size.x * ratio));
    this._canvas.height = Math.max(1, Math.round(size.y * ratio));
    this._canvas.style.width = size.x + "px";
    this._canvas.style.height = size.y + "px";

    const ctx = this._canvas.getContext("2d", { alpha: true });
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);

    if (!this._visible || this._sources.length === 0) {
      if (this._onStats) this._onStats(-1);
      return;
    }

    const bounds = this._map.getBounds();
    const south = Math.max(24, bounds.getSouth());
    const north = Math.min(48, bounds.getNorth());
    const west = Math.max(120, bounds.getWest());
    const east = Math.min(154, bounds.getEast());
    const zoom = this._map.getZoom();
    const step = zoom < 5.5 ? 0.44 : zoom < 7.5 ? 0.25 : 0.14;
    let maxIntensity = -1;

    const startLat = Math.floor(south / step) * step;
    const startLon = Math.floor(west / step) * step;
    for (let lat = startLat; lat <= north; lat += step) {
      for (let lon = startLon; lon <= east; lon += step) {
        const center = this._map.latLngToContainerPoint([lat + step / 2, lon + step / 2]);
        if (center.x < -20 || center.x > size.x + 20 || center.y < -20 || center.y > size.y + 20) continue;

        const intensity = currentIntensityAt(this._sources, lat + step / 2, lon + step / 2, this._simulationTime);
        if (intensity < 0.5) continue;
        maxIntensity = Math.max(maxIntensity, intensity);

        const index = intensityIndex(intensity);
        if (index < 0) continue;
        const leftPoint = this._map.latLngToContainerPoint([lat + step / 2, lon]);
        const rightPoint = this._map.latLngToContainerPoint([lat + step / 2, lon + step]);
        const topPoint = this._map.latLngToContainerPoint([lat + step, lon + step / 2]);
        const bottomPoint = this._map.latLngToContainerPoint([lat, lon + step / 2]);
        const cellWidth = Math.max(2, Math.abs(rightPoint.x - leftPoint.x) + 1);
        const cellHeight = Math.max(2, Math.abs(bottomPoint.y - topPoint.y) + 1);

        ctx.fillStyle = INTENSITY_COLORS[index];
        ctx.globalAlpha = 0.53;
        ctx.fillRect(center.x - cellWidth / 2, center.y - cellHeight / 2, cellWidth, cellHeight);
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

  map.on("click", (event) => onMapClick(event.latlng));
  const intensityLayer = new IntensityCanvasLayer();
  intensityLayer.addTo(map);
  const markerLayers = new Map();
  const waveLayers = new Map();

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

    intensityLayer.setState(sources, simulationTime, displayOptions.showIntensity, onStats);
  }

  function fitJapan() {
    map.fitBounds([[24.0, 122.0], [46.5, 154.0]], { padding: [18, 18] });
  }

  return { map, updateSources, fitJapan };
}


window.EarthquakeMap = { createEarthquakeMap };
})();
