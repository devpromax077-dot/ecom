import { connection, NextResponse } from "next/server";

export async function GET() {
  // Opt this route out of prerendering so the health check reflects the live server.
  await connection();
  return NextResponse.json({ status: "ok" });
}
