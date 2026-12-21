"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/orders", label: "הזמנות" },
  { href: "/production", label: "בדיקות ייצור" },
  { href: "/subcontractors", label: "קבלני משנה" },
  { href: "/supplier-contacts", label: "פניות לספקים" },
];

// The tab strip stays pinned while the page scrolls, so it is also the
// "where am I" marker: the current section is underlined in the brand navy.
export function MainNav({ openSupplierContacts }: { openSupplierContacts: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="ניווט ראשי" className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-4xl px-1 sm:px-2">
        {ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 px-1 text-[13px] font-semibold transition-colors sm:flex-none sm:px-5 sm:text-[15px] ${
                active ? "text-brand" : "text-slate-500 hover:text-brand"
              }`}
            >
              <span className="relative">
                {item.label}
                {item.href === "/supplier-contacts" && openSupplierContacts > 0 && (
                  // Floats over the label's corner so it never steals width from the text.
                  <span className="absolute -left-2.5 -top-2.5 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-[1.125rem] text-white">
                    {openSupplierContacts}
                  </span>
                )}
              </span>
              {active && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-brand" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
