import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const dir = mkdtempSync(join(tmpdir(), "spotify-verify-"));

function transpile(name) {
  const source = readFileSync(new URL(`../src/lib/${name}.ts`, import.meta.url), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
    fileName: `${name}.ts`,
  }).outputText;
  return output.replaceAll('from "./now-playing"', 'from "./now-playing.mjs"');
}

for (const name of ["now-playing", "spotify", "spotify-setup"]) {
  writeFileSync(join(dir, `${name}.mjs`), transpile(name));
}

const spotify = await import(pathToFileURL(join(dir, "spotify.mjs")).href);
const setup = await import(pathToFileURL(join(dir, "spotify-setup.mjs")).href);
const contract = await import(pathToFileURL(join(dir, "now-playing.mjs")).href);

const ART = "https://i.scdn.co/image/ab67616d00001e02ff9ca10b55ce82ae553c8228";
const SECRET = "client-secret-value";
const REFRESH = "refresh-token-value";
const ENV = {
  SPOTIFY_CLIENT_ID: "client-id",
  SPOTIFY_CLIENT_SECRET: SECRET,
  SPOTIFY_REFRESH_TOKEN: REFRESH,
};

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function track(name, artist, href = "https://open.spotify.com/track/abc", art = ART) {
  return {
    name,
    type: "track",
    artists: [{ name: artist }],
    album: { images: [{ url: art, width: 300, height: 300 }] },
    external_urls: { spotify: href },
  };
}

function playing(item, isPlaying = true, type = "track") {
  return json(200, { is_playing: isPlaying, currently_playing_type: type, item });
}

function harness(route, env = ENV) {
  const calls = [];
  const sleeps = [];
  const logs = [];
  let time = 1_000_000;
  const fetchImpl = async (url, init) => {
    const href = String(url);
    const headers = new Headers(init?.headers);
    const body = init?.body instanceof URLSearchParams ? init.body.toString() : "";
    calls.push({
      url: href,
      authorization: headers.get("authorization"),
      body,
    });
    return route(href, calls);
  };
  const client = spotify.createNowPlayingClient({
    env,
    fetchImpl,
    now: () => time,
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    logger: (message) => logs.push(message),
  });
  return {
    client,
    calls,
    sleeps,
    logs,
    advance(ms) {
      time += ms;
    },
  };
}

function noSecrets(logs, state) {
  const blob = JSON.stringify({ logs, state });
  assert.equal(blob.includes(SECRET), false);
  assert.equal(blob.includes(REFRESH), false);
  assert.equal(blob.includes("access-token-value"), false);
}

function tokenOk() {
  return json(200, {
    access_token: "access-token-value",
    token_type: "Bearer",
    expires_in: 3600,
    scope: "user-read-currently-playing user-read-recently-played",
  });
}

