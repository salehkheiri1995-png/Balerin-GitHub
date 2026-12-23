import { redirect } from "next/navigation";
import { db, identity } from "../../../lib";
import { fa } from "../../../money";
import { homepage } from "../../../homepage";
import { LabelToolbar } from "../../print-trigger";

export const dynamic = "force-dynamic";

export default async function PostalLabelsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; ids?: string }>;
}) {
  const admin = (await identity(true))?.admin;
  if (!admin) redirect("/account?manage=1&tab=1");

  const { id, ids } = await searchParams;
  const requested = (ids ? ids.split(",") : id ? [id] : [])
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 100);

  const [orders, rawSettings] = await Promise.all([
    requested.length
      ? db.order.findMany({
          where: { id: { in: requested } },
          include: {
            items: true,
            user: { select: { name: true, phone: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : [],
    db.setting.findMany({
      where: {
        id: { in: ["theme", "homepage", "contact", "address", "postal"] },
      },
    }),
  ]);

  const s = Object.fromEntries(rawSettings.map((x) => [x.id, x.value]));
  const theme = s.theme ? JSON.parse(s.theme) : null;
  const h = homepage(s);
  const storeName = theme?.brand || "بوتیک بالرین";
  const senderMissing = !s.address || !s.contact || !s.postal;

  return (
    <div className="docPage labelPage">
      <div className="docShell">
        <LabelToolbar count={orders.length} />

        {senderMissing && (
          <div className="addrWarning noPrint" style={{ marginBottom: 16 }}>
            <div>
              <strong>مشخصات فرستنده (فروشگاه) کامل نیست.</strong>
              <p>
                برای چاپ کامل بخش فرستنده روی برچسب‌های اداره پست، نشانی فروشگاه،
                راه تماس و کد پستی فروشگاه را در تنظیمات ثبت کنید.
              </p>
              <a href="/admin?tab=8" className="primary">
                تکمیل مشخصات فرستنده در تنظیمات
              </a>
            </div>
          </div>
        )}

        {!orders.length ? (
          <div className="invSheet" style={{ textAlign: "center" }}>
            <p>سفارشی برای چاپ برچسب پستی انتخاب نشده است.</p>
            <a href="/admin?tab=1" className="primary">
              بازگشت به فهرست سفارش‌ها
            </a>
          </div>
        ) : (
          <div className="postLabelGrid">
            {orders.map((o) => {
              const code = (o.publicCode || o.id).slice(-8).toUpperCase();
              const date = new Date(o.createdAt).toLocaleDateString("fa-IR", {
                timeZone: "Asia/Tehran",
              });
              const totalQty = o.items.reduce((n, x) => n + x.qty, 0);
              return (
                <section className="postLabel" key={o.id}>
                  <div className="plTop">
                    <div className="plBrand">
                      <img src={h.logo} alt={storeName} />
                      <div>
                        <strong>{storeName}</strong>
                        <small>برچسب ارسال مرسوله پستی</small>
                      </div>
                    </div>
                    <div className="plShipBox">
                      <b>{o.shipping}</b>
                      <span>
                        سفارش <bdi dir="ltr">#{code}</bdi> • {date}
                      </span>
                    </div>
                  </div>

                  <div className="plSender">
                    <div className="plTag">فرستنده</div>
                    <div className="plSenderBody">
                      <div>
                        <strong>{storeName}</strong>
                        {s.contact && (
                          <span className="plInlineMeta">
                            تلفن: <bdi dir="ltr">{s.contact}</bdi>
                          </span>
                        )}
                        {s.postal && (
                          <span className="plInlineMeta">
                            کد پستی: <bdi dir="ltr">{s.postal}</bdi>
                          </span>
                        )}
                      </div>
                      <p>{s.address || "نشانی فروشگاه در تنظیمات ثبت شود"}</p>
                    </div>
                  </div>

                  <div className="plReceiver">
                    <div className="plTag solid">گیرنده</div>
                    <div className="plReceiverBody">
                      <div className="plRecHead">
                        <strong className="plRecName">
                          {o.recipient || o.user.name || "گیرنده"}
                        </strong>
                        {(o.province || o.city) && (
                          <span className="plCityBadge">
                            {[o.province, o.city].filter(Boolean).join(" — ")}
                          </span>
                        )}
                      </div>
                      <p className="plRecAddr">{o.address}</p>
                      <div className="plKeyGrid">
                        <div className="plKeyBox">
                          <span>کد پستی گیرنده</span>
                          <strong dir="ltr">{o.postal || "—"}</strong>
                        </div>
                        <div className="plKeyBox">
                          <span>شماره تماس گیرنده</span>
                          <strong dir="ltr">{o.phone || o.user.phone}</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="plFooter">
                    <div className="plItems">
                      <b>محتویات بسته ({fa(totalQty)} عدد):</b>{" "}
                      {o.items
                        .map((i) => `${i.name} (${fa(i.qty)}×)`)
                        .join(" ، ")}
                    </div>
                    {o.tracking && (
                      <div className="plTrack">
                        کد رهگیری: <bdi dir="ltr">{o.tracking}</bdi>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
