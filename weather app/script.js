// ===== Skyline Weather — script.js =====
// يستخدم Open-Meteo (مجاني، بدون API key) لجلب إحداثيات المدينة ثم بيانات الطقس.

// ---------- 1) الترجمة (عربي / إنجليزي) ----------
const translations = {
  ar: {
    brandName: "سكاي‌لاين",
    pageTitle: "شو حال الجو اليوم؟",
    pageSub: "اكتب اسم أي مدينة وشوف حالة الطقس فيها لحظياً",
    searchPlaceholder: "اسم المدينة… مثلاً عمّان",
    searchBtn: "بحث",
    todayLabel: "اليوم",
    feelsLike: "الإحساس الحراري",
    humidity: "الرطوبة",
    wind: "سرعة الرياح",
    forecastTitle: "توقعات الأيام القادمة",
    footerText: "بيانات الطقس من Open‑Meteo · مشروع مادة برمجة وتصميم مواقع إلكترونية",
    cityNotFound: "ما لقينا مدينة بهاد الاسم، جرّب اسم ثاني.",
    genericError: "صار في خطأ، حاول مرة ثانية.",
    langButtonLabel: "English",
  },
  en: {
    brandName: "Skyline",
    pageTitle: "What's the weather like today?",
    pageSub: "Type any city name and see its live weather",
    searchPlaceholder: "City name… e.g. Amman",
    searchBtn: "Search",
    todayLabel: "Today",
    feelsLike: "Feels like",
    humidity: "Humidity",
    wind: "Wind speed",
    forecastTitle: "Upcoming days",
    footerText: "Weather data by Open‑Meteo · University web design project",
    cityNotFound: "Couldn't find that city, try another name.",
    genericError: "Something went wrong, please try again.",
    langButtonLabel: "عربي",
  },
};

let currentLang = "ar";

// ---------- 2) خريطة أكواد الطقس (WMO) إلى أيقونة ووصف ----------
const weatherCodeMap = {
  0:  { icon: "☀️", ar: "سماء صافية",        en: "Clear sky" },
  1:  { icon: "🌤️", ar: "غائم جزئياً",       en: "Mostly clear" },
  2:  { icon: "⛅",  ar: "غيوم متفرقة",       en: "Partly cloudy" },
  3:  { icon: "☁️", ar: "غائم",              en: "Overcast" },
  45: { icon: "🌫️", ar: "ضباب",              en: "Fog" },
  48: { icon: "🌫️", ar: "ضباب متجمد",        en: "Depositing fog" },
  51: { icon: "🌦️", ar: "رذاذ خفيف",         en: "Light drizzle" },
  53: { icon: "🌦️", ar: "رذاذ متوسط",        en: "Moderate drizzle" },
  55: { icon: "🌦️", ar: "رذاذ كثيف",         en: "Dense drizzle" },
  61: { icon: "🌧️", ar: "مطر خفيف",          en: "Slight rain" },
  63: { icon: "🌧️", ar: "مطر متوسط",         en: "Moderate rain" },
  65: { icon: "🌧️", ar: "مطر غزير",          en: "Heavy rain" },
  71: { icon: "❄️", ar: "ثلج خفيف",          en: "Slight snow" },
  73: { icon: "❄️", ar: "ثلج متوسط",         en: "Moderate snow" },
  75: { icon: "❄️", ar: "ثلج كثيف",          en: "Heavy snow" },
  80: { icon: "🌦️", ar: "زخات مطر خفيفة",     en: "Light showers" },
  81: { icon: "🌧️", ar: "زخات مطر متوسطة",    en: "Moderate showers" },
  82: { icon: "🌧️", ar: "زخات مطر غزيرة",     en: "Violent showers" },
  95: { icon: "⛈️", ar: "عاصفة رعدية",        en: "Thunderstorm" },
};

function getWeatherInfo(code) {
  return weatherCodeMap[code] || { icon: "🌡️", ar: "غير معروف", en: "Unknown" };
}

