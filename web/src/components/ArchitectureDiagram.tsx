"use client";

import { useState, type KeyboardEvent } from "react";
import type { Diagram, DiagramNode, NodeKind } from "@/content/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

type Layout = {
  width: number;
  height: number;
  nodeW: number;
  nodeH: number;
  labelSize: number;
  kindSize: number;
  edgeSize: number;
  /** Maps a node's authored (landscape) centre to this layout. */
  place: (n: DiagramNode) => { x: number; y: number };
};

const LANDSCAPE: Layout = {
  width: 1000,
  height: 520,
  nodeW: 136,
  nodeH: 60,
  labelSize: 16,
  kindSize: 10,
  edgeSize: 11,
  place: (n) => ({ x: n.x, y: n.y }),
};

// Phones get the same graph transposed, so the flow reads top to bottom.
const PORTRAIT: Layout = {
  width: 540,
  height: 1000,
  nodeW: 160,
  nodeH: 64,
  labelSize: 20,
  kindSize: 12,
  edgeSize: 13,
  place: (n) => ({ x: n.y + 10, y: n.x }),
};

const KIND_LABEL: Record<NodeKind, string> = {
  client: "client",
  edge: "edge",
  service: "go service",
  worker: "go worker",
  queue: "stream",
  cache: "cache",
  db: "storage",
  external: "external",
};

/** Services and workers are the parts written in Go, so they get the accent. */
const isMine = (kind: NodeKind) => kind === "service" || kind === "worker";

export function ArchitectureDiagram({ diagram, title }: { diagram: Diagram; title: string }) {
  const defaultId = diagram.nodes.find((n) => n.kind === "service")?.id ?? diagram.nodes[0]?.id;
  const [selectedId, setSelectedId] = useState(defaultId);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const selected = diagram.nodes.find((n) => n.id === selectedId);

  const shared = {
    diagram,
    title,
    activeId: hoveredId ?? selectedId,
    selectedId,
    onSelect: setSelectedId,
    onHover: setHoveredId,
  };

  return (
    <figure className="border border-line bg-surface/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 font-mono text-[11px] tracking-wide text-subtle uppercase">
        <span>
          <span className="text-accent">●</span> architecture / {title.toLowerCase()}
        </span>
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <span className="mr-1.5 inline-block size-2.5 bg-accent align-[-1px]" />
            built in go
          </span>
          <span>── sync</span>
          <span>┄┄ async</span>
        </span>
      </div>

      <div className="hidden px-2 py-4 md:block">
        <DiagramSvg layout={LANDSCAPE} {...shared} />
      </div>
      <div className="px-2 py-4 md:hidden">
        <DiagramSvg layout={PORTRAIT} {...shared} />
      </div>

      <figcaption aria-live="polite" className="grid gap-1 border-t border-line px-4 py-4 md:grid-cols-[220px_1fr] md:gap-6">
        {selected && (
          <>
            <p className="font-display text-lg font-semibold">
              <span className="text-accent">▸</span> {selected.label}
              <span className="ml-2 font-mono text-[11px] font-normal tracking-wide text-subtle uppercase">
                {KIND_LABEL[selected.kind]}
              </span>
            </p>
            <p className="text-subtle">{selected.detail}</p>
          </>
        )}
      </figcaption>
    </figure>
  );
}

