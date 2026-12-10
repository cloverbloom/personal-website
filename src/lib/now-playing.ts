/** Public now-playing payload. Safe to import from client components. */

export const POLL_MS = 20_000;

export type NowPlayingTrack = {
  name: string;
  artist: string;
  artUrl: string | null;
  href: string;
};

export type NowPlayingState =
  | { status: "playing"; track: NowPlayingTrack }
  | { status: "last-played"; track: NowPlayingTrack }
  | { status: "unavailable" };

const TEXT_LIMIT = 1000;

export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, TEXT_LIMIT);
}

export function spotifyTrackUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "open.spotify.com") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function spotifyArtUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (url.hostname !== "i.scdn.co" && url.hostname !== "mosaic.scdn.co") return null;
    if (url.username || url.password || url.search || url.hash) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function readNowPlaying(value: unknown): NowPlayingState | null {
  if (!value || typeof value !== "object") return null;
  const status = (value as { status?: unknown }).status;
  if (status === "unavailable") return { status: "unavailable" };
  if (status !== "playing" && status !== "last-played") return null;

  const track = (value as { track?: unknown }).track;
  if (!track || typeof track !== "object") return null;
  const record = track as { name?: unknown; artist?: unknown; artUrl?: unknown; href?: unknown };
  const name = cleanText(record.name);
  const href = spotifyTrackUrl(record.href);
  if (!name || !href) return null;

  return {
    status,
    track: {
      name,
      artist: cleanText(record.artist),
      artUrl: spotifyArtUrl(record.artUrl),
      href,
    },
  };
}
