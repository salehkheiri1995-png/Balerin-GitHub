"use client";
import { useState } from "react";
import { Printer } from "lucide-react";

export function PrintDocButton({ label = "چاپ / ذخیره PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      className="primary docPrintBtn"
      onClick={() => window.print()}
    >
      <Printer size={16} />
      {label}
    </button>
  );
}

export function LabelToolbar({ count }: { count: number }) {
  const [size, setSize] = useState<"a4" | "thermal">("a4");
  return (
    <div className="docBar noPrint">
      <div className="docBarRight">
        <a href="/admin?tab=1" className="docBack">
          ← بازگشت به سفارش‌ها
        </a>
        <span className="docCount">
          {count.toLocaleString("fa-IR")} برچسب آماده چاپ
        </span>
      </div>
      <div className="docBarLeft">
        <select
          aria-label="قالب چاپ برچسب"
          value={size}
          onChange={(e) => {
            const v = e.target.value as "a4" | "thermal";
            setSize(v);
            document.documentElement.dataset.labelMode = v;
          }}
        >
          <option value="a4">چاپ روی برگه A4 (۲ برچسب در صفحه)</option>
          <option value="thermal">چاپ لیبل‌زن / تک‌برگ A6</option>
        </select>
        <PrintDocButton label="چاپ برچسب‌های پستی" />
      </div>
    </div>
  );
}
