"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import {
  Cloud,
  CloudRain,
  ChevronDown,
  Thermometer,
  Droplets,
  MapPin,
  Navigation,
  RefreshCw,
  Sun,
  Moon,
  Wind,
  Clock3,
  ArrowUpRight,
  AlertCircle,
} from "lucide-react";
import { weatherBrief } from "@/lib/companion-weather";
import type { WeatherSnapshot } from "@/lib/weather";
import { getQixiaWeatherClient } from "@/lib/qixia-weather-client";
import { FKS_STATIC } from "@/lib/zion-config";
import { MagicBento } from "./magic-bento";
import { weatherDetailItems } from "./weather-details";
import "./weather.css";

function number(value: number | null | undefined, digits = 0) {
  return value == null ? "—" : value.toFixed(digits);
}
function timeRange(time: string, seconds: number) {
  const end = new Date(`${time}Z`);
  const start = new Date(end.getTime() - seconds * 1000);
  return `${start.toISOString().slice(11, 16)}–${time.slice(11, 16)}`;
}
function windDirection(degrees: number | null | undefined) {
  return degrees == null
    ? "风向暂无数据"
    : `${["北", "东北", "东", "东南", "南", "西南", "西", "西北"][Math.round(degrees / 45) % 8]}风`;
}
function forecastDaylight(time: string) {
  // Weather timestamps are already in the scenic area's local time.
  const hour = Number.parseInt(time.slice(11, 13), 10);
  return hour >= 0 && hour < 24 ? hour >= 6 && hour < 18 : undefined;
}

function ConditionIcon({
  condition,
  isDay,
  size = 24,
}: {
  condition: string;
  isDay?: boolean | null;
  size?: number;
}) {
  if (/雨|雷/.test(condition))
    return <CloudRain size={size} strokeWidth={1.3} />;
  if (/晴/.test(condition))
    return isDay === false ? (
      <Moon size={size} strokeWidth={1.3} />
    ) : (
      <Sun size={size} strokeWidth={1.3} />
    );
  return <Cloud size={size} strokeWidth={1.3} />;
}

export type WeatherDashboardProps = { standalone?: boolean };

