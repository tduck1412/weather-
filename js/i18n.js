/**
 * js/i18n.js — Tự động chọn Tiếng Việt ('vi') hoặc Tiếng Anh ('en') theo navigator.language
 */

export const LANG = (navigator.language || 'en').toLowerCase().startsWith('vi') ? 'vi' : 'en';
export const LOCALE = LANG === 'vi' ? 'vi-VN' : 'en-US';

const DICTIONARY = {
  vi: {
    pageTitle: 'Bảng điều khiển Thời tiết & Chất lượng không khí',
    searchPlaceholder: 'Tìm thành phố, quận/huyện, địa danh...',
    searchAria: 'Tìm kiếm địa điểm',
    clearSearch: 'Xóa từ khóa',
    locateBtn: 'Vị trí của tôi',
    locateAria: 'Định vị vị trí hiện tại',
    favoritesLabel: 'Yêu thích',
    favoritesEmpty: 'Nhấn biểu tượng trái tim trên thẻ chính để lưu nhanh thành phố yêu thích.',
    favoriteToggleTitle: 'Lưu / Bỏ lưu yêu thích',
    forecastTitle: 'Dự báo 7 ngày tới',
    forecastSubtitle: 'Thấp / Cao',
    today: 'Hôm nay',
    minMaxPrefix: (min, max) => `T: ${min}° / C: ${max}°`,
    feelsLikeLabel: 'Cảm nhận như',
    humidityLabel: 'Độ ẩm',
    windLabel: 'Tốc độ gió',
    pressureLabel: 'Áp suất',
    feelsLikeWarm: 'Ấm hoặc oi bức hơn thực tế',
    feelsLikeCool: 'Cảm giác se lạnh hơn thực tế',
    feelsLikeMatch: 'Tương đương nhiệt độ thực tế',
    humidityDry: 'Không khí hơi khô',
    humidityComfort: 'Mức độ dễ chịu vừa phải',
    humidityHigh: 'Độ ẩm không khí cao',
    windCalm: 'Gió nhẹ ổn định',
    windModerate: 'Gió vừa phải',
    windStrong: 'Gió mạnh, cần lưu ý',
    pressureNote: 'Áp suất khí quyển bề mặt',
    aqiTitle: 'Chất lượng không khí (AQI)',
    aqiScaleLabels: ['Tốt', 'Khá', 'Trung bình', 'Kém', 'Rất kém'],
    aqiIndexEu: 'Chỉ số AQI (EU)',
    aqiIndexOwm: 'Chỉ số AQI (OWM)',
    aqiPm25: 'Bụi mịn PM2.5',
    aqiPm10: 'Bụi PM10',
    aqiSourcePrefix: 'Nguồn',
    aqiUnavailable: 'Chưa có dữ liệu AQI cho khu vực này.',
    aqiLevels: {
      1: { status: 'Tốt (Good)', advice: 'Không khí trong lành, lý tưởng cho mọi hoạt động ngoài trời.' },
      2: { status: 'Khá (Fair)', advice: 'Không khí ở mức khá, phù hợp cho các hoạt động ngoài trời.' },
      3: { status: 'Trung bình (Moderate)', advice: 'Nhóm nhạy cảm nên hạn chế vận động mạnh ngoài trời lâu.' },
      4: { status: 'Kém (Poor)', advice: 'Chất lượng không khí kém, nên đeo khẩu trang khi ra ngoài.' },
      5: { status: 'Rất kém (Very Poor)', advice: 'Ô nhiễm cao, hạn chế tối đa hoạt động ngoài trời.' }
    },
    chartTitle: 'Diễn biến 24 giờ tới',
    chartSubtitle: 'Kết hợp đường nhiệt độ và cột độ ẩm theo giờ địa phương',
    chartTempLegend: (unit) => `Nhiệt độ (${unit === 'f' ? '°F' : '°C'})`,
    chartHumidityLegend: 'Độ ẩm (%)',
    searching: 'Đang tìm địa điểm...',
    noLocationFound: 'Không tìm thấy địa điểm phù hợp. Vui lòng thử từ khóa khác.',
    yourLocation: 'Vị trí của bạn',
    geoDeniedBanner: 'Không thể truy cập vị trí hiện tại. Đang hiển thị thời tiết mặc định tại Hà Nội.',
    geoUnsupportedBanner: 'Trình duyệt không hỗ trợ định vị. Đang hiển thị mặc định tại Hà Nội.',
    offlineBanner: 'Bạn đang ngoại tuyến (Offline). Vui lòng kiểm tra lại kết nối mạng.',
    onlineRestoredBanner: 'Đã khôi phục kết nối mạng.',
    errorNotFound: 'Không tìm thấy địa điểm phù hợp với từ khóa vừa nhập.',
    errorHttp400: 'Yêu cầu dữ liệu không hợp lệ (HTTP 400). Vui lòng thử lại.',
    errorOwm401: 'OpenWeatherMap API Key không hợp lệ hoặc chưa kích hoạt (HTTP 401). Đang tạm dùng số liệu dự phòng.',
    errorOwm429: 'OpenWeatherMap vượt quá giới hạn lượt gọi (HTTP 429). Đang tạm dùng số liệu dự phòng.',
    errorNetwork: 'Không thể kết nối tới máy chủ thời tiết. Vui lòng thử lại sau.',
    switchToOpenMeteoBtn: 'Dùng Open-Meteo miễn phí',
    switchedToOpenMeteoBanner: 'Đã chuyển nguồn AQI sang Open-Meteo miễn phí.'
  },
  en: {
    pageTitle: 'Real-Time Weather & Air Quality Dashboard',
    searchPlaceholder: 'Search city, district, or landmark...',
    searchAria: 'Search location',
    clearSearch: 'Clear query',
    locateBtn: 'My Location',
    locateAria: 'Detect current location',
    favoritesLabel: 'Favorites',
    favoritesEmpty: 'Click the heart icon on the main card to save favorite places.',
    favoriteToggleTitle: 'Save / Remove favorite',
    forecastTitle: '7-Day Forecast',
    forecastSubtitle: 'Low / High',
    today: 'Today',
    minMaxPrefix: (min, max) => `L: ${min}° / H: ${max}°`,
    feelsLikeLabel: 'Feels Like',
    humidityLabel: 'Humidity',
    windLabel: 'Wind Speed',
    pressureLabel: 'Pressure',
    feelsLikeWarm: 'Feels warmer than actual',
    feelsLikeCool: 'Feels cooler than actual',
    feelsLikeMatch: 'Matches actual temperature',
    humidityDry: 'Slightly dry air',
    humidityComfort: 'Comfortable humidity level',
    humidityHigh: 'High air humidity',
    windCalm: 'Light steady breeze',
    windModerate: 'Moderate wind',
    windStrong: 'Strong wind, take care',
    pressureNote: 'Surface atmospheric pressure',
    aqiTitle: 'Air Quality (AQI)',
    aqiScaleLabels: ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'],
    aqiIndexEu: 'AQI Index (EU)',
    aqiIndexOwm: 'AQI Index (OWM)',
    aqiPm25: 'Fine Dust PM2.5',
    aqiPm10: 'Dust PM10',
    aqiSourcePrefix: 'Source',
    aqiUnavailable: 'AQI data is unavailable for this area.',
    aqiLevels: {
      1: { status: 'Good', advice: 'Clean air quality, ideal for outdoor activities.' },
      2: { status: 'Fair', advice: 'Acceptable air quality for general outdoor activities.' },
      3: { status: 'Moderate', advice: 'Sensitive groups should limit prolonged outdoor exertion.' },
      4: { status: 'Poor', advice: 'Poor air quality, consider wearing a mask outdoors.' },
      5: { status: 'Very Poor', advice: 'High pollution, avoid outdoor activities if possible.' }
    },
    chartTitle: 'Next 24 Hours Trend',
    chartSubtitle: 'Combined temperature line and humidity bars in local time',
    chartTempLegend: (unit) => `Temperature (${unit === 'f' ? '°F' : '°C'})`,
    chartHumidityLegend: 'Humidity (%)',
    searching: 'Searching locations...',
    noLocationFound: 'No matching location found. Try another keyword.',
    yourLocation: 'Your Location',
    geoDeniedBanner: 'Unable to access your current location. Showing default weather for Hanoi.',
    geoUnsupportedBanner: 'Geolocation is not supported by your browser. Showing Hanoi.',
    offlineBanner: 'You are currently offline. Please check your internet connection.',
    onlineRestoredBanner: 'Internet connection restored.',
    errorNotFound: 'No matching location found for your query.',
    errorHttp400: 'Invalid weather request parameters (HTTP 400).',
    errorOwm401: 'Invalid or inactive OpenWeatherMap API Key (HTTP 401). Showing fallback data.',
    errorOwm429: 'OpenWeatherMap rate limit exceeded (HTTP 429). Showing fallback data.',
    errorNetwork: 'Unable to reach the weather server. Please try again later.',
    switchToOpenMeteoBtn: 'Use Free Open-Meteo',
    switchedToOpenMeteoBanner: 'Switched AQI source to free Open-Meteo.'
  }
};

export function t(key) {
  return DICTIONARY[LANG][key];
}

function parseIsoDateParts(isoDate) {
  const [datePart] = String(isoDate).split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  return { year, month, day, dateObj: new Date(year, month - 1, day) };
}

/**
 * Định dạng ngày hiện tại theo múi giờ địa điểm (không bị lệch UTC)
 */
export function formatFullDate(isoDateTimeStr) {
  if (!isoDateTimeStr) return '';
  const { dateObj } = parseIsoDateParts(isoDateTimeStr);
  const formatted = new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(dateObj);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Định dạng nhãn Thứ và ngày/tháng cho từng dòng dự báo 7 ngày
 */
export function formatForecastDay(isoDateStr, index) {
  const { day, month, dateObj } = parseIsoDateParts(isoDateStr);
  const shortDate = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`;
  if (index === 0) {
    return { dayLabel: t('today'), dateLabel: shortDate };
  }
  const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' }).format(dateObj);
  return {
    dayLabel: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    dateLabel: shortDate
  };
}