function DiagramSvg({
  layout,
  diagram,
  title,
  activeId,
  selectedId,
  onSelect,
  onHover,
}: {
  layout: Layout;
  diagram: Diagram;
  title: string;
  activeId: string | undefined;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const reduce = usePrefersReducedMotion();
  const { nodeW: w, nodeH: h } = layout;
  const pos = new Map(diagram.nodes.map((n) => [n.id, layout.place(n)]));

  const onKey = (id: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
    }
  };

  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      role="group"
      aria-label={`Architecture diagram for ${title}. Select a component to read about it.`}
      className="block h-auto w-full"
    >
      {diagram.edges.map((edge, i) => {
        const a = pos.get(edge.from);
        const b = pos.get(edge.to);
        if (!a || !b) return null;
        const path = edgePath(a, b, w, h);
        const lit = activeId === edge.from || activeId === edge.to;
        const labelW = (edge.label?.length ?? 0) * layout.edgeSize * 0.62 + 8;
        const showLabel = edge.label && (path.vertical || labelW <= path.gap);
        return (
          <g key={`${edge.from}-${edge.to}`}>
            <path
              d={path.d}
              fill="none"
              stroke={lit ? "var(--color-accent)" : "#3a3a3a"}
              strokeWidth={lit ? 2 : 1.5}
              strokeDasharray={edge.async ? "6 6" : undefined}
              className="transition-[stroke] duration-300"
            />
            {!reduce && (
              <circle r={4} fill={edge.async ? "var(--color-fg)" : "var(--color-accent)"}>
                <animateMotion
                  dur={edge.async ? "3.2s" : "2.2s"}
                  begin={`${(i * 0.37) % 2}s`}
                  repeatCount="indefinite"
                  path={path.d}
                />
              </circle>
            )}
            {showLabel && (
              <text
                x={path.vertical ? path.mid.x + 8 : path.mid.x}
                y={path.vertical ? path.mid.y + 4 : path.mid.y - 8}
                textAnchor={path.vertical ? "start" : "middle"}
                fontSize={layout.edgeSize}
                className="fill-subtle font-mono"
              >
                {edge.label}
              </text>
            )}
          </g>
        );
      })}

      {diagram.nodes.map((n) => {
        const p = pos.get(n.id)!;
        const mine = isMine(n.kind);
        const active = activeId === n.id;
        return (
          <g
            key={n.id}
            transform={`translate(${p.x - w / 2} ${p.y - h / 2})`}
            role="button"
            tabIndex={0}
            aria-pressed={selectedId === n.id}
            aria-label={`${n.label}, ${KIND_LABEL[n.kind]}`}
            onClick={() => onSelect(n.id)}
            onKeyDown={onKey(n.id)}
            onMouseEnter={() => onHover(n.id)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(n.id)}
            onBlur={() => onHover(null)}
            className="cursor-pointer outline-none"
          >
            <rect
              width={w}
              height={h}
              fill={mine ? "var(--color-accent)" : "var(--color-bg)"}
              stroke={active ? (mine ? "var(--color-fg)" : "var(--color-accent)") : "var(--color-line)"}
              strokeWidth={active ? 2.5 : 1}
            />
            {selectedId === n.id && <rect x={-6} y={-6} width={w + 12} height={h + 12} fill="none" stroke="var(--color-accent)" strokeDasharray="3 4" />}
            <text
              x={10}
              y={layout.kindSize + 8}
              fontSize={layout.kindSize}
              className={`font-mono uppercase ${mine ? "fill-bg/70" : "fill-subtle"}`}
              letterSpacing="0.08em"
            >
              {KIND_LABEL[n.kind]}
            </text>
            <text
              x={10}
              y={h - 14}
              fontSize={layout.labelSize}
              className={`font-display font-semibold ${mine ? "fill-bg" : "fill-fg"}`}
            >
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

type Point = { x: number; y: number };

/** A smooth connector between two boxes, leaving from the facing sides. */
function edgePath(a: Point, b: Point, w: number, h: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) >= Math.abs(dy) * 1.2) {
    const sx = a.x + (Math.sign(dx) * w) / 2;
    const ex = b.x - (Math.sign(dx) * w) / 2;
    const mx = (sx + ex) / 2;
    return {
      d: `M${sx},${a.y} C${mx},${a.y} ${mx},${b.y} ${ex},${b.y}`,
      mid: { x: mx, y: (a.y + b.y) / 2 },
      vertical: false,
      gap: Math.abs(ex - sx),
    };
  }
  const sy = a.y + (Math.sign(dy) * h) / 2;
  const ey = b.y - (Math.sign(dy) * h) / 2;
  const my = (sy + ey) / 2;
  return {
    d: `M${a.x},${sy} C${a.x},${my} ${b.x},${my} ${b.x},${ey}`,
    mid: { x: (a.x + b.x) / 2, y: my },
    vertical: true,
    gap: Math.abs(ey - sy),
  };
}
