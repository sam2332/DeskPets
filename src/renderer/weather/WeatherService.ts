import { fetchWeatherApi } from 'openmeteo';

/**
 * Weather codes from Open-Meteo WMO interpretation
 * https://open-meteo.com/en/docs
 */
export enum WeatherCode {
  CLEAR_SKY = 0,
  MAINLY_CLEAR = 1,
  PARTLY_CLOUDY = 2,
  OVERCAST = 3,
  FOG = 45,
  DEPOSITING_RIME_FOG = 48,
  DRIZZLE_LIGHT = 51,
  DRIZZLE_MODERATE = 53,
  DRIZZLE_DENSE = 55,
  FREEZING_DRIZZLE_LIGHT = 56,
  FREEZING_DRIZZLE_DENSE = 57,
  RAIN_SLIGHT = 61,
  RAIN_MODERATE = 63,
  RAIN_HEAVY = 65,
  FREEZING_RAIN_LIGHT = 66,
  FREEZING_RAIN_HEAVY = 67,
  SNOW_SLIGHT = 71,
  SNOW_MODERATE = 73,
  SNOW_HEAVY = 75,
  SNOW_GRAINS = 77,
  RAIN_SHOWERS_SLIGHT = 80,
  RAIN_SHOWERS_MODERATE = 81,
  RAIN_SHOWERS_VIOLENT = 82,
  SNOW_SHOWERS_SLIGHT = 85,
  SNOW_SHOWERS_HEAVY = 86,
  THUNDERSTORM = 95,
  THUNDERSTORM_HAIL_SLIGHT = 96,
  THUNDERSTORM_HAIL_HEAVY = 99,
}

export type WeatherCondition = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog';

export interface WeatherData {
  /** Current weather condition simplified */
  condition: WeatherCondition;
  /** Raw WMO weather code */
  weatherCode: number;
  /** Current temperature in Celsius */
  temperature: number;
  /** Rain amount in mm */
  rain: number;
  /** Snowfall amount in cm */
  snowfall: number;
  /** Intensity 0-1 for particle effects */
  intensity: number;
  /** Last update timestamp */
  lastUpdate: Date;
  /** Location info */
  location: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
}

export interface WeatherServiceConfig {
  /** Latitude for weather lookup */
  latitude: number;
  /** Longitude for weather lookup */
  longitude: number;
  /** Timezone (e.g., 'America/Chicago') */
  timezone: string;
  /** How often to refresh weather data in minutes */
  refreshInterval: number;
}

const DEFAULT_CONFIG: WeatherServiceConfig = {
  latitude: 42.719642,
  longitude: -84.584038,
  timezone: 'America/Chicago',
  refreshInterval: 30, // 30 minutes
};

/**
 * WeatherService fetches real weather data and provides
 * simplified conditions for the garden environment.
 */
export class WeatherService {
  private config: WeatherServiceConfig;
  private weatherData: WeatherData | null = null;
  private refreshTimer: number | null = null;
  private listeners: Set<(weather: WeatherData) => void> = new Set();
  private isRefreshing: boolean = false;

