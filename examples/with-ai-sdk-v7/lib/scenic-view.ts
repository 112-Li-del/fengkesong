import type { LngLat } from "../components/map/amap-types";
import { scenicViewport } from "./qixia-map";
import paper from "./qixia-paper-boundary.json";
import title from "./qixia-title-decoration.json";

const worldSize = 256;
const baseFrame = {
  west: 118.953996,
  south: 32.146498,
  east: 118.971714,
  north: 32.159612,
} as const;
export const mobileTitleDecoration = {
  ...title,
  bounds: [118.9705, 32.1632, 118.9801, 32.1661],
};
const mobileFrame = {
  west: Math.min(
    mobileTitleDecoration.bounds[0]!,
    ...paper.path.map(([lng]) => lng!),
  ),
  south: Math.min(
    mobileTitleDecoration.bounds[1]!,
    ...paper.path.map(([, lat]) => lat!),
  ),
  east: Math.max(
    mobileTitleDecoration.bounds[2]!,
    ...paper.path.map(([lng]) => lng!),
  ),
  north: Math.max(
    mobileTitleDecoration.bounds[3]!,
    ...paper.path.map(([, lat]) => lat!),
  ),
};
function project(point: LngLat) {
  const sine = Math.sin((point.lat * Math.PI) / 180);
  return {
    x: (point.lng + 180) / 360,
    y: 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI),
  };
}
function unproject(x: number, y: number): LngLat {
  return {
    lng: x * 360 - 180,
    lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
  };
}
export function clampScenicCenter(point: LngLat): LngLat {
  return {
    lng: Math.max(scenicViewport[0], Math.min(scenicViewport[2], point.lng)),
    lat: Math.max(scenicViewport[1], Math.min(scenicViewport[3], point.lat)),
  };
}
export function clampOverviewCenter(
  point: LngLat,
  zoom: number,
  overview: { center: LngLat; zoom: number },
  width: number,
  height: number,
): LngLat {
  if (zoom <= overview.zoom + 1e-5) return overview.center;
  const base = project(overview.center);
  const next = project(point);
  const baseScale = worldSize * 2 ** overview.zoom;
  const scale = worldSize * 2 ** zoom;
  const dx = (width / baseScale - width / scale) / 2;
  const dy = (height / baseScale - height / scale) / 2;
  return unproject(
    Math.max(base.x - dx, Math.min(base.x + dx, next.x)),
    Math.max(base.y - dy, Math.min(base.y + dy, next.y)),
  );
}
export function scenicOverview(
  width: number,
  height: number,
  compact = width <= 720,
) {
  const padding = compact
    ? { left: 62, right: 62, top: 155, bottom: 175 }
    : { left: 400, right: 80, top: 120, bottom: 135 };
  return fitFrame(baseFrame, width, height, padding);
}

export function mobileScenicOverview(width: number, height: number) {
  const overview = fitFrame(
    mobileFrame,
    width,
    height,
    { left: 22, right: 22, top: 58, bottom: height * 0.35 + 12 },
    true,
  );
  const center = project(overview.center);
  const scale = worldSize * 2 ** overview.zoom;
  const dx = (width / 2 + 4) / scale;
  const dy = (height / 2 + 4) / scale;
  return {
    ...overview,
    southwest: unproject(center.x - dx, center.y + dy),
    northeast: unproject(center.x + dx, center.y - dy),
  };
}

function fitFrame(
  frame: typeof mobileFrame,
  width: number,
  height: number,
  padding: { left: number; right: number; top: number; bottom: number },
  offsetCenter = false,
) {
  const northwest = project({ lng: frame.west, lat: frame.north });
  const southeast = project({ lng: frame.east, lat: frame.south });
  const west = northwest.x,
    east = southeast.x;
  const north = northwest.y,
    south = southeast.y;
  const availableWidth = Math.max(120, width - padding.left - padding.right);
  const availableHeight = Math.max(100, height - padding.top - padding.bottom);
  const zoom = Math.max(
    12,
    Math.min(
      17,
      Math.log2(
        Math.min(
          availableWidth / (east - west),
          availableHeight / (south - north),
        ) / worldSize,
      ),
    ),
  );
  const scale = worldSize * 2 ** zoom;
  const center = unproject(
    (west + east) / 2,
    (north + south) / 2 +
      (offsetCenter ? (padding.bottom - padding.top) / (2 * scale) : 0),
  );
  return { zoom, center };
}
