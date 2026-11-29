/**
 * js/apiService.js — Tìm kiếm toàn cầu (Open-Meteo + Nominatim fallback),
 * Reverse Geocoding và gọi song song Weather + AQI bằng Promise.all()
 */

import { CONFIG, getAqiProvider, getOwmApiKey, makeLocationId } from './config.js';
import { LANG, t } from './i18n.js';

export class ApiError extends Error {
  constructor(code, status = 0, message = '') {
    super(message || code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function ensureOnline() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('OFFLINE', 0, t('offlineBanner'));
  }
}

async function fetchJson(url, options = {}) {
  ensureOnline();
  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw err;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new ApiError('OFFLINE', 0, t('offlineBanner'));
    }
    throw new ApiError('NETWORK_ERROR', 0, t('errorNetwork'));
  }

  if (!response.ok) {
    if (response.status === 400) {
      throw new ApiError('HTTP_400', 400, t('errorHttp400'));
    }
    if (response.status === 401) {
      throw new ApiError('HTTP_401', 401, t('errorOwm401'));
    }
    if (response.status === 429) {
      throw new ApiError('HTTP_429', 429, t('errorOwm429'));
    }
    throw new ApiError('HTTP_ERROR', response.status, t('errorNetwork'));
  }

  return response.json();
}

function normalizeOpenMeteoResults(results) {
  return results.map((item) => ({
    id: makeLocationId(item.latitude, item.longitude),
    name: item.name,
    admin1: item.admin1 || '',
    country: item.country_code || item.country || '',
    countryName: item.country || '',
    lat: Number(item.latitude),
    lon: Number(item.longitude)
  }));
}

function normalizeNominatimResults(results) {
  return results.map((item) => {
    const addr = item.address || {};
    const primaryName =
      item.name ||
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      String(item.display_name || '').split(',')[0].trim();

    const region = addr.state || addr.province || addr.city || addr.county || '';
    const countryCode = (addr.country_code || '').toUpperCase();
    const lat = Number(item.lat);
    const lon = Number(item.lon);

    return {
      id: makeLocationId(lat, lon),
      name: primaryName,
      admin1: region && region !== primaryName ? region : '',
      country: countryCode || addr.country || '',
      countryName: addr.country || '',
      lat,
      lon
    };
  });
}

function deduplicateLocations(list) {
  const seen = new Set();
  return list.filter((loc) => {
    if (seen.has(loc.id)) return false;
    seen.add(loc.id);
    return true;
  });
}

/**
 * Tìm kiếm địa điểm toàn cầu:
 * 1. Open-Meteo Geocoding
 * 2. Fallback sang Nominatim OpenStreetMap nếu nguồn chính không trả kết quả
 */
export async function searchLocations(query, signal) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return [];

  ensureOnline();

  const openMeteoUrl = `${CONFIG.ENDPOINTS.GEOCODING}?name=${encodeURIComponent(cleanQuery)}&count=6&language=${LANG}&format=json`;
  const primaryData = await fetchJson(openMeteoUrl, { signal });
  const primaryResults = Array.isArray(primaryData.results) ? normalizeOpenMeteoResults(primaryData.results) : [];

  if (primaryResults.length > 0) {
    return deduplicateLocations(primaryResults);
  }

  const nominatimUrl = `${CONFIG.ENDPOINTS.NOMINATIM}?q=${encodeURIComponent(cleanQuery)}&format=json&limit=5&addressdetails=1&accept-language=${LANG}`;
  const fallbackData = await fetchJson(nominatimUrl, {
    signal,
    headers: { Accept: 'application/json' }
  });

  if (!Array.isArray(fallbackData) || fallbackData.length === 0) {
    return [];
  }

  return deduplicateLocations(normalizeNominatimResults(fallbackData));
}

/**
 * Reverse Geocoding lấy tên địa phương từ tọa độ Geolocation
 */
export async function reverseGeocode(lat, lon) {
  const url = `${CONFIG.ENDPOINTS.REVERSE_GEOCODE}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=${LANG}`;
  try {
    const data = await fetchJson(url);
    const name = data.city || data.locality || data.principalSubdivision || t('yourLocation');
    const country = data.countryCode || '';
    return {
      id: makeLocationId(lat, lon),
      name,
      admin1: data.principalSubdivision || '',
      country,
      lat: Number(lat),
      lon: Number(lon)
    };
  } catch {
    return {
      id: makeLocationId(lat, lon),
      name: t('yourLocation'),
      admin1: '',
      country: '',
      lat: Number(lat),
      lon: Number(lon)
    };
  }
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,surface_pressure,weather_code,is_day',
    hourly: 'temperature_2m,relative_humidity_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    forecast_days: '7',
    timezone: 'auto'
  });
  return fetchJson(`${CONFIG.ENDPOINTS.WEATHER}?${params.toString()}`);
}

async function fetchOpenMeteoAqi(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'european_aqi,us_aqi,pm10,pm2_5',
    timezone: 'auto'
  });
  const data = await fetchJson(`${CONFIG.ENDPOINTS.OPEN_METEO_AQI}?${params.toString()}`);
  const curr = data.current || {};
  return {
    provider: 'open-meteo',
    europeanAqi: curr.european_aqi,
    usAqi: curr.us_aqi,
    pm25: curr.pm2_5,
    pm10: curr.pm10,
    warningError: null
  };
}

async function fetchOpenWeatherMapAqi(lat, lon, apiKey) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    appid: apiKey
  });
  const data = await fetchJson(`${CONFIG.ENDPOINTS.OWM_AQI}?${params.toString()}`);
  const item = Array.isArray(data.list) ? data.list[0] : null;
  if (!item || !item.main) {
    throw new ApiError('NETWORK_ERROR', 0, t('aqiUnavailable'));
  }
  return {
    provider: 'openweathermap',
    aqi: item.main.aqi,
    pm25: item.components?.pm2_5,
    pm10: item.components?.pm10,
    warningError: null
  };
}

async function fetchAirQuality(lat, lon) {
  const provider = getAqiProvider();
  const apiKey = getOwmApiKey();

  if (provider === 'openweathermap' && apiKey) {
    try {
      return await fetchOpenWeatherMapAqi(lat, lon, apiKey);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 429)) {
        const warningCode = err.status === 401 ? 'OWM_401' : 'OWM_429';
        const warningError = new ApiError(warningCode, err.status, err.message);
        try {
          const fallbackAqi = await fetchOpenMeteoAqi(lat, lon);
          return { ...fallbackAqi, warningError };
        } catch {
          return {
            provider: 'open-meteo',
            europeanAqi: null,
            pm25: null,
            pm10: null,
            warningError
          };
        }
      }
      // Lỗi mạng khác khi gọi OWM -> fallback nhẹ sang Open-Meteo
      return fetchOpenMeteoAqi(lat, lon);
    }
  }

  return fetchOpenMeteoAqi(lat, lon);
}

/**
 * Gọi song song Weather và AQI từ 2 endpoint độc lập bằng Promise.all()
 */
export async function fetchWeatherAndAqi(lat, lon) {
  ensureOnline();
  const [weather, aqi] = await Promise.all([
    fetchWeather(lat, lon),
    fetchAirQuality(lat, lon)
  ]);
  return { weather, aqi };
}
