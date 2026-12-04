"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "./button";

export function CopyButton({ value, label = "Copy", className = "" }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}
      className={buttonClass("ghost", className)}
      aria-live="polite"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
