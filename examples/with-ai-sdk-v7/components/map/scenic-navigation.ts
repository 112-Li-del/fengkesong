import { mobileScenicOverview, scenicOverview } from "../../lib/scenic-view";
import type { MapAPI, MapInstance, LngLat } from "./amap-types";

export function scenicNavigation(
  map: MapInstance,
  container: HTMLElement,
  MobileBounds?: MapAPI["Bounds"],
) {
  const measureMobile = () =>
    mobileScenicOverview(container.clientWidth, container.clientHeight);
  const measure = () =>
    scenicOverview(
      container.clientWidth,
      container.clientHeight,
      window.matchMedia("(max-width:720px), (max-height:500px)").matches,
    );
  let overview = MobileBounds ? measureMobile() : measure();
  map.clearLimitBounds();
  map.setZooms([2, 20]);
  map.setStatus({ dragEnable: true });
  const fitOverview = (immediately = false) =>
    map.setZoomAndCenter(
      overview.zoom,
      [overview.center.lng, overview.center.lat],
      immediately,
    );
  fitOverview(true);
  const updateMobileBounds = (
    view: ReturnType<typeof mobileScenicOverview>,
  ) => {
    if (!MobileBounds) return;
    const { southwest, northeast } = view;
    map.setZooms([view.zoom, 20]);
    map.setLimitBounds(
      new MobileBounds(
        [southwest.lng, southwest.lat],
        [northeast.lng, northeast.lat],
      ),
    );
  };
  if (MobileBounds) updateMobileBounds(measureMobile());
  return {
    fitOverview,
    reveal(point: LngLat) {
      const pixel = map.lngLatToContainer([point.lng, point.lat]);
      const origin = container.getBoundingClientRect();
      const panel = document
        .querySelector(".map-place-panel:not(.is-collapsed) .map-panel-body")
        ?.getBoundingClientRect();
      const bounds = {
        left: 32,
        top: 60,
        right: container.clientWidth - 40,
        bottom: container.clientHeight - 130,
      };
      let regions = [bounds];
      if (panel) {
        const covered = {
          left: Math.max(bounds.left, panel.left - origin.left - 32),
          top: Math.max(bounds.top, panel.top - origin.top - 32),
          right: Math.min(bounds.right, panel.right - origin.left + 32),
          bottom: Math.min(bounds.bottom, panel.bottom - origin.top + 32),
        };
        if (covered.left < covered.right && covered.top < covered.bottom) {
          regions = [
            { ...bounds, right: covered.left },
            { ...bounds, left: covered.right },
            { ...bounds, bottom: covered.top },
            { ...bounds, top: covered.bottom },
          ];
        }
      }
      regions = regions.filter(
        (rect) => rect.right - rect.left >= 48 && rect.bottom - rect.top >= 48,
      );
      const area = (rect: typeof bounds) =>
        (rect.right - rect.left) * (rect.bottom - rect.top);
      const target = regions.sort((a, b) => area(b) - area(a))[0];
      if (!target) return;
      const targetX = (target.left + target.right) / 2,
        targetY = (target.top + target.bottom) / 2;
      const currentZoom = map.getZoom(10);
      const zoom = Math.max(currentZoom, Math.min(17, overview.zoom + 0.5));
      const ratio = 2 ** (currentZoom - zoom);
      const center = map.containerToLngLat([
        pixel.x - (targetX - container.clientWidth / 2) * ratio,
        pixel.y - (targetY - container.clientHeight / 2) * ratio,
      ]);
      map.setZoomAndCenter(zoom, [center.lng, center.lat]);
    },
    zoomBy(delta: number) {
      map.setZoom(Math.max(2, Math.min(20, map.getZoom(10) + delta)));
    },
    resize() {
      if (MobileBounds) {
        const previous = overview;
        const next = measureMobile();
        map.resize();
        if (
          next.zoom === previous.zoom &&
          next.center.lng === previous.center.lng &&
          next.center.lat === previous.center.lat
        )
          return;
        const wasOverview = map.getZoom(10) <= previous.zoom + 0.01;
        overview = next;
        map.clearLimitBounds();
        map.setZooms([next.zoom, 20]);
        if (wasOverview) fitOverview(true);
        updateMobileBounds(next);
        return;
      }
      overview = measure();
      map.resize();
    },
  };
}
