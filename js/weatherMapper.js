/**
 * js/weatherMapper.js — Ánh xạ WMO weather_code + is_day và chỉ số AQI sang UI & 5 Theme
 */

import { LANG, t } from './i18n.js';

const WMO_TEXT = {
  0:  { vi: 'Trời quang đãng', en: 'Clear sky' },
  1:  { vi: 'Trời ít mây', en: 'Mainly clear' },
  2:  { vi: 'Có mây rải rác', en: 'Partly cloudy' },
  3:  { vi: 'Nhiều mây u ám', en: 'Overcast' },
  45: { vi: 'Có sương mù', en: 'Foggy' },
  48: { vi: 'Sương mù đọng băng', en: 'Depositing rime fog' },
  51: { vi: 'Mưa phùn nhẹ', en: 'Light drizzle' },
  53: { vi: 'Mưa phùn vừa', en: 'Moderate drizzle' },
  55: { vi: 'Mưa phùn dày', en: 'Dense drizzle' },
  56: { vi: 'Mưa phùn đóng băng nhẹ', en: 'Light freezing drizzle' },
  57: { vi: 'Mưa phùn đóng băng', en: 'Dense freezing drizzle' },
  61: { vi: 'Mưa nhỏ rải rác', en: 'Slight rain' },
  63: { vi: 'Mưa vừa', en: 'Moderate rain' },
  65: { vi: 'Mưa to', en: 'Heavy rain' },
  66: { vi: 'Mưa lạnh nhẹ', en: 'Light freezing rain' },
  67: { vi: 'Mưa lạnh nặng hạt', en: 'Heavy freezing rain' },
  71: { vi: 'Tuyết rơi nhẹ', en: 'Slight snow fall' },
  73: { vi: 'Tuyết rơi vừa', en: 'Moderate snow fall' },
  75: { vi: 'Tuyết rơi dày', en: 'Heavy snow fall' },
  77: { vi: 'Mưa tuyết hạt', en: 'Snow grains' },
  80: { vi: 'Mưa rào nhẹ', en: 'Slight rain showers' },
  81: { vi: 'Mưa rào vừa', en: 'Moderate rain showers' },
  82: { vi: 'Mưa rào xối xả', en: 'Violent rain showers' },
  85: { vi: 'Mưa tuyết nhẹ', en: 'Slight snow showers' },
  86: { vi: 'Mưa tuyết dày', en: 'Heavy snow showers' },
  95: { vi: 'Mưa dông', en: 'Thunderstorm' },
  96: { vi: 'Mưa dông kèm mưa đá nhẹ', en: 'Thunderstorm with slight hail' },
  99: { vi: 'Mưa dông kèm mưa đá lớn', en: 'Thunderstorm with heavy hail' }
};

function buildSvg(iconType, className) {
  const attrs = `class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;

  switch (iconType) {
    case 'sun':
      return `<svg ${attrs}><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>`;
    case 'moon':
      return `<svg ${attrs}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
    case 'partly-cloudy':
      return `<svg ${attrs}><path d="M12 2v2"></path><path d="M4.93 4.93l1.41 1.41"></path><path d="M20 12h2"></path><path d="M15.95 8.05A4 4 0 0 0 8.5 7"></path><path d="M17.5 19H9a5 5 0 0 1-.5-9.98A6 6 0 0 1 20 11a4 4 0 0 1-2.5 8z"></path></svg>`;
    case 'cloud':
      return `<svg ${attrs}><path d="M17.5 19H9a5 5 0 0 1-.5-9.98A6 6 0 0 1 20 11a4 4 0 0 1-2.5 8z"></path></svg>`;
    case 'fog':
      return `<svg ${attrs}><path d="M4 14h16"></path><path d="M6 18h12"></path><path d="M17.5 10H9a4 4 0 0 1-.4-7.98A5 5 0 0 1 18 4a3.5 3.5 0 0 1-.5 6z"></path></svg>`;
    case 'rain':
      return `<svg ${attrs}><path d="M16 13v6M8 13v6M12 15v6"></path><path d="M17.5 16H7a4.5 4.5 0 0 1-.4-8.98A5.5 5.5 0 0 1 17.5 6a4 4 0 0 1 0 10z"></path></svg>`;
    case 'storm':
      return `<svg ${attrs}><path d="M13 11l-3 6h4l-2 5"></path><path d="M17.5 16H7a4.5 4.5 0 0 1-.4-8.98A5.5 5.5 0 0 1 17.5 6a4 4 0 0 1 0 10z"></path></svg>`;
    case 'snow':
      return `<svg ${attrs}><path d="M12 2v20"></path><path d="M4.93 7l14.14 10"></path><path d="M19.07 7L4.93 17"></path><path d="M9 4l3 2 3-2"></path><path d="M9 20l3-2 3 2"></path></svg>`;
    default:
      return `<svg ${attrs}><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2"></path></svg>`;
  }
}

