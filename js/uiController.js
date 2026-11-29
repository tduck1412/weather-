/**
 * js/uiController.js — Điều phối cập nhật toàn bộ DOM (Hero Card, 7 ngày, 4 chỉ số, AQI, Favorites, Dropdown, Banner, Theme)
 */

import { t, formatFullDate, formatForecastDay } from './i18n.js';
import { mapWeatherCode, mapAqiDetails } from './weatherMapper.js';
import { renderHourlyChart } from './chartManager.js';

const THEME_CLASSES = ['theme-sunny', 'theme-cloudy', 'theme-rainy', 'theme-night', 'theme-snowy'];

function formatTemp(tempC, unit, withUnitLetter = false) {
  const numeric = Number(tempC);
  if (!Number.isFinite(numeric)) return '--';
  const converted = unit === 'f' ? Math.round((numeric * 9) / 5 + 32) : Math.round(numeric);
  return withUnitLetter ? `${converted}°${unit === 'f' ? 'F' : 'C'}` : `${converted}°`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function applyStaticTranslations(unit) {
  document.title = t('pageTitle');

  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.placeholder = t('searchPlaceholder');
    searchInput.setAttribute('aria-label', t('searchAria'));
  }

  const clearBtn = document.getElementById('search-clear-btn');
  if (clearBtn) {
    clearBtn.title = t('clearSearch');
    clearBtn.setAttribute('aria-label', t('clearSearch'));
  }

  const locateBtn = document.getElementById('locate-btn');
  if (locateBtn) {
    locateBtn.setAttribute('aria-label', t('locateAria'));
    locateBtn.title = t('locateAria');
    const span = locateBtn.querySelector('span');
    if (span) span.textContent = t('locateBtn');
  }

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('favorites-label-text', t('favoritesLabel'));
  setText('favorites-empty', t('favoritesEmpty'));
  setText('forecast-title', t('forecastTitle'));
  setText('forecast-subtitle', t('forecastSubtitle'));
  setText('label-feels-like', t('feelsLikeLabel'));
  setText('label-humidity', t('humidityLabel'));
  setText('label-wind', t('windLabel'));
  setText('label-pressure', t('pressureLabel'));
  setText('sub-pressure', t('pressureNote'));
  setText('aqi-title', t('aqiTitle'));
  setText('aqi-pm25-label', t('aqiPm25'));
  setText('aqi-pm10-label', t('aqiPm10'));
  setText('chart-title', t('chartTitle'));
  setText('chart-subtitle', t('chartSubtitle'));
  setText('chart-temp-legend', t('chartTempLegend')(unit));
  setText('chart-humidity-legend', t('chartHumidityLegend'));

  const scaleLabels = t('aqiScaleLabels');
  const scaleContainer = document.getElementById('aqi-scale-labels');
  if (scaleContainer && Array.isArray(scaleLabels)) {
    const spans = scaleContainer.querySelectorAll('span');
    spans.forEach((span, idx) => {
      if (scaleLabels[idx]) span.textContent = scaleLabels[idx];
    });
  }

  const favBtn = document.getElementById('favorite-toggle-btn');
  if (favBtn) favBtn.title = t('favoriteToggleTitle');
}

export function setLoadingState(isLoading) {
  document.body.classList.toggle('is-loading', Boolean(isLoading));
  const searchInput = document.getElementById('search-input');
  const locateBtn = document.getElementById('locate-btn');
  if (searchInput) searchInput.disabled = Boolean(isLoading);
  if (locateBtn) locateBtn.disabled = Boolean(isLoading);
}

export function showBanner(type, message, actionLabel = '', onAction = null) {
  const banner = document.getElementById('notification-banner');
  const msgEl = document.getElementById('banner-message');
  const actionBtn = document.getElementById('banner-action-btn');
  if (!banner || !msgEl || !actionBtn) return;

  banner.className = `notification-banner banner-${type}`;
  msgEl.textContent = message;

  if (actionLabel && typeof onAction === 'function') {
    actionBtn.textContent = actionLabel;
    actionBtn.classList.remove('hidden');
    actionBtn.onclick = onAction;
  } else {
    actionBtn.classList.add('hidden');
    actionBtn.onclick = null;
  }
}

export function hideBanner() {
  const banner = document.getElementById('notification-banner');
  if (banner) banner.classList.add('hidden');
}

