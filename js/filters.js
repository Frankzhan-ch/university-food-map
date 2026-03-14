// ===== Filters Module =====
const Filters = (function () {

  const STATE = {
    university: 'all',
    cuisines: [],
    priceLevel: [],
    spicyLevel: -1,
    mealTime: '',
    suitableFor: '',
    sortBy: 'rating',
    studentFriendly: false,
    searchText: ''
  };

  let _debounceTimer = null;

  function init() {
    _bindUniversityTabs();
    _bindCuisineFilter();
    _bindPriceFilter();
    _bindSpicyFilter();
    _bindMealTimeFilter();
    _bindSortSelect();
    _bindStudentToggle();
    _bindSearchInput();
    _bindResetBtn();
    _bindSceneChips();
    _bindRandomBtn();
    _bindFilterDrawer();
    applyFilters();
  }

  // ===== Binding Functions =====

  function _bindUniversityTabs() {
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.university = btn.dataset.uni;
        APP.activeUniversity = STATE.university;
        MapModule.focusCampus(STATE.university);
        applyFilters();
      });
    });
  }

  function _bindCuisineFilter() {
    document.querySelectorAll('.cuisine-tag').forEach(function (label) {
      label.addEventListener('click', function () {
        const val = label.dataset.cuisine;
        label.classList.toggle('checked');
        if (STATE.cuisines.includes(val)) {
          STATE.cuisines = STATE.cuisines.filter(function (c) { return c !== val; });
        } else {
          STATE.cuisines.push(val);
        }
        applyFilters();
      });
    });
  }

  function _bindPriceFilter() {
    document.querySelectorAll('.price-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = parseInt(btn.dataset.price);
        btn.classList.toggle('active');
        if (STATE.priceLevel.includes(val)) {
          STATE.priceLevel = STATE.priceLevel.filter(function (p) { return p !== val; });
        } else {
          STATE.priceLevel.push(val);
        }
        applyFilters();
      });
    });
  }

  function _bindSpicyFilter() {
    document.querySelectorAll('.spicy-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.spicy-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.spicyLevel = parseInt(btn.dataset.spicy);
        applyFilters();
      });
    });
    // Set default active
    const defaultBtn = document.querySelector('.spicy-btn[data-spicy="-1"]');
    if (defaultBtn) defaultBtn.classList.add('active');
  }

  function _bindMealTimeFilter() {
    document.querySelectorAll('.mealtime-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.mealtime-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.mealTime = btn.dataset.time;
        applyFilters();
      });
    });
    // Set default
    const defaultBtn = document.querySelector('.mealtime-btn[data-time=""]');
    if (defaultBtn) defaultBtn.classList.add('active');
  }

  function _bindSortSelect() {
    document.getElementById('sort-select').addEventListener('change', function (e) {
      STATE.sortBy = e.target.value;
      applyFilters();
    });
  }

  function _bindStudentToggle() {
    document.getElementById('student-friendly-toggle').addEventListener('change', function (e) {
      STATE.studentFriendly = e.target.checked;
      applyFilters();
    });
  }

  function _bindSearchInput() {
    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('search-clear');

    input.addEventListener('input', function (e) {
      STATE.searchText = e.target.value.trim();
      input.parentElement.classList.toggle('has-value', STATE.searchText.length > 0);
      clearTimeout(_debounceTimer);
      _debounceTimer = setTimeout(applyFilters, 300);
    });

    clearBtn.addEventListener('click', function () {
      input.value = '';
      input.parentElement.classList.remove('has-value');
      STATE.searchText = '';
      applyFilters();
    });
  }

  function _bindResetBtn() {
    document.getElementById('reset-filters-btn').addEventListener('click', resetFilters);
  }

  function _bindSceneChips() {
    document.querySelectorAll('#scene-chips .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const scene = chip.dataset.scene;
        const isActive = chip.classList.contains('active');

        // Deactivate all
        document.querySelectorAll('#scene-chips .chip').forEach(function (c) { c.classList.remove('active'); });

        if (!isActive) {
          chip.classList.add('active');
          STATE.suitableFor = scene;
        } else {
          STATE.suitableFor = '';
        }
        applyFilters();
      });
    });
  }

  function _bindFilterDrawer() {
    const drawer = document.getElementById('filter-drawer');
    const toggleBtn = document.getElementById('filter-toggle-btn');
    const closeBtn = document.getElementById('filter-close-btn');
    const backdrop = document.getElementById('filter-backdrop');

    function openDrawer() { drawer.classList.add('open'); }
    function closeDrawer() { drawer.classList.remove('open'); }

    toggleBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);
  }

  function _bindRandomBtn() {
    document.getElementById('random-btn').addEventListener('click', function () {
      const pool = APP.filteredIds.length > 0
        ? APP.restaurants.filter(function (r) { return APP.filteredIds.includes(r.id); })
        : APP.restaurants;
      const r = pool[Math.floor(Math.random() * pool.length)];
      if (!r) return;

      // Pan to restaurant on map
      MapModule.panToRestaurant(r.id);
      MapModule.highlightMarker(r.id);
      MapModule.highlightCard(r.id);

      // Show toast
      _showRandomToast(r);
    });
  }

  function _showRandomToast(r) {
    const toast = document.getElementById('random-toast');
    const content = document.getElementById('toast-restaurant');
    content.innerHTML = `
      <span class="toast-emoji">${r.emoji}</span>
      <div>
        <div class="toast-name">${r.name}</div>
        <div class="toast-sub">${renderStars(r.rating)} ${r.rating} · ${PRICE_LABELS[r.priceLevel]} · ${r.priceRange}元</div>
      </div>
    `;
    toast.classList.remove('hidden');

    document.getElementById('toast-view-btn').onclick = function () {
      toast.classList.add('hidden');
      UI.openModal(r.id);
    };
    document.getElementById('toast-close-btn').onclick = function () {
      toast.classList.add('hidden');
    };

    // Auto-hide after 5s
    setTimeout(function () {
      toast.classList.add('hidden');
    }, 5000);
  }

  // ===== Core Filter Logic =====
  function applyFilters() {
    let result = APP.restaurants.slice();

    // University filter: distance-based awareness
    if (STATE.university !== 'all') {
      result = result.filter(function (r) {
        return r.distance && r.distance[STATE.university] !== undefined;
      });
    }

    // Cuisine filter
    if (STATE.cuisines.length > 0) {
      result = result.filter(function (r) {
        return STATE.cuisines.includes(r.cuisine);
      });
    }

    // Price filter
    if (STATE.priceLevel.length > 0) {
      result = result.filter(function (r) {
        return STATE.priceLevel.includes(r.priceLevel);
      });
    }

    // Spicy filter
    if (STATE.spicyLevel >= 0) {
      result = result.filter(function (r) {
        return r.spicyLevel === STATE.spicyLevel;
      });
    }

    // Meal time filter
    if (STATE.mealTime) {
      result = result.filter(function (r) {
        return r.mealTags && r.mealTags.includes(STATE.mealTime);
      });
    }

    // Scene filter (from quick bar chips or sidebar)
    if (STATE.suitableFor) {
      result = result.filter(function (r) {
        return r.suitableFor && r.suitableFor.includes(STATE.suitableFor);
      });
    }

    // Student friendly
    if (STATE.studentFriendly) {
      result = result.filter(function (r) { return r.studentFriendly === true; });
    }

    // Text search
    if (STATE.searchText) {
      const q = STATE.searchText.toLowerCase();
      result = result.filter(function (r) {
        return r.name.toLowerCase().includes(q) ||
               r.cuisine.toLowerCase().includes(q) ||
               (r.tags && r.tags.some(function (t) { return t.toLowerCase().includes(q); })) ||
               (r.popularDishes && r.popularDishes.some(function (d) { return d.name.toLowerCase().includes(q); }));
      });
    }

    // Sort
    result.sort(function (a, b) {
      if (STATE.sortBy === 'rating') return b.rating - a.rating;
      if (STATE.sortBy === 'price-asc') return a.priceLevel - b.priceLevel;
      if (STATE.sortBy === 'price-desc') return b.priceLevel - a.priceLevel;
      if (STATE.sortBy === 'distance') {
        const uni = STATE.university !== 'all' ? STATE.university : 'sysu';
        const da = (a.distance && a.distance[uni]) || 9999;
        const db = (b.distance && b.distance[uni]) || 9999;
        return da - db;
      }
      return 0;
    });

    APP.filteredIds = result.map(function (r) { return r.id; });

    // Update UI
    MapModule.filterMarkers(APP.filteredIds);
    UI.renderCards(result);
    _updateFilterTags();
  }

  function _updateFilterTags() {
    const container = document.getElementById('active-filter-tags');
    container.innerHTML = '';

    if (STATE.cuisines.length > 0) {
      STATE.cuisines.forEach(function (c) {
        container.innerHTML += `<span class="filter-tag-pill">${c}</span>`;
      });
    }
    if (STATE.priceLevel.length > 0) {
      STATE.priceLevel.forEach(function (p) {
        container.innerHTML += `<span class="filter-tag-pill">${PRICE_LABELS[p]}</span>`;
      });
    }
    if (STATE.mealTime) {
      container.innerHTML += `<span class="filter-tag-pill">${STATE.mealTime}</span>`;
    }
    if (STATE.suitableFor) {
      container.innerHTML += `<span class="filter-tag-pill">${STATE.suitableFor}</span>`;
    }
    if (STATE.searchText) {
      container.innerHTML += `<span class="filter-tag-pill">搜索: ${STATE.searchText}</span>`;
    }
  }

  function resetFilters() {
    STATE.cuisines = [];
    STATE.priceLevel = [];
    STATE.spicyLevel = -1;
    STATE.mealTime = '';
    STATE.suitableFor = '';
    STATE.studentFriendly = false;
    STATE.searchText = '';

    // Reset UI controls
    document.querySelectorAll('.cuisine-tag').forEach(function (l) { l.classList.remove('checked'); });
    document.querySelectorAll('.price-btn').forEach(function (b) { b.classList.remove('active'); });
    document.querySelectorAll('.spicy-btn').forEach(function (b) { b.classList.remove('active'); });
    document.querySelector('.spicy-btn[data-spicy="-1"]').classList.add('active');
    document.querySelectorAll('.mealtime-btn').forEach(function (b) { b.classList.remove('active'); });
    document.querySelector('.mealtime-btn[data-time=""]').classList.add('active');
    document.querySelectorAll('#scene-chips .chip').forEach(function (c) { c.classList.remove('active'); });
    document.getElementById('student-friendly-toggle').checked = false;
    document.getElementById('search-input').value = '';
    document.querySelector('.search-wrapper').classList.remove('has-value');
    document.getElementById('sort-select').value = 'rating';

    applyFilters();
  }

  // Set scene from scene chip (called externally)
  function setScene(scene) {
    STATE.suitableFor = scene;
    applyFilters();
  }

  function getState() { return STATE; }

  return { init, applyFilters, resetFilters, setScene, getState };
})();

// renderStars is defined in config.js (loaded first)
