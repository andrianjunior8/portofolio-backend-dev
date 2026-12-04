"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";
import type { Metric } from "@/content/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/** Counts up to the metric's value the first time it scrolls into view. */
export function MetricCounter({ metric }: { metric: Metric }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = usePrefersReducedMotion();
  const decimals = metric.decimals ?? 0;

  // The final value is rendered up front, so the number is right even if the
  // animation never runs; it only drops to zero once counting starts.
  useEffect(() => {
    const node = ref.current;
    if (!inView || reduce || !node) return;
    const controls = animate(0, metric.value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = v.toFixed(decimals);
      },
    });
    return () => controls.stop();
  }, [inView, reduce, metric.value, decimals]);

  return (
    <span className="tabular-nums">
      {metric.prefix}
      <span ref={ref}>{metric.value.toFixed(decimals)}</span>
      {metric.suffix}
    </span>
  );
}
