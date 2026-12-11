import { connection, NextResponse } from "next/server";

import { getNowPlaying } from "@/lib/spotify";

export const runtime = "nodejs";

export async function GET() {
  await connection();

  try {
    const body = await getNowPlaying();
    const cacheControl =
      body.status === "unavailable"
        ? "private, no-store"
        : "public, max-age=0, s-maxage=20";

    return NextResponse.json(body, {
      headers: { "Cache-Control": cacheControl },
    });
  } catch {
    return NextResponse.json(
      { status: "unavailable" },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
