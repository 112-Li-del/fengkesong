"use client";

import { useAui, useAuiState } from "@assistant-ui/react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import type { LngLat, Place } from "@/components/map/amap-types";
import { MapWorkspace } from "@/components/map/map-workspace";
import { GuideChatProvider } from "@/components/history/history-chat";
import { Thread } from "@/components/zh-ui/thread.aui";
import { mapSearchCatalog } from "@/lib/map-search";
import type { SelectedPlaceContext } from "@/lib/place-context";

function readCenter(
  lng: string | null,
  lat: string | null,
): LngLat | undefined {
  if (!lng?.trim() || !lat?.trim()) return undefined;
  const point = { lng: Number(lng), lat: Number(lat) };
  if (Math.abs(point.lng) <= 180 && Math.abs(point.lat) <= 90) return point;
  return undefined;
}

function selectedContext(place: Place): SelectedPlaceContext {
  return {
    name: place.name,
    ...(place.referenceCode ? { referenceCode: place.referenceCode } : {}),
    ...(place.referenceName ? { referenceName: place.referenceName } : {}),
    ...(place.address ? { address: place.address } : {}),
    ...(place.providerId ? { poiId: place.providerId } : {}),
    ...place.location,
  };
}

const chatSizes = [
  { action: "收起问答面板", height: "16cqh", mode: "compact" },
  { action: "恢复问答面板默认高度", height: "33cqh", mode: "default" },
  { action: "展开问答面板", height: "72cqh", mode: "expanded" },
] as const;
const questions = [
  { icon: "🍂", label: "红叶最佳观赏点", text: "哪里红叶最美" },
  { icon: "🗿", label: "千佛岩典故", text: "千佛岩有什么典故" },
  { icon: "🥾", label: "省力游线", text: "推荐省力路线" },
] as const;

function GuideWelcome() {
  return (
    <p className="mobile-guide-welcome">
      欢迎来到栖霞山！点击地图上的景点图标，或点下方问题随时问我~
    </p>
  );
}

function QuickQuestions() {
  const runtime = useAui();
  const disabled = useAuiState(
    (state) => state.thread.isRunning || state.thread.isDisabled,
  );
  return (
    <div className="mobile-guide-prompts" role="group" aria-label="快捷提问">
      {questions.map(({ icon, label, text }) => (
        <button
          key={text}
          type="button"
          disabled={disabled}
          onClick={() =>
            runtime.thread().append({
              role: "user",
              content: [{ type: "text", text }],
            })
          }
        >
          <span aria-hidden="true">{icon}</span> {label}
        </button>
      ))}
    </div>
  );
}

const compactThread = { Welcome: GuideWelcome, BeforeComposer: QuickQuestions };

export function MobileMap() {
  const query = useSearchParams();
  const spot = query.get("spot")?.trim().slice(0, 60) ?? "";
  const lng = query.get("lng");
  const lat = query.get("lat");
  return (
    <MapGuide
      key={JSON.stringify([spot, lng, lat])}
      spot={spot}
      lng={lng}
      lat={lat}
    />
  );
}

function MapGuide({
  spot,
  lng,
  lat,
}: {
  spot: string;
  lng: string | null;
  lat: string | null;
}) {
  const { focus, initialContext } = useMemo(() => {
    const coordinates = readCenter(lng, lat);
    const place = spot
      ? mapSearchCatalog.find(
          (entry) => entry.name === spot || entry.referenceName === spot,
        )
      : undefined;
    const center = coordinates ?? place?.location;
    const initialContext = spot
      ? { ...(place ? selectedContext(place) : { name: spot }), ...center }
      : undefined;
    return {
      focus: center ? { center, ...(place ? { place } : {}) } : undefined,
      initialContext,
    };
  }, [spot, lng, lat]);
  const [sizeIndex, setSizeIndex] = useState(1);
  const size = chatSizes[sizeIndex]!;
  const nextSize = chatSizes[(sizeIndex + 1) % chatSizes.length]!;
  const cycleSize = () =>
    setSizeIndex((index) => (index + 1) % chatSizes.length);
  const ResizeIcon =
    sizeIndex === chatSizes.length - 1 ? ChevronDown : ChevronUp;
  const [context, setContext] = useState(initialContext);
  const currentContext = useRef(initialContext);
  const [simulated, setSimulated] = useState<SelectedPlaceContext>();
  const simulatedContext = useRef<SelectedPlaceContext>(undefined);
  const getSelectedPlace = useCallback(
    () => simulatedContext.current ?? currentContext.current,
    [],
  );
  const onSimulatedArrival = useCallback((place: Place | null) => {
    const next = place
      ? { ...selectedContext(place), simulated: true as const }
      : undefined;
    simulatedContext.current = next;
    setSimulated(next);
  }, []);
  const onPlaceChange = useCallback(
    (place: Place | null) => {
      const next =
        place && place.id !== focus?.place?.id
          ? selectedContext(place)
          : initialContext;
      currentContext.current = next;
      setContext(next);
    },
    [focus, initialContext],
  );

  const visibleContext = simulated ?? context;
  const contextLabel = simulated
    ? `模拟位置 · ${simulated.name}`
    : visibleContext?.name;
  return (
    <main
      className="mobile-map"
      style={{ "--guide-panel-height": size.height } as React.CSSProperties}
    >
      <GuideChatProvider getSelectedPlace={getSelectedPlace}>
        <div className="mobile-map-layer">
          <MapWorkspace
            mobileOverview
            {...(focus ? { focus } : {})}
            onPlaceChange={onPlaceChange}
            onSimulatedArrival={onSimulatedArrival}
          />
        </div>
        <section
          className="mobile-guide-chat"
          data-size={size.mode}
          aria-label="AI 导游问答"
        >
          <button
            className="mobile-guide-chat-handle"
            type="button"
            aria-label={nextSize.action}
            aria-controls="mobile-guide-thread"
            onClick={cycleSize}
          >
            <span aria-hidden="true" />
          </button>
          <header className="mobile-guide-chat-header">
            <div className="mobile-guide-chat-title">
              <span className="mobile-guide-avatar" aria-hidden="true">
                <i className="mobile-guide-avatar-hat" />
                <i className="mobile-guide-avatar-face" />
                <i className="mobile-guide-avatar-robe" />
              </span>
              <div className="mobile-guide-chat-name">
                <h1>AI 导游</h1>
                <span
                  className="mobile-guide-location"
                  role="status"
                  title={contextLabel}
                >
                  {contextLabel}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="mobile-guide-chat-resize"
              aria-label={nextSize.action}
              aria-controls="mobile-guide-thread"
              onClick={cycleSize}
            >
              <ResizeIcon size={19} aria-hidden="true" />
            </button>
          </header>
          <div className="mobile-guide-thread" id="mobile-guide-thread">
            <Thread autoFocus={false} components={compactThread} />
          </div>
        </section>
      </GuideChatProvider>
    </main>
  );
}
