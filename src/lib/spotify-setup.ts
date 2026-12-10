import { randomBytes, timingSafeEqual } from "crypto";

/** Exact loopback URI. Spotify rejects `localhost` and wildcards. The port is part of the match. */
export const SPOTIFY_REDIRECT_URI = "http://127.0.0.1:3000/api/spotify/callback";

export const SPOTIFY_SCOPES = ["user-read-currently-playing", "user-read-recently-played"] as const;

export const SETUP_STATE_COOKIE = "spotify_setup_state";

const TOKEN_URL = "https://accounts.spotify.com/api/token";

export function isSpotifySetupAllowed(input: {
  nodeEnv: string | undefined;
  vercelEnv: string | undefined;
  host: string | null;
}): boolean {
  if (input.nodeEnv !== "development") return false;
  if (input.vercelEnv) return false;
  const hostname = input.host?.split(":")[0] ?? "";
  return hostname === "127.0.0.1";
}

export function createSetupState(): string {
  return randomBytes(24).toString("hex");
}

export function setupStateCookie() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: false,
    path: "/api/spotify",
    maxAge: 10 * 60,
  };
}

export function statesMatch(expected: string, received: string): boolean {
  const left = Buffer.from(expected);
  const right = Buffer.from(received);
  if (left.length === 0 || left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function authorizeUrl(clientId: string, state: string): string {
  const url = new URL("https://accounts.spotify.com/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", SPOTIFY_REDIRECT_URI);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", SPOTIFY_SCOPES.join(" "));
  url.searchParams.set("show_dialog", "true");
  return url.toString();
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderSetupMessage(message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <title>spotify setup</title>
</head>
<body>
  <p>${escapeHtml(message)}</p>
</body>
</html>`;
}

export function renderRefreshTokenPage(input: { refreshToken: string; scope: string }): string {
  const missing = SPOTIFY_SCOPES.filter((scope) => !input.scope.split(" ").includes(scope));
  const scopeWarning =
    missing.length > 0
      ? `<p>Spotify did not grant ${escapeHtml(missing.join(" "))}. In your Spotify account privacy settings, remove this app's access, then open the setup link again.</p>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <title>spotify refresh token</title>
</head>
<body>
  <h1>refresh token</h1>
  <p>Copy the value below into <code>.env.local</code> as <code>SPOTIFY_REFRESH_TOKEN</code>. Do not commit that file, and do not share the token.</p>
  <pre>${escapeHtml(input.refreshToken)}</pre>
  ${scopeWarning}
  <p>Restart the dev server. Then set <code>SPOTIFY_CLIENT_ID</code>, <code>SPOTIFY_CLIENT_SECRET</code>, and <code>SPOTIFY_REFRESH_TOKEN</code> on the Vercel project and redeploy.</p>
  <p>The refresh token lasts about 6 months. When it stops working, open <code>http://127.0.0.1:3000/api/spotify/setup</code> again. Refreshing this page will fail because the authorization code is single-use.</p>
  <p>This page only works on your computer, in local development.</p>
</body>
</html>`;
}

type TokenSuccess = { ok: true; refreshToken: string; scope: string };
type TokenFailure = { ok: false; error: string };

export async function exchangeAuthorizationCode(input: {
  code: string;
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
}): Promise<TokenSuccess | TokenFailure> {
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  let response: Response;
  try {
    response = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${input.clientId}:${input.clientSecret}`, "utf8").toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: input.code,
        redirect_uri: SPOTIFY_REDIRECT_URI,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return { ok: false, error: "token_request_failed" };
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (!response.ok) {
    const error =
      json && typeof json === "object" && typeof (json as { error?: unknown }).error === "string"
        ? (json as { error: string }).error
        : "token_request_failed";
    return { ok: false, error: /^[a-z0-9_]+$/.test(error) ? error : "token_request_failed" };
  }

  const refreshToken =
    json && typeof json === "object" && typeof (json as { refresh_token?: unknown }).refresh_token === "string"
      ? (json as { refresh_token: string }).refresh_token
      : "";
  const scope =
    json && typeof json === "object" && typeof (json as { scope?: unknown }).scope === "string"
      ? (json as { scope: string }).scope
      : "";

  if (!refreshToken) return { ok: false, error: "missing_refresh_token" };
  return { ok: true, refreshToken, scope };
}
