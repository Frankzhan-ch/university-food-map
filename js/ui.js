// ===== UI Module =====
const UI = (function () {

  let _currentRestaurantId = null;
  let _reviewRating = 0;

  function init() {
    _initHotLists();
    _bindModalClose();
    _bindModalTabs();
    _bindReviewForm();
    _bindFavButtons();
    renderCards(APP.restaurants);
  }

  // ===== Hot Lists =====
  function _initHotLists() {
    document.querySelectorAll('.hot-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.hot-tab').forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        _renderHotList(tab.dataset.list);
      });
    });
    _renderHotList('top-rated');
  }

  function _renderHotList(type) {
    let items = [];
    if (type === 'top-rated') {
      items = APP.restaurants
        .slice()
        .sort(function (a, b) { return b.rating - a.rating; })
        .slice(0, 4);
    } else if (type === 'late-night') {
      items = APP.restaurants
        .filter(function (r) { return r.mealTags && r.mealTags.includes('夜宵'); })
        .sort(function (a, b) { return b.rating - a.rating; })
        .slice(0, 4);
    } else if (type === 'budget') {
      items = APP.restaurants
        .filter(function (r) { return r.priceLevel === 1; })
        .sort(function (a, b) { return b.rating - a.rating; })
        .slice(0, 4);
    }

    const container = document.getElementById('hot-list-content');
    container.innerHTML = '';
    items.forEach(function (r) {
      const shortName = r.name.replace('（大学城店）', '').replace('（烤鱼）', '');
      const card = document.createElement('div');
      card.className = 'hot-card';
      card.innerHTML = `
        <span class="hot-card-emoji">${r.emoji}</span>
        <div class="hot-card-info">
          <div class="hot-card-name">${shortName}</div>
          <div class="hot-card-rating">★${r.rating} ${PRICE_LABELS[r.priceLevel]}</div>
        </div>
      `;
      card.addEventListener('click', function () { openModal(r.id); });
      container.appendChild(card);
    });
  }

  // ===== Cards Rendering =====
  function renderCards(restaurants) {
    const container = document.getElementById('restaurant-cards');
    const countEl = document.getElementById('results-count');
    const uni = APP.activeUniversity;

    countEl.textContent = `共 ${restaurants.length} 家餐厅`;

    if (restaurants.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-emoji">🍽️</div>
          <div class="empty-state-title">这组条件下没有找到餐厅</div>
          <div class="empty-state-desc">换个口味试试？<span class="empty-state-link" id="clear-link">清除筛选</span></div>
        </div>`;
      document.getElementById('clear-link').addEventListener('click', Filters.resetFilters);
      return;
    }

    container.innerHTML = '';
    restaurants.forEach(function (r) {
      const card = _buildCard(r, uni);
      container.appendChild(card);
    });
  }

  function _buildCard(r, uni) {
    const card = document.createElement('div');
    card.className = 'rest-card';
    card.dataset.id = r.id;

    const distText = (uni !== 'all' && r.distance && r.distance[uni])
      ? `📍${_formatDist(r.distance[uni])}`
      : '';

    // Aggregate rating
    const aggRating = _getAggRating(r);
    const stars = renderStars(aggRating);

    // 精简 badge：菜系 + 最多1个场景 + 学生友好
    const sceneTag = (r.suitableFor && r.suitableFor[0])
      ? `<span class="badge badge-scene">${r.suitableFor[0]}</span>` : '';
    const stuBadge = r.studentFriendly
      ? '<span class="badge badge-student">🎓</span>' : '';

    // 招牌菜（前2个）
    const dishText = r.popularDishes
      ? r.popularDishes.slice(0, 2).map(function (d) { return d.name; }).join(' · ')
      : '';

    // 收藏/想去标记
    const isFav = APP.userData.favorites && APP.userData.favorites.includes(r.id);
    const isWant = APP.userData.wantToGo && APP.userData.wantToGo.includes(r.id);
    const bookmark = isFav ? '<span class="card-bookmark">🔖</span>' : (isWant ? '<span class="card-bookmark">✅</span>' : '');

    card.innerHTML = `
      ${bookmark}
      <div class="card-top">
        <div class="card-emoji">${r.emoji}</div>
        <div class="card-info">
          <div class="card-name">${r.name.replace('（大学城店）', '').replace('（烤鱼）', '')}</div>
          <div class="card-meta">
            <span class="card-rating">★${aggRating.toFixed(1)}</span>
            <span class="card-price">${PRICE_LABELS[r.priceLevel]} ${r.priceRange}元</span>
            ${distText ? `<span class="card-distance">${distText}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="card-badges">
        <span class="badge badge-cuisine">${r.cuisine}</span>
        ${sceneTag}
        ${stuBadge}
      </div>
      ${dishText ? `<div class="card-dishes">🍽 ${dishText}</div>` : ''}
      <div class="card-reason">${r.signatureReason}</div>
    `;

    card.addEventListener('click', function () { openModal(r.id); });
    card.addEventListener('mouseenter', function () { MapModule.highlightMarker(r.id); });
    card.addEventListener('mouseleave', function () { MapModule.highlightMarker(null); });

    return card;
  }

  function _formatDist(meters) {
    if (meters < 1000) return meters + 'm';
    return (meters / 1000).toFixed(1) + 'km';
  }

  function _getAggRating(r) {
    const reviews = Reviews.getReviews(r.id);
    if (!reviews || reviews.length === 0) return r.rating;
    const avg = reviews.reduce(function (sum, rv) { return sum + rv.rating; }, 0) / reviews.length;
    const weight = reviews.length >= 5 ? 0.6 : 0.3;
    return Math.round((r.rating * (1 - weight) + avg * weight) * 10) / 10;
  }

  // ===== Modal =====
  function openModal(id) {
    const r = APP.restaurants.find(function (x) { return x.id === id; });
    if (!r) return;

    _currentRestaurantId = id;
    const modal = document.getElementById('restaurant-modal');

    // Header
    document.getElementById('modal-emoji').textContent = r.emoji;
    document.getElementById('modal-name').textContent = r.name;

    // Tags
    const tagsEl = document.getElementById('modal-tags');
    const allTags = [r.cuisine, ...(r.tags || [])].slice(0, 5);
    tagsEl.innerHTML = allTags.map(function (t) {
      return `<span class="modal-tag">${t}</span>`;
    }).join('');

    // Overview tab
    const aggRating = _getAggRating(r);
    document.getElementById('ov-rating').innerHTML = `<span class="star-display">${renderStars(aggRating)}</span> <strong>${aggRating.toFixed(1)}</strong>`;
    document.getElementById('ov-price').innerHTML = `<span class="price-display">${PRICE_LABELS[r.priceLevel]}</span> 人均 ${r.priceRange}元`;
    document.getElementById('ov-spicy').innerHTML = r.spicyLevel > 0
      ? `${SPICY_EMOJI[r.spicyLevel]} ${SPICY_LABELS[r.spicyLevel]}`
      : '';
    document.getElementById('ov-address').textContent = r.address;
    document.getElementById('ov-hours').textContent = r.openingHours;

    // Suitable for
    const suitEl = document.getElementById('ov-suitable');
    suitEl.innerHTML = '适合：' + (r.suitableFor || []).map(function (s) {
      return `<span class="suitable-chip">${s}</span>`;
    }).join('');

    document.getElementById('ov-desc').textContent = r.description;

    // Service tags
    const svcEl = document.getElementById('ov-service-tags');
    svcEl.innerHTML = (r.serviceTags || []).map(function (s) {
      return `<span class="svc-tag">${s}</span>`;
    }).join('');

    document.getElementById('ov-reason').textContent = r.signatureReason;

    // Menu tab
    const menuEl = document.getElementById('menu-items');
    menuEl.innerHTML = (r.popularDishes || []).map(function (d) {
      return `<div class="menu-item">
        <span class="menu-item-name">${d.name}</span>
        <span class="menu-item-price">¥${d.price}</span>
      </div>`;
    }).join('');

    // Reviews tab
    _renderReviewsTab(r);

    // Distance tab
    const distEl = document.getElementById('distance-list');
    distEl.innerHTML = Object.entries(UNIVERSITIES).filter(function ([k]) { return k !== 'all'; })
      .map(function ([key, uni]) {
        const dist = r.distance && r.distance[key];
        const distText = dist ? _formatDist(dist) : '—';
        return `<div class="dist-row">
          <span class="dist-school" style="color:${uni.color}">${uni.name}</span>
          <span class="dist-val">${distText}</span>
        </div>`;
      }).join('');

    // Fav/Want buttons
    _updateFavBtns(id);

    // Reset to overview tab
    _switchModalTab('overview');

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function _renderReviewsTab(r) {
    const reviews = Reviews.getReviews(r.id);
    const badge = document.getElementById('reviews-count-badge');
    badge.textContent = reviews.length > 0 ? reviews.length : '';

    const list = document.getElementById('reviews-list');
    if (reviews.length === 0) {
      list.innerHTML = `<div class="no-reviews">还没有评价，来做第一个！</div>`;
    } else {
      list.innerHTML = reviews.map(function (rv) {
        return `<div class="review-item">
          <div class="review-header">
            <span class="review-author">${rv.author || '匿名同学'}</span>
            <span class="review-rating">${'★'.repeat(rv.rating)}${'☆'.repeat(5 - rv.rating)}</span>
            <span class="review-date">${rv.date}</span>
          </div>
          <div class="review-text">${rv.text}</div>
        </div>`;
      }).reverse().join('');
    }
  }

  function _updateFavBtns(id) {
    const favBtn = document.getElementById('fav-btn');
    const wantBtn = document.getElementById('want-btn');
    const isFav = APP.userData.favorites && APP.userData.favorites.includes(id);
    const isWant = APP.userData.wantToGo && APP.userData.wantToGo.includes(id);
    favBtn.classList.toggle('active', isFav);
    wantBtn.classList.toggle('active', isWant);
    favBtn.textContent = isFav ? '🔖 已收藏' : '🔖 收藏';
    wantBtn.textContent = isWant ? '✅ 已添加' : '✅ 想去';
  }

  function _bindFavButtons() {
    document.getElementById('fav-btn').addEventListener('click', function () {
      if (!_currentRestaurantId) return;
      Reviews.toggleFavorite(_currentRestaurantId);
      _updateFavBtns(_currentRestaurantId);
      renderCards(APP.restaurants.filter(function (r) { return APP.filteredIds.includes(r.id); }));
    });

    document.getElementById('want-btn').addEventListener('click', function () {
      if (!_currentRestaurantId) return;
      Reviews.toggleWantToGo(_currentRestaurantId);
      _updateFavBtns(_currentRestaurantId);
    });

    document.getElementById('locate-on-map-btn').addEventListener('click', function () {
      if (!_currentRestaurantId) return;
      closeModal();
      MapModule.panToRestaurant(_currentRestaurantId);
    });
  }

  function closeModal() {
    document.getElementById('restaurant-modal').classList.add('hidden');
    document.body.style.overflow = '';
    _currentRestaurantId = null;
  }

  function _bindModalClose() {
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
  }

  function _bindModalTabs() {
    document.querySelectorAll('.modal-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _switchModalTab(btn.dataset.tab);
      });
    });
  }

  function _switchModalTab(tab) {
    document.querySelectorAll('.modal-tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.querySelectorAll('.modal-tab-content').forEach(function (c) {
      c.classList.toggle('hidden', c.id !== 'tab-' + tab);
      c.classList.toggle('active', c.id === 'tab-' + tab);
    });
  }

  // ===== Review Form =====
  function _bindReviewForm() {
    // Star input
    const stars = document.querySelectorAll('.star-btn');
    stars.forEach(function (star) {
      star.addEventListener('click', function () {
        _reviewRating = parseInt(star.dataset.val);
        stars.forEach(function (s) {
          s.classList.toggle('selected', parseInt(s.dataset.val) <= _reviewRating);
        });
      });
      star.addEventListener('mouseenter', function () {
        const val = parseInt(star.dataset.val);
        stars.forEach(function (s) {
          s.classList.toggle('hover', parseInt(s.dataset.val) <= val);
        });
      });
    });

    document.getElementById('star-input').addEventListener('mouseleave', function () {
      stars.forEach(function (s) { s.classList.remove('hover'); });
    });

    // Char count
    document.getElementById('review-text').addEventListener('input', function () {
      const remaining = 200 - this.value.length;
      document.getElementById('char-remaining').textContent = remaining;
    });

    // Submit
    document.getElementById('review-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!_currentRestaurantId) return;
      if (_reviewRating === 0) {
        alert('请给个评分吧！');
        return;
      }
      const text = document.getElementById('review-text').value.trim();
      if (!text) {
        alert('请写点评价内容吧！');
        return;
      }
      const author = document.getElementById('review-author').value.trim() || '匿名同学';
      Reviews.addReview(_currentRestaurantId, {
        author, rating: _reviewRating, text,
        date: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-')
      });

      // Reset form
      document.getElementById('review-author').value = '';
      document.getElementById('review-text').value = '';
      document.getElementById('char-remaining').textContent = '200';
      _reviewRating = 0;
      stars.forEach(function (s) { s.classList.remove('selected', 'hover'); });

      // Re-render reviews
      const r = APP.restaurants.find(function (x) { return x.id === _currentRestaurantId; });
      if (r) _renderReviewsTab(r);
    });
  }

  return { init, renderCards, openModal, closeModal };
})();