function resolveIconType(code, isDay) {
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([45, 48].includes(code)) return 'fog';
  if (code === 3) return 'cloud';
  if (code === 1 || code === 2) return isDay ? 'partly-cloudy' : 'moon';
  return isDay ? 'sun' : 'moon';
}

function resolveThemeClass(code, isDay) {
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'theme-snowy';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'theme-rainy';
  if (Number(isDay) === 0) return 'theme-night';
  if ([2, 3, 45, 48].includes(code)) return 'theme-cloudy';
  return 'theme-sunny';
}

/**
 * Ánh xạ mã WMO weather_code + is_day -> mô tả VI/EN, class theme và SVG icon nét mảnh
 */
export function mapWeatherCode(code, isDay = 1) {
  const numericCode = Number(code);
  const textEntry = WMO_TEXT[numericCode] || {
    vi: 'Thời tiết ổn định',
    en: 'Fair weather'
  };
  const iconType = resolveIconType(numericCode, Number(isDay));
  const theme = resolveThemeClass(numericCode, Number(isDay));

  return {
    code: numericCode,
    label: textEntry[LANG] || textEntry.en,
    theme,
    iconType,
    iconSvg: (className = 'hero-weather-icon') => buildSvg(iconType, className)
  };
}

const AQI_BADGE_CLASSES = {
  1: 'aqi-good',
  2: 'aqi-fair',
  3: 'aqi-moderate',
  4: 'aqi-poor',
  5: 'aqi-very-poor'
};

function euAqiToLevel(euValue) {
  if (euValue <= 20) return 1;
  if (euValue <= 40) return 2;
  if (euValue <= 60) return 3;
  if (euValue <= 80) return 4;
  return 5;
}

/**
 * Chuẩn hóa dữ liệu AQI từ OpenWeatherMap (1–5) hoặc Open-Meteo (European AQI)
 */
export function mapAqiDetails(aqiData) {
  const levels = t('aqiLevels');

  if (!aqiData) {
    return {
      level: 1,
      badgeClass: 'aqi-good',
      statusText: '--',
      adviceText: t('aqiUnavailable'),
      indexLabel: t('aqiIndexEu'),
      indexValue: '--',
      pm25: '--',
      pm10: '--',
      sourceText: `${t('aqiSourcePrefix')}: --`
    };
  }

  let level = 1;
  let indexLabel = t('aqiIndexEu');
  let indexValue = '--';

  if (aqiData.provider === 'openweathermap') {
    level = Math.min(5, Math.max(1, Math.round(Number(aqiData.aqi) || 1)));
    indexLabel = t('aqiIndexOwm');
    indexValue = `${level}/5`;
  } else {
    const euVal = Number(aqiData.europeanAqi);
    level = Number.isFinite(euVal) ? euAqiToLevel(euVal) : 1;
    indexLabel = t('aqiIndexEu');
    indexValue = Number.isFinite(euVal) ? String(Math.round(euVal)) : '--';
  }

  const levelMeta = levels[level] || levels[1];
  const pm25 = Number.isFinite(Number(aqiData.pm25)) ? Number(aqiData.pm25).toFixed(1) : '--';
  const pm10 = Number.isFinite(Number(aqiData.pm10)) ? Number(aqiData.pm10).toFixed(1) : '--';
  const sourceName = aqiData.provider === 'openweathermap' ? 'OpenWeatherMap' : 'Open-Meteo';

  return {
    level,
    badgeClass: AQI_BADGE_CLASSES[level] || 'aqi-good',
    statusText: levelMeta.status,
    adviceText: levelMeta.advice,
    indexLabel,
    indexValue,
    pm25,
    pm10,
    sourceText: `${t('aqiSourcePrefix')}: ${sourceName}`
  };
}
