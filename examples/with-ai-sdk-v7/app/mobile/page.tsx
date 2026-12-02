import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CloudSun,
  Map,
  Megaphone,
  Route,
} from "lucide-react";
import Link from "next/link";
import { getMapPlaceKnowledge } from "@/lib/map-search";
import { facilityPlaces, scenicPlaces } from "@/lib/qixia-map";
import { MobileBanner } from "./mobile-banner";
import { mobileSpotHref } from "./spot-preview";
import { SpotCover } from "./spot-cover";

const features = [
  {
    title: "景点讲解",
    subtitle: "千年典故",
    href: "/mobile/spots",
    Icon: BookOpen,
    color: "rust",
  },
  {
    title: "实时地图",
    subtitle: "手绘导览",
    href: "/mobile/map",
    Icon: Map,
    color: "jade",
  },
  {
    title: "山上天气",
    subtitle: "山顶天气",
    href: "/mobile/weather",
    Icon: CloudSun,
    color: "gold",
  },
] as const;

const popularSpots = ["栖霞古寺", "千佛岩", "彩虹明镜"].flatMap((name) =>
  scenicPlaces.filter((place) => place.name === name),
);
const routeStart = facilityPlaces.find((place) => place.name === "西门售票处");

export default function MobileOverviewPage() {
  return (
    <main
      className="mobile-content mobile-overview"
      aria-label="栖霞山智慧导览"
    >
      <MobileBanner />
      <p className="mobile-overview-notice">
        <Megaphone size={19} aria-hidden="true" />
        <span>欢迎使用栖霞山景区 AI 智慧导览，点击下方功能开启游览</span>
      </p>
      <nav className="mobile-overview-features" aria-label="游览功能">
        {features.map(({ title, subtitle, href, Icon, color }) => (
          <Link
            key={href}
            href={href}
            className={`mobile-overview-feature is-${color}`}
          >
            <span className="mobile-overview-feature-icon">
              <Icon size={23} aria-hidden="true" />
            </span>
            <span className="mobile-overview-feature-label">
              <strong>{title}</strong>
              <small>{subtitle}</small>
            </span>
          </Link>
        ))}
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
          {popularSpots.map((place) => (
            <Link
              key={place.id}
              href={mobileSpotHref(place)}
              className="mobile-popular-spot"
            >
              <SpotCover
                loading="eager"
                photo={getMapPlaceKnowledge(place)?.images?.find(
                  (image) => !image.historic,
                )}
              />
              <span>
                {place.name}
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
            <small>山门 → 彩虹明镜 → 栖霞古寺 → 千佛岩 → 凤翔峰</small>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
