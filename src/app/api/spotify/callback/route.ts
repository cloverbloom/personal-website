import { NextRequest, NextResponse } from "next/server";

import {
  exchangeAuthorizationCode,
  isSpotifySetupAllowed,
  renderRefreshTokenPage,
  renderSetupMessage,
  SETUP_STATE_COOKIE,
  statesMatch,
} from "@/lib/spotify-setup";

export const runtime = "nodejs";

function html(body: string, status = 200) {
  const response = new NextResponse(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
  response.cookies.set(SETUP_STATE_COOKIE, "", { httpOnly: true, path: "/api/spotify", maxAge: 0 });
  return response;
}

function denied() {
  return NextResponse.json(
    { error: "Not found" },
    { status: 404, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: NextRequest) {
  if (
    !isSpotifySetupAllowed({
      nodeEnv: process.env.NODE_ENV,
      vercelEnv: process.env.VERCEL_ENV,
      host: request.headers.get("host"),
    })
  ) {
    return denied();
  }

  const state = request.nextUrl.searchParams.get("state") ?? "";
  const expected = request.cookies.get(SETUP_STATE_COOKIE)?.value ?? "";
  if (!statesMatch(expected, state)) {
    return html(renderSetupMessage("This setup session expired. Open /api/spotify/setup again."), 400);
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return html(
      renderSetupMessage("Spotify did not authorize the app. Open /api/spotify/setup to try again."),
      400,
    );
  }

  const code = request.nextUrl.searchParams.get("code") ?? "";
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim() ?? "";
  if (!code || !clientId || !clientSecret) {
    return html(
      renderSetupMessage(
        "The authorization code or app credentials are missing. Check .env.local and open /api/spotify/setup again.",
      ),
      400,
    );
  }

  const exchanged = await exchangeAuthorizationCode({ code, clientId, clientSecret });
  if (!exchanged.ok) {
    console.error(`Spotify authorization code exchange failed (${exchanged.error}).`);
    return html(
      renderSetupMessage(
        "Spotify did not return a refresh token. Check the client id, client secret, and redirect URI, then open /api/spotify/setup again.",
      ),
      400,
    );
  }

  return html(renderRefreshTokenPage({ refreshToken: exchanged.refreshToken, scope: exchanged.scope }));
}
