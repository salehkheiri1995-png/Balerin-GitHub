"use client";
import { fields, send } from "../action";
export default function Form({
  op,
  children,
  upload = false,
  label = "ذخیره",
}: {
  op: string;
  children: React.ReactNode;
  label?: string;
  upload?: boolean;
}) {
  return (
    <form
      onSubmit={async (e) => {
        const d = fields(e);
        if (
          ["broadcast", "block", "trialVisibility"].includes(op) &&
          !confirm("آیا از انجام این عملیات مطمئنید؟")
        )
          return;
        if (label === "حذف" && !confirm("حذف شود؟")) return;
        await send(op, d, true);
        if (
          ["content", "erase"].includes(op) &&
          ["13", "14", "16"].includes(
            new URLSearchParams(location.search).get("tab") || "",
          )
        )
          location.assign("/admin?tab=33");
        else if (op === "product" || op === "delete")
          location.assign("/admin?tab=3");
        else location.reload();
      }}
    >
      {children}
      {upload && (
        <label>
          افزودن عکس
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0],
                area = e.target.form?.querySelector<HTMLTextAreaElement>(
                  "textarea[name=images],textarea[name=image]",
                );
              if (!file || !area) return;
              const r = await fetch("/api/admin/image", {
                method: "POST",
                body: file,
              });
              if (!r.ok) return alert("بارگذاری ناموفق بود");
              area.value = [
                area.name === "image" ? "" : area.value,
                (await r.json()).url,
              ]
                .filter(Boolean)
                .join("\n");
            }}
          />
        </label>
      )}
      <button className="primary">{label}</button>
    </form>
  );
}