export function WeatherDashboard({
  standalone = false,
}: WeatherDashboardProps) {
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const [slide, setSlide] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDetailsElement>(null);
  const controller = useRef<AbortController | null>(null);
  const refresh = useCallback(async (force = false) => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setRefreshing(true);
    try {
      const data: WeatherSnapshot = FKS_STATIC
        ? ((await getQixiaWeatherClient(next.signal)) ??
          (() => {
            throw new Error("Weather unavailable");
          })())
        : await (async () => {
            const response = await fetch(
              `/api/weather/qixia${force ? "?refresh=1" : ""}`,
              { signal: next.signal, cache: "no-store" },
            );
            if (!response.ok) throw new Error("Weather unavailable");
            return (await response.json()) as WeatherSnapshot;
          })();
      if (data.status !== "success" || !Array.isArray(data.hourly))
        throw new Error("Unexpected location");
      setSnapshot(data);
      setFailed(false);
      setClock(Date.now());
    } catch {
      if (!next.signal.aborted) setFailed(true);
    } finally {
      if (!next.signal.aborted) setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 60000);
    const tick = window.setInterval(() => setClock(Date.now()), 60000);
    const resume = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      controller.current?.abort();
      clearTimeout(initial);
      clearInterval(timer);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [refresh]);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const current = snapshot?.current;
  const hours = snapshot?.hourly?.slice(0, 6) ?? [];
  const old = snapshot
    ? clock - new Date(`${snapshot.current.time}+08:00`).getTime() > 45 * 60000
    : false;
  const dateTime = current?.time.replace("T", " ") ?? "等待气象数据";
  const fetchedTime = snapshot
    ? new Date(snapshot.retrievedAt).toLocaleTimeString("zh-CN", {
        timeZone: "Asia/Shanghai",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
  const slides = current
    ? [
        {
          id: "temp",
          icon: (
            <ConditionIcon
              condition={current.condition}
              isDay={current.isDay ?? null}
              size={14}
            />
          ),
          text: `${number(current.temperature, 1)}°C ${current.condition}`,
        },
        {
          id: "feels",
          icon: <Thermometer size={13} />,
          text: `体感 ${number(current.feelsLike, 1)}°C`,
        },
        {
          id: "humidity",
          icon: <Droplets size={13} />,
          text: `湿度 ${number(current.humidity)}%`,
        },
        {
          id: "wind",
          icon: <Wind size={13} />,
          text:
            current.windSpeed == null
              ? "风速暂无数据"
              : `${number(current.windSpeed, 1)} km/h ${windDirection(current.windDirection)}`,
        },
        {
          id: "rain",
          icon: <CloudRain size={13} />,
          text: `降水 ${number(current.precipitation, 1)}mm`,
        },
      ]
    : [
        {
          id: "wait",
          icon: <Cloud size={13} />,
          text: failed ? "天气暂时不可用" : "正在获取天气",
        },
      ];
  useEffect(() => {
    if (reduced || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % slides.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [slides.length, reduced]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  const items = [
    {
      id: "current",
      className: "weather-current",
      colSpan: 2,
      rowSpan: 2,
      content: (
        <>
          <div className="weather-tile-heading">
            <span>
              <MapPin size={14} />
              {standalone ? "栖霞山 · 凤翔峰附近" : "栖霞山 · 山顶代表点"}
            </span>
            <span className="weather-estimate-badge">
              {snapshot?.provider === "qweather"
                ? standalone
                  ? "当前天气"
                  : "融合实况"
                : standalone
                  ? "天气预报"
                  : "模型预报"}
            </span>
          </div>
          <div className="weather-current-reading">
            <div>
              <span className="weather-big-temperature">
                {number(current?.temperature, 1)}
              </span>
              <span className="weather-big-unit">°C</span>
            </div>
            <div className="weather-main-icon">
              <ConditionIcon
                condition={current?.condition ?? ""}
                isDay={current?.isDay ?? null}
                size={68}
              />
            </div>
          </div>
          <div className="weather-current-description">
            <strong>
              {current?.condition ?? (failed ? "暂时无法获取" : "正在获取天气")}
            </strong>
            <span>体感 {number(current?.feelsLike, 1)}°C</span>
          </div>
          <div className="weather-time">
            <Clock3 size={12} />
            <span>
              {standalone
                ? snapshot?.timeBasis === "retrieved"
                  ? "最近更新"
                  : "天气时刻"
                : snapshot?.timeBasis === "retrieved"
                  ? "获取时间（接口未提供实况时间）"
                  : "数据对应时间"}{" "}
              · {dateTime}
            </span>
          </div>
          {!standalone && (
            <div className="weather-current-foot">
              <span>南京 · 栖霞山</span>
              <span>当地时间 UTC+8</span>
            </div>
          )}
        </>
      ),
    },
    {
      id: "humidity",
      className: standalone ? "mobile-weather-metric" : "",
      content: (
        <>
          <div className="weather-tile-heading">
            <span>相对湿度</span>
            <Droplets size={18} />
          </div>
          <div className="weather-metric">
            {number(current?.humidity)}
            <small>%</small>
          </div>
          <div className="weather-humidity-track">
            <span
              style={{
                width: `${Math.min(100, Math.max(0, current?.humidity ?? 0))}%`,
              }}
            />
          </div>
          {!standalone && (
            <span className="weather-metric-note">与当前温度同一时刻</span>
          )}
        </>
      ),
    },
    {
      id: "wind",
      className: standalone ? "mobile-weather-metric" : "",
      content: (
        <>
          <div className="weather-tile-heading">
            <span>风速</span>
            <Wind size={18} />
          </div>
          <div className="weather-metric">
            {number(current?.windSpeed, 1)}
            <small>km/h</small>
          </div>
          <span className="weather-wind-direction">
            <Navigation
              size={12}
              style={{ transform: `rotate(${current?.windDirection ?? 0}deg)` }}
            />
            {windDirection(current?.windDirection)}
          </span>
        </>
      ),
    },
    {
      id: "rain",
      className: standalone ? "mobile-weather-metric" : "",
      colSpan: 2,
      content: (
        <>
          <div className="weather-tile-heading">
            <span>
              {standalone
                ? "降水量"
                : snapshot?.provider === "qweather"
                  ? "过去一小时降水"
                  : "当前时段降水估算"}
            </span>
            <CloudRain size={18} />
          </div>
          <div className="weather-rain-reading">
            <div className="weather-metric">
              {number(current?.precipitation, 1)}
              <small>mm</small>
            </div>
            {standalone ? (
              <span className="weather-metric-note">
                {snapshot?.provider === "qweather" ? "近一小时" : "当前时段"}
              </span>
            ) : (
              <span>
                {snapshot?.provider === "qweather" &&
                snapshot.timeBasis === "retrieved"
                  ? "近一小时累计，结束时刻未提供"
                  : current?.intervalSeconds
                    ? timeRange(current.time, current.intervalSeconds)
                    : "统计时段待返回"}
                <br />
                {snapshot?.provider === "qweather"
                  ? "融合累计量，非现场雨量计"
                  : "模型累计量，非现场雨量计"}
                {snapshot?.provider === "qweather" && (
                  <>
                    <br />
                    强度 {number(current?.precipitationIntensity, 2)} mm/h ·{" "}
                    {(
                      {
                        rain: "雨",
                        snow: "雪",
                        ice: "冰粒",
                        mixed: "混合降水",
                        none: "无降水",
                        unknown: "类型未知",
                      } as Record<string, string>
                    )[current?.precipitationType ?? ""] ?? "类型暂无"}
                  </>
                )}
              </span>
            )}
          </div>
        </>
      ),
    },
    {
      id: "hourly",
      className: "weather-hourly-card",
      colSpan: 4,
      content: (
        <>
          <div className="weather-tile-heading">
            <span>逐小时预报</span>
            <span className="weather-hourly-label">
              {standalone ? "降水概率" : "具体时段 · 降水概率"}
            </span>
          </div>
          <div className="weather-hourly-list">
            {hours.length ? (
              hours.map((hour) => (
                <div className="weather-hour" key={hour.time}>
                  <span className="weather-hour-range">
                    {hour.time.slice(11, 16)}
                  </span>
                  <ConditionIcon
                    condition={hour.condition}
                    isDay={
                      standalone
                        ? (forecastDaylight(hour.time) ?? hour.isDay)
                        : hour.isDay
                    }
                    size={23}
                  />
                  <strong>{number(hour.temperature, 1)}°</strong>
                  <span className="weather-hour-condition">
                    {hour.condition}
                  </span>
                  {!standalone && (
                    <span className="weather-hour-range">
                      {snapshot?.provider === "qweather"
                        ? "对应预报时段"
                        : timeRange(hour.time, 3600)}
                    </span>
                  )}
                  <span className="weather-hour-rain">
                    <Droplets size={10} />
                    {number(hour.precipitationProbability)}%
                  </span>
                </div>
              ))
            ) : (
              <p className="weather-hourly-empty">
                {failed
                  ? "暂时无法获取逐小时预报，请重试。"
                  : "正在获取逐小时预报…"}
              </p>
            )}
          </div>
          <div className="weather-forecast-note">
            {standalone
              ? "出发前看一眼降水概率，雨天留意湿滑石阶。"
              : snapshot?.provider === "qweather"
                ? "天气与降水概率为对应时段预报，不表示必定下雨。"
                : "温度和天气对应标注时刻；降水概率对应此前一小时，不表示必定下雨。"}
          </div>
        </>
      ),
    },
  ];
  const advice =
    standalone && snapshot
      ? weatherBrief(snapshot, clock)?.items.map((item) => {
          if (item.id === "weather:lapse")
            return {
              ...item,
              title: "山顶风凉，备件外套",
              body: "山门与山顶体感不同，走到观景台时记得添衣。",
            };
          if (item.id === "weather:minutely")
            return {
              ...item,
              body: "随身带伞，下雨时走缓坡并留意湿滑石阶。",
            };
          return item;
        })
      : undefined;
  const dashboard = (
    <section className="qixia-weather-stage" aria-label="栖霞山常驻天气">
      <div className="qixia-weather-wrap">
        <div className="qixia-section-heading">
          <div>
            {!standalone && (
              <div className="qixia-kicker">
                <span /> QIXIA MOUNTAIN
              </div>
            )}
            <h1>山间天气</h1>
            <p>只关注栖霞山附近，让出发多一份把握。</p>
          </div>
          <button
            className="weather-refresh"
            disabled={refreshing}
            onClick={() => void refresh(true)}
            aria-label="刷新栖霞山天气"
          >
            <RefreshCw size={15} className={refreshing ? "is-spinning" : ""} />
            <span>{refreshing ? "更新中" : "刷新"}</span>
          </button>
        </div>
        {(failed || old) && (
          <div className="weather-update-notice" role="status">
            <AlertCircle size={14} />
            {failed
              ? snapshot
                ? standalone
                  ? "先看看上次天气，出发前记得刷新。"
                  : "更新失败，以下保留上次获取的数据，请注意数据时间。"
                : standalone
                  ? "暂时查不到天气，请稍后刷新。"
                  : "天气接口暂时不可用，暂不显示天气数值。"
              : standalone
                ? "山间天气变化快，出发前建议刷新。"
                : "气象数据已超过45分钟，可能已过时，请谨慎参考。"}
          </div>
        )}
        {!standalone && snapshot?.notices?.length ? (
          <div className="weather-update-notice" role="status">
            <AlertCircle size={14} />
            <span>{snapshot.notices.join("；")}</span>
          </div>
        ) : null}
        <MagicBento
          items={[
            ...items.slice(0, 4),
            ...(standalone
              ? [
                  {
                    id: "travel-advice",
                    className: "mobile-weather-advice",
                    content: (
                      <section aria-label="出行建议">
                        <h2>出行建议</h2>
                        {advice ? (
                          <ul>
                            {advice.map((item) => (
                              <li key={item.id}>
                                <strong>{item.title}</strong>
                                <p>{item.body}</p>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p>
                            {failed
                              ? "天气数据暂不可用，请稍后刷新。"
                              : "正在获取天气数据…"}
                          </p>
                        )}
                      </section>
                    ),
                  },
                ]
              : []),
            ...items.slice(4),
            ...weatherDetailItems(snapshot, clock, standalone),
          ]}
        />
        <div className="weather-data-footer">
          <span>
            {standalone ? "最近更新" : "每分钟检查更新 · 最近获取"}{" "}
            {fetchedTime}
            {snapshot?.stale ? " · 上次数据" : ""}
          </span>
          <a
            href={snapshot?.source.url ?? "https://open-meteo.com/"}
            target="_blank"
            rel="noreferrer"
          >
            数据来源 {snapshot?.source.name ?? "等待数据"}{" "}
            <ArrowUpRight size={11} />
          </a>
          <a
            href="https://www.weather.com.cn/weather1dn/10119010112A.shtml"
            target="_blank"
            rel="noreferrer"
          >
            中国天气网 · 景区预报 <ArrowUpRight size={11} />
          </a>
        </div>
        <div className="weather-attributions">
          {snapshot?.attributions?.map((s) =>
            /^https?:\/\//i.test(s) ? (
              <a key={s} href={s} target="_blank" rel="noreferrer">
                {s}
              </a>
            ) : (
              <span key={s}>{s}</span>
            ),
          )}
        </div>
        <p className="weather-truth-note">
          {standalone ? (
            "天气供游览参考，上山请留意现场路况和景区提示。"
          ) : (
            <>
              {snapshot?.provider === "qweather"
                ? "多源融合实况，非景区气象站实测。"
                : "当前天气与预报来自气象模型，非景区气象站实测。"}
              查询位置为凤翔峰附近代表点（32.16043°N，118.96479°E），山门与山顶可能有温差；自动检查不代表上游数据每分钟变化。
            </>
          )}
        </p>
      </div>
    </section>
  );
  if (standalone) return dashboard;

  return (
    <details className="map-weather-panel" ref={panel} open={open}>
      <summary
        className="weather-summary"
        onClick={(event) => {
          event.preventDefault();
          setOpen((prev) => !prev);
        }}
      >
        <span className="weather-summary-icon">
          <ConditionIcon
            condition={current?.condition ?? ""}
            isDay={current?.isDay ?? null}
            size={16}
          />
        </span>
        <span className="weather-summary-title">栖霞山天气</span>
        <div className="weather-ticker">
          <div
            className="weather-ticker-track"
            style={{
              transform: `translateY(-${(slide % slides.length) * 20}px)`,
            }}
          >
            {slides.map((entry) => (
              <div
                className={`weather-ticker-item${slides.length === 1 ? " is-pending" : ""}`}
                key={entry.id}
              >
                {entry.icon}
                <span className="weather-ticker-value">{entry.text}</span>
              </div>
            ))}
          </div>
        </div>
        <ChevronDown size={15} className="weather-summary-chevron" />
      </summary>
      <div className="weather-panel-body">{dashboard}</div>
    </details>
  );
}
