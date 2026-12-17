import { connection } from "next/server";
import { getState } from "@/lib/state";

export async function GET() {
  await connection();
  return Response.json(await getState(), { headers: { "cache-control": "no-store" } });
}
