/**
 * js/main.js — Điểm khởi chạy ứng dụng, điều phối Geolocation, Tìm kiếm, Yêu thích, °C/°F & Theme
 */

import {
  CONFIG,
  makeLocationId,
  getSavedUnit,
  saveUnit,
  getFavorites,
  isFavoriteLocation,
  toggleFavoriteLocation,
  removeFavoriteById,
  setAqiProvider,
  setOwmApiKey
} from './config.js';
import { LANG, t } from './i18n.js';
import { ApiError, searchLocations, reverseGeocode, fetchWeatherAndAqi } from './apiService.js';
import {
  applyStaticTranslations,
  setLoadingState,
  showBanner,
  hideBanner,
  updateFavoriteHeart,
  renderFavoritesBar,
  hideDropdown,
  renderDropdownState,
  renderWeatherDashboard
} from './uiController.js';

const state = {
  location: {
    id: CONFIG.DEFAULT_LOCATION.id,
    name: LANG === 'vi' ? CONFIG.DEFAULT_LOCATION.nameVi : CONFIG.DEFAULT_LOCATION.nameEn,
    country: CONFIG.DEFAULT_LOCATION.country,
    lat: CONFIG.DEFAULT_LOCATION.lat,
    lon: CONFIG.DEFAULT_LOCATION.lon
  },
  weather: null,
  aqi: null,
  unit: getSavedUnit(),
  favorites: getFavorites(),
  searchResults: []
};

let activeWeatherRequestId = 0;
let searchDebounceTimer = null;
let searchAbortController = null;

function handleFetchError(err) {
  if (err instanceof ApiError) {
    if (err.code === 'OFFLINE') {
      showBanner('warning', t('offlineBanner'));
      return;
    }
    if (err.code === 'HTTP_400') {
      showBanner('error', t('errorHttp400'));
      return;
    }
    if (err.code === 'OWM_401' || err.code === 'OWM_429') {
      const msg = err.code === 'OWM_401' ? t('errorOwm401') : t('errorOwm429');
      showBanner('error', msg, t('switchToOpenMeteoBtn'), async () => {
        setAqiProvider('open-meteo');
        showBanner('info', t('switchedToOpenMeteoBanner'));
        await loadLocationWeather(state.location, { preserveBanner: true });
      });
      return;
    }
  }
  showBanner('error', t('errorNetwork'));
}

async function loadLocationWeather(location, options = {}) {
  const { preserveBanner = false } = options;
  const requestId = ++activeWeatherRequestId;
  const normalizedLocation = {
    id: makeLocationId(location.lat, location.lon),
    name: location.name,
    country: location.country || '',
    lat: Number(location.lat),
    lon: Number(location.lon)
  };

  state.location = normalizedLocation;
  setLoadingState(true);
  if (!preserveBanner) {
    hideBanner();
  }

  try {
    const { weather, aqi } = await fetchWeatherAndAqi(normalizedLocation.lat, normalizedLocation.lon);
    if (requestId !== activeWeatherRequestId) return;

    state.weather = weather;
    state.aqi = aqi;
    state.favorites = getFavorites();

    renderFavoritesBar(state.favorites, state.location.id);
    renderWeatherDashboard({
      ...state,
      isFavorited: isFavoriteLocation(state.location.lat, state.location.lon)
    });

    if (aqi?.warningError) {
      handleFetchError(aqi.warningError);
    }
  } catch (err) {
    if (requestId !== activeWeatherRequestId) return;
    handleFetchError(err);
  } finally {
    if (requestId === activeWeatherRequestId) {
      setLoadingState(false);
    }
  }
}

function requestGeolocation({ showDeniedBanner = true } = {}) {
  if (!navigator.geolocation) {
    if (showDeniedBanner) {
      showBanner('info', t('geoUnsupportedBanner'));
    }
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      const resolvedLocation = await reverseGeocode(latitude, longitude);
      await loadLocationWeather(resolvedLocation);
    },
    () => {
      if (showDeniedBanner) {
        showBanner('info', t('geoDeniedBanner'));
      }
    },
    {
      enableHighAccuracy: false,
      timeout: CONFIG.GEOLOCATION_TIMEOUT_MS,
      maximumAge: 300000
    }
  );
}

async function executeSearch(query, { autoSelectFirst = false } = {}) {
  const trimmed = String(query || '').trim();
  if (!trimmed) {
    hideDropdown();
    state.searchResults = [];
    return;
  }

  if (searchAbortController) {
    searchAbortController.abort();
  }
  searchAbortController = new AbortController();

  renderDropdownState('loading');

  try {
    const results = await searchLocations(trimmed, searchAbortController.signal);
    state.searchResults = results;

    if (results.length === 0) {
      renderDropdownState('empty');
      if (autoSelectFirst) {
        showBanner('warning', t('errorNotFound'));
      }
      return;
    }

    if (autoSelectFirst) {
      hideDropdown();
      await loadLocationWeather(results[0]);
      return;
    }

    renderDropdownState('results', results);
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    hideDropdown();
    handleFetchError(err);
  }
}

