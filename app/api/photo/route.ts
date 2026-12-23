import { identity, guard, check } from "../../../lib";
import { reviewPhoto } from "../../../services";
export async function POST(req: Request) {
  try {
    await guard("reviewPhoto");
    const id = (await identity())?.userId;
    check(id);
    return Response.json({ url: await reviewPhoto(req, id) });
  } catch {
    return Response.json({ error: "ارسال عکس انجام نشد" }, { status: 400 });
  }
}
