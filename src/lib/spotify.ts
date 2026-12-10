import {
  cleanText,
  spotifyArtUrl,
  spotifyTrackUrl,
  type NowPlayingState,
  type NowPlayingTrack,
} from "./now-playing";

/**
 * Personal-tier Web API. Only these two player endpoints are called:
 * GET /me/player/currently-playing and GET /me/player/recently-played.
 * Spec: https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml
 *
 * Playback metadata is kept in memory only, and only long enough to share one
 * Spotify read across visitors. Nothing is written to disk.
 */

const API_ORIGIN = "https://api.spotify.com/v1";
const TOKEN_URL = "https://accounts.spotify.com/api/token";

export const CURRENTLY_PLAYING_URL = `${API_ORIGIN}/me/player/currently-playing?additional_types=episode`;
export const RECENTLY_PLAYED_URL = `${API_ORIGIN}/me/player/recently-played?limit=1`;

const FRESH_MS = 20_000;
const TRANSIENT_CACHE_MS = 2 * 60_000;
const FAILURE_COOLDOWN_MS = 60_000;
const MAX_RETRIES = 3;
const MAX_INLINE_WAIT_MS = 1000;

export type SpotifyEnv = {
  SPOTIFY_CLIENT_ID?: string;
  SPOTIFY_CLIENT_SECRET?: string;
  SPOTIFY_REFRESH_TOKEN?: string;
};

type Credentials = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
};

type CacheEntry = {
  value: Exclude<NowPlayingState, { status: "unavailable" }>;
  fetchedAt: number;
};

type SpotifyFailure =
  | { kind: "unauthorized"; path: string }
  | { kind: "forbidden"; path: string; message: string }
  | { kind: "quota"; path: string; retryAfterSec: number }
  | { kind: "rate-limited"; path: string; retryAfterSec: number }
  | { kind: "failed"; path: string; status: number };

type SpotifySuccess = { kind: "ok"; status: number; json: unknown } | { kind: "empty" };

type SpotifyResult = SpotifySuccess | SpotifyFailure;

