// ===== Map Module =====
const MapModule = (function () {
  let _map = null;
  let _layerGroup = null;
  let _campusGroup = null;

  function init() {
    _map = L.map('map', {
      center: CONFIG.mapCenter,
      zoom: CONFIG.mapZoom,
      zoomControl: true
    });

    // OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
      subdomains: ['a', 'b', 'c']
    }).addTo(_map);

    _layerGroup = L.layerGroup().addTo(_map);
    _campusGroup = L.layerGroup().addTo(_map);

    _addCampusMarkers();
    _buildLegend();
    createMarkers(APP.restaurants);
  }

  // Create all restaurant markers
  function createMarkers(restaurants) {
    _layerGroup.clearLayers();
    APP.markers = {};

    restaurants.forEach(function (r) {
      const color = CUISINE_COLORS[r.cuisine] || '#999';
      const emoji = CUISINE_EMOJI[r.cuisine] || '🍴';

      const icon = L.divIcon({
        html: `<div class="custom-marker" style="background:${color}" title="${r.name}">${emoji}</div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -20]
      });

      const marker = L.marker(r.coordinates, { icon });
      marker.bindPopup(_buildPopupContent(r), {
        maxWidth: 220,
        className: 'map-popup-wrapper'
      });

      marker.on('click', function () {
        _scrollToCard(r.id);
        highlightCard(r.id);
      });

      marker.on('popupopen', function () {
        const btn = document.querySelector('.popup-btn[data-id="' + r.id + '"]');
        if (btn) {
          btn.addEventListener('click', function () {
            UI.openModal(r.id);
          });
        }
      });

      _layerGroup.addLayer(marker);
      APP.markers[r.id] = marker;
    });
  }

  function _buildPopupContent(r) {
    const stars = _renderStars(r.rating);
    const price = PRICE_LABELS[r.priceLevel] || '¥';
    const tags = r.tags.slice(0, 3).map(t => `<span class="popup-tag">${t}</span>`).join('');

    return `<div class="map-popup">
      <div class="popup-header">
        <span class="popup-emoji">${r.emoji}</span>
        <span class="popup-name">${r.name}</span>
      </div>
      <div class="popup-meta">
        <span class="popup-rating">${stars} ${r.rating}</span>
        <span class="popup-price">${price} ${r.priceRange}元</span>
      </div>
      <div class="popup-tags">${tags}</div>
      <button class="popup-btn" data-id="${r.id}">查看详情 →</button>
    </div>`;
  }

  function _renderStars(rating) {
    let s = '';
    for (let i = 1; i <= 5; i++) {
      if (rating >= i) s += '★';
      else if (rating >= i - 0.5) s += '⭐';
      else s += '☆';
    }
    return s;
  }

  // Show/hide markers based on filtered IDs
  function filterMarkers(visibleIds) {
    const idSet = new Set(visibleIds);
    Object.entries(APP.markers).forEach(function ([id, marker]) {
      const el = marker.getElement();
      if (el) {
        el.style.opacity = idSet.has(id) ? '1' : '0.15';
        el.style.pointerEvents = idSet.has(id) ? 'auto' : 'none';
      }
    });
  }

  // Highlight a marker (called when card is hovered/clicked)
  function highlightMarker(id) {
    Object.entries(APP.markers).forEach(function ([mid, marker]) {
      const el = marker.getElement();
      if (!el) return;
      const inner = el.querySelector('.custom-marker');
      if (inner) {
        if (mid === id) inner.classList.add('highlighted');
        else inner.classList.remove('highlighted');
      }
    });
  }

  // Focus map on a campus
  function focusCampus(uniKey) {
    const uni = UNIVERSITIES[uniKey];
    if (!uni) return;

    _map.flyTo(uni.coords, uni.zoom, { animate: true, duration: 0.8 });

    const indicator = document.getElementById('campus-indicator');
    if (uniKey === 'all') {
      indicator.classList.add('hidden');
    } else {
      indicator.textContent = `📍 以${uni.name}为参考`;
      indicator.style.borderColor = uni.color;
      indicator.style.color = uni.color;
      indicator.classList.remove('hidden');
    }
  }

  // Scroll card list to specific restaurant
  function _scrollToCard(id) {
    const card = document.querySelector(`.rest-card[data-id="${id}"]`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // Highlight a card
  function highlightCard(id) {
    document.querySelectorAll('.rest-card').forEach(function (c) {
      c.classList.toggle('highlighted', c.dataset.id === id);
    });
    setTimeout(function () {
      document.querySelectorAll('.rest-card').forEach(function (c) {
        c.classList.remove('highlighted');
      });
    }, 2000);
  }

  // Pan to a specific restaurant
  function panToRestaurant(id) {
    const r = APP.restaurants.find(function (x) { return x.id === id; });
    if (!r) return;
    _map.flyTo(r.coordinates, 16, { animate: true, duration: 0.6 });
    const marker = APP.markers[id];
    if (marker) marker.openPopup();
  }

  // Add campus reference markers
  function _addCampusMarkers() {
    Object.entries(UNIVERSITIES).forEach(function ([key, uni]) {
      if (key === 'all') return;

      const shortName = uni.name.replace('大学', '').replace('南校区', '').replace('华南', '').slice(0, 2);

      const icon = L.divIcon({
        html: `<div class="campus-marker" style="background:${uni.color}" title="${uni.name}">${shortName}</div>`,
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      L.marker(uni.coords, { icon, zIndexOffset: -100 })
        .bindTooltip(uni.name, { direction: 'top', offset: [0, -16] })
        .addTo(_campusGroup);
    });
  }

  // Build map legend
  function _buildLegend() {
    const legend = document.getElementById('map-legend');
    Object.entries(CUISINE_COLORS).forEach(function ([cuisine, color]) {
      const item = document.createElement('div');
      item.className = 'legend-item';
      item.innerHTML = `<div class="legend-dot" style="background:${color}"></div><span>${cuisine}</span>`;
      legend.appendChild(item);
    });
  }

  return { init, createMarkers, filterMarkers, highlightMarker, focusCampus, panToRestaurant, highlightCard };
})();
