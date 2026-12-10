"use client";

import { CloudSun } from "lucide-react";
import Link from "next/link";
import { useWeatherBrief } from "@/lib/use-weather-brief";

export function MobileWeatherLink() {
  const weather = useWeatherBrief();
  return (
    <Link href="/mobile/weather" className="mobile-overview-feature">
      <CloudSun size={21} aria-hidden="true" />
      <span className="mobile-overview-feature-label">
        <strong>山上天气</strong>
        <small>{weather?.current ?? "查看实况"}</small>
      </span>
    </Link>
  );
}
