"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Phone-only menu: a toggle in the header that drops the section links below it. */
export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex size-10 items-center justify-center border border-line text-fg transition-colors hover:border-accent"
      >
        <span aria-hidden className="relative block h-3 w-4">
          <span className={`absolute left-0 h-0.5 w-4 bg-current transition-transform ${open ? "top-[5px] rotate-45" : "top-0"}`} />
          <span className={`absolute top-[5px] left-0 h-0.5 w-4 bg-current transition-opacity ${open ? "opacity-0" : ""}`} />
          <span className={`absolute left-0 h-0.5 w-4 bg-current transition-transform ${open ? "top-[5px] -rotate-45" : "top-[10px]"}`} />
        </span>
      </button>

      {open && (
        <ul
          id="mobile-menu"
          className="absolute inset-x-0 top-16 border-b border-line bg-bg font-mono text-sm tracking-[0.15em] uppercase"
        >
          {links.map((l) => (
            <li key={l.href} className="border-t border-line">
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                className="block px-4 py-4 text-subtle transition-colors hover:text-accent"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
