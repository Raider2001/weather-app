// ===== WEATHER APP CLASS-BASED ARCHITECTURE =====

/**
 * WeatherApp Class - Advanced weather application with API integration
 *
 * LEARNING CONCEPTS DEMONSTRATED:
 * 1. API Integration with fetch() and async/await
 * 2. Error handling and user feedback
 * 3. Local storage for user preferences
 * 4. Dynamic DOM manipulation
 * 5. Event handling and user interactions
 * 6. Date/time formatting and calculations
 * 7. Responsive design patterns
 * 8. Modern JavaScript ES6+ features
 */
class WeatherApp {
  constructor() {
    // API Configuration - Using demo mode for immediate functionality
    this.API_KEY = "demo"; // Demo mode - will use mock data
    this.BASE_URL = "https://api.openweathermap.org/data/2.5";
    this.GEO_URL = "https://api.openweathermap.org/geo/1.0";
    this.DEMO_MODE = true; // Enable demo mode for learning

    // App State
    this.currentWeatherData = null;
    this.forecastData = null;
    this.currentUnit = "metric"; // 'metric' for Celsius, 'imperial' for Fahrenheit
    this.recentCities = [];

    // DOM Elements
    this.initializeDOMElements();

    // Initialize the app
    this.init();
  }

  /**
   * Initialize DOM element references
   */
  initializeDOMElements() {
    // Form elements
    this.searchForm = document.getElementById("searchForm");
    this.cityInput = document.getElementById("cityInput");
    this.searchBtn = document.getElementById("searchBtn");
    this.locationBtn = document.getElementById("locationBtn");

    // State containers
    this.loadingContainer = document.getElementById("loadingContainer");
    this.errorContainer = document.getElementById("errorContainer");
    this.weatherContent = document.getElementById("weatherContent");

    // Weather display elements
    this.cityName = document.getElementById("cityName");
    this.countryName = document.getElementById("countryName");
    this.currentTime = document.getElementById("currentTime");
    this.weatherIconLarge = document.getElementById("weatherIconLarge");
    this.temperatureValue = document.getElementById("temperatureValue");
    this.unitToggle = document.getElementById("unitToggle");
    this.weatherMain = document.getElementById("weatherMain");
    this.weatherDescription = document.getElementById("weatherDescription");
    this.feelsLike = document.getElementById("feelsLike");

    // Weather details
    this.windSpeed = document.getElementById("windSpeed");
    this.windDirection = document.getElementById("windDirection");
    this.humidity = document.getElementById("humidity");
    this.visibility = document.getElementById("visibility");
    this.pressure = document.getElementById("pressure");
    this.sunrise = document.getElementById("sunrise");
    this.sunset = document.getElementById("sunset");

    // Forecast containers
    this.forecastContainer = document.getElementById("forecastContainer");
    this.hourlyContainer = document.getElementById("hourlyContainer");

    // Recent cities
    this.recentCitiesSection = document.getElementById("recentCitiesSection");
    this.recentCitiesContainer = document.getElementById(
      "recentCitiesContainer"
    );

    // Error elements
    this.errorMessage = document.getElementById("errorMessage");
    this.retryBtn = document.getElementById("retryBtn");

    // Background
    this.weatherBackground = document.getElementById("weatherBackground");
  }

  /**
   * Initialize the application
   */
  async init() {
    console.log("🌤️ Weather App initializing...");

    // Load user preferences
    this.loadUserPreferences();

    // Set up event listeners
    this.setupEventListeners();

    // In demo mode, start with a default city
    if (this.DEMO_MODE) {
      this.getWeatherByCity("New York");
    } else {
      // Try to get user's location weather by default
      if (navigator.geolocation) {
        this.getUserLocationWeather();
      } else {
        // Default to a popular city if geolocation not available
        this.getWeatherByCity("New York");
      }
    }

    // Update time every minute
    this.startTimeUpdater();

    console.log("✅ Weather App initialized successfully!");
  }