// ---------- 3) عناصر DOM ----------
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const errorMsg = document.getElementById("errorMsg");
const loader = document.getElementById("loader");
const currentCard = document.getElementById("currentCard");
const forecastSection = document.getElementById("forecastSection");
const langToggle = document.getElementById("langToggle");

// ---------- 4) تبديل اللغة ----------
function applyLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = translations[lang][key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    el.setAttribute("placeholder", translations[lang][key]);
  });

  langToggle.textContent = translations[lang].langButtonLabel;
}

langToggle.addEventListener("click", () => {
  applyLanguage(currentLang === "ar" ? "en" : "ar");
});

// ---------- 5) استدعاء API: تحويل اسم المدينة لإحداثيات ----------
async function geocodeCity(cityName) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=${currentLang}`;
  const res = await fetch(url);
  const data = await res.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("CITY_NOT_FOUND");
  }
  return data.results[0]; // { name, latitude, longitude, ... }
}

// ---------- 6) استدعاء API: جلب بيانات الطقس ----------
async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&forecast_days=5&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("WEATHER_FETCH_FAILED");
  return res.json();
}

// ---------- 7) عرض البيانات في الصفحة ----------
function renderCurrentWeather(cityLabel, data) {
  const c = data.current;
  const info = getWeatherInfo(c.weather_code);

  document.getElementById("cityName").textContent = cityLabel;
  document.getElementById("weatherIcon").textContent = info.icon;
  document.getElementById("currentTemp").textContent = Math.round(c.temperature_2m);
  document.getElementById("weatherDesc").textContent = info[currentLang];
  document.getElementById("feelsLike").textContent = `${Math.round(c.apparent_temperature)}°`;
  document.getElementById("humidity").textContent = `${Math.round(c.relative_humidity_2m)}%`;
  document.getElementById("wind").textContent = `${Math.round(c.wind_speed_10m)} ${currentLang === "ar" ? "كم/س" : "km/h"}`;

  currentCard.hidden = false;
}

const dayNames = {
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

function renderForecast(data) {
  const strip = document.getElementById("forecastStrip");
  strip.innerHTML = "";

  data.daily.time.forEach((dateStr, i) => {
    const info = getWeatherInfo(data.daily.weather_code[i]);
    const date = new Date(dateStr);
    const dayLabel = dayNames[currentLang][date.getDay()];

    const card = document.createElement("div");
    card.className = "forecast-card";
    card.innerHTML = `
      <div class="forecast-day">${dayLabel}</div>
      <div class="forecast-icon">${info.icon}</div>
      <div class="forecast-high">${Math.round(data.daily.temperature_2m_max[i])}°</div>
      <div class="forecast-low">${Math.round(data.daily.temperature_2m_min[i])}°</div>
    `;
    strip.appendChild(card);
  });

  forecastSection.hidden = false;
}

// ---------- 8) تنسيق اسم المدينة للعرض ----------
function formatCityLabel(place) {
  const parts = [place.name];
  if (place.country) parts.push(place.country);
  return parts.join(", ");
}

// ---------- 9) الدالة الرئيسية: البحث وجلب كل شي ----------
async function loadWeatherFor(cityName) {
  errorMsg.hidden = true;
  currentCard.hidden = true;
  forecastSection.hidden = true;
  loader.hidden = false;

  try {
    const place = await geocodeCity(cityName);
    const weatherData = await fetchWeather(place.latitude, place.longitude);

    renderCurrentWeather(formatCityLabel(place), weatherData);
    renderForecast(weatherData);
  } catch (err) {
    const key = err.message === "CITY_NOT_FOUND" ? "cityNotFound" : "genericError";
    errorMsg.textContent = translations[currentLang][key];
    errorMsg.hidden = false;
  } finally {
    loader.hidden = true;
  }
}

// ---------- 10) الأحداث ----------
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (city) loadWeatherFor(city);
});

// ---------- 11) التحميل الأولي ----------
applyLanguage("ar");
loadWeatherFor("Amman");
