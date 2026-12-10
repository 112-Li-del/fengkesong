"use client";

import { ChevronLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

const titles: Record<string, string> = {
  "/mobile/map": "实时地图",
  "/mobile/spots": "景点讲解",
  "/mobile/weather": "山上天气",
};

export function MobileNavigation() {
  const pathname = usePathname().replace(/\/$/, "");
  const router = useRouter();
  const title = titles[pathname];

  return (
    <header className="mobile-guide-nav" aria-label="导览导航">
      {title && (
        <button
          className="mobile-guide-back"
          type="button"
          onClick={() => router.push("/mobile")}
        >
          <ChevronLeft size={19} aria-hidden="true" />
          返回
        </button>
      )}
      <span className="mobile-guide-nav-title" data-home={!title}>
        {title ?? "南京 · 栖霞山"}
      </span>
      <span className="mobile-guide-capsule" aria-hidden="true">
        <span className="mobile-capsule-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="mobile-capsule-divider" />
        <span className="mobile-capsule-ring" />
      </span>
    </header>
  );
}