describe("now playing client", () => {
  it("hides the widget when credentials are missing and does not call Spotify", async () => {
    for (const env of [{}, { SPOTIFY_CLIENT_ID: " ", SPOTIFY_CLIENT_SECRET: "", SPOTIFY_REFRESH_TOKEN: "" }]) {
      let called = false;
      const client = spotify.createNowPlayingClient({
        env,
        fetchImpl: () => {
          called = true;
          throw new Error("should not be called");
        },
      });
      assert.deepEqual(await client.get(), { status: "unavailable" });
      assert.equal(called, false);
    }
  });

  it("returns the playing track and reuses it for 20 seconds", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("/currently-playing")) return playing(track("Holocene", "Bon Iver"));
      throw new Error(`unexpected ${url}`);
    });
    const state = await h.client.get();
    assert.deepEqual(state, {
      status: "playing",
      track: {
        name: "Holocene",
        artist: "Bon Iver",
        artUrl: ART,
        href: "https://open.spotify.com/track/abc",
      },
    });
    assert.equal(h.calls[1].url, spotify.CURRENTLY_PLAYING_URL);
    assert.equal(h.calls.filter((call) => call.url.includes("recently-played")).length, 0);
    const basic = `Basic ${Buffer.from(`client-id:${SECRET}`, "utf8").toString("base64")}`;
    assert.equal(h.calls[0].authorization, basic);
    assert.match(h.calls[0].body, /grant_type=refresh_token/);
    assert.match(h.calls[0].body, new RegExp(`refresh_token=${REFRESH}`));
    assert.equal(h.calls[1].authorization, "Bearer access-token-value");
    noSecrets(h.logs, state);

    h.calls.length = 0;
    assert.equal((await h.client.get()).status, "playing");
    assert.equal(h.calls.length, 0);

    h.advance(21_000);
    await h.client.get();
    assert.equal(h.calls.filter((call) => call.url.includes("currently-playing")).length, 1);
    assert.equal(h.calls.filter((call) => call.url.includes("/api/token")).length, 0);
  });

  it("falls back to recently played when nothing is playing", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("/currently-playing")) return new Response(null, { status: 204 });
      if (url.includes("/recently-played")) {
        return json(200, {
          items: [
            {
              played_at: "2026-12-01T00:00:00Z",
              track: track("Mystery of Love", "Sufjan Stevens", "https://open.spotify.com/track/recent"),
            },
          ],
        });
      }
      throw new Error(url);
    });
    const state = await h.client.get();
    assert.equal(state.status, "last-played");
    assert.equal(state.track.name, "Mystery of Love");
    assert.equal(state.track.artist, "Sufjan Stevens");
    const recent = h.calls.find((call) => call.url.includes("recently-played"));
    assert.equal(recent.url, spotify.RECENTLY_PLAYED_URL);
    assert.equal(recent.url.includes("after="), false);
    assert.equal(recent.url.includes("before="), false);
  });

  it("treats a paused track as not playing and uses recently played", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("/currently-playing")) return playing(track("Paused", "Someone"), false);
      return json(200, { items: [{ track: track("Last", "Artist", "https://open.spotify.com/track/last") }] });
    });
    const state = await h.client.get();
    assert.equal(state.status, "last-played");
    assert.equal(state.track.name, "Last");
  });

  it("shows a playing episode with the show name", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("/currently-playing")) {
        return playing(
          {
            type: "episode",
            name: "A conversation",
            show: { name: "The Show" },
            images: [{ url: ART, width: 300, height: 300 }],
            external_urls: { spotify: "https://open.spotify.com/episode/ep1" },
          },
          true,
          "episode",
        );
      }
      throw new Error("recent should not be called");
    });
    const state = await h.client.get();
    assert.equal(state.status, "playing");
    assert.equal(state.track.name, "A conversation");
    assert.equal(state.track.artist, "The Show");
    assert.equal(state.track.href, "https://open.spotify.com/episode/ep1");
  });

  it("drops artwork that is not from Spotify's image hosts", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      return playing(track("Holocene", "Bon Iver", "https://open.spotify.com/track/abc", "https://evil.example/art.png"));
    });
    const state = await h.client.get();
    assert.equal(state.status, "playing");
    assert.equal(state.track.artUrl, null);
  });

  it("joins multiple artists and keeps Spotify's casing", async () => {
    const item = track("Holocene", "Bon Iver");
    item.artists = [{ name: "Bon Iver" }, { name: "Someone Else" }];
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      return playing(item);
    });
    const state = await h.client.get();
    assert.equal(state.track.artist, "Bon Iver, Someone Else");
  });

  it("refreshes once after a 401 and then plays", async () => {
    let currentCalls = 0;
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      currentCalls += 1;
      if (currentCalls === 1) return json(401, { error: { status: 401, message: "The access token expired" } });
      return playing(track("Holocene", "Bon Iver"));
    });
    const state = await h.client.get();
    assert.equal(state.status, "playing");
    assert.equal(h.calls.filter((call) => call.url.includes("/api/token")).length, 2);
    noSecrets(h.logs, state);
  });

  it("asks for re-authorization when the refreshed token is still rejected", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      return json(401, { error: { status: 401, message: "nope" } });
    });
    assert.equal((await h.client.get()).status, "unavailable");
    assert.match(h.logs.join("\n"), /Re-authorization is needed/);
    noSecrets(h.logs, null);
    const before = h.calls.length;
    assert.equal((await h.client.get()).status, "unavailable");
    assert.equal(h.calls.length, before);
  });

  it("logs invalid_grant without the refresh token or error description", async () => {
    const h = harness((url) => {
      assert.match(url, /api\/token/);
      return json(400, { error: "invalid_grant", error_description: REFRESH });
    });
    assert.equal((await h.client.get()).status, "unavailable");
    assert.match(h.logs.join("\n"), /invalid_grant/);
    assert.match(h.logs.join("\n"), /Re-authorization is needed/);
    noSecrets(h.logs, null);
    const before = h.calls.length;
    await h.client.get();
    assert.equal(h.calls.length, before);
  });

  it("logs invalid_client as a credential problem and does not ask for re-authorization", async () => {
    const h = harness(() => json(400, { error: "invalid_client", error_description: SECRET }));
    assert.equal((await h.client.get()).status, "unavailable");
    const logged = h.logs.join("\n");
    assert.match(logged, /invalid_client/);
    assert.match(logged, /Re-authorization is not required/);
    assert.equal(logged.includes("Re-authorization is needed"), false);
    noSecrets(h.logs, null);
    const before = h.calls.length;
    await h.client.get();
    assert.equal(h.calls.length, before);
  });

  it("logs a 403 diagnostic and does not call recently played", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("recently-played")) throw new Error("recent should not be called");
      return json(403, {
        error: {
          status: 403,
          message: "Check settings on https://developer.spotify.com/dashboard, the user may not be registered.",
        },
      });
    });
    assert.equal((await h.client.get()).status, "unavailable");
    const logged = h.logs.join("\n");
    assert.match(logged, /403/);
    assert.match(logged, /Premium/);
    assert.match(logged, /User Management/);
    assert.match(logged, /scope/);
    assert.match(logged, /user may not be registered/);
    noSecrets(h.logs, null);
  });

  it("redacts long tokens inside a Spotify error message", async () => {
    const leak = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      return json(403, { error: { status: 403, message: `bad ${leak}` } });
    });
    await h.client.get();
    assert.match(h.logs.join("\n"), /\[redacted\]/);
    assert.equal(h.logs.join("\n").includes(leak), false);
  });

  it("stops on QUOTA_EXCEEDED, serves the short cache, and does not retry", async () => {
    let phase = "play";
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("recently-played")) throw new Error("recent should not be called");
      if (phase === "play") return playing(track("Holocene", "Bon Iver"));
      return json(429, { error: { status: 429, message: "Too many requests", reason: "QUOTA_EXCEEDED" } }, { "Retry-After": "120" });
    });
    assert.equal((await h.client.get()).status, "playing");
    h.advance(21_000);
    phase = "quota";
    h.calls.length = 0;
    h.sleeps.length = 0;
    const during = await h.client.get();
    assert.equal(during.status, "playing");
    assert.equal(during.track.name, "Holocene");
    assert.equal(h.calls.length, 1);
    assert.equal(h.sleeps.length, 0);
    assert.match(h.logs.join("\n"), /quota exceeded/i);
    assert.match(h.logs.join("\n"), /No automatic retry/);
    const before = h.calls.length;
    await h.client.get();
    assert.equal(h.calls.length, before);
  });

  it("retries a short rate limit a few times, then stops", async () => {
    let n = 0;
    const retrying = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      n += 1;
      if (n < 3) {
        return json(429, { error: { status: 429, message: "Too many requests" } }, { "Retry-After": "1" });
      }
      return playing(track("Holocene", "Bon Iver"));
    });
    assert.equal((await retrying.client.get()).status, "playing");
    assert.deepEqual(retrying.sleeps, [1000, 1000]);

    const exhausted = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      return json(429, { error: { status: 429, message: "Too many requests" } }, { "Retry-After": "1" });
    });
    assert.equal((await exhausted.client.get()).status, "unavailable");
    assert.equal(exhausted.calls.filter((call) => call.url.includes("currently-playing")).length, 4);
    assert.equal(exhausted.sleeps.length, 3);
    assert.match(exhausted.logs.join("\n"), /retries exhausted/);
  });

  it("does not wait inside the request when Retry-After is long", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      return json(429, { error: { status: 429, message: "Too many requests" } }, { "Retry-After": "5" });
    });
    assert.equal((await h.client.get()).status, "unavailable");
    assert.equal(h.calls.filter((call) => call.url.includes("currently-playing")).length, 1);
    assert.equal(h.sleeps.length, 0);
    const before = h.calls.length;
    await h.client.get();
    assert.equal(h.calls.length, before);
  });

  it("retries a 500 and then returns the track", async () => {
    let n = 0;
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      n += 1;
      if (n === 1) return json(500, { error: { status: 500, message: "server" } });
      return playing(track("Holocene", "Bon Iver"));
    });
    assert.equal((await h.client.get()).status, "playing");
    assert.deepEqual(h.sleeps, [200]);
  });

  it("shares one in-flight request across visitors", async () => {
    let started = 0;
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      started += 1;
      return gate.then(() => playing(track("Holocene", "Bon Iver")));
    });
    const first = h.client.get();
    const second = h.client.get();
    release();
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a.status, "playing");
    assert.equal(b.status, "playing");
    assert.equal(started, 1);
  });

  it("does not call Spotify again while nothing is playing", async () => {
    const h = harness((url) => {
      if (url.startsWith("https://accounts.spotify.com/api/token")) return tokenOk();
      if (url.includes("/currently-playing")) return new Response(null, { status: 204 });
      return json(200, { items: [] });
    });
    assert.equal((await h.client.get()).status, "unavailable");
    const before = h.calls.length;
    await h.client.get();
    assert.equal(h.calls.length, before);
    h.advance(21_000);
    await h.client.get();
    assert.ok(h.calls.length > before);
  });
});

