"use client";

import { useAui, useAuiState } from "@assistant-ui/react";
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { LngLat, Place } from "@/components/map/amap-types";
import {
  CompanionBoard,
  type CompanionBoardProps,
} from "@/components/map/companion-board";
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

type GuideSize = "compact" | "default" | "expanded";
const questions = [
  { label: "红叶最佳观赏点", text: "哪里红叶最美" },
  { label: "千佛岩典故", text: "千佛岩有什么典故" },
  { label: "省力游线", text: "推荐省力路线" },
] as const;
const GuideQuestion = createContext<string | undefined>(undefined);

function placeQuestion(name: string) {
  return name === "千佛岩" ? "千佛岩的石刻有什么看点？" : `${name}有什么看点？`;
}

function GuideWelcome() {
  return (
    <p className="mobile-guide-welcome">
      欢迎来到栖霞山！点击地图上的景点图标，或点下方问题随时问我~
    </p>
  );
}

function QuickQuestions() {
  const runtime = useAui();
  const suggested = useContext(GuideQuestion);
  const prompts = suggested
    ? [{ label: suggested, text: suggested }, ...questions]
    : questions;
  const disabled = useAuiState(
    (state) => state.thread.isRunning || state.thread.isDisabled,
  );
  return (
    <div className="mobile-guide-prompts" role="group" aria-label="快捷提问">
      {prompts.map(({ label, text }) => (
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
          {label}
        </button>
      ))}
    </div>
  );
}

const compactThread = { Welcome: GuideWelcome, BeforeComposer: QuickQuestions };

function GuidePanel({
  companion,
  context,
  simulated,
}: {
  companion: CompanionBoardProps;
  context: SelectedPlaceContext | undefined;
  simulated: boolean;
}) {
  const [size, setSize] = useState<GuideSize>("compact");
  const compact = size === "compact";
  const expanded = size === "expanded";
  const ToggleIcon = compact ? ChevronUp : ChevronDown;
  const ResizeIcon = expanded ? Minimize2 : Maximize2;
  const VoiceIcon = companion.voiceEnabled ? Volume2 : VolumeX;
  const nearby = companion.suggestions.find(({ kind }) => kind !== "facility");
  const place = context?.name ?? nearby?.placeName;
  const question = place ? placeQuestion(place) : undefined;

  return (
    <section
      className="mobile-guide-chat"
      data-size={size}
      aria-label="霞宝问答"
    >
      <header className="mobile-guide-chat-header">
        <button
          className="mobile-guide-chat-toggle"
          type="button"
          aria-expanded={!compact}
          aria-controls="mobile-guide-thread"
          onClick={() => setSize(compact ? "default" : "compact")}
        >
          <span className="mobile-guide-avatar" aria-hidden="true">
            <i className="mobile-guide-avatar-hat" />
            <i className="mobile-guide-avatar-face" />
            <i className="mobile-guide-avatar-robe" />
          </span>
          <span className="mobile-guide-chat-name">
            <strong>{compact ? "问霞宝" : "霞宝"}</strong>
            <span className="mobile-guide-location" title={question}>
              {compact
                ? (question ?? "问景点、赏枫和步行路线")
                : simulated
                  ? `模拟位置 · ${place}`
                  : (place ?? "栖霞山导游")}
            </span>
          </span>
          <ToggleIcon size={18} aria-hidden="true" />
        </button>
        {!compact && (
          <>
            <button
              type="button"
              className="mobile-guide-chat-action"
              aria-label={
                companion.voiceEnabled ? "关闭语音播报" : "开启语音播报"
              }
              onClick={companion.onToggleVoice}
            >
              <VoiceIcon size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mobile-guide-chat-action"
              aria-label={expanded ? "恢复常规高度" : "展开到更高"}
              onClick={() => setSize(expanded ? "default" : "expanded")}
            >
              <ResizeIcon size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </header>
      <div
        className="mobile-guide-thread"
        id="mobile-guide-thread"
        hidden={compact}
      >
        {(companion.suggestions.length > 0 || companion.weather) && (
          <details className="mobile-guide-suggestions">
            <summary>
              游览建议
              {companion.suggestions.length > 0 &&
                ` · ${companion.suggestions.length} 条`}
            </summary>
            <CompanionBoard {...companion} embedded />
          </details>
        )}
        <GuideQuestion.Provider value={question}>
          <Thread autoFocus={false} components={compactThread} />
        </GuideQuestion.Provider>
      </div>
    </section>
  );
}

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
  const onPlaceChange = useCallback((place: Place | null) => {
    const next = place ? selectedContext(place) : undefined;
    currentContext.current = next;
    setContext(next);
  }, []);

  return (
    <main className="mobile-map">
      <GuideChatProvider getSelectedPlace={getSelectedPlace}>
        <div className="mobile-map-layer">
          <MapWorkspace
            mobileOverview
            {...(focus ? { focus } : {})}
            onPlaceChange={onPlaceChange}
            onSimulatedArrival={onSimulatedArrival}
            renderCompanion={(companion) => (
              <GuidePanel
                companion={companion}
                context={simulated ?? context}
                simulated={Boolean(simulated)}
              />
            )}
          />
        </div>
      </GuideChatProvider>
    </main>
  );
}
