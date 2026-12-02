"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  KnowledgeModal,
  PlaceKnowledge,
} from "@/components/map/place-knowledge";
import { getMapPlaceKnowledge, searchMapPlaces } from "@/lib/map-search";
import { scenicPlaces } from "@/lib/qixia-map";
import { mobileSpotHref } from "../spot-preview";
import { SpotCover } from "../spot-cover";
import "@/components/map/map.css";

const categories = [
  { label: "全部景点", arts: [] },
  { label: "寺塔古迹", arts: ["temple", "pagoda"] },
  { label: "山水红枫", arts: ["water", "maple"] },
  { label: "亭台", arts: ["pavilion"] },
];
const artById = new Map(scenicPlaces.map((place) => [place.id, place.art]));

export default function MobileSpotsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(categories[0]!);
  const [activeId, setActiveId] = useState<string>();
  const cards = searchMapPlaces(query, "景点").flatMap((place) => {
    if (place.category !== "景点") return [];
    const art = artById.get(place.id) ?? "";
    if (category.arts.length && !category.arts.includes(art)) return [];
    const knowledge = getMapPlaceKnowledge(place);
    const label =
      categories.find(({ arts }) => arts.includes(art))?.label ?? "景点";
    return knowledge ? [{ place, knowledge, label }] : [];
  });
  const active = cards.find(({ place }) => place.id === activeId);

  return (
    <main className="mobile-content mobile-spots" aria-label="景点讲解">
      <div className="mobile-spot-filters">
        <label className="mobile-spot-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="搜索景点"
            placeholder="搜索景点"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          aria-label="景点分类"
          value={category.label}
          onChange={(event) => {
            const next = categories.find(
              ({ label }) => label === event.target.value,
            );
            if (next) setCategory(next);
          }}
        >
          {categories.map(({ label }) => (
            <option key={label}>{label}</option>
          ))}
        </select>
      </div>
      <div className="mobile-spot-list">
        {cards.map(({ place, knowledge, label }) => (
          <article key={place.id} className="mobile-spot-card">
            <div className="mobile-spot-card-image">
              <SpotCover
                photo={knowledge.images?.find((image) => !image.historic)}
              />
              <span className="mobile-spot-badge">{label}</span>
            </div>
            <div className="mobile-spot-card-body">
              <h2>{place.name}</h2>
              <PlaceKnowledge
                place={place}
                onExpand={() => setActiveId(place.id)}
              />
              <Link className="mobile-guide-ask" href={mobileSpotHref(place)}>
                🔊 问问导游
              </Link>
            </div>
          </article>
        ))}
        {cards.length === 0 && <p role="status">没有找到相关景点。</p>}
      </div>
      {active && (
        <KnowledgeModal
          place={active.place}
          knowledge={active.knowledge}
          compactGallery
          onClose={() => setActiveId(undefined)}
        />
      )}
    </main>
  );
}