  constructor(config: Partial<WeatherServiceConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Start the weather service and begin fetching data
   */
  async start(): Promise<void> {
    console.log('[WeatherService] Starting...');
    await this.refresh();
    
    // Set up periodic refresh
    this.refreshTimer = window.setInterval(
      () => this.refresh(),
      this.config.refreshInterval * 60 * 1000
    );
  }

  /**
   * Stop the weather service
   */
  stop(): void {
    if (this.refreshTimer !== null) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
    console.log('[WeatherService] Stopped');
  }

  /**
   * Get current weather data
   */
  getCurrentWeather(): WeatherData | null {
    return this.weatherData;
  }

  /**
   * Subscribe to weather updates
   */
  subscribe(callback: (weather: WeatherData) => void): () => void {
    this.listeners.add(callback);
    
    // Immediately notify with current data if available
    if (this.weatherData) {
      callback(this.weatherData);
    }
    
    // Return unsubscribe function
    return () => this.listeners.delete(callback);
  }

  /**
   * Update location for weather lookup
   */
  setLocation(latitude: number, longitude: number, timezone?: string): void {
    this.config.latitude = latitude;
    this.config.longitude = longitude;
    if (timezone) {
      this.config.timezone = timezone;
    }
    
    // Refresh immediately with new location
    this.refresh();
  }

  /**
   * Force a weather refresh
   */
  async refresh(): Promise<void> {
    if (this.isRefreshing) return;
    this.isRefreshing = true;

    try {
      console.log('[WeatherService] Fetching weather data...');
      
      const params = {
        latitude: this.config.latitude,
        longitude: this.config.longitude,
        daily: 'weather_code',
        hourly: ['temperature_2m', 'rain', 'snowfall'],
        current: 'weather_code',
        timezone: this.config.timezone,
        forecast_days: 1,
      };
      
      const url = 'https://api.open-meteo.com/v1/forecast';
      const responses = await fetchWeatherApi(url, params);
      const response = responses[0];
      
      const utcOffsetSeconds = response.utcOffsetSeconds();
      const current = response.current()!;
      const hourly = response.hourly()!;
      
      // Get current hour index for hourly data
      const currentHour = new Date().getHours();
      
      // Extract hourly values
      const temperatures = hourly.variables(0)!.valuesArray()!;
      const rainAmounts = hourly.variables(1)!.valuesArray()!;
      const snowfallAmounts = hourly.variables(2)!.valuesArray()!;
      
      const weatherCode = current.variables(0)!.value();
      const temperature = temperatures[currentHour] ?? temperatures[0];
      const rain = rainAmounts[currentHour] ?? rainAmounts[0];
      const snowfall = snowfallAmounts[currentHour] ?? snowfallAmounts[0];
      
      const condition = this.weatherCodeToCondition(weatherCode);
      const intensity = this.calculateIntensity(weatherCode, rain, snowfall);
      
      this.weatherData = {
        condition,
        weatherCode,
        temperature,
        rain,
        snowfall,
        intensity,
        lastUpdate: new Date(),
        location: {
          latitude: response.latitude(),
          longitude: response.longitude(),
          timezone: response.timezone()!,
        },
      };
      
      console.log('[WeatherService] Weather updated:', {
        condition: this.weatherData.condition,
        temperature: `${this.weatherData.temperature.toFixed(1)}°C`,
        intensity: this.weatherData.intensity.toFixed(2),
      });
      
      // Notify listeners
      this.notifyListeners();
      
    } catch (error) {
      console.error('[WeatherService] Failed to fetch weather:', error);
    } finally {
      this.isRefreshing = false;
    }
  }

  /**
   * Convert WMO weather code to simple condition
   */
  private weatherCodeToCondition(code: number): WeatherCondition {
    if (code === 0) return 'clear';
    if (code <= 3) return 'cloudy';
    if (code >= 45 && code <= 48) return 'fog';
    if (code >= 51 && code <= 67) return 'rain';
    if (code >= 71 && code <= 77) return 'snow';
    if (code >= 80 && code <= 82) return 'rain';
    if (code >= 85 && code <= 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'clear';
  }

  /**
   * Calculate intensity for particle effects (0-1)
   */
  private calculateIntensity(code: number, rain: number, snowfall: number): number {
    // For rain
    if (code >= 51 && code <= 55) return 0.2 + (code - 51) * 0.15; // Drizzle: 0.2-0.5
    if (code >= 61 && code <= 65) return 0.4 + (code - 61) * 0.2; // Rain: 0.4-0.8
    if (code >= 80 && code <= 82) return 0.5 + (code - 80) * 0.25; // Showers: 0.5-1.0
    
    // For snow
    if (code >= 71 && code <= 75) return 0.3 + (code - 71) * 0.15; // Snow: 0.3-0.6
    if (code >= 85 && code <= 86) return 0.5 + (code - 85) * 0.3; // Snow showers: 0.5-0.8
    
    // For storms
    if (code >= 95) return 0.8 + (code - 95) * 0.05; // Storms: 0.8-1.0
    
    // Use actual precipitation values as fallback
    if (rain > 0) return Math.min(rain / 10, 1);
    if (snowfall > 0) return Math.min(snowfall / 5, 1);
    
    return 0;
  }

  /**
   * Notify all listeners of weather update
   */
  private notifyListeners(): void {
    if (!this.weatherData) return;
    
    for (const listener of this.listeners) {
      try {
        listener(this.weatherData);
      } catch (error) {
        console.error('[WeatherService] Listener error:', error);
      }
    }
  }
}

// Singleton instance
let weatherServiceInstance: WeatherService | null = null;

export function getWeatherService(): WeatherService {
  if (!weatherServiceInstance) {
    weatherServiceInstance = new WeatherService();
  }
  return weatherServiceInstance;
}

export function initWeatherService(config?: Partial<WeatherServiceConfig>): WeatherService {
  weatherServiceInstance = new WeatherService(config);
  return weatherServiceInstance;
}
