/* gmaps-adapter.js
 * Giả lập API MapLibre (Map, Marker, Popup, LngLatBounds, layer GeoJSON) trên Google Maps JavaScript API,
 * để các module danh-nhan_1.js, di-tich_1.js, vi-tr.js, mo-hinh-3d.js, chi-duong.js chạy không đổi.
 *
 * Cấu hình trước khi nạp file này:
 *   window.GMAPS_KEY   = 'khóa Google Maps JavaScript API';
 *   window.GMAPS_MAPID = 'Map ID (tùy chọn)';
 *
 * Thứ tự tải trong HTML:
 *   gmaps-adapter.js -> danh-nhan_1.js -> chi-duong.js -> di-tich_1.js -> vi-tr.js -> mo-hinh-3d.js
 *   (KHÔNG tải maplibre-gl.js nữa.)
 */
(function () {
  'use strict';

  var KEY = window.GMAPS_KEY || '';
  var MAPID = window.GMAPS_MAPID || 'DEMO_MAP_ID';

  // ---------- Nạp Google Maps ----------
  var gmReady = [];
  window.__gmapsReady = function () { gmReady.forEach(function (f) { f(); }); gmReady = []; };
  window.gm_authFailure = function () {
    document.querySelectorAll('#map,#homeMap,#tlMap').forEach(function (e) {
      e.insertAdjacentHTML('afterbegin', '<div style="position:absolute;z-index:9;left:12px;right:12px;top:12px;padding:10px 14px;background:#fff3cd;color:#5c3b00;border-radius:10px;font:600 .85rem system-ui">Google Maps chưa hoạt động: kiểm tra khóa API (GMAPS_KEY), bật Maps JavaScript API và thanh toán.</div>');
    });
  };
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(KEY) +
          '&v=weekly&language=vi&region=VN&libraries=marker&callback=__gmapsReady';
  document.head.appendChild(s);
  function whenGoogle(f) { if (window.google && google.maps && google.maps.Map) f(); else gmReady.push(f); }

  // ---------- Tiện ích ----------
  function ll(v) {
    if (Array.isArray(v)) return { lng: +v[0], lat: +v[1] };
    return { lng: v.lng != null ? +v.lng : +v.lon, lat: +v.lat };
  }
  function gLatLng(v) { var p = ll(v); return new google.maps.LatLng(p.lat, p.lng); }
  function reducedMotion() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function Emitter() { this._ev = {}; }
  Emitter.prototype.on = function (t, f) { (this._ev[t] = this._ev[t] || []).push(f); return this; };
  Emitter.prototype.off = function (t, f) { if (this._ev[t]) this._ev[t] = this._ev[t].filter(function (x) { return x !== f; }); return this; };
  Emitter.prototype.fire = function (t, e) { (this._ev[t] || []).slice().forEach(function (f) { f(e || {}); }); return this; };

  // ---------- LngLatBounds ----------
  function LngLatBounds(a, b) {
    this._p = [];
    if (a) this.extend(a);
    if (b) this.extend(b);
  }
  LngLatBounds.prototype.extend = function (v) {
    if (v instanceof LngLatBounds) this._p = this._p.concat(v._p);
    else if (v && v.length === 2 && typeof v[0] === 'object') { this.extend(v[0]); this.extend(v[1]); }
    else this._p.push(ll(v));
    return this;
  };
  LngLatBounds.prototype.isEmpty = function () { return !this._p.length; };
  LngLatBounds.prototype.toGoogle = function () {
    var g = new google.maps.LatLngBounds();
    this._p.forEach(function (p) { g.extend(new google.maps.LatLng(p.lat, p.lng)); });
    return g;
  };
  function toBounds(b) {
    if (b instanceof LngLatBounds) return b.toGoogle();
    var g = new google.maps.LatLngBounds();
    (b || []).forEach(function (v) { g.extend(gLatLng(v)); });
    return g;
  }

  // ---------- Map ----------
  var TYPES = { roadmap: 'roadmap', satellite: 'satellite', hybrid: 'hybrid', terrain: 'terrain' };

  function MapAdapter(o) {
    Emitter.call(this);
    o = o || {};
    var self = this;
    this._el = typeof o.container === 'string' ? document.getElementById(o.container) : o.container;
    this._ready = false;
    this._src = {};       // id -> {type, data, features}
    this._layers = {};    // id -> {id, type, source, paint, layout, filter, minzoom, maxzoom, visible}
    this._layerEv = {};   // "type:layerId" -> [fn]
    this._dataWired = {};

    var center = o.center ? ll(o.center) : { lat: 10.8447, lng: 106.6829 };
    whenGoogle(function () {
      self.g = new google.maps.Map(self._el, {
        center: { lat: center.lat, lng: center.lng },
        zoom: o.zoom || 14,
        mapId: MAPID,
        mapTypeId: TYPES[o.style] || 'satellite',
        minZoom: o.minZoom,
        maxZoom: o.maxZoom,
        clickableIcons: false,
        gestureHandling: o.cooperativeGestures ? 'cooperative' : 'greedy',
        mapTypeControl: !document.getElementById('basemap'),
        streetViewControl: true,
        fullscreenControl: true,
        rotateControl: true,
        tilt: 0
      });
      if (o.bounds) self.fitBounds(o.bounds, o.fitBoundsOptions || {});
      self.g.addListener('idle', function () {
        if (!self._ready) { self._ready = true; self.fire('load'); self.fire('style.load'); }
      });
      self.g.addListener('zoom_changed', function () { self.fire('zoom'); self.fire('zoomend'); });
      self.g.addListener('center_changed', function () { self.fire('move'); });
      self.g.addListener('click', function (e) {
        self.fire('click', { lngLat: { lng: e.latLng.lng(), lat: e.latLng.lat() } });
      });
      self.g.data.setStyle(function (f) { return self._styleFeature(f); });
    });
  }
  MapAdapter.prototype = Object.create(Emitter.prototype);
  MapAdapter.prototype.constructor = MapAdapter;
  var MP = MapAdapter.prototype;

  MP.loaded = function () { return this._ready; };
  MP.isStyleLoaded = function () { return this._ready; };
  MP.once = function (t, f) {
    var self = this;
    if (t === 'load' && this._ready) { setTimeout(f, 0); return this; }
    var wrap = function (e) { self.off(t, wrap); f(e); };
    return this.on(t, wrap);
  };
  MP.getContainer = function () { return this._el; };
  MP.getCanvas = function () {
    var self = this;
    return { style: { set cursor(v) { if (self.g) self.g.setOptions({ draggableCursor: v || null }); } } };
  };
  MP.resize = function () { if (this.g) google.maps.event.trigger(this.g, 'resize'); return this; };
  MP.addControl = function () { return this; };
  MP.getZoom = function () { return this.g ? this.g.getZoom() : 0; };
  MP.setZoom = function (z) { if (this.g) this.g.setZoom(z); return this; };
  MP.getCenter = function () { var c = this.g.getCenter(); return { lng: c.lng(), lat: c.lat() }; };
  MP.getBearing = function () { return this.g ? (this.g.getHeading() || 0) : 0; };
  MP.getPitch = function () { return this.g ? (this.g.getTilt() || 0) : 0; };
  MP.setBearing = function (b) { if (this.g) this.g.setHeading(b); return this; };
  MP.setPitch = function (p) { if (this.g) this.g.setTilt(Math.min(p, 67.5)); return this; };

  MP.setStyle = function (s) {
    var self = this;
    var t = TYPES[s];
    if (t && this.g) this.g.setMapTypeId(t);
    setTimeout(function () { self.fire('style.load'); }, 0);
    return this;
  };
  MP.getStyle = function () {
    var t = this.g ? this.g.getMapTypeId() : 'satellite';
    var vector = (t === 'roadmap' || t === 'terrain');
    return { sources: { basemap: { type: vector ? 'vector' : 'raster' } } };
  };

  MP.fitBounds = function (b, o) {
    if (!this.g) return this;
    o = o || {};
    var g = this.g, mz = o.maxZoom, pad = o.padding != null ? o.padding : 0;
    g.fitBounds(toBounds(b), pad);
    if (mz) google.maps.event.addListenerOnce(g, 'idle', function () { if (g.getZoom() > mz) g.setZoom(mz); });
    return this;
  };
  MP.jumpTo = function (o) { return this.easeTo(Object.assign({}, o, { duration: 0 })); };
  MP.flyTo = function (o) { return this.easeTo(o); };
  MP.easeTo = function (o) {
    var self = this, g = this.g;
    if (!g) return this;
    cancelAnimationFrame(this._raf);
    var c0 = g.getCenter();
    var s0 = { la: c0.lat(), lo: c0.lng(), z: g.getZoom(), t: g.getTilt() || 0, h: g.getHeading() || 0 };
    var c = o.center ? ll(o.center) : { lat: s0.la, lng: s0.lo };
    var e = {
      la: c.lat, lo: c.lng,
      z: o.zoom != null ? o.zoom : s0.z,
      t: o.pitch != null ? Math.min(o.pitch, 67.5) : s0.t,
      h: o.bearing != null ? o.bearing : s0.h
    };
    var dur = reducedMotion() ? 0 : (o.duration != null ? o.duration : 600);
    var t0 = performance.now();
    function step(now) {
      var k = dur ? Math.min((now - t0) / dur, 1) : 1;
      var f = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      g.moveCamera({
        center: { lat: s0.la + (e.la - s0.la) * f, lng: s0.lo + (e.lo - s0.lo) * f },
        zoom: s0.z + (e.z - s0.z) * f,
        tilt: s0.t + (e.t - s0.t) * f,
        heading: s0.h + (e.h - s0.h) * f
      });
      if (k < 1) self._raf = requestAnimationFrame(step);
      else self.fire('moveend');
    }
    this._raf = requestAnimationFrame(step);
    return this;
  };

  // ---------- Nguồn & lớp GeoJSON -> google.maps.Data ----------
  MP.addSource = function (id, def) {
    if (def.type !== 'geojson') { this._src[id] = { type: def.type, unsupported: true, features: [] }; return this; }
    this._src[id] = { type: 'geojson', data: def.data || { type: 'FeatureCollection', features: [] }, features: [] };
    this._syncSource(id);
    return this;
  };
  MP.getSource = function (id) {
    var self = this, s = this._src[id];
    if (!s) return null;
    return { setData: function (d) { s.data = d; self._syncSource(id); }, _id: id };
  };
  MP.removeSource = function (id) {
    var s = this._src[id];
    if (s && s.features && this.g) s.features.forEach(function (f) { this.g.data.remove(f); }, this);
    delete this._src[id];
    return this;
  };
  MP.addLayer = function (def) {
    this._layers[def.id] = {
      id: def.id, type: def.type, source: def.source,
      paint: def.paint || {}, layout: def.layout || {}, filter: def.filter || null,
      minzoom: def.minzoom, maxzoom: def.maxzoom, visible: true
    };
    if (def.source && this._src[def.source]) this._syncSource(def.source);
    return this;
  };
  MP.getLayer = function (id) { return this._layers[id] || null; };
  MP.removeLayer = function (id) { delete this._layers[id]; this._refreshStyle(); return this; };
  MP.setFilter = function (id, f) { if (this._layers[id]) { this._layers[id].filter = f; this._refreshStyle(); } return this; };
  MP.setPaintProperty = function (id, k, v) { if (this._layers[id]) { this._layers[id].paint[k] = v; this._refreshStyle(); } return this; };
  MP.setLayoutProperty = function (id, k, v) {
    if (this._layers[id]) {
      this._layers[id].layout[k] = v;
      if (k === 'visibility') this._layers[id].visible = v !== 'none';
      this._refreshStyle();
    }
    return this;
  };
  MP.setFeatureState = function () { return this; };
  MP.hasControl = function () { return false; };

  MP._syncSource = function (id) {
    var s = this._src[id];
    if (!s || s.unsupported || !this.g) return;
    var self = this;
    s.features.forEach(function (f) { self.g.data.remove(f); });
    s.features = [];
    ((s.data && s.data.features) || []).forEach(function (feat) {
      var added = self.g.data.addGeoJson({ type: 'FeatureCollection', features: [feat] });
      added.forEach(function (ff) { ff.setProperty('__src', id); s.features.push(ff); });
    });
    this._refreshStyle();
  };
  MP._refreshStyle = function () {
    if (this.g) this.g.data.setStyle(this._styleFeature.bind(this));
  };

  // Layer đầu tiên khớp (đúng nguồn, đang hiện, qua filter)
  MP._layerFor = function (f) {
    var srcId = f.getProperty('__src'), out = null, self = this;
    Object.keys(this._layers).forEach(function (lid) {
      var L = self._layers[lid];
      if (out || L.source !== srcId || !L.visible) return;
      if (L.filter && !self._matchFilter(L.filter, f)) return;
      out = L;
    });
    return out;
  };
  MP._matchFilter = function (flt, f) {
    if (!flt) return true;
    var op = flt[0], self = this;
    if (op === '==') return this._val(flt[1], f) === flt[2];
    if (op === '!=') return this._val(flt[1], f) !== flt[2];
    if (op === 'in') return flt.slice(2).indexOf(this._val(flt[1], f)) > -1;
    if (op === 'has') return f.getProperty(flt[1]) != null;
    if (op === 'all') return flt.slice(1).every(function (x) { return self._matchFilter(x, f); });
    if (op === 'any') return flt.slice(1).some(function (x) { return self._matchFilter(x, f); });
    return true;
  };
  MP._val = function (e, f) {
    if (Array.isArray(e) && e[0] === 'get') return f.getProperty(e[1]);
    return e;
  };
  MP._evalPaint = function (v, f) {
    if (v == null || !Array.isArray(v)) return v;
    if (v[0] === 'get') return f.getProperty(v[1]);
    if (v[0] === 'coalesce') {
      for (var i = 1; i < v.length; i++) { var r = this._evalPaint(v[i], f); if (r != null) return r; }
      return null;
    }
    if (v[0] === 'interpolate') {
      var z = this.g ? this.g.getZoom() : 14, stops = v.slice(3), i2 = 0;
      while (i2 < stops.length && stops[i2] < z) i2 += 2;
      if (i2 === 0) return stops[1];
      if (i2 >= stops.length) return stops[stops.length - 1];
      var z0 = stops[i2 - 2], v0 = stops[i2 - 1], z1 = stops[i2], v1 = stops[i2 + 1];
      return v0 + (v1 - v0) * (z - z0) / (z1 - z0);
    }
    return v;
  };
  MP._styleFeature = function (f) {
    var L = this._layerFor(f);
    if (!L) return { visible: false };
    var p = L.paint;
    if (L.type === 'line') {
      var w = this._evalPaint(p['line-width'], f);
      return {
        visible: true, clickable: true,
        strokeColor: this._evalPaint(p['line-color'], f) || '#d32f2f',
        strokeWeight: w != null ? w : 4,
        strokeOpacity: .95,
        zIndex: L.id.indexOf('casing') > -1 ? 1 : 2
      };
    }
    if (L.type === 'fill') {
      var op = this._evalPaint(p['fill-opacity'], f);
      return {
        visible: true, clickable: true,
        fillColor: this._evalPaint(p['fill-color'], f) || '#000',
        fillOpacity: op != null ? op : .5, strokeWeight: 1
      };
    }
    // fill-extrusion và loại khác: Google Maps không dựng khối 3D từ dữ liệu, chỉ vẽ mặt nền
    return { visible: true, clickable: true, fillColor: this._evalPaint(p['fill-extrusion-color'], f) || '#c8962e', fillOpacity: .6, strokeWeight: 1 };
  };

  // Sự kiện: map.on('load'|'click'|..., fn) hoặc map.on('click', layerId, fn)
  MP.on = function (t, a, b) {
    var self = this;
    if (typeof a === 'function' || a == null) {
      Emitter.prototype.on.call(this, t, a);
      if ((t === 'load' || t === 'style.load') && this._ready && a) setTimeout(function () { a({}); }, 0);
      return this;
    }
    var layerId = a, fn = b, key = t + ':' + layerId;
    (this._layerEv[key] = this._layerEv[key] || []).push(fn);
    var gEv = { click: 'click', mouseenter: 'mouseover', mouseleave: 'mouseout' }[t];
    if (gEv && !this._dataWired[t] && this.g) {
      this._dataWired[t] = true;
      this.g.data.addListener(gEv, function (e) {
        var L = self._layerFor(e.feature);
        if (!L) return;
        var list = self._layerEv[t + ':' + L.id] || [];
        if (!list.length) return;
        var props = {};
        e.feature.forEachProperty(function (v, k) { if (k !== '__src') props[k] = v; });
        var evt = { features: [{ properties: props, layer: { id: L.id } }], lngLat: { lng: e.latLng.lng(), lat: e.latLng.lat() } };
        list.forEach(function (h) { h(evt); });
      });
    }
    return this;
  };
  MP.off = function (t, a, b) {
    if (typeof a === 'function' || a == null) return Emitter.prototype.off.call(this, t, a);
    var key = t + ':' + a;
    if (this._layerEv[key]) this._layerEv[key] = this._layerEv[key].filter(function (x) { return x !== b; });
    return this;
  };

  // Tìm feature gần điểm (e.lngLat truyền vào point). Sai số tỷ lệ với mức zoom.
  MP.queryRenderedFeatures = function (point, opt) {
    var out = [];
    if (!point || !point.lngLat || !this.g || !opt || !opt.layers) return out;
    var p0 = point.lngLat, self = this, layers = opt.layers;
    var tol = 0.00004 * Math.pow(2, 14 - this.getZoom());
    Object.keys(this._src).forEach(function (sid) {
      var src = self._src[sid];
      if (!src.features) return;
      src.features.forEach(function (f) {
        var L = self._layerFor(f);
        if (!L || layers.indexOf(L.id) < 0) return;
        var near = false;
        f.getGeometry().forEachLatLng(function (p) {
          if (Math.abs(p.lat() - p0.lat) < tol && Math.abs(p.lng() - p0.lng) < tol) near = true;
        });
        if (near) {
          var props = {};
          f.forEachProperty(function (v, k) { if (k !== '__src') props[k] = v; });
          out.push({ layer: { id: L.id }, properties: props });
        }
      });
    });
    return out;
  };

  // ---------- Marker ----------
  function makeOverlay(gmap, el, pane, onDraw) {
    var ov = new google.maps.OverlayView();
    ov.onAdd = function () { this.getPanes()[pane].appendChild(el); };
    ov.onRemove = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    ov.draw = function () { var p = this.getProjection(); if (p) onDraw(p); };
    ov.setMap(gmap);
    return ov;
  }

  function Marker(o) {
    o = o || {};
    this._el = o.element || document.createElement('div');
    this._anchor = o.anchor || 'center';
    this._pos = null;
    this._popup = null;
    this._map = null;
    this._ov = null;
    this._clickBound = false;
    this._wrap = document.createElement('div');
    this._wrap.style.cssText = 'position:absolute;left:0;top:0;will-change:transform';
    this._wrap.appendChild(this._el);
  }
  Marker.prototype.setLngLat = function (v) { this._pos = ll(v); if (this._ov) this._ov.draw(); return this; };
  Marker.prototype.getLngLat = function () { return this._pos; };
  Marker.prototype.getElement = function () { return this._el; };
  Marker.prototype.setPopup = function (p) {
    var self = this;
    this._popup = p;
    if (!this._clickBound) {
      this._clickBound = true;
      this._el.addEventListener('click', function (e) {
        e.stopPropagation();
        if (self._popup) self.togglePopup();
      });
    }
    return this;
  };
  Marker.prototype.togglePopup = function () {
    if (!this._popup) return this;
    if (this._popup.isOpen()) this._popup.remove();
    else this._popup.setLngLat(this._pos).addTo(this._map);
    return this;
  };
  Marker.prototype.addTo = function (m) {
    var self = this;
    if (this._ov) this._ov.setMap(null);
    this._map = m;
    this._ov = makeOverlay(m.g, this._wrap, 'overlayMouseTarget', function (pr) {
      var q = pr.fromLatLngToDivPixel(gLatLng(self._pos));
      if (!q) return;
      var ty = self._anchor === 'bottom' ? '-100%' : '-50%';
      self._wrap.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px) translate(-50%,' + ty + ')';
    });
    return this;
  };
  Marker.prototype.remove = function () { if (this._ov) { this._ov.setMap(null); this._ov = null; } return this; };

  // ---------- Popup ----------
  function Popup(o) {
    Emitter.call(this);
    o = o || {};
    this._o = o;
    this._off = typeof o.offset === 'number' ? o.offset : 0;
    this._pos = null;
    this._map = null;
    this._ov = null;
    this._cl = null;
    this._root = document.createElement('div');
    this._root.className = 'maplibregl-popup maplibregl-popup-anchor-bottom ' + (o.className || '');
    this._root.style.cssText = 'position:absolute;left:0;top:0;max-width:' + (o.maxWidth || '240px');
    this._tip = document.createElement('div'); this._tip.className = 'maplibregl-popup-tip';
    this._content = document.createElement('div'); this._content.className = 'maplibregl-popup-content';
    this._root.appendChild(this._tip);
    this._root.appendChild(this._content);
    this._cb = null;
    if (o.closeButton !== false) {
      var self = this;
      this._cb = document.createElement('button');
      this._cb.type = 'button';
      this._cb.className = 'maplibregl-popup-close-button';
      this._cb.setAttribute('aria-label', 'Đóng');
      this._cb.innerHTML = '&times;';
      this._cb.addEventListener('click', function () { self.remove(); });
    }
  }
  Popup.prototype = Object.create(Emitter.prototype);
  Popup.prototype.constructor = Popup;
  Popup.prototype._withClose = function () { if (this._cb) this._content.appendChild(this._cb); };
  Popup.prototype.setHTML = function (h) { this._content.innerHTML = h; this._withClose(); return this; };
  Popup.prototype.setDOMContent = function (n) { this._content.innerHTML = ''; this._content.appendChild(n); this._withClose(); return this; };
  Popup.prototype.setLngLat = function (v) { this._pos = ll(v); if (this._ov) this._ov.draw(); return this; };
  Popup.prototype.isOpen = function () { return !!this._ov; };
  Popup.prototype.addTo = function (m) {
    var self = this;
    if (this._ov) this.remove();
    this._map = m;
    this._ov = makeOverlay(m.g, this._root, 'floatPane', function (pr) {
      var q = pr.fromLatLngToDivPixel(gLatLng(self._pos));
      if (!q) return;
      self._root.style.transform = 'translate(-50%,-100%) translate(' + q.x + 'px,' + (q.y - self._off) + 'px)';
    });
    if (this._o.closeOnClick !== false) {
      this._cl = m.g.addListener('click', function () { self.remove(); });
    }
    this.fire('open');
    return this;
  };
  Popup.prototype.remove = function () {
    if (!this._ov) return this;
    this._ov.setMap(null); this._ov = null;
    if (this._cl) { google.maps.event.removeListener(this._cl); this._cl = null; }
    this.fire('close');
    return this;
  };

  // ---------- Điều khiển (Google có sẵn nút; addControl bị bỏ qua) ----------
  function Control() {}
  Control.prototype.onAdd = function () { return document.createElement('div'); };
  Control.prototype.onRemove = function () {};

  window.maplibregl = {
    Map: MapAdapter,
    Marker: Marker,
    Popup: Popup,
    LngLatBounds: LngLatBounds,
    NavigationControl: Control,
    FullscreenControl: Control,
    GeolocateControl: Control,
    ScaleControl: Control
  };
})();