function bindEvents() {
  const searchInput = document.getElementById('search-input');
  const searchClearBtn = document.getElementById('search-clear-btn');
  const dropdownList = document.getElementById('search-dropdown-list');
  const locateBtn = document.getElementById('locate-btn');
  const bannerCloseBtn = document.getElementById('banner-close-btn');
  const favToggleBtn = document.getElementById('favorite-toggle-btn');
  const favListEl = document.getElementById('favorites-list');

  // 1. Tìm kiếm + Debounce + Enter + Clear
  searchInput?.addEventListener('input', () => {
    const val = searchInput.value;
    searchClearBtn?.classList.toggle('hidden', !val.trim());

    window.clearTimeout(searchDebounceTimer);
    if (!val.trim()) {
      hideDropdown();
      return;
    }
    searchDebounceTimer = window.setTimeout(() => {
      executeSearch(val, { autoSelectFirst: false });
    }, CONFIG.SEARCH_DEBOUNCE_MS);
  });

  searchInput?.addEventListener('focus', () => {
    if (searchInput.value.trim() && state.searchResults.length > 0) {
      renderDropdownState('results', state.searchResults);
    }
  });

  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      window.clearTimeout(searchDebounceTimer);
      executeSearch(searchInput.value, { autoSelectFirst: true });
    } else if (e.key === 'Escape') {
      hideDropdown();
    }
  });

  searchClearBtn?.addEventListener('click', () => {
    searchInput.value = '';
    searchClearBtn.classList.add('hidden');
    state.searchResults = [];
    hideDropdown();
    searchInput.focus();
  });

  dropdownList?.addEventListener('click', async (e) => {
    const itemBtn = e.target.closest('.dropdown-item');
    if (!itemBtn) return;
    const idx = Number(itemBtn.dataset.resultIndex);
    const chosen = state.searchResults[idx];
    if (!chosen) return;

    searchInput.value = chosen.country ? `${chosen.name}, ${chosen.country}` : chosen.name;
    searchClearBtn?.classList.remove('hidden');
    hideDropdown();
    await loadLocationWeather(chosen);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      hideDropdown();
    }
  });

  // 2. Nút Định vị
  locateBtn?.addEventListener('click', () => {
    requestGeolocation({ showDeniedBanner: true });
  });

  // 3. Đóng Banner
  bannerCloseBtn?.addEventListener('click', hideBanner);

  // 4. Chuyển đổi đơn vị °C / °F tức thì không gọi lại API
  document.querySelectorAll('.unit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextUnit = btn.dataset.unit === 'f' ? 'f' : 'c';
      if (nextUnit === state.unit) return;
      state.unit = nextUnit;
      saveUnit(nextUnit);

      if (state.weather) {
        renderWeatherDashboard({
          ...state,
          isFavorited: isFavoriteLocation(state.location.lat, state.location.lon)
        });
      }
    });
  });

  // 5. Lưu / Bỏ lưu Yêu thích (trên Hero Card & Favorites Bar)
  favToggleBtn?.addEventListener('click', () => {
    const result = toggleFavoriteLocation(state.location);
    state.favorites = result.favorites;
    updateFavoriteHeart(result.favorited);
    renderFavoritesBar(state.favorites, state.location.id);
  });

  favListEl?.addEventListener('click', async (e) => {
    const chip = e.target.closest('.fav-chip');
    if (!chip) return;
    const favId = chip.dataset.favId;

    if (e.target.closest('[data-action="remove"]')) {
      state.favorites = removeFavoriteById(favId);
      renderFavoritesBar(state.favorites, state.location.id);
      updateFavoriteHeart(isFavoriteLocation(state.location.lat, state.location.lon));
      return;
    }

    const targetFav = state.favorites.find((item) => item.id === favId);
    if (targetFav) {
      await loadLocationWeather(targetFav);
    }
  });

  // 7. Giám sát kết nối mạng Offline / Online
  window.addEventListener('offline', () => {
    showBanner('warning', t('offlineBanner'));
  });

  window.addEventListener('online', async () => {
    showBanner('info', t('onlineRestoredBanner'));
    await loadLocationWeather(state.location, { preserveBanner: true });
  });
}

async function initApp() {
  applyStaticTranslations(state.unit);
  renderFavoritesBar(state.favorites, state.location.id);
  bindEvents();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    showBanner('warning', t('offlineBanner'));
    return;
  }

  // Luồng khởi chạy theo SPEC: tải ngay Hà Nội, sau đó hỏi quyền Geolocation
  await loadLocationWeather(state.location);
  requestGeolocation({ showDeniedBanner: true });
}

// Giao diện hỗ trợ debug & kiểm thử nguồn AQI trong DevTools
window.__weatherApp = {
  getState: () => ({ ...state }),
  reload: () => loadLocationWeather(state.location),
  setOwmApiKey: (key) => setOwmApiKey(key),
  setAqiProvider: (provider) => setAqiProvider(provider)
};

window.addEventListener('DOMContentLoaded', initApp);
