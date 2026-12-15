import { connection, NextResponse } from "next/server";
import { buildLiveStatusMeta } from "@/lib/api/route-helpers";

export async function GET() {
  await connection();

  return NextResponse.json(
    { meta: buildLiveStatusMeta() },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
