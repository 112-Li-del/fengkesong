import type { Place } from "@/components/map/amap-types";

export function mobileSpotHref({ name, location }: Place) {
  const params = new URLSearchParams({
    spot: name,
    lng: String(location.lng),
    lat: String(location.lat),
  });
  return `/mobile/map?${params}`;
}
