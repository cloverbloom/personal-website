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
  const accessibleName = track.artist
    ? `${label}: ${track.name}, ${track.artist}. Listen on Spotify.`
    : `${label}: ${track.name}. Listen on Spotify.`;

  return (
    <a
      className="now-playing flex min-w-0 max-w-full flex-col gap-3 rounded-lg border border-gray-300 p-3"
      href={track.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={accessibleName}
      data-now-playing={item.status}
    >
      <span className="flex min-w-0 items-center gap-3">
        {track.artUrl && !artFailed ? (
          <Image
            src={track.artUrl}
            alt=""
            width={48}
            height={48}
            className="size-12 shrink-0 rounded object-contain md:rounded-md"
            onError={() => setArtFailed(true)}
          />
        ) : null}
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-sm leading-none text-[#2154D6]">
            {live ? (
              <span className="now-playing-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            ) : null}
            {label}
          </span>
          <span className="paragraph block truncate font-medium" title={track.name}>
            {track.name}
          </span>
          {track.artist ? (
            <span className="paragraph block truncate text-muted-foreground" title={track.artist}>
              {track.artist}
            </span>
          ) : null}
        </span>
      </span>
      <span aria-hidden="true" className="block w-20">
        <Image
          src="/spotify/Full_Logo_Green_RGB.svg"
          alt=""
          width={80}
          height={22}
          unoptimized
          className="h-auto w-20"
        />
      </span>
    </a>
  );
}