  /**
   * Set up event listeners
   */
  setupEventListeners() {
    // Search form submission
    this.searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleCitySearch();
    });

    // Use location button
    this.locationBtn.addEventListener("click", () => {
      this.getUserLocationWeather();
    });

    // Temperature unit toggle
    this.unitToggle.addEventListener("click", () => {
      this.toggleTemperatureUnit();
    });

    // Retry button
    this.retryBtn.addEventListener("click", () => {
      this.hideError();
      const lastCity = this.recentCities[0];
      if (lastCity) {
        this.getWeatherByCity(lastCity);
      } else {
        this.getUserLocationWeather();
      }
    });

    // City input suggestions (Enter key)
    this.cityInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.handleCitySearch();
      }
    });
  }

  /**
   * Handle city search from form
   */
  async handleCitySearch() {
    const city = this.cityInput.value.trim();

    if (!city) {
      this.showError("Please enter a city name");
      return;
    }

    await this.getWeatherByCity(city);
    this.cityInput.value = ""; // Clear input after search
  }

  /**
   * Get weather data by city name
   * @param {string} cityName - Name of the city
   */
  async getWeatherByCity(cityName) {
    try {
      this.showLoading();

      if (this.DEMO_MODE) {
        // Demo mode - use mock data
        await this.loadDemoWeather(cityName);
        return;
      }

      // First, get coordinates for the city
      const geoData = await this.getCoordinatesByCity(cityName);

      if (!geoData || geoData.length === 0) {
        throw new Error(
          `City "${cityName}" not found. Please check the spelling and try again.`
        );
      }

      const { lat, lon, name, country } = geoData[0];

      // Get weather data using coordinates
      await this.getWeatherByCoordinates(lat, lon, name, country);

      // Add to recent cities
      this.addToRecentCities(`${name}, ${country}`);
    } catch (error) {
      console.error("Error fetching weather by city:", error);
      this.showError(error.message);
    }
  }

  /**
   * Get coordinates by city name
   * @param {string} cityName - Name of the city
   * @returns {Promise<Array>} - Array of location data
   */
  async getCoordinatesByCity(cityName) {
    const url = `${this.GEO_URL}/direct?q=${encodeURIComponent(
      cityName
    )}&limit=1&appid=${this.API_KEY}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to find city. Status: ${response.status}`);
    }

    return await response.json();
  }

  /**
   * Get user's location and fetch weather
   */
  getUserLocationWeather() {
    if (this.DEMO_MODE) {
      // Demo mode - use default city weather
      this.loadDemoWeather("Your Location");
      return;
    }

    if (!navigator.geolocation) {
      this.showError("Geolocation is not supported by your browser");
      return;
    }

    this.showLoading();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await this.getWeatherByCoordinates(latitude, longitude);
      },
      (error) => {
        console.error("Geolocation error:", error);
        let errorMessage = "Unable to get your location. ";

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage += "Please enable location access and try again.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage += "Location information is unavailable.";
            break;
          case error.TIMEOUT:
            errorMessage += "Location request timed out.";
            break;
          default:
            errorMessage += "An unknown error occurred.";
            break;
        }

        this.showError(errorMessage);
        // Fallback to default city
        this.getWeatherByCity("New York");
      },
      {
        timeout: 10000,
        enableHighAccuracy: true,
      }
    );
  }

  /**
   * Get weather data by coordinates
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @param {string} cityName - Optional city name
   * @param {string} country - Optional country name
   */
  async getWeatherByCoordinates(lat, lon, cityName = null, country = null) {
    try {
      this.showLoading();

      // Fetch current weather and 5-day forecast in parallel
      const [currentResponse, forecastResponse] = await Promise.all([
        fetch(
          `${this.BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=${this.currentUnit}`
        ),
        fetch(
          `${this.BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=${this.currentUnit}`
        ),
      ]);

      if (!currentResponse.ok || !forecastResponse.ok) {
        throw new Error("Failed to fetch weather data from server");
      }

      const currentData = await currentResponse.json();
      const forecastData = await forecastResponse.json();

      // Store data
      this.currentWeatherData = currentData;
      this.forecastData = forecastData;

      // Update UI
      this.updateCurrentWeather(currentData);
      this.updateWeatherDetails(currentData);
      this.updateForecast(forecastData);
      this.updateHourlyForecast(forecastData);
      this.updateWeatherBackground(
        currentData.weather[0].main,
        currentData.weather[0].icon
      );

      // Show weather content
      this.showWeatherContent();

      console.log("✅ Weather data updated successfully");
    } catch (error) {
      console.error("Error fetching weather data:", error);
      this.showError(
        "Failed to load weather data. Please check your internet connection and try again."
      );
    }
  }

  /**
   * Update current weather display
   * @param {Object} data - Current weather data
   */
  updateCurrentWeather(data) {
    // Location info
    this.cityName.textContent = data.name;
    this.countryName.textContent = data.sys.country;

    // Temperature
    this.temperatureValue.textContent = Math.round(data.main.temp);
    this.feelsLike.textContent = `${Math.round(data.main.feels_like)}°`;

    // Weather info
    this.weatherMain.textContent = data.weather[0].main;
    this.weatherDescription.textContent = data.weather[0].description;
    this.weatherIconLarge.textContent = this.getWeatherIcon(
      data.weather[0].icon
    );

    // Update current time
    this.updateCurrentTime(data.timezone);
  }

  /**
   * Update weather details grid
   * @param {Object} data - Current weather data
   */
  updateWeatherDetails(data) {
    // Wind
    this.windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`; // Convert m/s to km/h
    this.windDirection.textContent = this.getWindDirection(data.wind.deg);

    // Other details
    this.humidity.textContent = `${data.main.humidity}%`;
    this.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    this.pressure.textContent = `${data.main.pressure} hPa`;

    // Sunrise & Sunset
    this.sunrise.textContent = this.formatTime(data.sys.sunrise, data.timezone);
    this.sunset.textContent = this.formatTime(data.sys.sunset, data.timezone);
  }

  /**
   * Update 5-day forecast
   * @param {Object} data - Forecast data
   */
  updateForecast(data) {
    // Group forecast data by day
    const dailyForecasts = this.groupForecastByDay(data.list);

    // Clear existing forecast
    this.forecastContainer.innerHTML = "";

    // Create forecast cards for next 5 days
    dailyForecasts.slice(0, 5).forEach((dayData, index) => {
      const forecastCard = this.createForecastCard(dayData, index === 0);
      this.forecastContainer.appendChild(forecastCard);
    });
  }

  /**
   * Update hourly forecast
   * @param {Object} data - Forecast data
   */
  updateHourlyForecast(data) {
    // Clear existing hourly forecast
    this.hourlyContainer.innerHTML = "";

    // Show next 8 hours (every 3 hours from API)
    data.list.slice(0, 8).forEach((hourData) => {
      const hourlyCard = this.createHourlyCard(hourData);
      this.hourlyContainer.appendChild(hourlyCard);
    });
  }

  /**
   * Create forecast card element
   * @param {Object} dayData - Day forecast data
   * @param {boolean} isToday - Whether this is today's forecast
   * @returns {HTMLElement} - Forecast card element
   */
  createForecastCard(dayData, isToday) {
    const card = document.createElement("div");
    card.className = "forecast-card";

    const date = new Date(dayData.dt * 1000);
    const dayName = isToday
      ? "Today"
      : date.toLocaleDateString("en-US", { weekday: "short" });

    card.innerHTML = `
            <div class="forecast-day">${dayName}</div>
            <div class="forecast-icon">${this.getWeatherIcon(
              dayData.weather[0].icon
            )}</div>
            <div class="forecast-desc">${dayData.weather[0].main}</div>
            <div class="forecast-temps">
                <span class="temp-high">${Math.round(
                  dayData.main.temp_max
                )}°</span>
                <span class="temp-low">${Math.round(
                  dayData.main.temp_min
                )}°</span>
            </div>
        `;

    return card;
  }

  /**
   * Create hourly card element
   * @param {Object} hourData - Hour forecast data
   * @returns {HTMLElement} - Hourly card element
   */
  createHourlyCard(hourData) {
    const card = document.createElement("div");
    card.className = "hourly-card";

    const time = new Date(hourData.dt * 1000);
    const timeString = time.toLocaleTimeString("en-US", {
      hour: "numeric",
      hour12: true,
    });

    card.innerHTML = `
            <div class="hourly-time">${timeString}</div>
            <div class="hourly-icon">${this.getWeatherIcon(
              hourData.weather[0].icon
            )}</div>
            <div class="hourly-temp">${Math.round(hourData.main.temp)}°</div>
            <div class="hourly-desc">${hourData.weather[0].main}</div>
        `;

    return card;
  }

  /**
   * Group forecast data by day
   * @param {Array} forecastList - List of forecast data
   * @returns {Array} - Array of daily forecast data
   */
  groupForecastByDay(forecastList) {
    const dailyData = {};

    forecastList.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const dayKey = date.toDateString();

      if (!dailyData[dayKey]) {
        dailyData[dayKey] = {
          dt: item.dt,
          weather: item.weather,
          main: {
            temp_min: item.main.temp,
            temp_max: item.main.temp,
          },
        };
      } else {
        // Update min/max temperatures
        dailyData[dayKey].main.temp_min = Math.min(
          dailyData[dayKey].main.temp_min,
          item.main.temp
        );
        dailyData[dayKey].main.temp_max = Math.max(
          dailyData[dayKey].main.temp_max,
          item.main.temp
        );
      }
    });

    return Object.values(dailyData);
  }

  /**
   * Update weather background based on conditions
   * @param {string} weatherMain - Main weather condition
   * @param {string} icon - Weather icon code
   */
  updateWeatherBackground(weatherMain, icon) {
    // Remove existing weather classes
    this.weatherBackground.className = "weather-background";

    // Determine background based on weather and time
    let bgClass = "weather-bg-default";

    if (icon.includes("n")) {
      // Night time
      bgClass = "weather-bg-clear-night";
    } else {
      // Day time
      switch (weatherMain.toLowerCase()) {
        case "clear":
          bgClass = "weather-bg-sunny";
          break;
        case "clouds":
          bgClass = "weather-bg-cloudy";
          break;
        case "rain":
        case "drizzle":
        case "thunderstorm":
          bgClass = "weather-bg-rainy";
          break;
        case "snow":
          bgClass = "weather-bg-snowy";
          break;
        default:
          bgClass = "weather-bg-default";
      }
    }

    this.weatherBackground.classList.add(bgClass);
  }

  /**
   * Toggle temperature unit between Celsius and Fahrenheit
   */
  async toggleTemperatureUnit() {
    this.currentUnit = this.currentUnit === "metric" ? "imperial" : "metric";

    // Update button text
    this.unitToggle.textContent = this.currentUnit === "metric" ? "°F" : "°C";

    // Update temperature unit display
    const unitDisplay = document.querySelector(".temperature-unit");
    if (unitDisplay) {
      unitDisplay.textContent = this.currentUnit === "metric" ? "°C" : "°F";
    }

    // Save preference
    this.saveUserPreferences();

    // Refresh weather data with new unit
    if (this.currentWeatherData) {
      const { coord } = this.currentWeatherData;
      await this.getWeatherByCoordinates(coord.lat, coord.lon);
    }
  }

  /**
   * Add city to recent searches
   * @param {string} cityName - Name of the city
   */
  addToRecentCities(cityName) {
    // Remove if already exists
    this.recentCities = this.recentCities.filter((city) => city !== cityName);

    // Add to beginning
    this.recentCities.unshift(cityName);

    // Keep only last 5 cities
    this.recentCities = this.recentCities.slice(0, 5);

    // Save to localStorage
    this.saveUserPreferences();

    // Update UI
    this.updateRecentCities();
  }

  /**
   * Update recent cities display
   */
  updateRecentCities() {
    if (this.recentCities.length === 0) {
      this.recentCitiesSection.classList.add("hidden");
      return;
    }

    this.recentCitiesSection.classList.remove("hidden");
    this.recentCitiesContainer.innerHTML = "";

    this.recentCities.forEach((city) => {
      const cityBtn = document.createElement("button");
      cityBtn.className = "recent-city-btn";
      cityBtn.textContent = city;
      cityBtn.addEventListener("click", () => {
        const cityName = city.split(",")[0]; // Remove country if present
        this.getWeatherByCity(cityName);
      });

      this.recentCitiesContainer.appendChild(cityBtn);
    });
  }

  /**
   * Update current time display
   * @param {number} timezone - Timezone offset in seconds
   */
  updateCurrentTime(timezone) {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const localTime = new Date(utc + timezone * 1000);

    this.currentTime.textContent = localTime.toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  /**
   * Start the time updater interval
   */
  startTimeUpdater() {
    setInterval(() => {
      if (this.currentWeatherData) {
        this.updateCurrentTime(this.currentWeatherData.timezone);
      }
    }, 60000); // Update every minute
  }

  /**
   * Get weather icon emoji
   * @param {string} iconCode - Weather icon code from API
   * @returns {string} - Weather emoji
   */
  getWeatherIcon(iconCode) {
    const iconMap = {
      "01d": "☀️", // clear sky day
      "01n": "🌙", // clear sky night
      "02d": "⛅", // few clouds day
      "02n": "☁️", // few clouds night
      "03d": "☁️", // scattered clouds
      "03n": "☁️", // scattered clouds
      "04d": "☁️", // broken clouds
      "04n": "☁️", // broken clouds
      "09d": "🌧️", // shower rain
      "09n": "🌧️", // shower rain
      "10d": "🌦️", // rain day
      "10n": "🌧️", // rain night
      "11d": "⛈️", // thunderstorm
      "11n": "⛈️", // thunderstorm
      "13d": "❄️", // snow
      "13n": "❄️", // snow
      "50d": "🌫️", // mist
      "50n": "🌫️", // mist
    };

    return iconMap[iconCode] || "🌤️";
  }

  /**
   * Get wind direction text
   * @param {number} degrees - Wind direction in degrees
   * @returns {string} - Wind direction text
   */
  getWindDirection(degrees) {
    const directions = [
      "N",
      "NNE",
      "NE",
      "ENE",
      "E",
      "ESE",
      "SE",
      "SSE",
      "S",
      "SSW",
      "SW",
      "WSW",
      "W",
      "WNW",
      "NW",
      "NNW",
    ];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  }

  /**
   * Format timestamp to time string
   * @param {number} timestamp - Unix timestamp
   * @param {number} timezone - Timezone offset in seconds
   * @returns {string} - Formatted time string
   */
  formatTime(timestamp, timezone) {
    const date = new Date((timestamp + timezone) * 1000);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    });
  }

  /**
   * Show loading state
   */
  showLoading() {
    this.loadingContainer.classList.remove("hidden");
    this.errorContainer.classList.add("hidden");
    this.weatherContent.classList.add("hidden");
  }

  /**
   * Show error state
   * @param {string} message - Error message to display
   */
  showError(message) {
    this.errorMessage.textContent = message;
    this.errorContainer.classList.remove("hidden");
    this.loadingContainer.classList.add("hidden");
    this.weatherContent.classList.add("hidden");
  }

  /**
   * Hide error state
   */
  hideError() {
    this.errorContainer.classList.add("hidden");
  }

  /**
   * Show weather content
   */
  showWeatherContent() {
    this.weatherContent.classList.remove("hidden");
    this.loadingContainer.classList.add("hidden");
    this.errorContainer.classList.add("hidden");
    this.updateRecentCities();
  }

  /**
   * Load demo weather data (for learning without API key)
   * @param {string} cityName - Name of the city to simulate
   */
  async loadDemoWeather(cityName) {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Demo weather data that changes based on city
    const demoWeatherData = this.getDemoWeatherData(cityName);
    const demoForecastData = this.getDemoForecastData();

    // Store demo data
    this.currentWeatherData = demoWeatherData;
    this.forecastData = demoForecastData;

    // Update UI with demo data
    this.updateCurrentWeather(demoWeatherData);
    this.updateWeatherDetails(demoWeatherData);
    this.updateForecast(demoForecastData);
    this.updateHourlyForecast(demoForecastData);
    this.updateWeatherBackground(
      demoWeatherData.weather[0].main,
      demoWeatherData.weather[0].icon
    );

    // Add to recent cities
    this.addToRecentCities(cityName);

    // Show weather content
    this.showWeatherContent();

    console.log("✅ Demo weather data loaded for:", cityName);
  }

  /**
   * Get demo weather data based on city
   * @param {string} cityName - Name of the city
   * @returns {Object} - Mock weather data
   */
  getDemoWeatherData(cityName) {
    const cities = {
      "new york": { temp: 22, condition: "Clear", icon: "01d", country: "US" },
      london: { temp: 15, condition: "Clouds", icon: "03d", country: "GB" },
      tokyo: { temp: 25, condition: "Clear", icon: "01d", country: "JP" },
      paris: { temp: 18, condition: "Rain", icon: "10d", country: "FR" },
      sydney: { temp: 28, condition: "Clear", icon: "01d", country: "AU" },
      "your location": {
        temp: 20,
        condition: "Clear",
        icon: "01d",
        country: "US",
      },
    };

    const cityKey = cityName.toLowerCase();
    const cityData = cities[cityKey] || cities["new york"];

    return {
      name: cityName.charAt(0).toUpperCase() + cityName.slice(1),
      sys: {
        country: cityData.country,
        sunrise: 1632556800,
        sunset: 1632600000,
      },
      main: {
        temp: cityData.temp,
        feels_like: cityData.temp + 2,
        temp_min: cityData.temp - 3,
        temp_max: cityData.temp + 5,
        humidity: 65,
        pressure: 1013,
      },
      weather: [
        {
          main: cityData.condition,
          description: cityData.condition.toLowerCase(),
          icon: cityData.icon,
        },
      ],
      wind: { speed: 5.5, deg: 230 },
      visibility: 10000,
      coord: { lat: 40.7128, lon: -74.006 },
      timezone: -14400,
    };
  }

  /**
   * Get demo forecast data
   * @returns {Object} - Mock forecast data
   */
  getDemoForecastData() {
    const now = Date.now() / 1000;
    const forecastList = [];

    // Generate 5 days of 3-hour forecasts
    for (let i = 0; i < 40; i++) {
      const time = now + i * 3 * 3600; // 3 hours apart
      const temp = 20 + Math.sin(i / 8) * 10; // Varying temperature

      forecastList.push({
        dt: time,
        main: {
          temp: temp,
          temp_min: temp - 2,
          temp_max: temp + 2,
        },
        weather: [
          {
            main: i % 3 === 0 ? "Rain" : "Clear",
            description: i % 3 === 0 ? "light rain" : "clear sky",
            icon: i % 3 === 0 ? "10d" : "01d",
          },
        ],
      });
    }

    return { list: forecastList };
  }

  /**
   * Save user preferences to localStorage
   */
  saveUserPreferences() {
    const preferences = {
      unit: this.currentUnit,
      recentCities: this.recentCities,
      lastSaved: new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        "weatherApp_preferences",
        JSON.stringify(preferences)
      );
    } catch (error) {
      console.error("Failed to save preferences:", error);
    }
  }

  /**
   * Load user preferences from localStorage
   */
  loadUserPreferences() {
    try {
      const saved = localStorage.getItem("weatherApp_preferences");
      if (saved) {
        const preferences = JSON.parse(saved);
        this.currentUnit = preferences.unit || "metric";
        this.recentCities = preferences.recentCities || [];

        // Update UI based on loaded preferences
        this.unitToggle.textContent =
          this.currentUnit === "metric" ? "°F" : "°C";

        console.log("📖 Loaded user preferences:", preferences);
      }
    } catch (error) {
      console.error("Failed to load preferences:", error);
    }
  }

  /**
   * Get app statistics (for debugging)
   */
  getStatistics() {
    return {
      currentUnit: this.currentUnit,
      recentCitiesCount: this.recentCities.length,
      recentCities: this.recentCities,
      hasCurrentWeather: !!this.currentWeatherData,
      hasForecastData: !!this.forecastData,
      apiKey: this.API_KEY ? "Set" : "Not Set",
    };
  }
}

// ===== API KEY NOTICE =====
/**
 * IMPORTANT: You need to get a free API key from OpenWeatherMap
 *
 * Steps to get your API key:
 * 1. Go to https://openweathermap.org/api
 * 2. Sign up for a free account
 * 3. Get your API key from the dashboard
 * 4. Replace the API_KEY value in the constructor above
 *
 * Without a valid API key, the weather data won't load!
 */

// ===== APP INITIALIZATION =====
let weatherApp;

document.addEventListener("DOMContentLoaded", () => {
  weatherApp = new WeatherApp();

  // Make it globally available for debugging
  window.weatherApp = weatherApp;

  console.log("🚀 Weather App is ready!");
  console.log(
    '💡 Try typing "weatherApp.getStatistics()" in the browser console'
  );
  console.log("🔑 Remember to add your OpenWeatherMap API key!");
});

// ===== ERROR HANDLING FOR API KEY =====
window.addEventListener("unhandledrejection", (event) => {
  if (
    event.reason &&
    event.reason.message &&
    event.reason.message.includes("401")
  ) {
    console.error(
      "❌ Invalid API Key! Please get a valid key from OpenWeatherMap"
    );
    if (weatherApp) {
      weatherApp.showError(
        "Invalid API key. Please check the console for instructions on how to get a free API key from OpenWeatherMap."
      );
    }
  }
});
