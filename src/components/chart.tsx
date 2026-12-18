"use client";

import { useMemo, useState } from "react";

type Point = { label: string; clicks: number; date?: string };

/**
 * Area chart drawn with plain SVG.
 * No chart library: the bundle stays small and every coordinate is readable.
 */
export function AreaChart({ data, height = 180 }: { data: Point[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);

  const width = 640;
  const padding = { top: 12, right: 8, bottom: 22, left: 8 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const { points, max, path, area } = useMemo(() => {
    const max = Math.max(1, ...data.map((d) => d.clicks));
    const step = data.length > 1 ? innerW / (data.length - 1) : innerW;
    const points = data.map((d, i) => ({
      x: padding.left + i * step,
      y: padding.top + innerH - (d.clicks / max) * innerH,
      ...d,
    }));
    const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const area = `${line} L${points.at(-1)?.x ?? 0},${padding.top + innerH} L${points[0]?.x ?? 0},${padding.top + innerH} Z`;
    return { points, max, path: line, area };
  }, [data, innerH, innerW, padding.left, padding.top]);

  if (data.length === 0) {
    return <div className="grid h-40 place-items-center text-sm text-muted">No data yet</div>;
  }

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Clicks over time">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + innerH * ratio}
            y2={padding.top + innerH * ratio}
            stroke="var(--border)"
            strokeDasharray="4 6"
          />
        ))}

        <path d={area} fill="url(#areaFill)" />
        <path d={path} fill="none" stroke="var(--brand)" strokeWidth="2.2" strokeLinejoin="round" />

        {points.map((p, i) => (
          <g key={p.label + i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hover === i ? 4.5 : 0}
              fill="var(--brand)"
              stroke="var(--panel)"
              strokeWidth="2"
            />
            <rect
              x={p.x - innerW / Math.max(1, data.length) / 2}
              y={padding.top}
              width={Math.max(6, innerW / Math.max(1, data.length))}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          </g>
        ))}

        {data.map((d, i) =>
          i % Math.ceil(data.length / 7) === 0 ? (
            <text
              key={d.label + i}
              x={points[i].x}
              y={height - 4}
              textAnchor="middle"
              fontSize="10"
              fill="var(--muted)"
            >
              {d.label}
            </text>
          ) : null,
        )}
      </svg>

      {hover !== null && points[hover] && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg border bg-panel px-2 py-1 text-xs shadow"
          style={{ left: `${(points[hover].x / width) * 100}%`, top: 0 }}
        >
          <strong>{points[hover].clicks}</strong> clicks · {points[hover].label}
        </div>
      )}

      <p className="mt-1 text-right text-[11px] text-muted">peak {max} clicks/day</p>
    </div>
  );
}

/** Horizontal bars used for devices / referrers / countries. */
export function BarList({ items, empty = "No data yet" }: { items: { name: string; count: number }[]; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  if (items.length === 0) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.name}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="capitalize text-text">{item.name.toLowerCase()}</span>
            <span className="text-muted">{item.count}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-panel2">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
