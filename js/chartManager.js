/**
 * js/chartManager.js — Biểu đồ Chart.js kết hợp đường nhiệt độ + cột độ ẩm cho 24 giờ tới
 * Tự đồng bộ màu theo CSS Variables của Theme đang bật và luôn destroy() an toàn
 */

import { t } from './i18n.js';

let chartInstance = null;

function convertTemp(tempC, unit) {
  const val = Number(tempC);
  return unit === 'f' ? Number(((val * 9) / 5 + 32).toFixed(1)) : Number(val.toFixed(1));
}

/**
 * Lọc đúng 24 mốc giờ liên tiếp kể từ giờ hiện tại (current.time) của địa phương
 */
export function extractNext24Hours(weatherData) {
  const hourly = weatherData?.hourly || {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const temps = Array.isArray(hourly.temperature_2m) ? hourly.temperature_2m : [];
  const humidities = Array.isArray(hourly.relative_humidity_2m) ? hourly.relative_humidity_2m : [];

  if (times.length === 0) {
    return { labels: [], tempsC: [], humidities: [] };
  }

  const currentHourPrefix = String(weatherData?.current?.time || '').slice(0, 13);
  let startIndex = times.findIndex((isoTime) => String(isoTime).startsWith(currentHourPrefix));
  if (startIndex < 0) startIndex = 0;

  const endIndex = Math.min(startIndex + 24, times.length);
  const slicedTimes = times.slice(startIndex, endIndex);
  const slicedTemps = temps.slice(startIndex, endIndex);
  const slicedHumidities = humidities.slice(startIndex, endIndex);

  const labels = slicedTimes.map((isoTime) => String(isoTime).slice(11, 16));

  return {
    labels,
    tempsC: slicedTemps,
    humidities: slicedHumidities
  };
}

export function destroyHourlyChart() {
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}

/**
 * Vẽ lại biểu đồ 24 giờ tới với màu đồng bộ theo Theme và đơn vị °C/°F
 */
export function renderHourlyChart(weatherData, unit = 'c') {
  const canvas = document.getElementById('hourly-chart');
  if (!canvas || typeof window.Chart === 'undefined' || !weatherData) return;

  destroyHourlyChart();

  const { labels, tempsC, humidities } = extractNext24Hours(weatherData);
  const tempSeries = tempsC.map((val) => convertTemp(val, unit));

  const styles = window.getComputedStyle(document.body);
  const accentPrimary = styles.getPropertyValue('--accent-primary').trim() || '#d96b43';
  const accentSecondary = styles.getPropertyValue('--accent-secondary').trim() || '#eab364';
  const unitSymbol = unit === 'f' ? '°F' : '°C';

  chartInstance = new window.Chart(canvas, {
    data: {
      labels,
      datasets: [
        {
          type: 'line',
          label: t('chartTempLegend')(unit),
          data: tempSeries,
          yAxisID: 'yTemp',
          borderColor: accentPrimary,
          backgroundColor: accentPrimary,
          borderWidth: 2.5,
          tension: 0.4,
          pointRadius: 2.5,
          pointHoverRadius: 5,
          order: 1
        },
        {
          type: 'bar',
          label: t('chartHumidityLegend'),
          data: humidities,
          yAxisID: 'yHumidity',
          backgroundColor: `${accentSecondary}66`,
          borderColor: accentSecondary,
          borderWidth: 1,
          borderRadius: 6,
          barPercentage: 0.62,
          order: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#1e293b',
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            label(ctx) {
              if (ctx.dataset.yAxisID === 'yTemp') {
                return `${ctx.dataset.label}: ${ctx.parsed.y}${unitSymbol}`;
              }
              return `${ctx.dataset.label}: ${ctx.parsed.y}%`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#64748b',
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 8
          }
        },
        yTemp: {
          position: 'left',
          grid: { color: '#f1f5f9' },
          ticks: {
            color: '#64748b',
            callback: (val) => `${val}°`
          }
        },
        yHumidity: {
          position: 'right',
          min: 0,
          max: 100,
          grid: { drawOnChartArea: false },
          ticks: {
            color: '#94a3b8',
            callback: (val) => `${val}%`
          }
        }
      }
    }
  });
}