describe("setup helper", () => {
  it("only allows the loopback dev host", () => {
    const allow = (overrides) =>
      setup.isSpotifySetupAllowed({
        nodeEnv: "development",
        vercelEnv: undefined,
        host: "127.0.0.1:3000",
        ...overrides,
      });
    assert.equal(allow({}), true);
    assert.equal(allow({ host: "127.0.0.1" }), true);
    assert.equal(allow({ host: "localhost:3000" }), false);
    assert.equal(allow({ host: "127.0.0.1.evil.com" }), false);
    assert.equal(allow({ nodeEnv: "production" }), false);
    assert.equal(allow({ vercelEnv: "preview" }), false);
    assert.equal(allow({ vercelEnv: "production" }), false);
  });

  it("builds the authorization code URL with the exact redirect URI and scopes", () => {
    const url = new URL(setup.authorizeUrl("client-id", "state-value"));
    assert.equal(url.origin + url.pathname, "https://accounts.spotify.com/authorize");
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("redirect_uri"), "http://127.0.0.1:3000/api/spotify/callback");
    assert.equal(url.searchParams.get("scope"), "user-read-currently-playing user-read-recently-played");
    assert.equal(url.searchParams.get("client_id"), "client-id");
    assert.equal(url.searchParams.get(SECRET), null);
  });

  it("escapes the refresh token in the setup page", () => {
    const html = setup.renderRefreshTokenPage({
      refreshToken: `<script>alert("x")</script>`,
      scope: "user-read-currently-playing user-read-recently-played",
    });
    assert.equal(html.includes("<script>"), false);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /SPOTIFY_REFRESH_TOKEN/);
  });

  it("exchanges an authorization code without returning the client secret", async () => {
    let seen;
    const result = await setup.exchangeAuthorizationCode({
      code: "auth-code",
      clientId: "client-id",
      clientSecret: SECRET,
      fetchImpl: async (url, init) => {
        seen = { url: String(url), authorization: new Headers(init.headers).get("authorization"), body: init.body.toString() };
        return json(200, { refresh_token: "issued-refresh-token", scope: "user-read-currently-playing user-read-recently-played" });
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.refreshToken, "issued-refresh-token");
    assert.equal(seen.url, "https://accounts.spotify.com/api/token");
    assert.match(seen.body, /grant_type=authorization_code/);
    assert.match(seen.body, /redirect_uri=http%3A%2F%2F127.0.0.1%3A3000%2Fapi%2Fspotify%2Fcallback/);
    assert.equal(JSON.stringify(result).includes(SECRET), false);
    const basic = `Basic ${Buffer.from(`client-id:${SECRET}`, "utf8").toString("base64")}`;
    assert.equal(seen.authorization, basic);
  });
});

describe("public payload", () => {
  it("rejects links and artwork that are not Spotify's", () => {
    assert.equal(
      contract.readNowPlaying({
        status: "playing",
        track: { name: "x", artist: "y", href: "https://evil.example/track", artUrl: ART },
      }),
      null,
    );
    const parsed = contract.readNowPlaying({
      status: "last-played",
      track: { name: "x", artist: "y", href: "https://open.spotify.com/track/abc", artUrl: "http://i.scdn.co/image/a" },
    });
    assert.equal(parsed.track.artUrl, null);
    assert.deepEqual(contract.readNowPlaying({ status: "unavailable" }), { status: "unavailable" });
  });
});
