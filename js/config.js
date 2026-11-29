/**
 * js/config.js — Cấu hình hằng số API, vị trí mặc định Hà Nội & lưu trữ localStorage
 */

export const CONFIG = {
  DEFAULT_OWM_API_KEY: '73607ccbdeac82dd53935b35b5aa3c7b',
  DEFAULT_LOCATION: {
    id: '21.03_105.85',
    nameVi: 'Hà Nội',
    nameEn: 'Hanoi',
    admin1: 'Hà Nội',
    country: 'VN',
    lat: 21.0285,
    lon: 105.8542
  },
  ENDPOINTS: {
    WEATHER: 'https://api.open-meteo.com/v1/forecast',
    OPEN_METEO_AQI: 'https://air-quality-api.open-meteo.com/v1/air-quality',
    OWM_AQI: 'https://api.openweathermap.org/data/2.5/air_pollution',
    GEOCODING: 'https://geocoding-api.open-meteo.com/v1/search',
    NOMINATIM: 'https://nominatim.openstreetmap.org/search',
    REVERSE_GEOCODE: 'https://api.bigdatacloud.net/data/reverse-geocode-client'
  },
  STORAGE_KEYS: {
    FAVORITES: 'weather_favorites_v1',
    UNIT: 'weather_unit_v1',
    AQI_PROVIDER: 'weather_aqi_provider_v1',
    OWM_KEY: 'weather_owm_key_v1'
  },
  GEOLOCATION_TIMEOUT_MS: 8000,
  SEARCH_DEBOUNCE_MS: 300
};

function readStorage(key, fallback = null) {
  try {
    const val = window.localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage (chế độ riêng tư nghiêm ngặt)
  }
}

function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Bỏ qua
  }
}

/**
 * Tạo ID duy nhất cho địa điểm theo tọa độ làm tròn 2 chữ số thập phân
 */
export function makeLocationId(lat, lon) {
  return `${Number(lat).toFixed(2)}_${Number(lon).toFixed(2)}`;
}

export function getSavedUnit() {
  const unit = readStorage(CONFIG.STORAGE_KEYS.UNIT, 'c');
  return unit === 'f' ? 'f' : 'c';
}

export function saveUnit(unit) {
  writeStorage(CONFIG.STORAGE_KEYS.UNIT, unit === 'f' ? 'f' : 'c');
}

export function getOwmApiKey() {
  const stored = readStorage(CONFIG.STORAGE_KEYS.OWM_KEY, '');
  if (stored && stored.trim()) {
    return stored.trim();
  }
  return CONFIG.DEFAULT_OWM_API_KEY || '';
}

export function setOwmApiKey(key) {
  const trimmed = typeof key === 'string' ? key.trim() : '';
  if (!trimmed) {
    removeStorage(CONFIG.STORAGE_KEYS.OWM_KEY);
    return;
  }
  writeStorage(CONFIG.STORAGE_KEYS.OWM_KEY, trimmed);
}

export function getAqiProvider() {
  const saved = readStorage(CONFIG.STORAGE_KEYS.AQI_PROVIDER, '');
  if (saved === 'open-meteo' || saved === 'openweathermap') {
    return saved;
  }
  return getOwmApiKey() ? 'openweathermap' : 'open-meteo';
}

export function setAqiProvider(provider) {
  const normalized = provider === 'open-meteo' ? 'open-meteo' : 'openweathermap';
  writeStorage(CONFIG.STORAGE_KEYS.AQI_PROVIDER, normalized);
}

export function getFavorites() {
  const raw = readStorage(CONFIG.STORAGE_KEYS.FAVORITES, '[]');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveFavorites(list) {
  writeStorage(CONFIG.STORAGE_KEYS.FAVORITES, JSON.stringify(list));
}

export function isFavoriteLocation(lat, lon) {
  const targetId = makeLocationId(lat, lon);
  return getFavorites().some((item) => item.id === targetId);
}

export function toggleFavoriteLocation(location) {
  const list = getFavorites();
  const id = makeLocationId(location.lat, location.lon);
  const existingIndex = list.findIndex((item) => item.id === id);

  if (existingIndex >= 0) {
    list.splice(existingIndex, 1);
    saveFavorites(list);
    return { favorited: false, favorites: list };
  }

  const entry = {
    id,
    name: location.name,
    country: location.country || '',
    lat: Number(location.lat),
    lon: Number(location.lon)
  };
  const updated = [entry, ...list];
  saveFavorites(updated);
  return { favorited: true, favorites: updated };
}

export function removeFavoriteById(id) {
  const updated = getFavorites().filter((item) => item.id !== id);
  saveFavorites(updated);
  return updated;
}
