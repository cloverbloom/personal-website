/**
 * Dev-only fetch stand-in for screenshots. It is not imported by the app.
 * Start the server with:
 *   SPOTIFY_CLIENT_ID=preview SPOTIFY_CLIENT_SECRET=preview SPOTIFY_REFRESH_TOKEN=preview \
 *   SPOTIFY_FIXTURE=playing node --require ./scripts/mock-spotify-fetch.cjs ./node_modules/next/dist/bin/next dev
 * SPOTIFY_FIXTURE=recent shows the last-played state. SPOTIFY_FIXTURE=down hides the widget.
 */
const realFetch = globalThis.fetch;

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function track(name, artist, id, art) {
  return {
    name,
    type: "track",
    artists: [{ name: artist }],
    album: {
      images: [
        { url: art, width: 300, height: 300 },
        { url: art, width: 64, height: 64 },
      ],
    },
    external_urls: { spotify: `https://open.spotify.com/track/${id}` },
  };
}

const HOLOCENE_ART = "https://i.scdn.co/image/ab67616d00001e02567b0a6defc057bcbfaedadb";
const MYSTERY_ART = "https://i.scdn.co/image/ab67616d00001e02066d0a5c0b2603ac06da7fea";

globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const mode = process.env.SPOTIFY_FIXTURE || "playing";

  if (url.startsWith("https://accounts.spotify.com/api/token")) {
    if (mode === "reauth") {
      return json({ error: "invalid_grant" }, 400);
    }
    const body = init?.body?.toString?.() ?? "";
    const issued = {
      access_token: "mock-access-token",
      token_type: "Bearer",
      expires_in: 3600,
      scope: "user-read-currently-playing user-read-recently-played",
    };
    if (String(body).includes("grant_type=authorization_code")) {
      issued.refresh_token = "mock-refresh-token";
    }
    return json(issued);
  }

  if (url.includes("/me/player/currently-playing")) {
    if (mode === "recent" || mode === "down") return new Response(null, { status: 204 });
    if (mode === "forbidden") {
      return json(
        {
          error: {
            status: 403,
            message: "Check settings on https://developer.spotify.com/dashboard, the user may not be registered.",
          },
        },
        403,
      );
    }
    if (mode === "quota") {
      return json(
        { error: { status: 429, message: "Too many requests", reason: "QUOTA_EXCEEDED" } },
        429,
        { "Retry-After": "120" },
      );
    }
    return json({
      is_playing: true,
      currently_playing_type: "track",
      item: track("Holocene", "Bon Iver", "4fbvXwMTXPWaFyaMWUm9CR", HOLOCENE_ART),
    });
  }

  if (url.includes("/me/player/recently-played")) {
    if (mode === "down") return json({ items: [] });
    return json({
      items: [
        {
          played_at: "2026-12-01T00:00:00Z",
          track: track("Mystery of Love", "Sufjan Stevens", "0MNNKSUU9OOQ8DSGWduw79", MYSTERY_ART),
        },
      ],
    });
  }

  return realFetch(input, init);
};
