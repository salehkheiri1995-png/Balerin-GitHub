import { notFound } from "next/navigation";
import { db, identity } from "../../../lib";
import { fa, money, states } from "../../../money";
import { homepage } from "../../../homepage";
import { PrintDocButton } from "../../print-trigger";

export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [member, admin] = await Promise.all([identity(), identity(true)]);
  const userId = member?.userId || undefined;
  const isAdmin = Boolean(admin?.adminId);
  if (!userId && !isAdmin) notFound();

  const order = await db.order.findFirst({
    where: {
      OR: [{ id }, { publicCode: id }],
      ...(isAdmin ? {} : { userId }),
    },
    include: {
      items: true,
      user: { select: { name: true, phone: true } },
      payment: { select: { reference: true } },
      events: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  const rawSettings = await db.setting.findMany({
    where: {
      id: { in: ["theme", "homepage", "contact", "address", "postal"] },
    },
  });
  const s = Object.fromEntries(rawSettings.map((x) => [x.id, x.value]));
  const theme = s.theme ? JSON.parse(s.theme) : null;
  const h = homepage(s);
  const storeName = theme?.brand || "بوتیک بالرین";
  const orderCode = (order.publicCode || order.id).slice(-8).toUpperCase();
  const subtotal = order.total + order.discount - order.fee;
  const stateIdx = states.indexOf(order.status);
  const created = new Date(order.createdAt).toLocaleString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tehran",
  });

  return (
    <div className="docPage">
      <div className="docShell">
        <div className="docBar noPrint">
          <a
            href={
              isAdmin
                ? "/admin?tab=1&focus=" + order.id
                : "/account?section=orders&order=" + order.id
            }
            className="docBack"
          >
            ← بازگشت به جزئیات سفارش
          </a>
          <div className="docBarLeft">
            {isAdmin && (
              <a
                href={"/admin/labels?id=" + order.id}
                className="outline docLinkBtn"
              >
                چاپ برچسب پستی
              </a>
            )}
            <PrintDocButton label="چاپ / ذخیره PDF فاکتور" />
          </div>
        </div>

        <article className="invSheet">
          <header className="invHead">
            <div className="invBrand">
              <img src={h.logo} alt={storeName} />
              <div>
                <h1>{storeName}</h1>
                {s.contact && <p>تلفن تماس: {s.contact}</p>}
                {s.address && <p>{s.address}</p>}
              </div>
            </div>
            <div className="invMeta">
              <span className="invKind">صورت‌حساب فروش</span>
              <strong dir="ltr">#{orderCode}</strong>
              <small>{created}</small>
              <em data-state={stateIdx}>{order.status}</em>
            </div>
          </header>

          <section className="invGrid">
            <div className="invInfoCard">
              <h2>مشخصات خریدار و گیرنده</h2>
              <div>
                <span>نام گیرنده:</span>
                <strong>{order.recipient || order.user.name || "—"}</strong>
              </div>
              <div>
                <span>شماره تماس:</span>
                <strong dir="ltr">{order.phone || order.user.phone}</strong>
              </div>
              {(order.province || order.city) && (
                <div>
                  <span>استان و شهر:</span>
                  <strong>
                    {[order.province, order.city].filter(Boolean).join("، ")}
                  </strong>
                </div>
              )}
              {order.postal && (
                <div>
                  <span>کد پستی:</span>
                  <strong dir="ltr">{order.postal}</strong>
                </div>
              )}
              <div>
                <span>نشانی تحویل:</span>
                <strong>{order.address}</strong>
              </div>
            </div>

            <div className="invInfoCard">
              <h2>اطلاعات ارسال و پرداخت</h2>
              <div>
                <span>شیوه ارسال:</span>
                <strong>{order.shipping}</strong>
              </div>
              <div>
                <span>وضعیت سفارش:</span>
                <strong>{order.status}</strong>
              </div>
              {order.payment?.reference && (
                <div>
                  <span>کد پیگیری پرداخت:</span>
                  <strong dir="ltr">{order.payment.reference}</strong>
                </div>
              )}
              {order.tracking && (
                <div>
                  <span>کد رهگیری مرسوله:</span>
                  <strong dir="ltr">{order.tracking}</strong>
                </div>
              )}
              {order.publicCode && (
                <div>
                  <span>کد پیگیری سفارش:</span>
                  <strong dir="ltr">{order.publicCode}</strong>
                </div>
              )}
            </div>
          </section>

          <div className="invTableWrap">
            <table className="invTable">
              <thead>
                <tr>
                  <th>ردیف</th>
                  <th>شرح کالا</th>
                  <th>تعداد</th>
                  <th>قیمت واحد</th>
                  <th>جمع کل</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td>{fa(idx + 1)}</td>
                    <td>{item.name}</td>
                    <td>{fa(item.qty)}</td>
                    <td>{money(item.price)}</td>
                    <td>
                      <strong>{money(item.price * item.qty)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="invTotals">
            <div>
              <span>جمع کالاها</span>
              <b>{money(subtotal)}</b>
            </div>
            {order.discount > 0 && (
              <div className="invDiscount">
                <span>
                  تخفیف {order.couponCode ? `(${order.couponCode})` : ""}
                </span>
                <b>− {money(order.discount)}</b>
              </div>
            )}
            <div>
              <span>هزینه ارسال ({order.shipping})</span>
              <b>{order.fee === 0 ? "رایگان" : money(order.fee)}</b>
            </div>
            <div className="invGrand">
              <span>مبلغ قابل پرداخت</span>
              <strong>{money(order.total)}</strong>
            </div>
          </section>

          <footer className="invFoot">
            با تشکر از خرید شما از {storeName} — این صورت‌حساب به‌صورت سیستمی
            صادر شده است.
          </footer>
        </article>
      </div>
    </div>
  );
}
