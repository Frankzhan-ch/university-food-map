// ===== Local Recommendation Engine =====
const Recommend = (function () {

  // ===== Module State =====
  var _excludedPickIds = []; // IDs excluded in "换一家" cycling
  var _lastQuery = '';

  // ===== Intent Rules =====
  const RULES = [
    { keywords: ['辣', '麻辣', '重辣', '川', '火辣', '辣味'],
      weights: { spicyLevel: [1, 2, 3], cuisine: ['火锅', '烧烤'] } },
    { keywords: ['便宜', '穷', '预算少', '30以内', '20以内', '15块', '平价', '实惠', '省钱', '便宜点'],
      weights: { priceLevel: [1] } },
    { keywords: ['贵一点', '高档', '请客', '有面子', '宴请', '送礼', '奢侈'],
      weights: { priceLevel: [3], suitableFor: ['适合请客'] } },
    { keywords: ['甜品', '奶茶', '下午茶', '甜', '饮品', '珍珠', '芝士', '咖啡'],
      weights: { cuisine: ['甜品奶茶'] } },
    { keywords: ['一个人', '独食', '自己', '一人', '单独', '孤单', '独自'],
      weights: { suitableFor: ['一个人快吃'] } },
    { keywords: ['约会', '浪漫', '女朋友', '男朋友', '情侣', '暗示', '表白'],
      weights: { suitableFor: ['情侣约会'], priceLevel: [2, 3] } },
    { keywords: ['夜宵', '深夜', '宵夜', '午夜', '凌晨', '好晚', '没睡'],
      weights: { mealTags: ['夜宵'] } },
    { keywords: ['聚餐', '宿舍', '一起', '大家', '朋友', '哥们', '闺蜜', '同学', '群体'],
      weights: { suitableFor: ['宿舍聚餐', '朋友聚会'] } },
    { keywords: ['自习', '图书馆', '复习', '学习', '咖啡', '续命', '提神', '熬夜'],
      weights: { suitableFor: ['自习补能量'] } },
    { keywords: ['快', '快点', '赶时间', '上课', '快速', '懒得等', '出餐快'],
      weights: { serviceTags: ['出餐快'] } },
    { keywords: ['火锅', '涮锅', '涮'],
      weights: { cuisine: ['火锅'] } },
    { keywords: ['烤肉', '烧烤', '撸串', '炭烤', '烤'],
      weights: { cuisine: ['烧烤'] } },
    { keywords: ['日料', '寿司', '拉面', '韩国', '韩式', '日本', '日韩'],
      weights: { cuisine: ['日韩'] } },
    { keywords: ['西餐', '披萨', '意面', '汉堡'],
      weights: { cuisine: ['西餐'] } },
    { keywords: ['中餐', '家常菜', '粤菜', '粥', '面条', '米饭', '家常'],
      weights: { cuisine: ['中餐'] } },
    { keywords: ['快餐', '汉堡', '炸鸡', '麦当劳', '肯德基', '肯基'],
      weights: { cuisine: ['快餐'] } },
    { keywords: ['不辣', '清淡', '不要辣', '忌辣'],
      weights: { spicyLevel: [0] } },
    { keywords: ['离中大', '中山大学', '中大附近'],
      weights: { university: 'sysu' } },
    { keywords: ['离华工', '华南理工', '华工附近'],
      weights: { university: 'scut' } },
    { keywords: ['离广大', '广州大学', '广大附近'],
      weights: { university: 'gzu' } },
    { keywords: ['离华师', '华南师范', '华师附近'],
      weights: { university: 'scnu' } },
    { keywords: ['离暨大', '暨南大学', '暨大附近'],
      weights: { university: 'jnu' } }
  ];

  // ===== Exclusion Parsing =====
  // Maps keyword → cuisine type for "不要xxx" parsing
  const EXCLUSION_CUISINE_MAP = {
    '面': '中餐', '面条': '中餐', '粥': '中餐', '粤菜': '中餐', '中餐': '中餐', '家常': '中餐',
    '快餐': '快餐', '汉堡': '快餐', '炸鸡': '快餐',
    '日料': '日韩', '日韩': '日韩', '寿司': '日韩', '拉面': '日韩', '韩餐': '日韩',
    '西餐': '西餐', '披萨': '西餐', '意面': '西餐',
    '火锅': '火锅', '涮锅': '火锅',
    '烧烤': '烧烤', '串': '烧烤', '烤肉': '烧烤',
    '甜品': '甜品奶茶', '奶茶': '甜品奶茶', '甜': '甜品奶茶',
    '辣': '_spicy' // special: exclude spicy restaurants
  };

  // Regex patterns to capture what comes after exclusion triggers
  const EXCLUSION_TRIGGERS = /(?:不(?:要|想吃|吃|喜欢)|除了|排除)([^\s，,。！!?？]{1,5})/g;

  function _parseExclusions(query) {
    var excludedCuisines = new Set();
    var excludeSpicy = false;

    EXCLUSION_TRIGGERS.lastIndex = 0;
    var m;
    while ((m = EXCLUSION_TRIGGERS.exec(query)) !== null) {
      var term = m[1];
      Object.keys(EXCLUSION_CUISINE_MAP).forEach(function (kw) {
        if (term.indexOf(kw) !== -1 || kw.indexOf(term) !== -1) {
          var val = EXCLUSION_CUISINE_MAP[kw];
          if (val === '_spicy') {
            excludeSpicy = true;
          } else {
            excludedCuisines.add(val);
          }
        }
      });
    }
    return { cuisines: excludedCuisines, spicy: excludeSpicy };
  }

  function init() {
    var fab = document.getElementById('recommend-fab');
    var panel = document.getElementById('recommend-panel');
    var closeBtn = document.getElementById('recommend-close');
    var sendBtn = document.getElementById('recommend-send');
    var input = document.getElementById('recommend-input');
    var pickOneBtn = document.getElementById('pick-one-btn');

    fab.addEventListener('click', function () {
      panel.classList.toggle('hidden');
    });

    closeBtn.addEventListener('click', function () {
      panel.classList.add('hidden');
    });

    // "帮我选一家！" button
    pickOneBtn.addEventListener('click', function () {
      _lastQuery = _getQuery();
      _excludedPickIds = [];
      _doPickOne();
    });

    // Chips
    document.querySelectorAll('.rec-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        chip.classList.toggle('active');
        _excludedPickIds = []; // reset cycling on new selection
        _doRecommend();
      });
    });

    // Send button (Top 3 mode)
    sendBtn.addEventListener('click', function () {
      _excludedPickIds = [];
      _doRecommend();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        _excludedPickIds = [];
        _doRecommend();
      }
    });
  }

  function _getQuery() {
    var chips = Array.from(document.querySelectorAll('.rec-chip.active'))
      .map(function (c) { return c.dataset.kw; });
    var inputText = document.getElementById('recommend-input').value.trim();
    return chips.join(' ') + ' ' + inputText;
  }

  function _doRecommend() {
    var query = _getQuery();
    if (!query.trim()) {
      _showResult([]);
      return;
    }
    var excl = _parseExclusions(query.toLowerCase());
    var results = _matchRestaurants(query.toLowerCase(), excl, []);
    _showResult(results.slice(0, 3), excl);
  }

  function _doPickOne() {
    var query = _lastQuery || _getQuery();
    var excl = _parseExclusions(query.toLowerCase());
    var results = _matchRestaurants(query.toLowerCase(), excl, _excludedPickIds);

    // If exhausted all candidates, reset cycling
    if (results.length === 0) {
      _excludedPickIds = [];
      results = _matchRestaurants(query.toLowerCase(), excl, []);
    }

    if (results.length === 0) {
      document.getElementById('recommend-results').innerHTML =
        '<div class="rec-empty">没找到合适的餐厅，换个条件试试 😅</div>';
      return;
    }

    var picked = results[0];
    _excludedPickIds.push(picked.id);
    _showPickResult(picked, excl);
  }

  function _matchRestaurants(query, excl, excludedIds) {
    excl = excl || { cuisines: new Set(), spicy: false };
    excludedIds = excludedIds || [];

    // Filter out excluded restaurants
    var candidates = APP.restaurants.filter(function (r) {
      if (excludedIds.indexOf(r.id) !== -1) return false;
      if (excl.cuisines.has(r.cuisine)) return false;
      if (excl.spicy && r.spicyLevel > 0) return false;
      return true;
    });

    var scores = {};
    candidates.forEach(function (r) { scores[r.id] = 0; });

    var preferredUni = null;

    RULES.forEach(function (rule) {
      var matched = rule.keywords.some(function (kw) { return query.indexOf(kw) !== -1; });
      if (!matched) return;

      if (rule.weights.university) {
        preferredUni = rule.weights.university;
      }

      candidates.forEach(function (r) {
        var score = 0;
        if (rule.weights.cuisine && rule.weights.cuisine.indexOf(r.cuisine) !== -1) score += 3;
        if (rule.weights.priceLevel && rule.weights.priceLevel.indexOf(r.priceLevel) !== -1) score += 2;
        if (rule.weights.spicyLevel && rule.weights.spicyLevel.indexOf(r.spicyLevel) !== -1) score += 2;
        if (rule.weights.mealTags && r.mealTags && rule.weights.mealTags.some(function (t) { return r.mealTags.indexOf(t) !== -1; })) score += 2;
        if (rule.weights.suitableFor && r.suitableFor && rule.weights.suitableFor.some(function (s) { return r.suitableFor.indexOf(s) !== -1; })) score += 2;
        if (rule.weights.serviceTags && r.serviceTags && rule.weights.serviceTags.some(function (t) { return r.serviceTags.indexOf(t) !== -1; })) score += 1;
        scores[r.id] += score;
      });
    });

    // Rating bonus
    candidates.forEach(function (r) {
      scores[r.id] += r.rating * 0.3;
    });

    // Distance bonus for preferred university
    if (preferredUni) {
      candidates.forEach(function (r) {
        if (r.distance && r.distance[preferredUni]) {
          scores[r.id] += Math.max(0, (2000 - r.distance[preferredUni]) / 1000);
        }
      });
    }

    return candidates.slice().sort(function (a, b) {
      return scores[b.id] - scores[a.id];
    });
  }

  function _buildExcludeHint(excl) {
    if (!excl) return '';
    var parts = [];
    excl.cuisines.forEach(function (c) { parts.push(c); });
    if (excl.spicy) parts.push('辣味餐厅');
    if (parts.length === 0) return '';
    return '<div class="rec-exclude-hint">已排除：' + parts.join(' / ') + '</div>';
  }

  function _showPickResult(r, excl) {
    var container = document.getElementById('recommend-results');
    var uni = APP.activeUniversity !== 'all' ? APP.activeUniversity : null;
    var distText = (uni && r.distance && r.distance[uni])
      ? '📍 距 ' + _formatDist(r.distance[uni]) : '';

    // Build 4-item reason list per PRD template
    var reasons = [];
    reasons.push('💰 人均 ' + r.priceRange + ' 元');
    if (distText) reasons.push(distText);
    if (r.suitableFor && r.suitableFor.length > 0) reasons.push('🎯 适合' + r.suitableFor.slice(0, 2).join('、'));
    if (r.mealTags && r.mealTags.length > 0) reasons.push('🕐 ' + r.mealTags.slice(0, 2).join(' / ') + ' 可用');

    container.innerHTML =
      _buildExcludeHint(excl) +
      '<div class="rec-title">就这家！</div>' +
      '<div class="rec-single-card" data-id="' + r.id + '">' +
        '<div class="rec-single-top">' +
          '<span class="rec-single-emoji">' + r.emoji + '</span>' +
          '<div class="rec-info">' +
            '<div class="rec-name">' + r.name + '</div>' +
            '<div class="rec-meta">★' + r.rating + ' · ' + PRICE_LABELS[r.priceLevel] + ' · ' + r.cuisine + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rec-reason-list">' +
          reasons.map(function (s) { return '<div class="rec-reason-item">' + s + '</div>'; }).join('') +
        '</div>' +
        '<div class="rec-single-actions">' +
          '<button class="rec-view-btn rec-view-single" data-id="' + r.id + '">查看详情 →</button>' +
          '<button class="rec-swap-btn" id="rec-swap-btn">🔀 换一家</button>' +
        '</div>' +
      '</div>';

    container.querySelector('.rec-view-single').addEventListener('click', function () {
      document.getElementById('recommend-panel').classList.add('hidden');
      UI.openModal(r.id);
    });

    document.getElementById('rec-swap-btn').addEventListener('click', function () {
      _lastQuery = _lastQuery || _getQuery();
      _doPickOne();
    });
  }

  function _showResult(restaurants, excl) {
    var container = document.getElementById('recommend-results');

    if (restaurants.length === 0) {
      container.innerHTML = '<div class="rec-empty">请告诉我你想吃什么，或点击「帮我选一家！」😄</div>';
      return;
    }

    var uni = APP.activeUniversity !== 'all' ? APP.activeUniversity : null;

    container.innerHTML =
      _buildExcludeHint(excl) +
      '<div class="rec-title">为你推荐 ' + restaurants.length + ' 家餐厅：</div>' +
      restaurants.map(function (r, idx) {
        var distText = (uni && r.distance && r.distance[uni])
          ? _formatDist(r.distance[uni]) + ' · ' : '';
        return '<div class="rec-card" data-id="' + r.id + '">' +
          '<div class="rec-card-top">' +
            '<span class="rec-num">' + (idx + 1) + '</span>' +
            '<span class="rec-emoji">' + r.emoji + '</span>' +
            '<div class="rec-info">' +
              '<div class="rec-name">' + r.name + '</div>' +
              '<div class="rec-meta">★' + r.rating + ' · ' + PRICE_LABELS[r.priceLevel] + ' ' + r.priceRange + '元 · ' + distText + r.cuisine + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="rec-reason">' + r.signatureReason + '</div>' +
          '<div class="rec-scene-tags">' +
            (r.suitableFor || []).slice(0, 2).map(function (s) {
              return '<span class="rec-scene-tag">' + s + '</span>';
            }).join('') +
          '</div>' +
          '<button class="rec-view-btn" data-id="' + r.id + '">查看详情 →</button>' +
        '</div>';
      }).join('');

    container.querySelectorAll('.rec-view-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.getElementById('recommend-panel').classList.add('hidden');
        UI.openModal(btn.dataset.id);
      });
    });
  }

  function _formatDist(meters) {
    if (meters < 1000) return meters + 'm';
    return (meters / 1000).toFixed(1) + 'km';
  }

  return { init };
})();
