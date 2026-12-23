import { settle } from "../../../gateway";
import { site } from "../../../lib";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("trackId");
  if (q.get("success") === "1" && id && /^[1-9]\d{0,15}$/.test(id)) {
    try {
      const order = await settle("zibal:" + id);
      return Response.redirect(
        site + "/account?paid=" + encodeURIComponent(order),
      );
    } catch {}
  }
  return Response.redirect(site + "/account?failed=1");
}
