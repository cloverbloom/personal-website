import { NextRequest, NextResponse } from "next/server";

import {
  authorizeUrl,
  createSetupState,
  isSpotifySetupAllowed,
  renderSetupMessage,
  SETUP_STATE_COOKIE,
  setupStateCookie,
} from "@/lib/spotify-setup";

export const runtime = "nodejs";

function html(body: string, status = 200) {
  return new NextResponse(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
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

  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim() ?? "";
  if (!clientId || !process.env.SPOTIFY_CLIENT_SECRET?.trim()) {
    return html(
      renderSetupMessage(
        "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env.local, then restart the dev server. Do not put these in the browser.",
      ),
      400,
    );
  }

  const state = createSetupState();
  const response = NextResponse.redirect(authorizeUrl(clientId, state));
  response.cookies.set(SETUP_STATE_COOKIE, state, setupStateCookie());
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
