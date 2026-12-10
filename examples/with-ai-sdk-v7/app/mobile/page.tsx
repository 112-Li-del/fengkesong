import { ArrowUpRight, BookOpen, ChevronRight, Map, Route } from "lucide-react";
import Link from "next/link";
import { getMapPlaceKnowledge } from "@/lib/map-search";
import { facilityPlaces, scenicPlaces } from "@/lib/qixia-map";
import { MobileBanner } from "./mobile-banner";
import { mobileSpotHref } from "./spot-preview";
import { SpotCover } from "./spot-cover";
import { MobileWeatherLink } from "./mobile-weather-link";

const featuredSpots = [
  { name: "栖霞古寺", label: "古寺建筑", photo: "毗卢宝殿前院" },
  { name: "千佛岩", label: "石窟造像", photo: "Statue1 of Qianfoya Nanjing" },
  { name: "彩虹明镜", label: "山水湖景", photo: "Lake at Qixia Mountain" },
] as const;

const popularSpots = featuredSpots.flatMap(({ name, label, photo }) =>
  scenicPlaces
    .filter((place) => place.name === name)
    .map((place) => ({ place, label, photo })),
);
const routeStart = facilityPlaces.find((place) => place.name === "西门售票处");
const routeStops = ["山门", "彩虹明镜", "栖霞古寺", "千佛岩", "凤翔峰"];

export default function MobileOverviewPage() {
  return (
    <main
      className="mobile-content mobile-overview"
      aria-label="栖霞山智慧导览"
    >
      <MobileBanner />
      <nav className="mobile-overview-features" aria-label="游览功能">
        <Link href="/mobile/map" className="mobile-overview-primary">
          <Map size={20} aria-hidden="true" />
          打开导览地图
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
        <Link href="/mobile/spots" className="mobile-overview-feature">
          <BookOpen size={20} aria-hidden="true" />
          <span className="mobile-overview-feature-label">
            <strong>景点讲解</strong>
            <small>听千年典故</small>
          </span>
        </Link>
        <MobileWeatherLink />
      </nav>
      <section
        className="mobile-overview-section"
        aria-labelledby="popular-spots"
      >
        <div className="mobile-overview-section-heading">
          <h2 id="popular-spots">必游胜境推荐</h2>
          <Link href="/mobile/spots">
            全部景点 <ChevronRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="mobile-popular-spots">
          {popularSpots.map(({ place, label, photo }) => (
            <Link
              key={place.id}
              href={mobileSpotHref(place)}
              className="mobile-popular-spot"
            >
              <SpotCover
                loading="eager"
                photo={getMapPlaceKnowledge(place)?.images?.find((image) =>
                  image.title.includes(photo),
                )}
              />
              <span>
                <span>
                  <strong>{place.name}</strong>
                  <small>{label}</small>
                </span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="mobile-overview-section" aria-labelledby="easy-route">
        <h2 id="easy-route">经典赏枫路线</h2>
        <Link
          className="mobile-route-card"
          href={routeStart ? mobileSpotHref(routeStart) : "/mobile/map"}
        >
          <span className="mobile-route-icon">
            <Route size={23} aria-hidden="true" />
          </span>
          <span>
            <strong>经典赏枫半日游</strong>
            <span className="mobile-route-effort">约 2.5 小时 · 中等强度</span>
            <small className="mobile-route-stops">
              {routeStops.map((stop, index) => (
                <span key={stop}>{index === 0 ? stop : `→ ${stop}`}</span>
              ))}
            </small>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
