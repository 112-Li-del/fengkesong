"use client";

import { useState } from "react";

export function SpotCover({
  photo,
  loading = "lazy",
}: {
  photo: { url: string; title: string } | undefined;
  loading?: "eager" | "lazy";
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const cover = photo && photo.url !== failedUrl ? photo : undefined;
  return (
    <div className={`mobile-spot-cover${cover ? "" : " is-default"}`}>
      {cover ? (
        <img
          src={cover.url}
          alt={cover.title}
          loading={loading}
          onError={() => setFailedUrl(cover.url)}
        />
      ) : (
        <img src="/maps/line-art-v1/mountain-01.png" alt="" loading={loading} />
      )}
    </div>
  );
}
