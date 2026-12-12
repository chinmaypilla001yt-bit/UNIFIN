export const dynamic = "force-dynamic";

// The marketing site has no database dependency, so health is independent of one.
export async function GET() {
  return Response.json({ ok: true, service: "unifin-web" });
}
