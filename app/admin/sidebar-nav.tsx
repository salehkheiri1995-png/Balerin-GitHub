"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { fa } from "../../money";
import {
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Package,
  FolderTree,
  Users,
  TicketPercent,
  Truck,
  Settings,
  CreditCard,
  MessageCircle,
  History,
  Shield,
  Image as Picture,
  Layers,
  Newspaper,
  Megaphone,
  ChartColumn,
  ShoppingCart,
  Mail,
  Send,
  Bell,
  BellRing,
  Undo2,
  Sheet,
  TrendingUp,
  Wallet,
  Smartphone,
  AtSign,
  Mails,
  Headphones,
  Boxes,
  ChevronDown,
} from "lucide-react";

const icons = [
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Package,
  FolderTree,
  Users,
  TicketPercent,
  Truck,
  Settings,
  CreditCard,
  MessageCircle,
  History,
  Shield,
  Picture,
  Layers,
  Newspaper,
  Megaphone,
  ChartColumn,
  ShoppingCart,
  Mail,
  Send,
  BellRing,
  Undo2,
  Sheet,
  TrendingUp,
  Wallet,
  Smartphone,
  AtSign,
  Mails,
  Headphones,
  Boxes,
  Layers,
  Bell,
  Layers,
  LayoutDashboard,
  Layers,
];

const groups = [
  { name: "عملیات روزانه", Icon: ShoppingBag, ids: [0, 1, 29, 32, 19, 22, 9] },
  { name: "کاتالوگ و انبار", Icon: Package, ids: [3, 30, 4, 23, 21, 2] },
  { name: "مشتریان و بازاریابی", Icon: Users, ids: [5, 6, 16, 18, 20] },
  { name: "محتوای فروشگاه", Icon: Layers, ids: [34, 35, 33, 31, 13, 14, 15] },
  { name: "گزارش‌ها", Icon: ChartColumn, ids: [24, 17, 10, 28, 11] },
  { name: "تنظیمات", Icon: Settings, ids: [8, 7, 25, 26, 27, 12] },
];

function groupFor(tab: number) {
  return groups.find((g) => g.ids.includes(tab))?.name || groups[0].name;
}

export function Sidebar({
  allowed,
  i,
  counts,
}: {
  allowed: string[];
  i: number;
  counts: Record<number, number>;
}) {
  const [openGroup, setOpenGroup] = useState<string>(() => groupFor(i));

  useEffect(() => {
    setOpenGroup(groupFor(i));
  }, [i]);

  function closeMobileDrawer() {
    const el = document.getElementById("manage-menu") as HTMLInputElement | null;
    if (el) el.checked = false;
  }

  return (
    <aside>
      <input type="checkbox" id="manage-menu" />
      <label htmlFor="manage-menu">☰ بخش‌های مدیریت</label>
      <div className="navAccordion">
        {groups.map(({ name, Icon: GroupIcon, ids }) => {
          const visibleIds = ids.filter((k) => Boolean(allowed[k]));
          if (!visibleIds.length) return null;
          const isOpen = openGroup === name;
          const hasActive = visibleIds.includes(i);
          const groupBadge = visibleIds.reduce((sum, k) => sum + (counts[k] || 0), 0);
          return (
            <div
              className={`navGroup navAccGroup${isOpen ? " open" : ""}${hasActive ? " hasActive" : ""}`}
              key={name}
            >
              <button
                type="button"
                className="navGroupToggle"
                aria-expanded={isOpen}
                onClick={() => setOpenGroup((cur) => (cur === name ? "" : name))}
              >
                <GroupIcon size={17} />
                <span>{name}</span>
                {!isOpen && groupBadge > 0 && <b>{fa(groupBadge)}</b>}
                <ChevronDown size={15} className="navGroupChevron" />
              </button>
              {isOpen && (
                <div className="navGroupItems">
                  {visibleIds.map((k) => {
                    const Icon = icons[k];
                    return (
                      <Link
                        href={k === 0 ? "/admin" : "/admin?tab=" + k}
                        prefetch={false}
                        aria-current={i === k ? "page" : undefined}
                        key={k}
                        onClick={closeMobileDrawer}
                      >
                        <Icon size={16} />
                        <span>{allowed[k]}</span>
                        {!!counts[k] && <b>{fa(counts[k])}</b>}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
