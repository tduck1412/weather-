# Real-Time Weather & Air Quality Dashboard

Ứng dụng web thuần Frontend (**HTML5, CSS3, Vanilla JS ES6 Modules, Chart.js CDN**) theo phong cách **Layered Paper-cut / Editorial** (kế thừa thiết kế card phong cảnh **KSAplay**), hiển thị thời tiết thời gian thực, dự báo 7 ngày, diễn biến 24 giờ và chất lượng không khí (AQI).

## 1. Cấu trúc thư mục

```text
d:\doan\
├── index.html               # Semantic HTML5 & điểm nhúng ES Module (js/main.js)
├── README.md                # Tài liệu kỹ thuật
├── css/
│   ├── style.css            # Layout Desktop (2 cột 4:8) & Mobile (1 cột), card bóng cứng, Skeleton, Banner
│   └── themes.css           # CSS Variables & @property cho 5 theme + hiệu ứng thời tiết CSS thuần
└── js/
    ├── config.js            # Endpoints API, DEFAULT_OWM_API_KEY, mặc định Hà Nội & localStorage
    ├── i18n.js              # Tự động chọn VI/EN theo navigator.language, định dạng ngày địa phương
    ├── weatherMapper.js     # Map WMO weather_code + is_day -> mô tả VI/EN, SVG nét mảnh, class theme & AQI
    ├── apiService.js        # Tìm kiếm toàn cầu (Open-Meteo + Nominatim fallback), Reverse Geocode, Promise.all
    ├── chartManager.js      # Biểu đồ Chart.js 24h (Line nhiệt độ + Bar độ ẩm), đồng bộ Theme, destroy() an toàn
    ├── uiController.js      # Render Hero Card, Favorites, 4 chỉ số, AQI, 7 ngày, Dropdown, Banner, Skeleton
    └── main.js              # Khởi chạy (Hà Nội + Geolocation), điều phối sự kiện tìm kiếm, °C/°F, Favorites, Theme
```

## 2. Nguồn API & Luồng xử lý dữ liệu

- **Thời tiết (Open-Meteo Forecast):** `https://api.open-meteo.com/v1/forecast` (chỉ số hiện tại, theo giờ 24h, dự báo 7 ngày, `timezone=auto`).
- **Chất lượng không khí (AQI) gọi song song qua `Promise.all()`:**
  - **OpenWeatherMap Air Pollution:** `https://api.openweathermap.org/data/2.5/air_pollution` sử dụng `CONFIG.DEFAULT_OWM_API_KEY` trong `js/config.js`.
  - **Open-Meteo Air Quality (Dự phòng miễn phí):** `https://air-quality-api.open-meteo.com/v1/air-quality` — tự động kích hoạt hoặc chuyển 1-click trên Banner khi OpenWeatherMap trả về HTTP `401` / `429`.
- **Tìm kiếm địa điểm toàn cầu:**
  - Nguồn chính: **Open-Meteo Geocoding API**.
  - Nguồn dự phòng (fallback): **OpenStreetMap Nominatim** khi tìm địa danh nhỏ, quận/huyện hoặc tên địa phương không có trong Open-Meteo.
- **Định vị (Geolocation):** Tải ngay **Hà Nội** (`21.0285, 105.8542`), sau đó gọi `navigator.geolocation.getCurrentPosition` (timeout `8000ms`) và **BigDataCloud Reverse Geocoding** để cập nhật vị trí thực; nếu người dùng từ chối, giữ nguyên Hà Nội kèm Banner thông báo nhẹ.

## 3. Tính năng & Xử lý lỗi biên

- **5 Theme động:** `.theme-sunny`, `.theme-cloudy`, `.theme-rainy`, `.theme-night` (mặt trăng lưỡi liềm + sao lấp lánh), `.theme-snowy` (tuyết rơi CSS thuần) — tự động chuyển đổi đồng bộ theo `weather_code` và `is_day` từ API thời tiết thực tế.
- **Biểu đồ 24 giờ (Chart.js):** Cắt đúng 24 mốc giờ liên tiếp kể từ `current.time` của địa phương, đồng bộ màu `--accent-primary` và `--accent-secondary` theo theme và luôn gọi `destroy()` trước khi vẽ lại.
- **Chuyển đổi °C / °F & Yêu thích:** Lưu trong `localStorage`; chuyển đổi nhiệt độ tính trực tiếp từ state hiện có mà không gọi lại API.
- **Xử lý lỗi không dùng `alert()`:** Bắt đủ tình huống không tìm thấy địa điểm, mất mạng (`offline`/`online`), từ chối Geolocation, lỗi HTTP `400/401/429`, lỗi mạng khi `fetch` và trạng thái Loading Skeleton (chống bấm đúp).

## 4. Cách chạy dự án

Do sử dụng `<script type="module">`, cần mở qua HTTP server (không mở trực tiếp bằng `file://`):

- Dùng **VS Code Live Server** (`Go Live` trên `index.html`), hoặc
- Chạy static server bất kỳ tại thư mục dự án rồi truy cập `http://localhost:5500/`.
