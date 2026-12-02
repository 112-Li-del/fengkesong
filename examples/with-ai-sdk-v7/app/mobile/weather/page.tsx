import { WeatherDashboard } from "@/components/weather/weather-dashboard";

export default function MobileWeatherPage() {
  return (
    <main className="mobile-weather">
      <WeatherDashboard standalone />
    </main>
  );
}
