"use client";

import { useEffect, useState } from "react";
import { weatherBrief, type WeatherBrief } from "./companion-weather";
import { getQixiaWeatherClient } from "./qixia-weather-client";
import type { WeatherSnapshot } from "./weather";
import { FKS_STATIC } from "./zion-config";

/** 地图建议板与聊天首屏共用同一份天气结论。 */
export function useWeatherBrief(intervalMs = 5 * 60 * 1000) {
  const [brief, setBrief] = useState<WeatherBrief | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (document.hidden) return;
      try {
        let snapshot: WeatherSnapshot | null;
        if (FKS_STATIC) {
          snapshot = await getQixiaWeatherClient(controller.signal);
        } else {
          const response = await fetch("/api/weather/qixia", {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!response.ok) return;
          snapshot = (await response.json()) as WeatherSnapshot;
        }
        if (controller.signal.aborted || !snapshot) return;
        const next = weatherBrief(snapshot);
        if (next) setBrief(next);
      } catch {
        // 查询不可用时保留上次成功的数据。
      }
    }
    void load();
    const timer = window.setInterval(load, intervalMs);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [intervalMs]);
  return brief;
}
