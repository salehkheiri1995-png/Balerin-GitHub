import { settle } from "../../gateway";
import { site } from "../../lib";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (
    /^[a-zA-Z0-9]+$/.test(q.get("Authority") || "") &&
    q.get("Status") === "OK"
  )
    try {
      const id = await settle(q.get("Authority") || "");
      return Response.redirect(site + "/account?paid=" + id);
    } catch {}
  return Response.redirect(site + "/account?failed=1");
}
