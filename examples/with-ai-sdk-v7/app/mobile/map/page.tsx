import { Suspense } from "react";
import { MobileMap } from "./mobile-map";

export default function MobileMapPage() {
  return (
    <Suspense fallback={<main className="mobile-content">正在加载地图…</main>}>
      <MobileMap />
    </Suspense>
  );
}