export function updateUnitToggleButtons(unit) {
  document.querySelectorAll('.unit-btn').forEach((btn) => {
    const active = btn.dataset.unit === unit;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const legendEl = document.getElementById('chart-temp-legend');
  if (legendEl) legendEl.textContent = t('chartTempLegend')(unit);
}

/**
 * Tự động áp dụng Theme theo dữ liệu thời tiết thực tế (weather_code + is_day)
 */
export function applyActiveTheme(weatherCode, isDay) {
  const mapped = mapWeatherCode(weatherCode, isDay);
  const resolvedTheme = mapped.theme;

  THEME_CLASSES.forEach((cls) => document.body.classList.remove(cls));
  document.body.classList.add(resolvedTheme);

  return resolvedTheme;
}

export function updateFavoriteHeart(isFavorited) {
  const btn = document.getElementById('favorite-toggle-btn');
  if (!btn) return;
  btn.classList.toggle('is-favorited', Boolean(isFavorited));
  btn.setAttribute('aria-pressed', String(Boolean(isFavorited)));
}

export function renderFavoritesBar(favorites, currentLocationId) {
  const listEl = document.getElementById('favorites-list');
  const emptyEl = document.getElementById('favorites-empty');
  if (!listEl || !emptyEl) return;

  if (!favorites || favorites.length === 0) {
    listEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  listEl.innerHTML = favorites
    .map((fav) => {
      const label = fav.country ? `${fav.name}, ${fav.country}` : fav.name;
      const isActive = fav.id === currentLocationId ? ' active' : '';
      return `
        <div class="fav-chip${isActive}" data-fav-id="${escapeHtml(fav.id)}">
          <button class="fav-chip-btn" type="button" data-action="select">${escapeHtml(label)}</button>
          <button class="fav-chip-remove" type="button" data-action="remove" aria-label="Remove ${escapeHtml(label)}">×</button>
        </div>
      `;
    })
    .join('');
}

export function hideDropdown() {
  const dropdown = document.getElementById('search-dropdown');
  const input = document.getElementById('search-input');
  if (dropdown) dropdown.classList.add('hidden');
  if (input) input.setAttribute('aria-expanded', 'false');
}

export function renderDropdownState(mode, items = []) {
  const dropdown = document.getElementById('search-dropdown');
  const listEl = document.getElementById('search-dropdown-list');
  const input = document.getElementById('search-input');
  if (!dropdown || !listEl || !input) return;

  if (mode === 'loading') {
    listEl.innerHTML = `<li class="dropdown-status">${escapeHtml(t('searching'))}</li>`;
  } else if (mode === 'empty') {
    listEl.innerHTML = `<li class="dropdown-status dropdown-status-empty">${escapeHtml(t('noLocationFound'))}</li>`;
  } else if (mode === 'results') {
    listEl.innerHTML = items
      .map((item, idx) => {
        const subParts = [item.admin1, item.countryName || item.country].filter(Boolean);
        return `
          <li>
            <button class="dropdown-item" type="button" data-result-index="${idx}">
              <span class="dropdown-item-main">
                <svg class="dropdown-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>
                  <span class="dropdown-place-name">${escapeHtml(item.name)}</span>
                  <span class="dropdown-place-sub">${escapeHtml(subParts.join(', '))}</span>
                </span>
              </span>
              ${item.country ? `<span class="dropdown-country-tag">${escapeHtml(item.country)}</span>` : ''}
            </button>
          </li>
        `;
      })
      .join('');
  }

  dropdown.classList.remove('hidden');
  input.setAttribute('aria-expanded', 'true');
}

function renderForecast7Days(daily, unit) {
  const container = document.getElementById('forecast-list');
  if (!container || !daily || !Array.isArray(daily.time)) return;

  const rows = daily.time.slice(0, 7).map((isoDate, idx) => {
    const { dayLabel, dateLabel } = formatForecastDay(isoDate, idx);
    const code = daily.weather_code?.[idx] ?? 0;
    const minC = daily.temperature_2m_min?.[idx];
    const maxC = daily.temperature_2m_max?.[idx];
    const mapped = mapWeatherCode(code, 1);

    return `
      <div class="forecast-item skeleton-target">
        <div class="forecast-day-col">
          <span class="forecast-day">${escapeHtml(dayLabel)}</span>
          <span class="forecast-date-sub">${escapeHtml(dateLabel)}</span>
        </div>
        <div class="forecast-icon-col" title="${escapeHtml(mapped.label)}">
          ${mapped.iconSvg('forecast-icon')}
        </div>
        <div class="forecast-temp-col">
          <span class="forecast-temp-min">${formatTemp(minC, unit)}</span>
          <span>/</span>
          <span class="forecast-temp-max">${formatTemp(maxC, unit)}</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = rows.join('<div class="separator"></div>');
}

function renderMetricCards(current, unit) {
  const temp = Number(current.temperature_2m);
  const feels = Number(current.apparent_temperature);
  const humidity = Math.round(Number(current.relative_humidity_2m));
  const wind = Math.round(Number(current.wind_speed_10m));
  const pressure = Math.round(Number(current.surface_pressure));

  document.getElementById('metric-feels-like').textContent = formatTemp(feels, unit, true);
  document.getElementById('metric-humidity').textContent = `${humidity}%`;
  document.getElementById('metric-wind').textContent = `${wind} km/h`;
  document.getElementById('metric-pressure').textContent = `${pressure} hPa`;

  let feelsSub = t('feelsLikeMatch');
  if (feels - temp >= 1.5) feelsSub = t('feelsLikeWarm');
  else if (temp - feels >= 1.5) feelsSub = t('feelsLikeCool');
  document.getElementById('sub-feels-like').textContent = feelsSub;

  let humSub = t('humidityComfort');
  if (humidity < 40) humSub = t('humidityDry');
  else if (humidity > 75) humSub = t('humidityHigh');
  document.getElementById('sub-humidity').textContent = humSub;

  let windSub = t('windCalm');
  if (wind >= 30) windSub = t('windStrong');
  else if (wind >= 15) windSub = t('windModerate');
  document.getElementById('sub-wind').textContent = windSub;
}

function renderAqiCard(aqiData) {
  const details = mapAqiDetails(aqiData);

  document.getElementById('aqi-advice').textContent = details.adviceText;

  const badgeEl = document.getElementById('aqi-status-badge');
  badgeEl.className = `aqi-status-badge ${details.badgeClass} skeleton-target`;
  badgeEl.textContent = details.statusText;

  document.querySelectorAll('#aqi-segmented-bar .aqi-seg').forEach((seg) => {
    const segLevel = Number(seg.dataset.level);
    seg.classList.toggle('is-active', segLevel === details.level);
  });

  document.getElementById('aqi-index-label').textContent = details.indexLabel;
  document.getElementById('aqi-index-value').textContent = details.indexValue;

  const pm25El = document.getElementById('aqi-pm25-value');
  pm25El.innerHTML =
    details.pm25 === '--'
      ? '--'
      : `${escapeHtml(details.pm25)} <span class="pollutant-unit">µg/m³</span>`;

  const pm10El = document.getElementById('aqi-pm10-value');
  pm10El.innerHTML =
    details.pm10 === '--'
      ? '--'
      : `${escapeHtml(details.pm10)} <span class="pollutant-unit">µg/m³</span>`;
}

/**
 * Render toàn bộ dữ liệu Dashboard theo state hiện tại
 */
export function renderWeatherDashboard(state) {
  const { location, weather, aqi, unit, isFavorited } = state;
  if (!weather || !weather.current) return;

  const current = weather.current;
  const daily = weather.daily || {};
  const mappedWeather = mapWeatherCode(current.weather_code, current.is_day);

  applyActiveTheme(current.weather_code, current.is_day);
  updateUnitToggleButtons(unit);
  updateFavoriteHeart(isFavorited);

  document.getElementById('hero-weather-icon-wrap').innerHTML = mappedWeather.iconSvg('hero-weather-icon');
  document.getElementById('hero-condition').textContent = mappedWeather.label;

  const minToday = daily.temperature_2m_min?.[0];
  const maxToday = daily.temperature_2m_max?.[0];
  document.getElementById('hero-minmax').textContent = t('minMaxPrefix')(
    formatTemp(minToday, unit).replace('°', ''),
    formatTemp(maxToday, unit).replace('°', '')
  );

  const displayName = location.country ? `${location.name}, ${location.country}` : location.name;
  document.getElementById('hero-location-name').textContent = displayName;
  document.getElementById('hero-date').textContent = formatFullDate(current.time);
  document.getElementById('hero-temp').textContent = formatTemp(current.temperature_2m, unit, true);

  renderForecast7Days(daily, unit);
  renderMetricCards(current, unit);
  renderAqiCard(aqi);
  renderHourlyChart(weather, unit);
}