export type NowPlayingClientOptions = {
  env?: SpotifyEnv;
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  logger?: (message: string) => void;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickArt(images: unknown): string | null {
  if (!Array.isArray(images)) return null;
  const parsed: { url: string; width: number }[] = [];
  for (const image of images) {
    const record = asRecord(image);
    if (!record) continue;
    const url = spotifyArtUrl(record.url);
    if (!url) continue;
    parsed.push({ url, width: typeof record.width === "number" ? record.width : 0 });
  }
  if (parsed.length === 0) return null;
  const sorted = [...parsed].sort((left, right) => left.width - right.width);
  return (sorted.find((image) => image.width >= 64) ?? sorted[sorted.length - 1]).url;
}

function readPlayable(item: unknown): NowPlayingTrack | null {
  const record = asRecord(item);
  if (!record) return null;
  if (record.type !== "track" && record.type !== "episode") return null;

  const name = cleanText(record.name);
  const href = spotifyTrackUrl(asRecord(record.external_urls)?.spotify);
  if (!name || !href) return null;

  if (record.type === "episode") {
    return {
      name,
      artist: cleanText(asRecord(record.show)?.name),
      artUrl: pickArt(record.images),
      href,
    };
  }

  const artists = Array.isArray(record.artists) ? record.artists : [];
  const artist = cleanText(
    artists
      .map((entry) => cleanText(asRecord(entry)?.name))
      .filter(Boolean)
      .join(", "),
  );
  return {
    name,
    artist,
    artUrl: pickArt(asRecord(record.album)?.images),
    href,
  };
}

function readCurrent(json: unknown): { playing: boolean; track: NowPlayingTrack | null } {
  const record = asRecord(json);
  if (!record) return { playing: false, track: null };
  const type = record.currently_playing_type;
  if (type === "ad" || type === "unknown") return { playing: false, track: null };
  const track = readPlayable(record.item);
  const playing = record.is_playing === true && track !== null;
  return { playing, track };
}

function readRecent(json: unknown): NowPlayingTrack | null {
  const items = asRecord(json)?.items;
  if (!Array.isArray(items) || items.length === 0) return null;
  return readPlayable(asRecord(items[0])?.track);
}

function readRetryAfter(response: Response): number | null {
  const raw = response.headers.get("retry-after");
  if (!raw) return null;
  const seconds = Number(raw);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return seconds;
}

function readApiError(json: unknown): { message: string; reason: string | null } {
  const error = asRecord(asRecord(json)?.error);
  if (!error) return { message: "", reason: null };
  return {
    message: typeof error.message === "string" ? error.message : "",
    reason: typeof error.reason === "string" ? error.reason : null,
  };
}

function sanitizeDiagnostic(message: string): string {
  return message
    .replace(/[A-Za-z0-9_-]{20,}/g, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

function safeTokenError(json: unknown): string {
  const error = asRecord(json)?.error;
  if (typeof error !== "string" || !/^[a-z0-9_]+$/.test(error)) return "";
  return error;
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export function createNowPlayingClient(options: NowPlayingClientOptions = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  const now = options.now ?? Date.now;
  const sleep =
    options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const logger = options.logger ?? ((message: string) => console.error(message));

  let cache: CacheEntry | null = null;
  let accessToken: { value: string; expiresAt: number } | null = null;
  let refreshTokenOverride: string | null = null;
  let reauthRequired = false;
  let apiBlockedUntil = 0;
  let negativeUntil = 0;
  let inFlight: Promise<NowPlayingState> | null = null;
  let lastLog = "";
  let warnedRotation = false;

  function logOnce(message: string) {
    if (lastLog === message) return;
    lastLog = message;
    logger(message);
  }

  function credentials(): Credentials | null {
    const clientId = env.SPOTIFY_CLIENT_ID?.trim() ?? "";
    const clientSecret = env.SPOTIFY_CLIENT_SECRET?.trim() ?? "";
    const refreshToken = (refreshTokenOverride ?? env.SPOTIFY_REFRESH_TOKEN)?.trim() ?? "";
    if (!clientId || !clientSecret || !refreshToken) return null;
    return { clientId, clientSecret, refreshToken };
  }

  function remember(value: NowPlayingState) {
    if (value.status === "unavailable") return;
    negativeUntil = 0;
    cache = { value, fetchedAt: now() };
  }

  function cachedOrHidden(): NowPlayingState {
    if (cache && now() - cache.fetchedAt < TRANSIENT_CACHE_MS) return cache.value;
    return { status: "unavailable" };
  }

  function blockFor(seconds: number) {
    const wait = Number.isFinite(seconds) && seconds > 0 ? seconds : 60;
    apiBlockedUntil = Math.max(apiBlockedUntil, now() + wait * 1000);
  }

  async function spotifyGet(url: string, token: string): Promise<SpotifyResult> {
    const path = url.includes("recently-played")
      ? "/me/player/recently-played"
      : "/me/player/currently-playing";

    for (let attempt = 0; ; attempt += 1) {
      let response: Response;
      try {
        response = await fetchImpl(url, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
      } catch {
        if (attempt >= MAX_RETRIES) return { kind: "failed", path, status: 0 };
        await sleep(200 * 2 ** attempt);
        continue;
      }

      if (response.status === 204) return { kind: "empty" };
      if (response.status === 401) return { kind: "unauthorized", path };

      if (response.status === 403) {
        const json = await readJson(response);
        return { kind: "forbidden", path, message: sanitizeDiagnostic(readApiError(json).message) };
      }

      if (response.status === 429) {
        const json = await readJson(response);
        const { reason } = readApiError(json);
        const retryAfterSec = readRetryAfter(response);
        if (reason === "QUOTA_EXCEEDED") {
          logOnce(
            `Spotify quota exceeded for GET ${path}. Stopped calling until Retry-After passes. No automatic retry.`,
          );
          return { kind: "quota", path, retryAfterSec: retryAfterSec ?? 60 };
        }
        if (attempt >= MAX_RETRIES) {
          logOnce(`Spotify rate limit retries exhausted for GET ${path}.`);
          return { kind: "rate-limited", path, retryAfterSec: retryAfterSec ?? 1 };
        }
        const waitMs = (retryAfterSec ?? 1) * 1000;
        if (waitMs > MAX_INLINE_WAIT_MS) {
          logOnce(`Spotify rate limit for GET ${path}. Waiting for Retry-After before another request.`);
          return { kind: "rate-limited", path, retryAfterSec: retryAfterSec ?? 1 };
        }
        await sleep(waitMs);
        continue;
      }

      if (response.status === 500 || response.status === 502 || response.status === 503) {
        if (attempt >= MAX_RETRIES) {
          logOnce(`Spotify GET ${path} failed with status ${response.status}.`);
          return { kind: "failed", path, status: response.status };
        }
        await sleep(200 * 2 ** attempt);
        continue;
      }

      if (!response.ok) {
        logOnce(`Spotify GET ${path} failed with status ${response.status}.`);
        return { kind: "failed", path, status: response.status };
      }

      return { kind: "ok", status: response.status, json: await readJson(response) };
    }
  }

  async function refreshAccessToken(): Promise<string | null> {
    if (reauthRequired || now() < apiBlockedUntil) return null;
    const creds = credentials();
    if (!creds) return null;
    if (accessToken && now() < accessToken.expiresAt) return accessToken.value;

    for (let attempt = 0; ; attempt += 1) {
      let response: Response;
      try {
        response = await fetchImpl(TOKEN_URL, {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`, "utf8").toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: creds.refreshToken,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
      } catch {
        if (attempt >= MAX_RETRIES) {
          logOnce("Spotify token refresh failed because the token endpoint could not be reached.");
          blockFor(20);
          return null;
        }
        await sleep(200 * 2 ** attempt);
        continue;
      }

      const json = await readJson(response);

      if (response.status === 429) {
        const reason = asRecord(asRecord(json)?.error)?.reason;
        const oauthError = safeTokenError(json);
        const retryAfterSec = readRetryAfter(response);
        if (reason === "QUOTA_EXCEEDED" || oauthError === "QUOTA_EXCEEDED") {
          logOnce(
            "Spotify quota exceeded for the token endpoint. Stopped calling until Retry-After passes. No automatic retry.",
          );
          blockFor(retryAfterSec ?? 60);
          return null;
        }
        const waitMs = (retryAfterSec ?? 1) * 1000;
        if (attempt >= MAX_RETRIES || waitMs > MAX_INLINE_WAIT_MS) {
          logOnce("Spotify rate limited the token endpoint. Waiting for Retry-After before another request.");
          blockFor(retryAfterSec ?? 1);
          return null;
        }
        await sleep(waitMs);
        continue;
      }

      if (!response.ok) {
        const error = safeTokenError(json);
        if (error === "invalid_grant") {
          reauthRequired = true;
          accessToken = null;
          cache = null;
          logOnce("Spotify refresh failed (invalid_grant). Re-authorization is needed.");
          return null;
        }
        if (error === "invalid_client") {
          logOnce(
            "Spotify rejected the app credentials (invalid_client). Check SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET. Re-authorization is not required.",
          );
          blockFor(FAILURE_COOLDOWN_MS / 1000);
          return null;
        }
        if (response.status === 500 || response.status === 502 || response.status === 503) {
          if (attempt < MAX_RETRIES) {
            await sleep(200 * 2 ** attempt);
            continue;
          }
          logOnce(`Spotify token refresh failed with status ${response.status}. The refresh token was kept.`);
          blockFor(20);
          return null;
        }
        logOnce(
          `Spotify token refresh failed with status ${response.status}${error ? ` (${error})` : ""}. The refresh token was kept.`,
        );
        blockFor(20);
        return null;
      }

      const record = asRecord(json);
      const nextAccess = typeof record?.access_token === "string" ? record.access_token : "";
      const expiresIn = typeof record?.expires_in === "number" ? record.expires_in : 3600;
      const rotated = typeof record?.refresh_token === "string" ? record.refresh_token : "";
      if (!nextAccess) {
        logOnce("Spotify token refresh returned no access token. Re-authorization is needed.");
        reauthRequired = true;
        cache = null;
        return null;
      }

      if (rotated && rotated !== creds.refreshToken) {
        refreshTokenOverride = rotated;
        if (!warnedRotation) {
          warnedRotation = true;
          logger(
            "Spotify issued a replacement refresh token. Update SPOTIFY_REFRESH_TOKEN in the environment and redeploy. The new token was not logged.",
          );
        }
      }

      const lifetimeMs = Math.max(60, expiresIn) * 1000;
      const skew = Math.min(60_000, lifetimeMs / 2);
      accessToken = { value: nextAccess, expiresAt: now() + lifetimeMs - skew };
      return nextAccess;
    }
  }

  function explainForbidden(path: string, message: string) {
    const detail = message ? ` Spotify said: ${message}` : "";
    logOnce(
      `Spotify returned 403 for GET ${path}. Likely causes: the app owner does not have Spotify Premium, the Spotify user is not on the app's User Management allowlist, or the token is missing the required scope.${detail}`,
    );
  }

  async function readPlayback(token: string): Promise<NowPlayingState | SpotifyFailure> {
    const current = await spotifyGet(CURRENTLY_PLAYING_URL, token);
    if (current.kind !== "ok" && current.kind !== "empty") return current;

    const currentView = current.kind === "ok" ? readCurrent(current.json) : { playing: false, track: null };
    if (currentView.playing && currentView.track) {
      return { status: "playing", track: currentView.track };
    }

    const recent = await spotifyGet(RECENTLY_PLAYED_URL, token);
    if (recent.kind === "ok") {
      const track = readRecent(recent.json);
      if (track) return { status: "last-played", track };
    } else if (recent.kind !== "empty") {
      if (currentView.track && recent.kind !== "unauthorized" && recent.kind !== "forbidden") {
        remember({ status: "last-played", track: currentView.track });
      }
      return recent;
    }

    if (currentView.track) return { status: "last-played", track: currentView.track };
    return { status: "unavailable" };
  }

  function settleFailure(failure: SpotifyFailure): NowPlayingState {
    if (failure.kind === "unauthorized") {
      reauthRequired = true;
      accessToken = null;
      cache = null;
      logOnce("Spotify rejected the access token after a refresh. Re-authorization is needed.");
      return { status: "unavailable" };
    }
    if (failure.kind === "forbidden") {
      cache = null;
      negativeUntil = 0;
      blockFor(FAILURE_COOLDOWN_MS / 1000);
      explainForbidden(failure.path, failure.message);
      return { status: "unavailable" };
    }
    if (failure.kind === "quota") {
      blockFor(failure.retryAfterSec);
      return cachedOrHidden();
    }
    if (failure.kind === "rate-limited") {
      blockFor(failure.retryAfterSec);
      return cachedOrHidden();
    }
    blockFor(20);
    return cachedOrHidden();
  }

  async function load(): Promise<NowPlayingState> {
    const token = await refreshAccessToken();
    if (!token) return reauthRequired ? { status: "unavailable" } : cachedOrHidden();

    let playback = await readPlayback(token);
    if ("kind" in playback && playback.kind === "unauthorized") {
      accessToken = null;
      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        if (reauthRequired) {
          cache = null;
          return { status: "unavailable" };
        }
        return cachedOrHidden();
      }
      playback = await readPlayback(refreshed);
    }

    if ("kind" in playback) return settleFailure(playback);

    if (playback.status === "unavailable") {
      negativeUntil = now() + FRESH_MS;
      return playback;
    }

    lastLog = "";
    remember(playback);
    return playback;
  }

  async function get(): Promise<NowPlayingState> {
    if (!credentials()) {
      cache = null;
      accessToken = null;
      negativeUntil = 0;
      return { status: "unavailable" };
    }
    if (reauthRequired) return { status: "unavailable" };
    if (now() < apiBlockedUntil) return cachedOrHidden();
    if (cache && now() - cache.fetchedAt < FRESH_MS) return cache.value;
    if (now() < negativeUntil) return { status: "unavailable" };
    if (inFlight) return inFlight;

    inFlight = load().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  return { get };
}

const sharedClient = createNowPlayingClient();

export function getNowPlaying(): Promise<NowPlayingState> {
  return sharedClient.get();
}
