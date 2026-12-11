"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { POLL_MS, readNowPlaying, type NowPlayingTrack } from "@/lib/now-playing";

type Visible = {
  status: "playing" | "last-played";
  track: NowPlayingTrack;
};

export function NowPlaying() {
  const [item, setItem] = useState<Visible | null>(null);
  const [artFailed, setArtFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    let timer = 0;

    const load = async () => {
      try {
        const response = await fetch("/api/now-playing", { cache: "no-store" });
        if (!response.ok) throw new Error("unavailable");
        const parsed = readNowPlaying(await response.json());
        if (ignore) return;
        if (!parsed || parsed.status === "unavailable") {
          setItem(null);
          return;
        }
        setArtFailed(false);
        setItem(parsed);
      } catch {
        if (!ignore) setItem(null);
      }
    };

    const arm = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === "visible") void load();
        if (!ignore) arm();
      }, POLL_MS);
    };

    void load();
    arm();

    const onVisibility = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      ignore = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  if (!item) return null;

  const live = item.status === "playing";
  const label = live ? "now playing" : "last played";
  const { track } = item;
  const showArt = Boolean(track.artUrl) && !artFailed;
  const accessibleName = track.artist
    ? `${label}: ${track.name}, ${track.artist}. Listen on Spotify.`
    : `${label}: ${track.name}. Listen on Spotify.`;

  return (
    <>
      <a
        className="now-playing fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex w-[min(18rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-lg p-2.5"
        style={{
          backgroundColor: "#1c1c1c",
          color: "#ffffff",
          border: "none",
          boxShadow: "0 8px 24px rgb(0 0 0 / 28%)",
        }}
        href={track.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={accessibleName}
        data-now-playing={item.status}
      >
        {showArt ? (
          <Image
            src={track.artUrl ?? ""}
            alt=""
            width={56}
            height={56}
            className="size-14 shrink-0 rounded-md object-cover"
            style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.28)" }}
            onError={() => setArtFailed(true)}
          />
        ) : null}
        <span className="min-w-0 flex-1">
          <span
            className={`now-playing-label flex items-center gap-1.5 ${live ? "is-live" : ""}`}
            style={{ color: live ? "#2154D6" : "#8a8a8a" }}
          >
            {live ? (
              <span className="now-playing-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            ) : null}
            {label}
          </span>
          <span className="now-playing-title" title={track.name} style={{ color: "#ffffff" }}>
            {track.name}
          </span>
          {track.artist ? (
            <span className="now-playing-artist" title={track.artist} style={{ color: "#8a8a8a" }}>
              {track.artist}
            </span>
          ) : null}
        </span>
      </a>
      <div className="now-playing-spacer" aria-hidden="true" />
    </>
  );
}
