"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(false);
  }, [pathname, search]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
        return;
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        a.target === "_blank" ||
        a.hasAttribute("download")
      )
        return;
      try {
        const next = new URL(a.href, location.href);
        if (next.origin !== location.origin) return;
        if (next.pathname === location.pathname && next.search === location.search) return;
        setActive(true);
      } catch {}
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        insetInline: 0,
        height: 3,
        zIndex: 99999,
        background: "linear-gradient(90deg, #4f46e5, #818cf8, #4f46e5)",
        backgroundSize: "200% 100%",
        animation: "navProgSlide 0.9s linear infinite",
        pointerEvents: "none",
      }}
    />
  );
}
