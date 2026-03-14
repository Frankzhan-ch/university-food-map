// ===== 全局命名空间 =====
window.APP = {
  restaurants: [],
  filteredIds: [],
  markers: {},
  activeUniversity: 'all',
  userData: { reviews: {}, favorites: [], wantToGo: [] }
};

// ===== 地图配置 =====
const CONFIG = {
  mapCenter: [23.044, 113.393],
  mapZoom: 14,
  localStorageKey: 'ugtown_data_v1'
};

// ===== 高校信息 =====
const UNIVERSITIES = {
  all:  { name: '全部',          coords: [23.044, 113.398],  color: '#E85D04', zoom: 14 },
  sysu: { name: '中山大学南校区', coords: [23.0502, 113.3962], color: '#A82629', zoom: 15 },
  scut: { name: '华南理工大学',   coords: [23.0505, 113.4068], color: '#0052A5', zoom: 15 },
  gzu:  { name: '广州大学',       coords: [23.0355, 113.4005], color: '#E87722', zoom: 15 },
  scnu: { name: '华南师范大学',   coords: [23.0388, 113.3842], color: '#006F51', zoom: 15 },
  jnu:  { name: '暨南大学',       coords: [23.0442, 113.4188], color: '#8B1A4A', zoom: 15 }
};

// ===== 菜系颜色 =====
const CUISINE_COLORS = {
  '中餐':   '#E85D04',
  '快餐':   '#F59E0B',
  '甜品奶茶': '#EC4899',
  '火锅':   '#DC2626',
  '烧烤':   '#92400E',
  '日韩':   '#7C3AED',
  '西餐':   '#0284C7'
};

// ===== 菜系 Emoji =====
const CUISINE_EMOJI = {
  '中餐':   '🍜',
  '快餐':   '🍔',
  '甜品奶茶': '🧋',
  '火锅':   '🍲',
  '烧烤':   '🥩',
  '日韩':   '🍣',
  '西餐':   '🍝'
};

// ===== 价格标签 =====
const PRICE_LABELS = { 1: '¥', 2: '¥¥', 3: '¥¥¥' };

// ===== 辣度标签 =====
const SPICY_LABELS = { 0: '不辣', 1: '微辣', 2: '中辣', 3: '重辣' };
const SPICY_EMOJI  = { 0: '', 1: '🌶️', 2: '🌶️🌶️', 3: '🌶️🌶️🌶️' };

// ===== 共用辅助函数（需在所有模块之前定义）=====
function renderStars(rating) {
  let s = '';
  for (let i = 1; i <= 5; i++) {
    if (rating >= i) s += '★';
    else if (rating >= i - 0.5) s += '½';
    else s += '☆';
  }
  return s;
}
