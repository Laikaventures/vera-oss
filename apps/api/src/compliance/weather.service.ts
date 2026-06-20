import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);

  // Geocode a Portuguese locality to lat/lon using Open-Meteo (free, no key)
  async geocode(query: string): Promise<{ lat: number; lon: number } | null> {
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=pt&country=PT`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        return { lat: data.results[0].latitude, lon: data.results[0].longitude };
      }
    } catch (err) {
      this.logger.error(`Geocode failed for "${query}": ${err.message}`);
    }
    return null;
  }

  // Check if severe weather is forecast in the next 24h
  async checkSevereWeather(
    lat: number,
    lon: number,
  ): Promise<{ severe: boolean; reason: string } | null> {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=precipitation_sum,wind_speed_10m_max,weather_code&forecast_days=2&timezone=Europe/Lisbon`;
      const res = await fetch(url);
      const data = await res.json();
      const daily = data.daily;
      if (!daily) return null;

      // Check tomorrow (index 1) or today (index 0)
      const maxPrecip = Math.max(daily.precipitation_sum?.[0] || 0, daily.precipitation_sum?.[1] || 0);
      const maxWind = Math.max(daily.wind_speed_10m_max?.[0] || 0, daily.wind_speed_10m_max?.[1] || 0);

      // Thresholds: heavy rain >25mm/day, strong wind >60km/h
      if (maxPrecip > 25) {
        return { severe: true, reason: `chuva forte prevista (${Math.round(maxPrecip)}mm)` };
      }
      if (maxWind > 60) {
        return { severe: true, reason: `vento forte previsto (${Math.round(maxWind)}km/h)` };
      }
      return { severe: false, reason: '' };
    } catch (err) {
      this.logger.error(`Weather check failed: ${err.message}`);
      return null;
    }
  }
}
