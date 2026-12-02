import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MobileNavigation } from "./mobile-navigation";
import "./mobile.css";

export const metadata: Metadata = {
  title: "栖霞山智慧导览",
  icons: { icon: { url: "/landmarks/红枫林.png", type: "image/png" } },
};

export default function MobileLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mobile-preview">
      <div className="mobile-guide">
        <MobileNavigation />
        <div className="mobile-guide-content">{children}</div>
      </div>
    </div>
  );
}
