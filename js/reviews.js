// ===== Reviews Module =====
const Reviews = (function () {
  const KEY = CONFIG.localStorageKey;

  function init() {
    _loadData();
  }

  function _loadData() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        APP.userData = {
          reviews: parsed.reviews || {},
          favorites: parsed.favorites || [],
          wantToGo: parsed.wantToGo || []
        };
      } else {
        APP.userData = { reviews: {}, favorites: [], wantToGo: [] };
      }
    } catch (e) {
      APP.userData = { reviews: {}, favorites: [], wantToGo: [] };
    }
  }

  function _saveData() {
    localStorage.setItem(KEY, JSON.stringify(APP.userData));
  }

  // Get reviews for a restaurant
  function getReviews(restaurantId) {
    return (APP.userData.reviews && APP.userData.reviews[restaurantId]) || [];
  }

  // Add a review
  function addReview(restaurantId, review) {
    if (!APP.userData.reviews[restaurantId]) {
      APP.userData.reviews[restaurantId] = [];
    }
    APP.userData.reviews[restaurantId].push({
      author: review.author || '匿名同学',
      rating: Math.min(5, Math.max(1, parseInt(review.rating) || 3)),
      text: (review.text || '').slice(0, 200),
      date: review.date || new Date().toLocaleDateString('zh-CN')
    });
    _saveData();
  }

  // Toggle favorite
  function toggleFavorite(id) {
    if (!APP.userData.favorites) APP.userData.favorites = [];
    const idx = APP.userData.favorites.indexOf(id);
    if (idx >= 0) {
      APP.userData.favorites.splice(idx, 1);
    } else {
      APP.userData.favorites.push(id);
    }
    _saveData();
  }

  // Toggle want-to-go
  function toggleWantToGo(id) {
    if (!APP.userData.wantToGo) APP.userData.wantToGo = [];
    const idx = APP.userData.wantToGo.indexOf(id);
    if (idx >= 0) {
      APP.userData.wantToGo.splice(idx, 1);
    } else {
      APP.userData.wantToGo.push(id);
    }
    _saveData();
  }

  function isFavorite(id) {
    return APP.userData.favorites && APP.userData.favorites.includes(id);
  }

  function isWantToGo(id) {
    return APP.userData.wantToGo && APP.userData.wantToGo.includes(id);
  }

  return { init, getReviews, addReview, toggleFavorite, toggleWantToGo, isFavorite, isWantToGo };
})();
