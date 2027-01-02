import type { ReactNode } from "react";

import type { VisualSpec } from "../mve/contracts";
import { getRenderer, registerRenderer } from "../mve/rendererRegistry";

interface PanSpec {
  x_count: number;
  units: number;
}

interface FractionSpec {
  numerator: number;
  denominator: number;
}

interface TapeSegment {
  label: string;
  span: number;
  highlight: boolean;
}

interface AlgebraTerm {
  coefficient: number;
  variable?: string | null;
  degree: number;
  label: string;
  sign_changed?: boolean;
}

function AreaModel({ spec }: { spec: VisualSpec }) {
  const a = spec.a ?? 1;
  const b = spec.b ?? 1;
  const xW = 120;
  const bW = Math.min(120, Math.max(40, Math.abs(b) * 18));
  const h = Math.min(140, Math.max(48, Math.abs(a) * 22));
  const totalW = xW + bW;
  const bx = 60;
  const by = 40;
  return (
    <svg viewBox={`0 0 ${bx + totalW + 40} ${by + h + 50}`} className="visual" role="img" aria-label={spec.aria_label}>
      <text x={bx + xW / 2} y={by - 12} textAnchor="middle" className="viz-label">x</text>
      <text x={bx + xW + bW / 2} y={by - 12} textAnchor="middle" className="viz-label">{b}</text>
      <text x={bx - 14} y={by + h / 2} textAnchor="middle" className="viz-label">{a}</text>
      <rect x={bx} y={by} width={xW} height={h} className="viz-cell viz-cell-a" />
      <rect x={bx + xW} y={by} width={bW} height={h} className="viz-cell viz-cell-b" />
      <text x={bx + xW / 2} y={by + h / 2 + 6} textAnchor="middle" className="viz-term">{a}x</text>
      <text x={bx + xW + bW / 2} y={by + h / 2 + 6} textAnchor="middle" className="viz-term">{a}·{b}</text>
    </svg>
  );
}

function ArrayModel({ spec }: { spec: VisualSpec }) {
  const rows = Math.min(10, Math.max(1, Math.floor(spec.rows ?? 1)));
  const columns = Math.min(10, Math.max(1, Math.floor(spec.columns ?? 1)));
  const cell = 28;
  const pad = 28;
  const width = columns * cell + pad * 2;
  const height = rows * cell + pad * 2 + 24;
  const squares = spec.mode === "squares";
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="visual elementary-visual" role="img" aria-label={spec.aria_label}>
      {Array.from({ length: rows * columns }, (_, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        return squares ? (
          <rect key={index} x={pad + column * cell} y={pad + row * cell} width={cell} height={cell} className="viz-array-square" />
        ) : (
          <circle key={index} cx={pad + column * cell + cell / 2} cy={pad + row * cell + cell / 2} r="9" className="viz-array-counter" />
        );
      })}
      <text x={width / 2} y={height - 5} textAnchor="middle" className="viz-label">{rows} rows × {columns} in each row</text>
    </svg>
  );
}

function FractionBar({ spec }: { spec: VisualSpec }) {
  const denominator = Math.max(1, Math.floor(spec.denominator ?? spec.b ?? 1));
  const numerator = Math.min(denominator, Math.max(0, Math.floor(spec.numerator ?? spec.a ?? 0)));
  const width = 360;
  const x = 24;
  const y = 35;
  const h = 54;
  const cell = (width - 48) / denominator;
  return (
    <svg viewBox={`0 0 ${width} 125`} className="visual" role="img" aria-label={spec.aria_label ?? `${numerator} of ${denominator} equal parts shaded`}>
      {Array.from({ length: denominator }, (_, i) => (
        <rect key={i} x={x + i * cell} y={y} width={cell} height={h} className={`viz-cell ${i < numerator ? "viz-cell-a" : ""}`} />
      ))}
      <text x={width / 2} y={110} textAnchor="middle" className="viz-label">{numerator}/{denominator}</text>
    </svg>
  );
}

function CoordinatePlane({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? -5;
  const max = spec.max ?? 5;
  const px = spec.x ?? spec.a ?? 0;
  const py = spec.y ?? spec.b ?? 0;
  const labeled = spec.labeled ?? true;
  const size = 320;
  const pad = 28;
  const scale = (size - 2 * pad) / (max - min);
  const pos = (v: number) => pad + (v - min) * scale;
  const yPos = (v: number) => size - pos(v);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const labelEvery = max - min > 14 ? 2 : 1;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? `Coordinate plane with point at ${px}, ${py}`}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className="viz-grid" />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={yPos(0)} x2={size - pad} y2={yPos(0)} className="viz-axis" />
      <line x1={pos(0)} y1={pad} x2={pos(0)} y2={size - pad} className="viz-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pos(t)} y1={yPos(0) - 3} x2={pos(t)} y2={yPos(0) + 3} className="viz-tick" />
          <line x1={pos(0) - 3} y1={yPos(t)} x2={pos(0) + 3} y2={yPos(t)} className="viz-tick" />
          {t !== 0 && t % labelEvery === 0 && (
            <>
              <text x={pos(t)} y={yPos(0) + 15} textAnchor="middle" className="viz-tick-label">{t}</text>
              <text x={pos(0) - 8} y={yPos(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
            </>
          )}
        </g>
      ))}
      <circle cx={pos(px)} cy={yPos(py)} r="6" className="viz-point viz-point-a" />
      {labeled && (
        <text x={pos(px) + 8} y={yPos(py) - 8} className="viz-label">({px}, {py})</text>
      )}
    </svg>
  );
}

function LinearGraph({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? -10;
  const max = spec.max ?? 10;
  const mNum = spec.m_num ?? 0;
  const mDen = spec.m_den ?? 1;
  const intercept = spec.b ?? 0;
  const m = mNum / mDen;
  const size = 340;
  const pad = 30;
  const scale = (size - 2 * pad) / (max - min);
  const pos = (v: number) => pad + (v - min) * scale;
  const yPos = (v: number) => size - pos(v);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  // Segment endpoints where the line crosses the visible window.
  const xAt = (y: number) => (y - intercept) / m;
  const endpoints = (
    [
      [min, m * min + intercept],
      [max, m * max + intercept],
      [xAt(min), min],
      [xAt(max), max],
    ] as [number, number][]
  )
    .filter(([x, y]) => x >= min - 1e-9 && x <= max + 1e-9 && y >= min - 1e-9 && y <= max + 1e-9)
    // A corner may occur in both the x-boundary and y-boundary candidates.
    .filter(([x, y], index, points) => !points.slice(0, index).some(
      ([px, py]) => Math.abs(px - x) < 1e-9 && Math.abs(py - y) < 1e-9,
    ))
    .slice(0, 2);
  const lattice = spec.mark_lattice
    ? ([
        [0, intercept],
        [mDen, intercept + mNum],
        [-mDen, intercept - mNum],
      ] as [number, number][])
        .filter(([x, y]) => x >= min && x <= max && y >= min && y <= max)
    : [];
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "A line graphed on a coordinate plane"}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className="viz-grid" />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={yPos(0)} x2={size - pad} y2={yPos(0)} className="viz-axis" />
      <line x1={pos(0)} y1={pad} x2={pos(0)} y2={size - pad} className="viz-axis" />
      {ticks.filter((t) => t % 2 === 0).map((t) => (
        <g key={t}>
          <line x1={pos(t)} y1={yPos(0) - 3} x2={pos(t)} y2={yPos(0) + 3} className="viz-tick" />
          <line x1={pos(0) - 3} y1={yPos(t)} x2={pos(0) + 3} y2={yPos(t)} className="viz-tick" />
          {t !== 0 && (
            <>
              <text x={pos(t)} y={yPos(0) + 15} textAnchor="middle" className="viz-tick-label">{t}</text>
              <text x={pos(0) - 8} y={yPos(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
            </>
          )}
        </g>
      ))}
      {endpoints.length === 2 && (
        <line
          x1={pos(endpoints[0][0])}
          y1={yPos(endpoints[0][1])}
          x2={pos(endpoints[1][0])}
          y2={yPos(endpoints[1][1])}
          className="viz-curve"
        />
      )}
      {spec.show_slope_triangle && mDen > 0 && mDen <= max &&
        intercept >= min && intercept <= max && intercept + mNum >= min && intercept + mNum <= max && (
        <g>
          <path d={`M ${pos(0)} ${yPos(intercept)} H ${pos(mDen)} V ${yPos(intercept + mNum)}`}
            fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" />
          <text x={pos(mDen / 2)} y={yPos(intercept) + 16} textAnchor="middle" className="viz-label">run {mDen}</text>
          <text x={pos(mDen) + 5} y={yPos(intercept + mNum / 2) - 5} className="viz-label">rise {mNum}</text>
        </g>
      )}
      {lattice.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={pos(x)} cy={yPos(y)} r="4.5" className="viz-point viz-point-a" />
      ))}
    </svg>
  );
}

function ParabolaGraph({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? -10;
  const max = spec.max ?? 10;
  const a = (spec.a_num ?? 1) / (spec.a_den ?? 1);
  const h = spec.h ?? 0;
  const k = spec.k ?? 0;
  const size = 340;
  const pad = 30;
  const scale = (size - 2 * pad) / (max - min);
  const pos = (v: number) => pad + (v - min) * scale;
  const yPos = (v: number) => size - pos(v);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  // Sample the curve; split the path wherever it leaves the window.
  const f = (x: number) => a * (x - h) * (x - h) + k;
  const step = (max - min) / 240;
  const segments: [number, number][][] = [];
  let segment: [number, number][] = [];
  for (let x = min; x <= max + 1e-9; x += step) {
    const y = f(x);
    if (y >= min - 0.5 && y <= max + 0.5) {
      segment.push([x, y]);
    } else if (segment.length) {
      segments.push(segment);
      segment = [];
    }
  }
  if (segment.length) segments.push(segment);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "A parabola graphed on a coordinate plane"}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className="viz-grid" />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={yPos(0)} x2={size - pad} y2={yPos(0)} className="viz-axis" />
      <line x1={pos(0)} y1={pad} x2={pos(0)} y2={size - pad} className="viz-axis" />
      {ticks.filter((t) => t % 2 === 0).map((t) => (
        <g key={t}>
          <line x1={pos(t)} y1={yPos(0) - 3} x2={pos(t)} y2={yPos(0) + 3} className="viz-tick" />
          <line x1={pos(0) - 3} y1={yPos(t)} x2={pos(0) + 3} y2={yPos(t)} className="viz-tick" />
          {t !== 0 && (
            <>
              <text x={pos(t)} y={yPos(0) + 15} textAnchor="middle" className="viz-tick-label">{t}</text>
              <text x={pos(0) - 8} y={yPos(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
            </>
          )}
        </g>
      ))}
      {segments.map((points, i) => (
        <polyline
          key={i}
          points={points.map(([x, y]) => `${pos(x)},${yPos(y)}`).join(" ")}
          fill="none"
          className="viz-curve"
        />
      ))}
    </svg>
  );
}

function PolynomialGraph({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? -10;
  const max = spec.max ?? 10;
  const coeffs = spec.coeffs ?? [];
  const size = 340;
  const pad = 30;
  const scale = (size - 2 * pad) / (max - min);
  const pos = (v: number) => pad + (v - min) * scale;
  const yPos = (v: number) => size - pos(v);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  // Horner evaluation of the backend-expanded coefficients; the curve is
  // split wherever it leaves the window, same as the parabola renderer.
  const f = (x: number) => coeffs.reduce((acc, c) => acc * x + c, 0);
  const step = (max - min) / 240;
  const segments: [number, number][][] = [];
  let segment: [number, number][] = [];
  for (let x = min; x <= max + 1e-9; x += step) {
    const y = f(x);
    if (y >= min - 0.5 && y <= max + 0.5) {
      segment.push([x, y]);
    } else if (segment.length) {
      segments.push(segment);
      segment = [];
    }
  }
  if (segment.length) segments.push(segment);
  const roots = spec.mark_roots ? spec.roots ?? [] : [];
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "A polynomial curve graphed on a coordinate plane"}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className="viz-grid" />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={yPos(0)} x2={size - pad} y2={yPos(0)} className="viz-axis" />
      <line x1={pos(0)} y1={pad} x2={pos(0)} y2={size - pad} className="viz-axis" />
      {ticks.filter((t) => t % 2 === 0).map((t) => (
        <g key={t}>
          <line x1={pos(t)} y1={yPos(0) - 3} x2={pos(t)} y2={yPos(0) + 3} className="viz-tick" />
          <line x1={pos(0) - 3} y1={yPos(t)} x2={pos(0) + 3} y2={yPos(t)} className="viz-tick" />
          {t !== 0 && (
            <>
              <text x={pos(t)} y={yPos(0) + 15} textAnchor="middle" className="viz-tick-label">{t}</text>
              <text x={pos(0) - 8} y={yPos(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
            </>
          )}
        </g>
      ))}
      {segments.map((points, i) => (
        <polyline
          key={i}
          points={points.map(([x, y]) => `${pos(x)},${yPos(y)}`).join(" ")}
          fill="none"
          className="viz-curve"
        />
      ))}
      {roots.map((r) => (
        <circle key={r} cx={pos(r)} cy={yPos(0)} r="4.5" className="viz-point viz-point-a" />
      ))}
    </svg>
  );
}

function ExponentialGraph({ spec }: { spec: VisualSpec }) {
  const xMin = spec.x_min ?? -6;
  const xMax = spec.x_max ?? 6;
  const yMin = spec.y_min ?? -1;
  const yMax = spec.y_max ?? 16;
  const a = spec.a ?? 1;
  const base = (spec.b_num ?? 2) / (spec.b_den ?? 1);
  const size = 340;
  const pad = 30;
  const xFor = (v: number) => pad + ((v - xMin) / (xMax - xMin)) * (size - 2 * pad);
  const yFor = (v: number) => size - pad - ((v - yMin) / (yMax - yMin)) * (size - 2 * pad);
  const f = (x: number) => a * Math.pow(base, x);
  const step = (xMax - xMin) / 240;
  const segments: [number, number][][] = [];
  let segment: [number, number][] = [];
  for (let x = xMin; x <= xMax + 1e-9; x += step) {
    const y = f(x);
    if (y >= yMin - 0.5 && y <= yMax + 0.5) {
      segment.push([x, y]);
    } else if (segment.length) {
      segments.push(segment);
      segment = [];
    }
  }
  if (segment.length) segments.push(segment);
  const xTicks = Array.from({ length: xMax - xMin + 1 }, (_, i) => xMin + i).filter(
    (t) => t % 2 === 0
  );
  const yTicks = Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i).filter(
    (t) => t % 2 === 0
  );
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "An exponential curve graphed on a coordinate plane"}>
      {xTicks.map((t) => (
        <line key={`v${t}`} x1={xFor(t)} y1={pad} x2={xFor(t)} y2={size - pad} className="viz-grid" />
      ))}
      {yTicks.map((t) => (
        <line key={`h${t}`} x1={pad} y1={yFor(t)} x2={size - pad} y2={yFor(t)} className="viz-grid" />
      ))}
      {xMin <= 0 && xMax >= 0 && (
        <line x1={xFor(0)} y1={pad} x2={xFor(0)} y2={size - pad} className="viz-axis" />
      )}
      {yMin <= 0 && yMax >= 0 && (
        <line x1={pad} y1={yFor(0)} x2={size - pad} y2={yFor(0)} className="viz-axis" />
      )}
      {xTicks.filter((t) => t !== 0).map((t) => (
        <text key={`xt${t}`} x={xFor(t)} y={yFor(0) + 15} textAnchor="middle" className="viz-tick-label">{t}</text>
      ))}
      {yTicks.filter((t) => t !== 0).map((t) => (
        <text key={`yt${t}`} x={xFor(0) - 8} y={yFor(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
      ))}
      {segments.map((points, i) => (
        <polyline
          key={i}
          points={points.map(([x, y]) => `${xFor(x)},${yFor(y)}`).join(" ")}
          fill="none"
          className="viz-curve"
        />
      ))}
      {(spec.mark_points ?? []).map((p, i) => (
        <circle key={i} cx={xFor(p[0])} cy={yFor(p[1])} r="4.5" className="viz-point viz-point-a" />
      ))}
    </svg>
  );
}

function AngleDiagram({ spec }: { spec: VisualSpec }) {
  const angle = Math.min(180, Math.max(0, spec.angle ?? spec.a ?? 45));
  const cx = 80;
  const cy = 145;
  const radius = 90;
  const radians = (angle * Math.PI) / 180;
  const ex = cx + radius * Math.cos(radians);
  const ey = cy - radius * Math.sin(radians);
  const arcRadius = 34;
  const ax = cx + arcRadius * Math.cos(radians);
  const ay = cy - arcRadius * Math.sin(radians);
  const largeArc = angle > 180 ? 1 : 0;
  return (
    <svg viewBox="0 0 260 190" className="visual" role="img" aria-label={spec.aria_label ?? `Angle measuring ${angle} degrees`}>
      <line x1={cx} y1={cy} x2={cx + radius} y2={cy} className="viz-axis" />
      <line x1={cx} y1={cy} x2={ex} y2={ey} className="viz-axis" />
      {angle > 0 && <path d={`M ${cx + arcRadius} ${cy} A ${arcRadius} ${arcRadius} 0 ${largeArc} 0 ${ax} ${ay}`} className="viz-hop viz-hop-a" />}
      <circle cx={cx} cy={cy} r="4" className="viz-point viz-point-a" />
      {spec.labeled !== false && <text x={cx + 44} y={cy - 18} className="viz-label">{angle}°</text>}
    </svg>
  );
}

function AnglePair({ spec }: { spec: VisualSpec }) {
  const angle = spec.angle ?? 45;
  const cx = 60;
  const cy = 150;
  const radians = (angle * Math.PI) / 180;
  const mx = cx + 160 * Math.cos(radians);
  const my = cy - 160 * Math.sin(radians);
  const mid = radians / 2;
  const label1 = { x: cx + 52 * Math.cos(mid), y: cy - 52 * Math.sin(mid) };
  if (spec.kind === "complementary") {
    const mid2 = (radians + Math.PI / 2) / 2;
    const label2 = { x: cx + 66 * Math.cos(mid2), y: cy - 66 * Math.sin(mid2) };
    return (
      <svg viewBox="0 0 260 190" className="visual" role="img" aria-label={spec.aria_label}>
        <line x1={cx} y1={cy} x2={cx + 190} y2={cy} className="viz-axis" />
        <line x1={cx} y1={cy} x2={cx} y2={cy - 160} className="viz-axis" />
        <line x1={cx} y1={cy} x2={mx} y2={my} className="viz-axis" />
        <path d={`M ${cx + 30} ${cy} A 30 30 0 0 0 ${cx + 30 * Math.cos(radians)} ${cy - 30 * Math.sin(radians)}`} className="viz-hop viz-hop-a" />
        <path d={`M ${cx + 44 * Math.cos(radians)} ${cy - 44 * Math.sin(radians)} A 44 44 0 0 0 ${cx} ${cy - 44}`} className="viz-hop" />
        <text x={label1.x} y={label1.y} className="viz-label">{angle}°</text>
        <text x={label2.x} y={label2.y} className="viz-label">?</text>
      </svg>
    );
  }
  // supplementary — the two rays span a straight line
  const mid2 = (radians + Math.PI) / 2;
  const label2 = { x: cx + 66 * Math.cos(mid2), y: cy - 66 * Math.sin(mid2) };
  return (
    <svg viewBox="0 0 340 190" className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={cx - 40} y1={cy} x2={cx + 260} y2={cy} className="viz-axis" />
      <line x1={cx} y1={cy} x2={mx} y2={my} className="viz-axis" />
      <path d={`M ${cx + 30} ${cy} A 30 30 0 0 0 ${cx + 30 * Math.cos(radians)} ${cy - 30 * Math.sin(radians)}`} className="viz-hop viz-hop-a" />
      <path d={`M ${cx + 44 * Math.cos(radians)} ${cy - 44 * Math.sin(radians)} A 44 44 0 0 0 ${cx - 44} ${cy}`} className="viz-hop" />
      <text x={label1.x} y={label1.y} className="viz-label">{angle}°</text>
      <text x={label2.x} y={label2.y} className="viz-label">?</text>
    </svg>
  );
}

function IntersectingLines({ spec }: { spec: VisualSpec }) {
  const angle = spec.angle ?? 60;
  const cx = 180;
  const cy = 105;
  const radians = (angle * Math.PI) / 180;
  const dx = 150 * Math.cos(radians);
  const dy = 150 * Math.sin(radians);
  // The marked sector sits between the right ray and the upper slanted ray.
  const markAdjacent = spec.mark === "adjacent";
  const qx = markAdjacent ? cx - 52 : cx + 52;
  const qy = markAdjacent ? cy - 40 : cy + 40;
  return (
    <svg viewBox="0 0 360 210" className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={cx - 165} y1={cy} x2={cx + 165} y2={cy} className="viz-axis" />
      <line x1={cx - dx} y1={cy + dy} x2={cx + dx} y2={cy - dy} className="viz-axis" />
      <path
        d={`M ${cx + 34} ${cy} A 34 34 0 0 0 ${cx + 34 * Math.cos(radians)} ${cy - 34 * Math.sin(radians)}`}
        className="viz-hop viz-hop-a"
      />
      <text x={cx + 52} y={cy - 36} className="viz-label">{angle}°</text>
      <text x={qx} y={qy} textAnchor="middle" className="viz-label">?</text>
    </svg>
  );
}

function TriangleAngles({ spec }: { spec: VisualSpec }) {
  const a = spec.a ?? 60;
  const b = spec.b ?? 60;
  const x0 = 60;
  const x1 = 300;
  const y = 165;
  const cot = (deg: number) => 1 / Math.tan((deg * Math.PI) / 180);
  const height = (x1 - x0) / (cot(a) + cot(b));
  const apexX = x0 + height * cot(a);
  const apexY = y - height;
  return (
    <svg viewBox="0 0 360 200" className="visual" role="img" aria-label={spec.aria_label}>
      <path d={`M ${x0} ${y} L ${x1} ${y} L ${apexX} ${apexY} Z`} className="viz-cell viz-cell-a" />
      <text x={x0 + 20} y={y - 8} className="viz-label">{a}°</text>
      <text x={x1 - 34} y={y - 8} className="viz-label">{b}°</text>
      <text x={apexX} y={apexY + 26} textAnchor="middle" className="viz-label">?</text>
    </svg>
  );
}

function CircleMeasure({ spec }: { spec: VisualSpec }) {
  const r = spec.r ?? 0;
  return (
    <svg viewBox="0 0 360 210" className="visual" role="img" aria-label={spec.aria_label}>
      <circle cx="180" cy="105" r="82" className="viz-cell viz-cell-a" />
      <line x1="180" y1="105" x2="262" y2="105" className="viz-axis" />
      <circle cx="180" cy="105" r="4" className="viz-point viz-point-a" />
      <text x="221" y="96" textAnchor="middle" className="viz-label">r = {r}</text>
    </svg>
  );
}

function CompositeFigure({ spec }: { spec: VisualSpec }) {
  const w = spec.w ?? 8;
  const h = spec.h ?? 8;
  const a = spec.a ?? 3;
  const b = spec.b ?? 3;
  const unit = 20;
  const ox = 60;
  const oy = 15;
  const px = (v: number) => ox + v * unit;
  const py = (v: number) => oy + v * unit;
  // L-shape: outer w×h minus an a×b notch at the top right.
  const path =
    `M ${px(0)} ${py(0)} L ${px(w - a)} ${py(0)} L ${px(w - a)} ${py(b)} ` +
    `L ${px(w)} ${py(b)} L ${px(w)} ${py(h)} L ${px(0)} ${py(h)} Z`;
  return (
    <svg viewBox="0 0 360 240" className="visual" role="img" aria-label={spec.aria_label}>
      <path d={path} className="viz-cell viz-cell-a" />
      <text x={px(w / 2)} y={py(h) + 18} textAnchor="middle" className="viz-label">{w}</text>
      <text x={px(0) - 14} y={py(h / 2)} textAnchor="middle" className="viz-label">{h}</text>
      <text x={px(w - a / 2)} y={py(b) - 8} textAnchor="middle" className="viz-label">{a}</text>
      <text x={px(w - a) + 14} y={py(b / 2)} textAnchor="middle" className="viz-label">{b}</text>
    </svg>
  );
}

function TransformPlane({ spec }: { spec: VisualSpec }) {
  const bound = 8;
  const size = 320;
  const pad = 26;
  const scale = (size - 2 * pad) / (2 * bound);
  const pos = (v: number) => pad + (v + bound) * scale;
  const yPos = (v: number) => size - pos(v);
  const ticks = Array.from({ length: 2 * bound + 1 }, (_, i) => i - bound);
  const path = (points: number[][]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"} ${pos(p[0])} ${yPos(p[1])}`).join(" ") + " Z";
  const vertex = (p: number[], key: string, cls: string, label?: string) => (
    <g key={key}>
      <circle cx={pos(p[0])} cy={yPos(p[1])} r="5" className={cls} />
      {label && (
        <text x={pos(p[0]) + 8} y={yPos(p[1]) - 6} className="viz-label">{label}</text>
      )}
    </g>
  );
  const preimage = spec.preimage ?? [];
  const image = spec.image ?? [];
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className="viz-grid" />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={yPos(0)} x2={size - pad} y2={yPos(0)} className="viz-axis" />
      <line x1={pos(0)} y1={pad} x2={pos(0)} y2={size - pad} className="viz-axis" />
      {ticks.filter((t) => t !== 0 && t % 2 === 0).map((t) => (
        <g key={t}>
          <text x={pos(t)} y={yPos(0) + 14} textAnchor="middle" className="viz-tick-label">{t}</text>
          <text x={pos(0) - 7} y={yPos(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
        </g>
      ))}
      {preimage.length >= 3 && <path d={path(preimage)} className="viz-cell viz-cell-a" />}
      {preimage.length === 1 && vertex(preimage[0], "pre", "viz-point viz-point-a", spec.labels?.[0])}
      {preimage.length >= 3 &&
        preimage.map((p, i) => vertex(p, `p${i}`, "viz-point viz-point-a", spec.labels?.[i]))}
      {image.length >= 3 && <path d={path(image)} className="viz-hidden" />}
      {image.length >= 3 &&
        image.map((p, i) => vertex(p, `i${i}`, "viz-point", spec.image_labels?.[i]))}
    </svg>
  );
}

function SimilarFigures({ spec }: { spec: VisualSpec }) {
  const pre = spec.preimage ?? [];
  const img = spec.image ?? [];
  const extent = (pts: number[][]) => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    return Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
      1
    );
  };
  // One shared unit keeps the figures proportional to each other.
  const unit = 130 / Math.max(extent(pre), extent(img));
  const draw = (pts: number[][], cx: number, baseY: number, labels?: (string | null)[]) => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const ox = cx - ((Math.min(...xs) + Math.max(...xs)) / 2) * unit;
    const oy = baseY - Math.min(...ys) * unit;
    const sx = (v: number) => ox + v * unit;
    const sy = (v: number) => oy - v * unit;
    const path =
      pts.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p[0])} ${sy(p[1])}`).join(" ") + " Z";
    return (
      <g>
        <path d={path} className="viz-cell viz-cell-a" />
        {labels?.map((label, i) => {
          if (!label) return null;
          const p1 = pts[i];
          const p2 = pts[(i + 1) % pts.length];
          const mx = (sx(p1[0]) + sx(p2[0])) / 2;
          const my = (sy(p1[1]) + sy(p2[1])) / 2;
          const ex = sx(p2[0]) - sx(p1[0]);
          const ey = sy(p2[1]) - sy(p1[1]);
          const len = Math.hypot(ex, ey) || 1;
          return (
            <text
              key={i}
              x={mx - (ey / len) * 12}
              y={my + (ex / len) * 12}
              textAnchor="middle"
              className="viz-label"
            >
              {label}
            </text>
          );
        })}
      </g>
    );
  };
  return (
    <svg viewBox="0 0 360 200" className="visual" role="img" aria-label={spec.aria_label}>
      {pre.length >= 3 && draw(pre, 90, 170, spec.pre_edge_labels)}
      {img.length >= 3 && draw(img, 275, 170, spec.image_edge_labels)}
    </svg>
  );
}

function LinearSystem({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? -9;
  const max = spec.max ?? 9;
  const size = 340;
  const pad = 30;
  const scale = (size - 2 * pad) / (max - min);
  const pos = (v: number) => pad + (v - min) * scale;
  const yPos = (v: number) => size - pos(v);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const endpointsFor = (line: { m_num: number; m_den: number; i_num: number; i_den: number }) => {
    const m = line.m_num / line.m_den;
    const intercept = line.i_num / line.i_den;
    const xAt = (y: number) => (y - intercept) / m;
    const candidates: [number, number][] =
      m === 0
        ? [[min, intercept], [max, intercept]]
        : [
            [min, m * min + intercept],
            [max, m * max + intercept],
            [xAt(min), min],
            [xAt(max), max],
          ];
    return candidates
      .filter(([x, y]) => x >= min - 1e-9 && x <= max + 1e-9 && y >= min - 1e-9 && y <= max + 1e-9)
      .slice(0, 2);
  };
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "Two lines on a coordinate plane"}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className="viz-grid" />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={yPos(0)} x2={size - pad} y2={yPos(0)} className="viz-axis" />
      <line x1={pos(0)} y1={pad} x2={pos(0)} y2={size - pad} className="viz-axis" />
      {ticks.filter((t) => t !== 0 && t % 2 === 0).map((t) => (
        <g key={t}>
          <text x={pos(t)} y={yPos(0) + 15} textAnchor="middle" className="viz-tick-label">{t}</text>
          <text x={pos(0) - 8} y={yPos(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
        </g>
      ))}
      {(spec.lines ?? []).map((line, i) => {
        const endpoints = endpointsFor(line);
        return endpoints.length === 2 ? (
          <line
            key={i}
            x1={pos(endpoints[0][0])}
            y1={yPos(endpoints[0][1])}
            x2={pos(endpoints[1][0])}
            y2={yPos(endpoints[1][1])}
            className={i === 0 ? "viz-curve" : "viz-curve-b"}
          />
        ) : null;
      })}
    </svg>
  );
}

function RightTriangle({ spec }: { spec: VisualSpec }) {
  const a = spec.a ?? 3;
  const b = spec.b ?? 4;
  const width = 300;
  const height = 230;
  const pad = 42;
  const unit = Math.min((width - 2 * pad) / b, (height - 2 * pad) / a);
  const x0 = pad;
  const y0 = height - pad;
  const x1 = x0 + b * unit;
  const y1 = y0 - a * unit;
  const midHypX = (x0 + x1) / 2;
  const midHypY = (y0 + y1) / 2;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="visual" role="img" aria-label={spec.aria_label ?? "A right triangle"}>
      <path d={`M ${x0} ${y0} L ${x1} ${y0} L ${x0} ${y1} Z`} className="viz-cell viz-cell-a" />
      <rect x={x0} y={y0 - 14} width="14" height="14" className="viz-right-angle" />
      <text x={(x0 + x1) / 2} y={y0 + 22} textAnchor="middle" className="viz-label">{spec.leg_b}</text>
      <text x={x0 - 20} y={(y0 + y1) / 2 + 4} textAnchor="middle" className="viz-label">{spec.leg_a}</text>
      <text x={midHypX + 16} y={midHypY - 8} textAnchor="middle" className="viz-label">{spec.hyp}</text>
    </svg>
  );
}

function DistanceSegment({ spec }: { spec: VisualSpec }) {
  const bound = 9;
  const size = 320;
  const pad = 26;
  const scale = (size - 2 * pad) / (2 * bound);
  const pos = (v: number) => pad + (v + bound) * scale;
  const yPos = (v: number) => size - pos(v);
  const points = spec.points ?? [];
  const labels = spec.labels ?? [];
  const [p1, p2] = points;
  const corner = p1 && p2 ? [p2[0], p1[1]] : null;
  const collinear =
    p1 && p2 && (p1[0] === p2[0] || p1[1] === p2[1]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "Two points on a coordinate plane"}>
      {Array.from({ length: 2 * bound + 1 }, (_, i) => i - bound).map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yPos(t)} x2={size - pad} y2={yPos(t)} className={t === 0 ? "viz-axis" : "viz-grid"} />
          <line x1={pos(t)} y1={pad} x2={pos(t)} y2={size - pad} className={t === 0 ? "viz-axis" : "viz-grid"} />
        </g>
      ))}
      {p1 && p2 && corner && (
        <g>
          {!collinear && (
            <>
              <line x1={pos(p1[0])} y1={yPos(p1[1])} x2={pos(corner[0])} y2={yPos(corner[1])} className="viz-hidden" />
              <line x1={pos(corner[0])} y1={yPos(corner[1])} x2={pos(p2[0])} y2={yPos(p2[1])} className="viz-hidden" />
              <rect
                x={pos(corner[0]) + (p1[0] < corner[0] ? -9 : 0)}
                y={yPos(corner[1]) + (p2[1] > corner[1] ? -9 : 0)}
                width="9" height="9" className="viz-right-angle"
              />
            </>
          )}
          <line x1={pos(p1[0])} y1={yPos(p1[1])} x2={pos(p2[0])} y2={yPos(p2[1])} className="viz-curve" />
        </g>
      )}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={pos(p[0])} cy={yPos(p[1])} r="5" className="viz-point viz-point-a" />
          <text x={pos(p[0]) + 9} y={yPos(p[1]) - 7} className="viz-label">{labels[i]}</text>
        </g>
      ))}
    </svg>
  );
}

function Scatterplot({ spec }: { spec: VisualSpec }) {
  const size = 320;
  const pad = 36;
  const xMax = spec.x_max ?? 10;
  const yMax = spec.y_max ?? 10;
  const span = size - pad - 14;
  const xFor = (v: number) => pad + (v / xMax) * span;
  const yFor = (v: number) => size - pad - (v / yMax) * span;
  const ticks = Array.from({ length: xMax + 1 }, (_, i) => i);
  const fit = spec.fit;
  const fitEnds = () => {
    if (!fit) return null;
    const m = fit.m_num / fit.m_den;
    const intercept = fit.i_num / fit.i_den;
    const xAt = (y: number) => (y - intercept) / m;
    const candidates: [number, number][] =
      m === 0
        ? [[0, intercept], [xMax, intercept]]
        : [
            [0, intercept],
            [xMax, m * xMax + intercept],
            [xAt(0), 0],
            [xAt(yMax), yMax],
          ];
    const inside = candidates.filter(
      ([x, y]) => x >= -1e-9 && x <= xMax + 1e-9 && y >= -1e-9 && y <= yMax + 1e-9
    );
    return inside.length >= 2 ? inside.slice(0, 2) : null;
  };
  const ends = fitEnds();
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "A scatterplot"}>
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line x1={pad} y1={yFor(t)} x2={size - 14} y2={yFor(t)} className="viz-grid" />
          <line x1={xFor(t)} y1={14} x2={xFor(t)} y2={size - pad} className="viz-grid" />
        </g>
      ))}
      <line x1={pad} y1={size - pad} x2={size - 14} y2={size - pad} className="viz-axis" />
      <line x1={pad} y1={14} x2={pad} y2={size - pad} className="viz-axis" />
      {ticks.filter((t) => t !== 0 && t % 2 === 0).map((t) => (
        <g key={t}>
          <text x={xFor(t)} y={size - pad + 16} textAnchor="middle" className="viz-tick-label">{t}</text>
          <text x={pad - 8} y={yFor(t) + 4} textAnchor="end" className="viz-tick-label">{t}</text>
        </g>
      ))}
      {ends && (
        <line x1={xFor(ends[0][0])} y1={yFor(ends[0][1])} x2={xFor(ends[1][0])} y2={yFor(ends[1][1])} className="viz-fit" />
      )}
      {(spec.points ?? []).map((p, i) => (
        <circle key={i} cx={xFor(p[0])} cy={yFor(p[1])} r="4.5" className="viz-point viz-point-a" />
      ))}
    </svg>
  );
}

const COLOR_FILLS: Record<string, string> = {
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#22c55e",
  yellow: "#eab308",
  purple: "#a855f7",
};

function Spinner({ spec }: { spec: VisualSpec }) {
  const sections = spec.sections ?? [];
  const size = 300;
  const cx = 150;
  const cy = 150;
  const radius = 120;
  const labelRadius = 82;
  const n = sections.length || 1;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="visual" role="img" aria-label={spec.aria_label ?? "A spinner"}>
      <circle cx={cx} cy={cy} r={radius + 6} className="viz-spinner-rim" />
      {sections.map((color, i) => {
        const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
        const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
        const x0 = cx + radius * Math.cos(a0);
        const y0 = cy + radius * Math.sin(a0);
        const x1 = cx + radius * Math.cos(a1);
        const y1 = cy + radius * Math.sin(a1);
        const mid = (a0 + a1) / 2;
        return (
          <g key={i}>
            <path
              d={`M ${cx} ${cy} L ${x0} ${y0} A ${radius} ${radius} 0 0 1 ${x1} ${y1} Z`}
              fill={COLOR_FILLS[color] ?? "#94a3b8"}
              className="viz-sector"
            />
            <text
              x={cx + labelRadius * Math.cos(mid)}
              y={cy + labelRadius * Math.sin(mid) + 4}
              textAnchor="middle"
              className="viz-sector-label"
            >
              {color}
            </text>
          </g>
        );
      })}
      <line x1={cx} y1={cy - 14} x2={cx} y2={cy - radius - 2} className="viz-arrow" markerEnd="url(#viz-arrowhead)" />
      <circle cx={cx} cy={cy} r="7" className="viz-arrow" />
      <defs>
        <marker id="viz-arrowhead" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
          <path d="M 0 0 L 8 4 L 0 8 Z" className="viz-arrow" />
        </marker>
      </defs>
    </svg>
  );
}

function MarbleBag({ spec }: { spec: VisualSpec }) {
  const marbles = spec.marbles ?? [];
  const perRow = 6;
  const rows = Math.max(1, Math.ceil(marbles.length / perRow));
  // WCAG 1.4.1: color must not be the only visual means of conveying
  // information. The legend below the bag maps each swatch to its color name
  // in text, so learners who cannot distinguish the hues can still identify
  // which marbles are which. Counts are intentionally omitted from the
  // legend: prompts state the counts they need, and counting questions must
  // not be answered by the key. Colors are sorted for a deterministic layout.
  const legendColors = [...new Set(marbles)].sort();
  const legendPerRow = 3;
  const legendRows = Math.max(1, Math.ceil(legendColors.length / legendPerRow));
  const width = 320;
  const bagHeight = 110 + rows * 44;
  const height = bagHeight + legendRows * 28;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="visual" role="img" aria-label={spec.aria_label ?? "A bag of marbles"}>
      <rect x="30" y="18" width={width - 60} height={bagHeight - 30} rx="22" className="viz-bag" />
      {marbles.map((color, i) => {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, marbles.length - row * perRow);
        const gap = (width - 110) / Math.max(1, inRow - 1);
        const x = inRow === 1 ? width / 2 : 55 + i % perRow * gap;
        const y = 62 + row * 44;
        return <circle key={i} cx={x} cy={y} r="15" fill={COLOR_FILLS[color] ?? "#94a3b8"} className="viz-sector" />;
      })}
      {legendColors.map((color, i) => {
        const row = Math.floor(i / legendPerRow);
        const inRow = Math.min(legendPerRow, legendColors.length - row * legendPerRow);
        const slot = (width - 40) / legendPerRow;
        const xOffset = ((legendPerRow - inRow) * slot) / 2;
        const cx = 20 + xOffset + (i % legendPerRow) * slot + slot / 2;
        const cy = bagHeight + 14 + row * 28;
        return (
          <g key={color}>
            <circle cx={cx - 26} cy={cy} r="7" fill={COLOR_FILLS[color] ?? "#94a3b8"} className="viz-sector" />
            <text x={cx - 14} y={cy + 4.5} className="viz-legend-label">{color}</text>
          </g>
        );
      })}
    </svg>
  );
}

function ProbabilityTree({ spec }: { spec: VisualSpec }) {
  const firstLabel = String(spec.first_label ?? "A");
  const secondLabel = String(spec.second_label ?? "B");
  const firstTotal = Math.min(12, Math.max(2, Math.floor(spec.first_total ?? 2)));
  const secondTotal = Math.min(12, Math.max(2, Math.floor(spec.second_total ?? 2)));
  const firstFavorable = Math.min(firstTotal - 1, Math.max(1, Math.floor(spec.first_favorable ?? 1)));
  const secondFavorable = Math.min(secondTotal - 1, Math.max(1, Math.floor(spec.second_favorable ?? 1)));
  const firstMiss = firstTotal - firstFavorable;
  const secondMiss = secondTotal - secondFavorable;
  const root = [35, 150] as const;
  const first = [[190, 82], [190, 218]] as const;
  const leaves = [[390, 35], [390, 118], [390, 182], [390, 265]] as const;
  return (
    <svg viewBox="0 0 520 300" className="visual" role="img" aria-label={spec.aria_label ?? "Probability tree"}>
      <circle cx={root[0]} cy={root[1]} r="5" className="viz-point" />
      <line x1={root[0]} y1={root[1]} x2={first[0][0]} y2={first[0][1]} className="viz-segment" />
      <line x1={root[0]} y1={root[1]} x2={first[1][0]} y2={first[1][1]} className="viz-segment" />
      <text x={100} y={92} className="viz-label">{firstLabel}: {firstFavorable}/{firstTotal}</text>
      <text x={74} y={226} className="viz-label">not {firstLabel}: {firstMiss}/{firstTotal}</text>
      {first.map(([x, y], index) => (
        <circle key={`first-${index}`} cx={x} cy={y} r="6" className={index === 0 ? "viz-point viz-point-a" : "viz-point"} />
      ))}
      {[
        [first[0], leaves[0], `${secondLabel}: ${secondFavorable}/${secondTotal}`],
        [first[0], leaves[1], `not ${secondLabel}: ${secondMiss}/${secondTotal}`],
        [first[1], leaves[2], `${secondLabel}: ${secondFavorable}/${secondTotal}`],
        [first[1], leaves[3], `not ${secondLabel}: ${secondMiss}/${secondTotal}`],
      ].map(([from, to, label], index) => {
        const start = from as readonly [number, number];
        const end = to as readonly [number, number];
        return (
          <g key={`${label}-${index}`}>
            <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} className="viz-segment" />
            <text x={(start[0] + end[0]) / 2 + 6} y={(start[1] + end[1]) / 2 - 4} className="viz-label">{label}</text>
          </g>
        );
      })}
      {leaves.map(([x, y], index) => (
        <circle key={`leaf-${index}`} cx={x} cy={y} r="6" className={index === 0 ? "viz-point viz-point-a" : "viz-point"} />
      ))}
      <text x={412} y={39} className="viz-label">{firstLabel} and {secondLabel}</text>
      <text x={412} y={122} className="viz-label">{firstLabel} and not {secondLabel}</text>
      <text x={412} y={186} className="viz-label">not {firstLabel} and {secondLabel}</text>
      <text x={412} y={269} className="viz-label">neither</text>
    </svg>
  );
}

function FrequencyTable({ spec }: { spec: VisualSpec }) {
  const cols = spec.col_labels ?? [];
  const rows = spec.row_labels ?? [];
  const cells = spec.cells ?? [];
  // The Total row/column always render — empty when the tier asks the
  // learner to produce them.
  const showTotals = spec.row_totals != null;
  return (
    <table className="viz-table" aria-label={spec.aria_label ?? "A two-way frequency table"}>
      <thead>
        <tr>
          <th scope="col" />
          {cols.map((c, i) => <th key={i} scope="col">{c}</th>)}
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <th scope="row">{r}</th>
            {(cells[i] ?? []).map((v, j) => <td key={j}>{v}</td>)}
            <td className="viz-table-total">{showTotals ? spec.row_totals![i] : ""}</td>
          </tr>
        ))}
        <tr>
          <th scope="row">Total</th>
          {cols.map((_, j) => (
            <td key={j} className="viz-table-total">{showTotals ? spec.col_totals![j] : ""}</td>
          ))}
          <td className="viz-table-total">{showTotals ? spec.grand_total : ""}</td>
        </tr>
      </tbody>
    </table>
  );
}

function NumberLine({ spec, compare = false }: { spec: VisualSpec; compare?: boolean }) {
  const min = spec.min ?? 0;
  const max = spec.max ?? 10;
  const width = 360;
  const pad = 24;
  const xFor = (v: number) => pad + ((v - min) / (max - min)) * (width - 2 * pad);
  const y = 60;
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const a = spec.a ?? 0;
  const b = spec.b ?? 0;
  const result = spec.result ?? a + b;

  return (
    <svg viewBox={`0 0 ${width} 110`} className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={pad} y1={y} x2={width - pad} y2={y} className="viz-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xFor(t)} y1={y - 5} x2={xFor(t)} y2={y + 5} className="viz-tick" />
          <text x={xFor(t)} y={y + 20} textAnchor="middle" className="viz-tick-label">{t}</text>
        </g>
      ))}
      {compare ? (
        <>
          <circle cx={xFor(a)} cy={y} r="6" className="viz-point viz-point-a" />
          <text x={xFor(a)} y={y - 14} textAnchor="middle" className="viz-label">{a}</text>
          <circle cx={xFor(b)} cy={y} r="6" className="viz-point viz-point-b" />
          <text x={xFor(b)} y={y - 14} textAnchor="middle" className="viz-label">{b}</text>
        </>
      ) : (
        <>
          <path d={`M ${xFor(0)} ${y - 10} Q ${(xFor(0) + xFor(a)) / 2} ${y - 34} ${xFor(a)} ${y - 10}`} className="viz-hop viz-hop-a" markerEnd="url(#vizArrowA)" />
          <path d={`M ${xFor(a)} ${y - 10} Q ${(xFor(a) + xFor(result)) / 2} ${y - 44} ${xFor(result)} ${y - 10}`} className="viz-hop viz-hop-b" markerEnd="url(#vizArrowB)" />
          <circle cx={xFor(result)} cy={y} r="6" className="viz-point viz-point-b" />
          <defs>
            <marker id="vizArrowA" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="viz-arrow-a" /></marker>
            <marker id="vizArrowB" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="viz-arrow-b" /></marker>
          </defs>
          <text x={(xFor(0) + xFor(a)) / 2} y={y - 30} textAnchor="middle" className="viz-hop-label">{a >= 0 ? `+${a}` : a}</text>
          <text x={(xFor(a) + xFor(result)) / 2} y={y - 48} textAnchor="middle" className="viz-hop-label">{b >= 0 ? `+${b}` : b}</text>
        </>
      )}
    </svg>
  );
}


function XYTable({ spec }: { spec: VisualSpec }) {
  const pairs = spec.pairs ?? [];
  const labels = spec.col_labels ?? ["x", "y"];
  return (
    <table className="viz-table" aria-label={spec.aria_label ?? "A table of x and y values"}>
      <thead>
        <tr>
          <th scope="col">{labels[0]}</th>
          <th scope="col">{labels[1]}</th>
        </tr>
      </thead>
      <tbody>
        {pairs.map((pair, i) => (
          <tr key={i}>
            <td>{pair[0]}</td>
            <td>{pair[1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function InequalityLine({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? 0;
  const max = spec.max ?? 10;
  const point = spec.point ?? 0;
  const closed = spec.closed ?? false;
  const left = spec.direction !== "right";
  const width = 360;
  const pad = 24;
  const xFor = (v: number) => pad + ((v - min) / (max - min)) * (width - 2 * pad);
  const y = 60;
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const rayX1 = left ? pad - 4 : xFor(point);
  const rayX2 = left ? xFor(point) : width - pad + 4;

  return (
    <svg viewBox={`0 0 ${width} 110`} className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={pad} y1={y} x2={width - pad} y2={y} className="viz-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xFor(t)} y1={y - 5} x2={xFor(t)} y2={y + 5} className="viz-tick" />
          <text x={xFor(t)} y={y + 20} textAnchor="middle" className="viz-tick-label">{t}</text>
        </g>
      ))}
      <line x1={rayX1} y1={y} x2={rayX2} y2={y} className="viz-ineq-ray" />
      <polygon
        points={left
          ? `${pad - 10},${y} ${pad},${y - 5} ${pad},${y + 5}`
          : `${width - pad + 10},${y} ${width - pad},${y - 5} ${width - pad},${y + 5}`}
        className="viz-ineq-tip"
      />
      <circle
        cx={xFor(point)}
        cy={y}
        r="6"
        className={closed ? "viz-point viz-point-a" : "viz-ineq-open"}
      />
      <text x={xFor(point)} y={y + 34} textAnchor="middle" className="viz-label">{point}</text>
    </svg>
  );
}

function DotPlot({ spec }: { spec: VisualSpec }) {
  const data = spec.data ?? [];
  const min = spec.min ?? Math.min(...data, 0);
  const max = spec.max ?? Math.max(...data, 10);
  const width = 360;
  const pad = 24;
  const xFor = (v: number) => pad + ((v - min) / (max - min)) * (width - 2 * pad);
  const axisY = 120;
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const counts = new Map<number, number>();
  for (const v of data) counts.set(v, (counts.get(v) ?? 0) + 1);
  const stacks = new Map<number, number>();

  return (
    <svg viewBox={`0 0 ${width} 140`} className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={pad} y1={axisY} x2={width - pad} y2={axisY} className="viz-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xFor(t)} y1={axisY - 5} x2={xFor(t)} y2={axisY + 5} className="viz-tick" />
          <text
            x={xFor(t)}
            y={axisY + 18}
            textAnchor="middle"
            className={t === spec.highlight ? "viz-label" : "viz-tick-label"}
          >
            {t}
          </text>
        </g>
      ))}
      {data.map((v, i) => {
        const stack = stacks.get(v) ?? 0;
        stacks.set(v, stack + 1);
        return (
          <circle
            key={i}
            cx={xFor(v)}
            cy={axisY - 11 - stack * 13}
            r="5"
            className="viz-point viz-point-a"
          />
        );
      })}
    </svg>
  );
}

function ShapeArea({ spec }: { spec: VisualSpec }) {
  const width = 360;
  const height = 200;
  const pad = 34;
  const base = spec.base ?? 8;
  const h = spec.height ?? 5;
  const top = spec.top;
  const shape = spec.shape ?? "triangle";
  const unit = Math.min((width - 2 * pad - 30) / base, (height - 2 * pad) / h);
  const bw = base * unit;
  const hh = h * unit;
  const botY = height - pad;
  const topY = botY - hh;
  const x0 = (width - bw) / 2;
  const x1 = x0 + bw;
  const midX = (x0 + x1) / 2;
  const off = bw * 0.22;
  const tw = (top ?? 0) * unit;

  const points =
    shape === "triangle"
      ? `${x0},${botY} ${x1},${botY} ${midX},${topY}`
      : shape === "trapezoid"
        ? `${x0},${botY} ${x1},${botY} ${x1 - off},${topY} ${x0 + off + (bw - tw - 2 * off)},${topY}`
        : `${x0},${botY} ${x1},${botY} ${x1 - off},${topY} ${x0 - off},${topY}`;
  const heightX = shape === "trapezoid" ? x1 - off : midX;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="visual" role="img" aria-label={spec.aria_label}>
      <polygon points={points} className="viz-curve" fill="none" />
      <line x1={heightX} y1={topY} x2={heightX} y2={botY} className="viz-hidden" />
      <rect x={heightX} y={botY - 10} width="10" height="10" className="viz-right-angle" />
      <text x={midX} y={botY + 20} textAnchor="middle" className="viz-label">
        {base}
      </text>
      <text x={heightX + 8} y={(topY + botY) / 2} className="viz-label">
        {h}
      </text>
      {shape === "trapezoid" && top != null && (
        <text x={x1 - off - tw / 2} y={topY - 8} textAnchor="middle" className="viz-label">
          {top}
        </text>
      )}
      {shape === "parallelogram" && spec.slant != null && (
        <text x={x0 - off / 2 - 10} y={(topY + botY) / 2} textAnchor="end" className="viz-label">
          {spec.slant}
        </text>
      )}
    </svg>
  );
}

function RadicalLine({ spec }: { spec: VisualSpec }) {
  const min = spec.min ?? 0;
  const max = spec.max ?? 10;
  const markers = spec.markers ?? [];
  const width = 360;
  const pad = 24;
  const xFor = (v: number) => pad + ((v - min) / (max - min)) * (width - 2 * pad);
  const y = 60;
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <svg viewBox={`0 0 ${width} 110`} className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={pad} y1={y} x2={width - pad} y2={y} className="viz-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xFor(t)} y1={y - 5} x2={xFor(t)} y2={y + 5} className="viz-tick" />
          <text x={xFor(t)} y={y + 20} textAnchor="middle" className="viz-tick-label">{t}</text>
        </g>
      ))}
      {markers.map((m) => (
        <g key={m.label}>
          <circle cx={xFor(m.position)} cy={y} r="6" className="viz-point viz-point-a" />
          <text x={xFor(m.position)} y={y - 14} textAnchor="middle" className="viz-label">{m.label}</text>
        </g>
      ))}
    </svg>
  );
}

function DecimalPlaceValue({ spec }: { spec: VisualSpec }) {
  const whole = Math.max(0, Math.floor(spec.whole ?? 0));
  const tenths = Math.min(9, Math.max(0, Math.floor(spec.tenths ?? 0)));
  const hundredths = Math.min(9, Math.max(0, Math.floor(spec.hundredths ?? 0)));
  const cells = [
    { label: "Ones", value: whole },
    { label: "Tenths", value: tenths },
    { label: "Hundredths", value: hundredths },
  ];
  return (
    <svg viewBox="0 0 390 145" className="visual elementary-visual" role="img" aria-label={spec.aria_label}>
      {cells.map((cell, index) => (
        <g key={cell.label}>
          <rect x={15 + index * 125} y="18" width="110" height="92" className="viz-cell" />
          <text x={70 + index * 125} y="48" textAnchor="middle" className="viz-label">{cell.label}</text>
          <text x={70 + index * 125} y="88" textAnchor="middle" className="viz-term">{cell.value}</text>
        </g>
      ))}
      <text x="195" y="132" textAnchor="middle" className="viz-label">
        {whole}.{tenths}{hundredths}
      </text>
    </svg>
  );
}

function SolidModel({ spec }: { spec: VisualSpec }) {
  const solid = spec.solid ?? "rectangular_prism";
  const label = spec.aria_label;
  if (solid === "rectangular_prism") {
    return (
      <svg viewBox="0 0 360 210" className="visual elementary-visual" role="img" aria-label={label}>
        <path d="M70 70 L230 70 L290 35 L130 35 Z" className="viz-cell" />
        <path d="M230 70 L290 35 L290 135 L230 170 Z" className="viz-cell viz-cell-b" />
        <rect x="70" y="70" width="160" height="100" className="viz-cell viz-cell-a" />
        {spec.l != null && <text x="150" y="190" textAnchor="middle" className="viz-label">l = {spec.l}</text>}
        {spec.h != null && <text x="216" y="125" textAnchor="middle" className="viz-label">h = {spec.h}</text>}
        {spec.w != null && <text x="297" y="85" textAnchor="middle" className="viz-label">w = {spec.w}</text>}
      </svg>
    );
  }
  if (solid === "square_pyramid") {
    // Base parallelogram uses the same projection as the prism top; hidden
    // base edges and the altitude are dashed.
    return (
      <svg viewBox="0 0 360 210" className="visual elementary-visual" role="img" aria-label={label}>
        <path d="M70 150 L130 115 L290 115" className="viz-hidden" />
        <path d="M70 150 L230 150 L290 115" className="viz-cell" fill="none" />
        <line x1="180" y1="40" x2="70" y2="150" className="viz-axis" />
        <line x1="180" y1="40" x2="230" y2="150" className="viz-axis" />
        <line x1="180" y1="40" x2="290" y2="115" className="viz-axis" />
        <line x1="180" y1="40" x2="130" y2="115" className="viz-hidden" />
        <line x1="180" y1="40" x2="180" y2="132" className="viz-hidden" />
        {spec.b != null && <text x="150" y="170" textAnchor="middle" className="viz-label">b = {spec.b}</text>}
        {spec.h != null && <text x="195" y="90" className="viz-label">h = {spec.h}</text>}
      </svg>
    );
  }
  if (solid === "cylinder") {
    return (
      <svg viewBox="0 0 360 210" className="visual elementary-visual" role="img" aria-label={label}>
        <path d="M100 160 A80 22 0 0 0 260 160" className="viz-hidden" />
        <path d="M100 160 A80 22 0 0 1 260 160" className="viz-axis" fill="none" />
        <ellipse cx="180" cy="60" rx="80" ry="22" className="viz-cell viz-cell-a" />
        <line x1="100" y1="60" x2="100" y2="160" className="viz-axis" />
        <line x1="260" y1="60" x2="260" y2="160" className="viz-axis" />
        <line x1="180" y1="60" x2="260" y2="60" className="viz-hidden" />
        {spec.r != null && <text x="220" y="52" textAnchor="middle" className="viz-label">r = {spec.r}</text>}
        {spec.h != null && <text x="278" y="115" className="viz-label">h = {spec.h}</text>}
      </svg>
    );
  }
  // cone
  return (
    <svg viewBox="0 0 360 210" className="visual elementary-visual" role="img" aria-label={label}>
      <path d="M100 150 A80 20 0 0 0 260 150" className="viz-hidden" />
      <path d="M100 150 A80 20 0 0 1 260 150" className="viz-axis" fill="none" />
      <line x1="180" y1="45" x2="100" y2="150" className="viz-axis" />
      <line x1="180" y1="45" x2="260" y2="150" className="viz-axis" />
      <line x1="180" y1="45" x2="180" y2="150" className="viz-hidden" />
      <line x1="180" y1="150" x2="260" y2="150" className="viz-hidden" />
      {spec.r != null && <text x="220" y="168" textAnchor="middle" className="viz-label">r = {spec.r}</text>}
      {spec.h != null && <text x="192" y="100" className="viz-label">h = {spec.h}</text>}
    </svg>
  );
}


function AlgebraTiles({ spec }: { spec: VisualSpec }) {
  const groups = spec.groups ?? [];
  return (
    <div className="visual algebra-tiles" role="img" aria-label={spec.aria_label}>
      {groups.map((group) => (
        <div className="algebra-tile-group" key={group.key}>
          <span className="viz-label">{group.key === "constant^0" ? "constants" : group.key.replace("^1", "")}</span>
          <div>
            {group.terms.map((term, index) => (
              <span className="algebra-tile" key={`${group.key}-${index}`}>
                {term.label}
              </span>
            ))}
          </div>
        </div>
      ))}
      <p className="viz-label">Combine coefficients only inside the same group.</p>
    </div>
  );
}

function PolynomialSignChange({ spec }: { spec: VisualSpec }) {
  const renderTerms = (terms: AlgebraTerm[]) =>
    terms.map((term, index) => (
      <span className={`algebra-tile ${term.sign_changed ? "sign-changed" : ""}`} key={index}>
        {term.coefficient > 0 && index > 0 ? "+" : ""}{term.coefficient}
        {term.variable ?? ""}{term.degree > 1 ? `^${term.degree}` : ""}
      </span>
    ));
  return (
    <div className="visual polynomial-sign-model" role="img" aria-label={spec.aria_label}>
      <div>{renderTerms(spec.left_terms ?? [])}</div>
      <span className="viz-label">{spec.operation === "-" ? "subtract the group → add its opposite" : "add the group"}</span>
      <div>{renderTerms(spec.transformed_right_terms ?? [])}</div>
    </div>
  );
}

function Pan({ pan, x }: { pan: PanSpec; x: number }) {
  const blockW = 26;
  const unitW = 10;
  const unitRows = Math.ceil(pan.units / 6);
  const items: React.ReactNode[] = [];
  for (let i = 0; i < pan.x_count; i += 1) {
    items.push(
      <g key={`x${i}`}>
        <rect x={x + i * (blockW + 4)} y={60 - 30} width={blockW} height={28} rx="3" className="viz-cell viz-cell-a" />
        <text x={x + i * (blockW + 4) + blockW / 2} y={60 - 11} textAnchor="middle" className="viz-term">x</text>
      </g>,
    );
  }
  const unitX = x + pan.x_count * (blockW + 4) + (pan.x_count ? 8 : 0);
  for (let i = 0; i < pan.units; i += 1) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    items.push(
      <rect
        key={`u${i}`}
        x={unitX + col * (unitW + 2)}
        y={60 - 2 - (row + 1) * (unitW + 2)}
        width={unitW}
        height={unitW}
        rx="2"
        className="viz-cell viz-cell-b"
      />,
    );
  }
  const panW = Math.max(60, unitX - x + Math.min(pan.units, 6) * (unitW + 2));
  return (
    <g>
      {items}
      <line x1={x - 6} y1={62} x2={x + panW + 6} y2={62} className="viz-axis" strokeWidth={3} />
      {unitRows > 2 && <text x={x + panW / 2} y={78} textAnchor="middle" className="viz-label">{pan.units}</text>}
    </g>
  );
}

function BalanceScale({ spec }: { spec: VisualSpec }) {
  const left = spec.left ?? { x_count: 0, units: 0 };
  const right = spec.right ?? { x_count: 0, units: 0 };
  const width = 420;
  const leftLabel = [left.x_count ? `${left.x_count === 1 ? "" : left.x_count}x` : "", left.units ? String(left.units) : ""].filter(Boolean).join(" + ") || "0";
  const rightLabel = [right.x_count ? `${right.x_count === 1 ? "" : right.x_count}x` : "", right.units ? String(right.units) : ""].filter(Boolean).join(" + ") || "0";
  return (
    <svg viewBox={`0 0 ${width} 130`} className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={width / 2} y1={70} x2={width / 2} y2={112} className="viz-axis" strokeWidth={4} />
      <line x1={40} y1={70} x2={width - 40} y2={70} className="viz-axis" strokeWidth={4} />
      <polygon points={`${width / 2 - 24},112 ${width / 2 + 24},112 ${width / 2},92`} className="viz-cell" />
      <Pan pan={left} x={48} />
      <Pan pan={right} x={width / 2 + 28} />
      <text x={width / 4 + 10} y={124} textAnchor="middle" className="viz-label">{leftLabel}</text>
      <text x={(3 * width) / 4 - 10} y={124} textAnchor="middle" className="viz-label">{rightLabel}</text>
    </svg>
  );
}

function FractionOperation({ spec }: { spec: VisualSpec }) {
  const first = spec.first ?? { numerator: 0, denominator: 1 };
  const second = spec.second ?? { numerator: 0, denominator: 1 };
  const common = Math.max(1, spec.common_denominator ?? Math.max(first.denominator, second.denominator));
  const width = 380;
  const x = 24;
  const barW = width - 48;
  const h = 34;
  const renderBar = (frac: FractionSpec, y: number) => {
    const scale = common / frac.denominator;
    const shaded = frac.numerator * scale;
    return (
      <g key={y}>
        {Array.from({ length: common }, (_, i) => (
          <rect key={i} x={x + (i * barW) / common} y={y} width={barW / common} height={h} className={`viz-cell ${i < shaded ? "viz-cell-a" : ""}`} />
        ))}
        {Array.from({ length: frac.denominator + 1 }, (_, i) => (
          <line key={`d${i}`} x1={x + (i * barW) / frac.denominator} y1={y - 3} x2={x + (i * barW) / frac.denominator} y2={y + h + 3} className="viz-axis" strokeWidth={2} />
        ))}
        <text x={x + barW + 6} y={y + h / 2 + 5} className="viz-label">{frac.numerator}/{frac.denominator}</text>
      </g>
    );
  };
  return (
    <svg viewBox={`0 0 ${width + 50} 140`} className="visual" role="img" aria-label={spec.aria_label}>
      {renderBar(first, 18)}
      <text x={x + barW / 2} y={72} textAnchor="middle" className="viz-term">{spec.operation === "-" ? "−" : "+"}</text>
      {renderBar(second, 84)}
      <text x={x} y={134} className="viz-label">each bar cut into {common} equal pieces</text>
    </svg>
  );
}

function TapeDiagram({ spec }: { spec: VisualSpec }) {
  const segments = spec.segments ?? [];
  const totalSpan = segments.reduce((sum, s) => sum + Math.max(0, s.span), 0) || 1;
  const width = 400;
  const x = 24;
  const barW = width - 48;
  const y = 36;
  const h = 44;
  let cursor = x;
  return (
    <svg viewBox={`0 0 ${width} 110`} className="visual" role="img" aria-label={spec.aria_label}>
      <line x1={x} y1={y - 12} x2={x + barW} y2={y - 12} className="viz-axis" strokeWidth={2} />
      <text x={x + barW / 2} y={y - 18} textAnchor="middle" className="viz-label">{spec.total_label}</text>
      {segments.map((segment, i) => {
        const w = (Math.max(0, segment.span) / totalSpan) * barW;
        const sx = cursor;
        cursor += w;
        return (
          <g key={i}>
            <rect x={sx} y={y} width={w} height={h} className={`viz-cell ${segment.highlight ? "viz-cell-a" : ""}`} />
            {w > 22 && <text x={sx + w / 2} y={y + h / 2 + 5} textAnchor="middle" className="viz-term">{segment.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

registerRenderer(["coordinate_plane", "coordinate_point"], CoordinatePlane);
registerRenderer("linear_graph", LinearGraph);
registerRenderer("transformation", TransformPlane);
registerRenderer("xy_table", XYTable);
registerRenderer(["angle", "angle_diagram"], AngleDiagram);
registerRenderer(["number_line", "number_line_compare"], NumberLine);
registerRenderer(["fraction_bar", "ratio_bar"], FractionBar);
registerRenderer("algebra_tiles", AlgebraTiles);
registerRenderer("angle_pair", AnglePair);
registerRenderer("intersecting_lines", IntersectingLines);
registerRenderer("triangle_angles", TriangleAngles);
registerRenderer("circle_measure", CircleMeasure);
registerRenderer("similar_figures", SimilarFigures);
registerRenderer("linear_system", LinearSystem);
registerRenderer("scatterplot", Scatterplot);
registerRenderer("parabola_graph", ParabolaGraph);
registerRenderer("polynomial_graph", PolynomialGraph);
registerRenderer("exponential_graph", ExponentialGraph);
registerRenderer(["volume_model", "volume", "solid"], SolidModel);
registerRenderer("composite_figure", CompositeFigure);
registerRenderer("shape_area", ShapeArea);

type MihurSpec = {
  type: string;
  caption?: string;
  data: Record<string, unknown>;
};

function MihurFigureFrame({
  children,
  caption,
  badge,
}: {
  children: ReactNode;
  caption?: string;
  badge?: string;
}) {
  return (
    <figure className="my-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 sm:p-5">
      {badge && (
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[var(--color-text-muted)]">
          <span>{badge}</span>
          <span>Not drawn to scale unless noted</span>
        </div>
      )}
      <div className="flex items-center justify-center rounded-md bg-white p-3">{children}</div>
      {caption && (
        <figcaption className="mt-2.5 text-center text-xs text-[var(--color-text-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

  function MihurFigure({ spec }: { spec: MihurSpec }) {
  const interactive = false;
  const markedParts: number[] = [];
  const _setMarkedParts = (_v: number[] | ((p: number[]) => number[])) => {};
  const selectedTick: number | null = null;
  const _setSelectedTick = (_v: number | null) => {};
  const tappedClockNum: number | null = null;
  const _setTappedClockNum = (_v: number | null) => {};
  const onSendValue = (_val: string) => {};
  switch (spec.type) {
    case 'ten_frame': {
      const count = Number(spec.data.count ?? 0);
      const frames = count > 10 ? 2 : 1;
      const shape = String(spec.data.shape ?? 'circle');
      const color = String(spec.data.color ?? '#087ea4');
      return (
        <MihurFigureFrame caption={spec.caption} badge="Visual counting frame">
          <div className="flex flex-col gap-3 py-1">
            {Array.from({ length: frames }, (_, fIdx) => {
              const start = fIdx * 10;
              return (
                <div
                  key={fIdx}
                  className="grid grid-cols-5 border-2 border-[#141b2d] bg-white"
                  role="img"
                  aria-label={`Ten-frame showing ${Math.max(0, Math.min(10, count - start))} counters`}
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const filled = start + i < count;
                    return (
                      <div
                        key={i}
                        className="flex h-12 w-12 items-center justify-center border border-[#cbd5e1] sm:h-14 sm:w-14"
                      >
                        {filled &&
                          (shape === 'square' ? (
                            <div
                              className="h-7 w-7 rounded-sm"
                              style={{ backgroundColor: color }}
                            />
                          ) : shape === 'diamond' ? (
                            <div
                              className="h-6 w-6 rotate-45 rounded-[2px]"
                              style={{ backgroundColor: color }}
                            />
                          ) : (
                            <div
                              className="h-7 w-7 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </MihurFigureFrame>
      );
    }

    case 'polygon_id': {
      const sides = Math.max(3, Math.min(10, Number(spec.data.sides ?? 5)));
      const rotationDeg = Number(spec.data.rotation ?? 0);
      const color = String(spec.data.color ?? '#087ea4');
      const showVertices = Boolean(spec.data.showVertices ?? true);
      const cx = 160;
      const cy = 95;
      const r = 64;
      const pts = Array.from({ length: sides }, (_, i) => {
        const ang = ((i * 360) / sides - 90 + rotationDeg) * (Math.PI / 180);
        return { x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) };
      });
      const polyStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      return (
        <MihurFigureFrame caption={spec.caption} badge="Parametrized polygon">
          <svg
            viewBox="0 0 320 190"
            className="h-44 w-full max-w-sm"
            role="img"
            aria-label={`Regular polygon with ${sides} sides rotated ${rotationDeg} degrees`}
          >
            <polygon
              points={polyStr}
              fill={`${color}18`}
              stroke={color}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {showVertices &&
              pts.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#141b2d" strokeWidth="1.8" />
              ))}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'rect_grid': {
      const widthUnits = Math.max(2, Math.min(12, Number(spec.data.width ?? 6)));
      const heightUnits = Math.max(2, Math.min(9, Number(spec.data.height ?? 4)));
      const unit = String(spec.data.unit ?? 'cm');
      const showGrid = Boolean(spec.data.showGrid ?? true);
      const mode = String(spec.data.mode ?? 'area');
      const cellSize = Math.min(28, Math.floor(250 / Math.max(widthUnits, heightUnits)));
      const rw = widthUnits * cellSize;
      const rh = heightUnits * cellSize;
      const ox = (360 - rw) / 2;
      const oy = (190 - rh) / 2;
      return (
        <MihurFigureFrame
          caption={spec.caption}
          badge={mode === 'perimeter' ? 'Perimeter diagram' : 'Unit-square area model'}
        >
          <svg
            viewBox="0 0 360 195"
            className="h-44 w-full max-w-md"
            role="img"
            aria-label={`Rectangle measuring ${widthUnits} ${unit} by ${heightUnits} ${unit}`}
          >
            <rect
              x={ox}
              y={oy}
              width={rw}
              height={rh}
              fill={mode === 'area' ? '#087ea415' : '#05966912'}
              stroke={mode === 'area' ? '#087ea4' : '#059669'}
              strokeWidth="2.5"
            />
            {showGrid &&
              Array.from({ length: widthUnits - 1 }, (_, i) => (
                <line
                  key={`v-${i}`}
                  x1={ox + (i + 1) * cellSize}
                  y1={oy}
                  x2={ox + (i + 1) * cellSize}
                  y2={oy + rh}
                  stroke="#087ea4"
                  strokeOpacity="0.32"
                  strokeWidth="1"
                />
              ))}
            {showGrid &&
              Array.from({ length: heightUnits - 1 }, (_, j) => (
                <line
                  key={`h-${j}`}
                  x1={ox}
                  y1={oy + (j + 1) * cellSize}
                  x2={ox + rw}
                  y2={oy + (j + 1) * cellSize}
                  stroke="#087ea4"
                  strokeOpacity="0.32"
                  strokeWidth="1"
                />
              ))}
            <text
              x={ox + rw / 2}
              y={oy + rh + 22}
              textAnchor="middle"
              className="fill-[#141b2d] font-mono text-[13px] font-bold"
            >
              {widthUnits} {unit}
            </text>
            <text
              x={ox - 12}
              y={oy + rh / 2 + 4}
              textAnchor="end"
              className="fill-[#141b2d] font-mono text-[13px] font-bold"
            >
              {heightUnits} {unit}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'triangle_area': {
      const base = Number(spec.data.base ?? 10);
      const height = Number(spec.data.height ?? 6);
      const unit = String(spec.data.unit ?? 'cm');
      const flip = Boolean(spec.data.flip);
      const apexX = flip ? 235 : 145;
      return (
        <MihurFigureFrame caption={spec.caption} badge="Triangle base & altitude">
          <svg
            viewBox="0 0 360 185"
            className="h-44 w-full max-w-md"
            role="img"
            aria-label={`Triangle with base ${base} ${unit} and perpendicular height ${height} ${unit}`}
          >
            <polygon
              points={`65,142 295,142 ${apexX},32`}
              fill="#087ea415"
              stroke="#087ea4"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <line
              x1={apexX}
              y1="32"
              x2={apexX}
              y2="142"
              stroke="#b45309"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <polyline
              points={`${apexX},130 ${apexX + (flip ? -12 : 12)},130 ${apexX + (flip ? -12 : 12)},142`}
              fill="none"
              stroke="#b45309"
              strokeWidth="1.6"
            />
            <text
              x="180"
              y="165"
              textAnchor="middle"
              className="fill-[#141b2d] font-mono text-[13px] font-bold"
            >
              base = {base} {unit}
            </text>
            <text
              x={flip ? apexX + 10 : apexX - 10}
              y="92"
              textAnchor={flip ? 'start' : 'end'}
              className="fill-[#b45309] font-mono text-[13px] font-bold"
            >
              h = {height} {unit}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'circle_diagram': {
      const value = spec.data.value === '?' ? '?' : Number(spec.data.value ?? 5);
      const isDiameter = Boolean(spec.data.isDiameter);
      const unit = String(spec.data.unit ?? 'cm');
      const angle = Number(spec.data.angle ?? 0);
      const rad = (angle * Math.PI) / 180;
      const cx = 180;
      const cy = 95;
      const r = 64;
      const x1 = isDiameter ? cx - r * Math.cos(rad) : cx;
      const y1 = isDiameter ? cy - r * Math.sin(rad) : cy;
      const x2 = cx + r * Math.cos(rad);
      const y2 = cy + r * Math.sin(rad);
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      return (
        <MihurFigureFrame caption={spec.caption} badge={isDiameter ? 'Circle diameter' : 'Circle radius'}>
          <svg
            viewBox="0 0 360 190"
            className="h-44 w-full max-w-md"
            role="img"
            aria-label={`Circle with ${isDiameter ? 'diameter' : 'radius'} ${value} ${unit}`}
          >
            <circle cx={cx} cy={cy} r={r} fill="#087ea412" stroke="#087ea4" strokeWidth="2.5" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b45309" strokeWidth="2.5" />
            <circle cx={cx} cy={cy} r="3.5" fill="#141b2d" />
            <circle cx={x2} cy={y2} r="3" fill="#b45309" />
            {isDiameter && <circle cx={x1} cy={y1} r="3" fill="#b45309" />}
            <rect
              x={mx - 34}
              y={my - 26}
              width="68"
              height="20"
              rx="4"
              fill="#ffffff"
              stroke="#dfe5ee"
            />
            <text
              x={mx}
              y={my - 12}
              textAnchor="middle"
              className="fill-[#b45309] font-mono text-[12px] font-bold"
            >
              {isDiameter ? 'd' : 'r'} = {value} {unit}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'qb_angle_pair': {
      const kind = String(spec.data.kind ?? 'supplementary');
      const given = Number(spec.data.given ?? 62);
      const givenRad = (given * Math.PI) / 180;
      const cx = kind === 'complementary' ? 95 : 180;
      const cy = kind === 'vertical' ? 95 : 140;
      const len = 95;
      if (kind === 'complementary') {
        const rx = cx + len * Math.cos(givenRad);
        const ry = cy - len * Math.sin(givenRad);
        return (
          <MihurFigureFrame caption={spec.caption} badge="Complementary angles (90°)">
            <svg viewBox="0 0 320 175" className="h-44 w-full max-w-sm" role="img" aria-label={`Complementary angle pair with ${given} degrees and x degrees`}>
              <line x1={cx} y1={cy} x2={cx + 125} y2={cy} stroke="#141b2d" strokeWidth="2.5" />
              <line x1={cx} y1={cy} x2={cx} y2={cy - 115} stroke="#141b2d" strokeWidth="2.5" />
              <line x1={cx} y1={cy} x2={rx} y2={ry} stroke="#087ea4" strokeWidth="2.2" />
              <rect x={cx} y={cy - 16} width="16" height="16" fill="none" stroke="#546078" strokeWidth="1.5" />
              <text x={cx + 52} y={cy - 14} className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
              <text x={cx + 14} y={cy - 58} className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            </svg>
          </MihurFigureFrame>
        );
      }
      if (kind === 'vertical') {
        const dx = 95;
        const dy = Math.max(25, Math.min(72, Math.tan((Math.min(given, 75) * Math.PI) / 180) * dx * 0.65));
        return (
          <MihurFigureFrame caption={spec.caption} badge="Intersecting lines — vertical angles">
            <svg viewBox="0 0 360 190" className="h-44 w-full max-w-md" role="img" aria-label={`Intersecting lines with angle ${given} degrees and opposite angle x`}>
              <line x1={cx - 110} y1={cy} x2={cx + 110} y2={cy} stroke="#141b2d" strokeWidth="2.3" />
              <line x1={cx - dx} y1={cy + dy} x2={cx + dx} y2={cy - dy} stroke="#087ea4" strokeWidth="2.3" />
              <circle cx={cx} cy={cy} r="3.5" fill="#141b2d" />
              <text x={cx + 42} y={cy - 10} className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
              <text x={cx - 56} y={cy + 20} className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            </svg>
          </MihurFigureFrame>
        );
      }
      const rx = cx + len * Math.cos(givenRad);
      const ry = cy - len * Math.sin(givenRad);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Supplementary angles (180°)">
          <svg viewBox="0 0 360 175" className="h-44 w-full max-w-md" role="img" aria-label={`Supplementary straight angle with ${given} degrees and x degrees`}>
            <line x1={40} y1={cy} x2={320} y2={cy} stroke="#141b2d" strokeWidth="2.5" />
            <line x1={cx} y1={cy} x2={rx} y2={ry} stroke="#087ea4" strokeWidth="2.3" />
            <circle cx={cx} cy={cy} r="3.5" fill="#141b2d" />
            <path d={`M ${cx - 32} ${cy} A 32 32 0 0 1 ${cx + 32} ${cy}`} fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
            <text x={cx + 40} y={cy - 14} className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
            <text x={cx - 60} y={cy - 18} className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'transversal': {
      const relation = String(spec.data.relation ?? 'corresponding');
      const given = Number(spec.data.given ?? 68);
      const tilt = given < 90 ? 42 : -42;
      const topX = 180 + tilt / 2;
      const botX = 180 - tilt / 2;
      return (
        <MihurFigureFrame caption={spec.caption} badge={`Parallel lines · ${relation} angles`}>
          <svg viewBox="0 0 360 195" className="h-44 w-full max-w-md" role="img" aria-label={`Parallel lines cut by transversal showing ${given} degrees and unknown x`}>
            {/* Parallel lines */}
            <line x1="36" y1="62" x2="324" y2="62" stroke="#141b2d" strokeWidth="2.2" />
            <line x1="36" y1="138" x2="324" y2="138" stroke="#141b2d" strokeWidth="2.2" />
            {/* Parallel arrows */}
            <polyline points="62,56 70,62 62,68" fill="none" stroke="#546078" strokeWidth="1.8" />
            <polyline points="62,132 70,138 62,144" fill="none" stroke="#546078" strokeWidth="1.8" />
            {/* Transversal */}
            <line x1={topX + (tilt * 0.8)} y1="18" x2={botX - (tilt * 0.8)} y2="180" stroke="#087ea4" strokeWidth="2.4" />
            {/* Labels */}
            <text x={topX + 18} y="53" className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
            {relation === 'corresponding' && (
              <text x={botX + 18} y="129" className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            )}
            {relation === 'alternate interior' && (
              <text x={botX - 42} y="129" className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            )}
            {relation === 'same-side interior' && (
              <text x={botX + 18} y="156" className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            )}
            <text x="315" y="54" textAnchor="end" className="fill-[#546078] font-mono text-[11px]">ℓ₁</text>
            <text x="315" y="130" textAnchor="end" className="fill-[#546078] font-mono text-[11px]">ℓ₂</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'qb_right_triangle': {
      const aLabel = String(spec.data.aLabel ?? 'a');
      const bLabel = String(spec.data.bLabel ?? 'b');
      const cLabel = String(spec.data.cLabel ?? 'c');
      const vertices = (spec.data.vertices as string[]) ?? ['A', 'B', 'C'];
      const theta = spec.data.theta ? String(spec.data.theta) : '';
      const flipX = Boolean(spec.data.flipX);
      const flipY = Boolean(spec.data.flipY);

      const x0 = flipX ? 265 : 85;
      const x1 = flipX ? 85 : 265;
      const y0 = flipY ? 35 : 148;
      const y1 = flipY ? 148 : 35;

      const sq = 16;
      const sx = flipX ? -sq : sq;
      const sy = flipY ? sq : -sq;

      return (
        <MihurFigureFrame caption={spec.caption} badge={theta ? 'Right-triangle trigonometry' : 'Right triangle (Pythagorean)'}>
          <svg viewBox="0 0 350 190" className="h-44 w-full max-w-md" role="img" aria-label={`Right triangle ${vertices.join('')} with sides ${aLabel}, ${bLabel}, ${cLabel}`}>
            <polygon
              points={`${x0},${y0} ${x1},${y0} ${x0},${y1}`}
              fill="#087ea412"
              stroke="#087ea4"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polyline
              points={`${x0 + sx},${y0} ${x0 + sx},${y0 + sy} ${x0},${y0 + sy}`}
              fill="none"
              stroke="#141b2d"
              strokeWidth="1.6"
            />
            {/* Vertices */}
            <text x={x0 + (flipX ? 12 : -14)} y={y0 + (flipY ? -6 : 14)} className="fill-[#546078] font-mono text-[12px] font-semibold">
              {vertices[0]}
            </text>
            <text x={x1 + (flipX ? -16 : 8)} y={y0 + (flipY ? -6 : 14)} className="fill-[#546078] font-mono text-[12px] font-semibold">
              {vertices[1]}
            </text>
            <text x={x0 + (flipX ? 12 : -14)} y={y1 + (flipY ? 16 : -6)} className="fill-[#546078] font-mono text-[12px] font-semibold">
              {vertices[2]}
            </text>
            {/* Side labels */}
            <text
              x={x0 + (flipX ? 14 : -14)}
              y={(y0 + y1) / 2 + 4}
              textAnchor={flipX ? 'start' : 'end'}
              className="fill-[#141b2d] font-mono text-[13px] font-bold"
            >
              {aLabel}
            </text>
            <text
              x={(x0 + x1) / 2}
              y={y0 + (flipY ? -10 : 20)}
              textAnchor="middle"
              className="fill-[#141b2d] font-mono text-[13px] font-bold"
            >
              {bLabel}
            </text>
            <text
              x={(x0 + x1) / 2 + (flipX ? -16 : 16)}
              y={(y0 + y1) / 2 + (flipY ? 14 : -10)}
              textAnchor="middle"
              className="fill-[#b45309] font-mono text-[13px] font-bold"
            >
              {cLabel}
            </text>
            {theta && (
              <text
                x={x1 + (flipX ? 34 : -34)}
                y={y0 + (flipY ? 18 : -10)}
                textAnchor="middle"
                className="fill-[#087ea4] font-mono text-[14px] font-bold"
              >
                {theta}
              </text>
            )}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'prism_3d': {
      const l = Number(spec.data.l ?? 6);
      const w = Number(spec.data.w ?? 4);
      const h = Number(spec.data.h ?? 5);
      const unit = String(spec.data.unit ?? 'cm');
      return (
        <MihurFigureFrame caption={spec.caption} badge="3D rectangular prism">
          <svg viewBox="0 0 360 205" className="h-48 w-full max-w-md" role="img" aria-label={`Rectangular prism with length ${l} ${unit}, width ${w} ${unit}, height ${h} ${unit}`}>
            {/* Hidden edges */}
            <line x1="130" y1="45" x2="130" y2="122" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 4" />
            <line x1="130" y1="122" x2="72" y2="162" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 4" />
            <line x1="130" y1="122" x2="290" y2="122" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 4" />
            {/* Front face */}
            <polygon points="72,85 232,85 232,162 72,162" fill="#087ea415" stroke="#087ea4" strokeWidth="2.2" />
            {/* Top face */}
            <polygon points="72,85 130,45 290,45 232,85" fill="#087ea422" stroke="#087ea4" strokeWidth="2.2" />
            {/* Right face */}
            <polygon points="232,85 290,45 290,122 232,162" fill="#087ea430" stroke="#087ea4" strokeWidth="2.2" />
            {/* Labels */}
            <text x="152" y="182" textAnchor="middle" className="fill-[#141b2d] font-mono text-[13px] font-bold">
              l = {l} {unit}
            </text>
            <text x="276" y="152" textAnchor="start" className="fill-[#b45309] font-mono text-[13px] font-bold">
              w = {w} {unit}
            </text>
            <text x="62" y="128" textAnchor="end" className="fill-[#059669] font-mono text-[13px] font-bold">
              h = {h} {unit}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'coordinate_grid': {
      const range = 6;
      const size = 240;
      const pad = 22;
      const total = size + pad * 2;
      const step = size / (range * 2);
      const toX = (x: number) => pad + (x + range) * step;
      const toY = (y: number) => pad + (range - y) * step;

      const points = (spec.data.points as { x: number; y: number; label: string; color?: string }[]) ?? [];
      const segment = spec.data.segment as { x1: number; y1: number; x2: number; y2: number; showRiseRun?: boolean } | undefined;
      const polygon = (spec.data.polygon as { x: number; y: number }[]) ?? [];
      const parabola = spec.data.parabola as { a: number; h: number; k: number } | undefined;

      let parabolaPath = '';
      if (parabola) {
        const samples: string[] = [];
        for (let x = -range; x <= range; x += 0.15) {
          const y = parabola.a * (x - parabola.h) ** 2 + parabola.k;
          if (y >= -range - 1 && y <= range + 1) {
            samples.push(`${samples.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          }
        }
        parabolaPath = samples.join(' ');
      }

      return (
        <MihurFigureFrame caption={spec.caption} badge="Coordinate plane">
          <svg viewBox={`0 0 ${total} ${total}`} className="h-64 w-64 sm:h-72 sm:w-72" role="img" aria-label="Cartesian coordinate plane">
            {/* Minor grid */}
            {Array.from({ length: range * 2 + 1 }, (_, i) => {
              const v = i - range;
              return (
                <g key={v}>
                  <line x1={toX(v)} y1={pad} x2={toX(v)} y2={pad + size} stroke={v === 0 ? '#141b2d' : '#e2e8f0'} strokeWidth={v === 0 ? 1.8 : 1} />
                  <line x1={pad} y1={toY(v)} x2={pad + size} y2={toY(v)} stroke={v === 0 ? '#141b2d' : '#e2e8f0'} strokeWidth={v === 0 ? 1.8 : 1} />
                  {v !== 0 && v % 2 === 0 && (
                    <>
                      <text x={toX(v)} y={toY(0) + 12} textAnchor="middle" className="fill-[#64748b] font-mono text-[9px]">{v}</text>
                      <text x={toX(0) - 8} y={toY(v) + 3} textAnchor="end" className="fill-[#64748b] font-mono text-[9px]">{v}</text>
                    </>
                  )}
                </g>
              );
            })}
            <text x={pad + size + 8} y={toY(0) + 4} className="fill-[#141b2d] font-mono text-[10px] font-bold">x</text>
            <text x={toX(0)} y={pad - 8} textAnchor="middle" className="fill-[#141b2d] font-mono text-[10px] font-bold">y</text>

            {/* Optional pre-image polygon */}
            {polygon.length >= 3 && (
              <polygon
                points={polygon.map((p) => `${toX(p.x)},${toY(p.y)}`).join(' ')}
                fill="#087ea422"
                stroke="#087ea4"
                strokeWidth="2"
              />
            )}

            {/* Optional parabola */}
            {parabolaPath && (
              <>
                <line
                  x1={toX(parabola!.h)}
                  y1={pad}
                  x2={toX(parabola!.h)}
                  y2={pad + size}
                  stroke="#b45309"
                  strokeWidth="1.3"
                  strokeDasharray="4 4"
                />
                <path d={parabolaPath} fill="none" stroke="#087ea4" strokeWidth="2.4" />
              </>
            )}

            {/* Optional segment with rise/run */}
            {segment && (
              <>
                {segment.showRiseRun && (
                  <>
                    <line x1={toX(segment.x1)} y1={toY(segment.y1)} x2={toX(segment.x2)} y2={toY(segment.y1)} stroke="#b45309" strokeWidth="1.5" strokeDasharray="4 3" />
                    <line x1={toX(segment.x2)} y1={toY(segment.y1)} x2={toX(segment.x2)} y2={toY(segment.y2)} stroke="#059669" strokeWidth="1.5" strokeDasharray="4 3" />
                  </>
                )}
                <line x1={toX(segment.x1)} y1={toY(segment.y1)} x2={toX(segment.x2)} y2={toY(segment.y2)} stroke="#087ea4" strokeWidth="2.5" />
              </>
            )}

            {/* Plotted points */}
            {points.map((pt, idx) => (
              <g key={idx}>
                <circle cx={toX(pt.x)} cy={toY(pt.y)} r="4.5" fill={pt.color ?? '#087ea4'} stroke="#ffffff" strokeWidth="1.5" />
                <text
                  x={toX(pt.x) + (pt.x >= 3 ? -8 : 8)}
                  y={toY(pt.y) - 7}
                  textAnchor={pt.x >= 3 ? 'end' : 'start'}
                  className="fill-[#141b2d] font-mono text-[10px] font-bold"
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'similar_triangles': {
      const a1 = Number(spec.data.a1 ?? 4);
      const b1 = Number(spec.data.b1 ?? 6);
      const a2 = Number(spec.data.a2 ?? 10);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Similar triangles (ΔABC ~ ΔDEF)">
          <svg viewBox="0 0 380 175" className="h-44 w-full max-w-md" role="img" aria-label={`Similar triangles with sides ${a1}, ${b1} and ${a2}, x`}>
            {/* Smaller triangle */}
            <polygon points="30,136 125,136 72,72" fill="#087ea415" stroke="#087ea4" strokeWidth="2.2" strokeLinejoin="round" />
            <text x="42" y="102" textAnchor="end" className="fill-[#141b2d] font-mono text-[12px] font-bold">{a1}</text>
            <text x="78" y="156" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">{b1}</text>
            <text x="72" y="64" textAnchor="middle" className="fill-[#546078] font-mono text-[11px]">B</text>
            <text x="22" y="140" className="fill-[#546078] font-mono text-[11px]">A</text>
            <text x="130" y="140" className="fill-[#546078] font-mono text-[11px]">C</text>

            <text x="162" y="112" textAnchor="middle" className="fill-[#546078] font-mono text-[18px] font-bold">~</text>

            {/* Larger triangle */}
            <polygon points="195,138 350,138 265,30" fill="#05966914" stroke="#059669" strokeWidth="2.2" strokeLinejoin="round" />
            <text x="222" y="82" textAnchor="end" className="fill-[#141b2d] font-mono text-[13px] font-bold">{a2}</text>
            <text x="272" y="158" textAnchor="middle" className="fill-[#b45309] font-mono text-[14px] font-bold">x</text>
            <text x="265" y="22" textAnchor="middle" className="fill-[#546078] font-mono text-[11px]">E</text>
            <text x="184" y="142" className="fill-[#546078] font-mono text-[11px]">D</text>
            <text x="355" y="142" className="fill-[#546078] font-mono text-[11px]">F</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'exterior_angle': {
      const a = Number(spec.data.a ?? 48);
      const b = Number(spec.data.b ?? 62);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Exterior angle theorem">
          <svg viewBox="0 0 360 175" className="h-44 w-full max-w-md" role="img" aria-label={`Triangle with remote interior angles ${a} and ${b} degrees and exterior angle x`}>
            <polygon points="50,135 230,135 135,34" fill="#087ea412" stroke="#087ea4" strokeWidth="2.3" strokeLinejoin="round" />
            <line x1="230" y1="135" x2="325" y2="135" stroke="#141b2d" strokeWidth="2.3" />
            <path d="M 218 117 A 22 22 0 0 1 252 135" fill="none" stroke="#b45309" strokeWidth="2" />
            <text x="86" y="124" className="fill-[#141b2d] font-mono text-[12px] font-bold">{a}°</text>
            <text x="135" y="68" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">{b}°</text>
            <text x="256" y="122" className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'qb_area_model': {
      const outer = String(spec.data.outer ?? '');
      const term1 = String(spec.data.term1 ?? '');
      const term2 = String(spec.data.term2 ?? '');
      return (
        <MihurFigureFrame caption={spec.caption} badge="Area model">
          <svg viewBox="0 0 380 120" className="h-28 w-full max-w-md" role="img" aria-label={`Area model for ${outer} times (${term1} ${term2})`}>
            <text x="26" y="72" textAnchor="middle" className="fill-[#087ea4] font-mono text-[18px] font-semibold">
              {outer}
            </text>
            <text x="135" y="24" textAnchor="middle" className="fill-[#141b2d] font-mono text-[16px] font-semibold">
              {term1}
            </text>
            <text x="285" y="24" textAnchor="middle" className="fill-[#141b2d] font-mono text-[16px] font-semibold">
              {term2}
            </text>
            <rect x="60" y="34" width="150" height="64" rx="4" fill="#087ea40a" stroke="#087ea4" strokeWidth="1.8" />
            <rect x="210" y="34" width="150" height="64" rx="4" fill="#ffffff" stroke="#546078" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="135" y="71" textAnchor="middle" className="fill-[#546078] font-mono text-[13px]">
              {outer} × {term1}
            </text>
            <text x="285" y="71" textAnchor="middle" className="fill-[#546078] font-mono text-[13px]">
              {outer} × ({term2})
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'triangle': {
      const a = Number(spec.data.a ?? 60);
      const b = Number(spec.data.b ?? 60);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Triangle interior angles">
          <svg viewBox="0 0 320 155" className="h-36 w-full max-w-sm" role="img" aria-label={`Triangle with angles ${a} degrees, ${b} degrees, and unknown angle x`}>
            <polygon points="40,130 280,130 140,24" fill="#087ea412" stroke="#087ea4" strokeWidth="2.2" />
            <path d="M 68 130 A 28 28 0 0 0 62 113" fill="none" stroke="#546078" strokeWidth="1.5" />
            <path d="M 250 130 A 30 30 0 0 1 257 112" fill="none" stroke="#546078" strokeWidth="1.5" />
            <path d="M 124 37 A 22 22 0 0 0 156 36" fill="none" stroke="#b45309" strokeWidth="1.8" />
            <text x="76" y="121" className="fill-[#141b2d] font-mono text-[13px] font-semibold">{a}°</text>
            <text x="218" y="121" className="fill-[#141b2d] font-mono text-[13px] font-semibold">{b}°</text>
            <text x="140" y="57" textAnchor="middle" className="fill-[#b45309] font-mono text-[14px] font-bold">x°</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'bar_model': {
      const base = Number(spec.data.base ?? 100);
      const pct = Number(spec.data.pct ?? 20);
      const isIncrease = Boolean(spec.data.isIncrease);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Percent bar model">
          <div className="mx-auto w-full max-w-md space-y-2 py-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] tabular-nums">
              <span>Original (100%): {base}</span>
              <span>{isIncrease ? `+${pct}% change` : `−${pct}% discount`}</span>
            </div>
            <div className="flex h-9 w-full overflow-hidden rounded border border-[var(--color-border)] bg-white">
              <div
                className="flex items-center justify-center bg-[#087ea4]/15 font-mono text-xs font-medium text-[#066381]"
                style={{ width: isIncrease ? `${(100 / (100 + pct)) * 100}%` : `${100 - pct}%` }}
              >
                {isIncrease ? '100%' : `${100 - pct}%`}
              </div>
              <div
                className={`flex items-center justify-center font-mono text-xs font-medium ${
                  isIncrease ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
                style={{ width: isIncrease ? `${(pct / (100 + pct)) * 100}%` : `${pct}%` }}
              >
                {pct}%
              </div>
            </div>
          </div>
        </MihurFigureFrame>
      );
    }

    case 'fraction_bars': {
      const bars = (spec.data.bars as { num: number; den: number; label?: string; color?: string }[]) ?? [
        { num: Number(spec.data.num ?? 3), den: Number(spec.data.den ?? 4), color: '#087ea4' },
      ];
      const primaryDen = bars[0]?.den ?? 4;
      const canSendFraction = interactive && bars.length === 1 && markedParts.length > 0 && onSendValue;
      const togglePart = (idx: number) => {
        if (!interactive) return;
        _setMarkedParts((prev) =>
          prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
        );
      };
      return (
        <MihurFigureFrame caption={spec.caption} badge={interactive ? 'Interactive fraction bar' : 'Fraction bar model'}>
          <div className="w-full max-w-md space-y-3 py-2">
            {bars.map((bar, bIdx) => {
              const color = bar.color ?? (bIdx === 0 ? '#087ea4' : '#059669');
              return (
                <div key={bIdx} className="space-y-1">
                  {bar.label && (
                    <div className="flex items-center justify-between text-xs font-mono font-semibold text-[var(--color-text-muted)]">
                      <span>{bar.label}</span>
                      {interactive && bIdx === 0 && bars.length === 1 && (
                        <span className="font-sans text-[11px] font-normal text-[var(--color-brand)]">
                          Tap parts to count
                        </span>
                      )}
                    </div>
                  )}
                  <div
                    className="grid h-11 w-full overflow-hidden rounded border-2 border-[#141b2d] bg-white"
                    style={{ gridTemplateColumns: `repeat(${bar.den}, minmax(0, 1fr))` }}
                    role="group"
                    aria-label={`${bar.num} out of ${bar.den} equal parts shaded`}
                  >
                    {Array.from({ length: bar.den }, (_, i) => {
                      const isShaded = i < bar.num;
                      const isMarked = interactive && bIdx === 0 && bars.length === 1 && markedParts.includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={!interactive || bIdx !== 0 || bars.length !== 1}
                          onClick={() => togglePart(i)}
                          aria-label={`Part ${i + 1} of ${bar.den}${isShaded ? ', shaded' : ''}`}
                          className={`relative border-r border-[#141b2d]/40 last:border-r-0 transition-opacity ${
                            interactive && bIdx === 0 && bars.length === 1 ? 'cursor-pointer hover:brightness-95' : 'cursor-default'
                          }`}
                          style={{
                            backgroundColor: isShaded ? color : '#ffffff',
                            opacity: isShaded ? 0.85 : 1,
                          }}
                        >
                          {isMarked && (
                            <span
                              className="mx-auto block h-2.5 w-2.5 rounded-full bg-white ring-2 ring-[#141b2d]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {interactive && bars.length === 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="font-medium text-[var(--color-text-muted)] tabular-nums">
                  Counted: <strong className="font-mono text-[var(--color-text)]">{markedParts.length}/{primaryDen}</strong>
                </span>
                <div className="flex items-center gap-2">
                  {markedParts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => _setMarkedParts([])}
                      className="text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                    >
                      Clear count
                    </button>
                  )}
                  {canSendFraction && (
                    <button
                      type="button"
                      onClick={() => onSendValue(`${markedParts.length}/${primaryDen}`)}
                      className="rounded border border-[var(--color-brand)] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition-colors"
                    >
                      Use {markedParts.length}/{primaryDen}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </MihurFigureFrame>
      );
    }

    case 'qb_number_line': {
      const min = Number(spec.data.min ?? -10);
      const max = Number(spec.data.max ?? 10);
      const step = Math.max(1, Number(spec.data.step ?? 2));
      const point = Number(spec.data.point ?? 0);
      const label = String(spec.data.label ?? 'A');
      const ox = 36;
      const w = 328;
      const toX = (v: number) => ox + ((v - min) / (max - min)) * w;
      const ticks: number[] = [];
      for (let v = min; v <= max; v += step) ticks.push(v);
      return (
        <MihurFigureFrame caption={spec.caption} badge={interactive ? 'Interactive number line' : 'Number line'}>
          <div className="w-full max-w-lg space-y-2">
            <svg viewBox="0 0 400 100" className="h-24 w-full" role="img" aria-label={`Number line from ${min} to ${max} with point ${label}`}>
              <line x1="20" y1="54" x2="380" y2="54" stroke="#141b2d" strokeWidth="2.2" />
              <polyline points="26,48 18,54 26,60" fill="none" stroke="#141b2d" strokeWidth="2" />
              <polyline points="374,48 382,54 374,60" fill="none" stroke="#141b2d" strokeWidth="2" />
              {ticks.map((v) => {
                const isPicked = interactive && selectedTick === v;
                return (
                  <g
                    key={v}
                    className={interactive ? 'cursor-pointer' : undefined}
                    onClick={() => interactive && _setSelectedTick(v)}
                  >
                    {interactive && (
                      <rect x={toX(v) - 12} y="32" width="24" height="54" fill="transparent" />
                    )}
                    <line
                      x1={toX(v)}
                      y1={isPicked ? 40 : 45}
                      x2={toX(v)}
                      y2={isPicked ? 66 : 63}
                      stroke={isPicked ? '#087ea4' : '#141b2d'}
                      strokeWidth={isPicked ? 3 : v === 0 ? 2.4 : 1.4}
                    />
                    <text
                      x={toX(v)}
                      y="80"
                      textAnchor="middle"
                      className={`font-mono text-[11px] font-semibold ${isPicked ? 'fill-[#087ea4]' : 'fill-[#546078]'}`}
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              <circle cx={toX(point)} cy="54" r="6" fill="#b45309" stroke="#ffffff" strokeWidth="2" />
              <text x={toX(point)} y="34" textAnchor="middle" className="fill-[#b45309] font-mono text-[13px] font-bold">
                {label}
              </text>
            </svg>
            {interactive && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[var(--color-text-muted)] tabular-nums">
                  {selectedTick === null
                    ? 'Click any tick mark to inspect its value'
                    : `Selected tick: ${selectedTick} (${Math.abs(selectedTick - min) / step} jumps from ${min})`}
                </span>
                {selectedTick !== null && onSendValue && (
                  <button
                    type="button"
                    onClick={() => onSendValue(`${selectedTick}`)}
                    className="rounded border border-[var(--color-brand)] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition-colors"
                  >
                    Use {selectedTick}
                  </button>
                )}
              </div>
            )}
          </div>
        </MihurFigureFrame>
      );
    }

    case 'analog_clock': {
      const hour = Number(spec.data.hour ?? 3);
      const minute = Number(spec.data.minute ?? 0);
      const cx = 100;
      const cy = 100;
      const r = 78;
      const minAngle = (minute * 6 - 90) * (Math.PI / 180);
      const hrAngle = (((hour % 12) + minute / 60) * 30 - 90) * (Math.PI / 180);
      return (
        <MihurFigureFrame caption={spec.caption} badge={interactive ? 'Interactive analog clock' : 'Analog clock'}>
          <div className="flex flex-col items-center gap-2">
            <svg viewBox="0 0 200 200" className="h-44 w-44" role="img" aria-label="Analog clock face">
              <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#141b2d" strokeWidth="3" />
              {Array.from({ length: 60 }, (_, i) => {
                const ang = (i * 6 - 90) * (Math.PI / 180);
                const isHr = i % 5 === 0;
                const r1 = isHr ? r - 11 : r - 6;
                return (
                  <line
                    key={i}
                    x1={cx + r1 * Math.cos(ang)}
                    y1={cy + r1 * Math.sin(ang)}
                    x2={cx + (r - 2) * Math.cos(ang)}
                    y2={cy + (r - 2) * Math.sin(ang)}
                    stroke={isHr ? '#141b2d' : '#94a3b8'}
                    strokeWidth={isHr ? 2.2 : 1}
                  />
                );
              })}
              {Array.from({ length: 12 }, (_, i) => {
                const n = i === 0 ? 12 : i;
                const ang = (i * 30 - 90) * (Math.PI / 180);
                const isTapped = interactive && tappedClockNum === n;
                return (
                  <g
                    key={n}
                    className={interactive ? 'cursor-pointer' : undefined}
                    onClick={() => interactive && _setTappedClockNum(n)}
                  >
                    {isTapped && (
                      <circle
                        cx={cx + (r - 24) * Math.cos(ang)}
                        cy={cy + (r - 24) * Math.sin(ang)}
                        r="11"
                        fill="#087ea422"
                      />
                    )}
                    <text
                      x={cx + (r - 24) * Math.cos(ang)}
                      y={cy + (r - 24) * Math.sin(ang) + 4.5}
                      textAnchor="middle"
                      className={`font-mono text-[13px] font-bold ${isTapped ? 'fill-[#087ea4]' : 'fill-[#141b2d]'}`}
                    >
                      {n}
                    </text>
                  </g>
                );
              })}
              {/* Hour hand */}
              <line
                x1={cx}
                y1={cy}
                x2={cx + 42 * Math.cos(hrAngle)}
                y2={cy + 42 * Math.sin(hrAngle)}
                stroke="#141b2d"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Minute hand */}
              <line
                x1={cx}
                y1={cy}
                x2={cx + 60 * Math.cos(minAngle)}
                y2={cy + 60 * Math.sin(minAngle)}
                stroke="#087ea4"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx={cx} cy={cy} r="4.5" fill="#b45309" />
            </svg>
            {interactive && (
              <p className="text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
                {tappedClockNum === null
                  ? 'Tap any hour number to check its minute value (×5)'
                  : `Number ${tappedClockNum} = ${String(tappedClockNum === 12 ? 0 : tappedClockNum * 5).padStart(2, '0')} minutes`}
              </p>
            )}
          </div>
        </MihurFigureFrame>
      );
    }

    case 'bar_chart': {
      const bars = (spec.data.bars as { label: string; value: number }[]) ?? [];
      const maxVal = Math.max(10, Math.ceil(Math.max(...bars.map((b) => b.value), 1) / 5) * 5);
      const yStep = Math.max(1, Math.ceil(maxVal / 4));
      const ticks: number[] = [];
      for (let t = 0; t <= maxVal; t += yStep) ticks.push(t);
      const chartH = 128;
      const baseY = 152;
      const startX = 56;
      const barW = Math.min(48, Math.floor(250 / Math.max(bars.length, 1)) - 12);
      const gap = Math.floor((280 - bars.length * barW) / (bars.length + 1));
      return (
        <MihurFigureFrame caption={spec.caption} badge="Bar graph">
          <svg viewBox="0 0 360 190" className="h-48 w-full max-w-md" role="img" aria-label="Categorical vertical bar graph">
            {ticks.map((t) => {
              const y = baseY - (t / maxVal) * chartH;
              return (
                <g key={t}>
                  <line x1={startX} y1={y} x2="342" y2={y} stroke={t === 0 ? '#141b2d' : '#e2e8f0'} strokeWidth={t === 0 ? 1.8 : 1} />
                  <text x={startX - 8} y={y + 4} textAnchor="end" className="fill-[#546078] font-mono text-[10px]">
                    {t}
                  </text>
                </g>
              );
            })}
            <line x1={startX} y1={baseY - chartH} x2={startX} y2={baseY} stroke="#141b2d" strokeWidth="1.8" />
            {bars.map((b, i) => {
              const h = (b.value / maxVal) * chartH;
              const x = startX + gap + i * (barW + gap);
              return (
                <g key={b.label}>
                  <rect x={x} y={baseY - h} width={barW} height={h} rx="2" fill="#087ea4" fillOpacity="0.88" />
                  <text x={x + barW / 2} y={baseY - h - 6} textAnchor="middle" className="fill-[#141b2d] font-mono text-[11px] font-bold">
                    {b.value}
                  </text>
                  <text x={x + barW / 2} y={baseY + 18} textAnchor="middle" className="fill-[#546078] text-[11px] font-medium">
                    {b.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'qb_balance_scale': {
      const a = Number(spec.data.a ?? 2);
      const b = Number(spec.data.b ?? 3);
      const c = Number(spec.data.c ?? 11);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Algebraic balance scale">
          <svg viewBox="0 0 360 155" className="h-36 w-full max-w-md" role="img" aria-label={`Balanced scale with ${a}x + ${b} on left pan and ${c} on right pan`}>
            {/* Fulcrum */}
            <polygon points="180,82 158,136 202,136" fill="#eff2f7" stroke="#546078" strokeWidth="2" />
            <rect x="135" y="136" width="90" height="8" rx="3" fill="#546078" />
            {/* Beam */}
            <line x1="65" y1="82" x2="295" y2="82" stroke="#141b2d" strokeWidth="4" strokeLinecap="round" />
            {/* Left pan */}
            <line x1="90" y1="82" x2="90" y2="70" stroke="#141b2d" strokeWidth="2" />
            <rect x="34" y="64" width="112" height="8" rx="3" fill="#087ea4" />
            <rect x="44" y="28" width="44" height="34" rx="4" fill="#087ea418" stroke="#087ea4" strokeWidth="2" />
            <text x="66" y="50" textAnchor="middle" className="fill-[#066381] font-mono text-[14px] font-bold">
              {a}x
            </text>
            <rect x="94" y="34" width="42" height="28" rx="4" fill="#ffffff" stroke="#546078" strokeWidth="1.8" />
            <text x="115" y="53" textAnchor="middle" className="fill-[#141b2d] font-mono text-[13px] font-bold">
              +{b}
            </text>
            {/* Right pan */}
            <line x1="270" y1="82" x2="270" y2="70" stroke="#141b2d" strokeWidth="2" />
            <rect x="214" y="64" width="112" height="8" rx="3" fill="#059669" />
            <rect x="234" y="26" width="72" height="36" rx="4" fill="#05966918" stroke="#059669" strokeWidth="2" />
            <text x="270" y="50" textAnchor="middle" className="fill-[#047857] font-mono text-[15px] font-bold">
              {c}
            </text>
            <text x="180" y="106" textAnchor="middle" className="fill-[#141b2d] font-mono text-[16px] font-bold">
              =
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'composite_2d': {
      const shape = String(spec.data.shape ?? 'l_shape');
      const unit = String(spec.data.unit ?? 'cm');
      if (shape === 'l_shape') {
        const w = Number(spec.data.w ?? 11);
        const h = Number(spec.data.h ?? 7);
        const topW = Number(spec.data.topW ?? 5);
        const rightH = Number(spec.data.rightH ?? 4);
        const stepX = 75 + (topW / w) * 190;
        const stepY = 148 - (rightH / h) * 108;
        return (
          <MihurFigureFrame caption={spec.caption} badge="Composite L-shape">
            <svg viewBox="0 0 340 190" className="h-44 w-full max-w-md" role="img" aria-label={`L-shaped composite polygon with base ${w} ${unit} and left height ${h} ${unit}`}>
              <polygon
                points={`75,40 ${stepX},40 ${stepX},${stepY} 265,${stepY} 265,148 75,148`}
                fill="#087ea416"
                stroke="#087ea4"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <line x1={stepX} y1={stepY} x2={stepX} y2={148} stroke="#546078" strokeWidth="1.4" strokeDasharray="4 4" />
              <rect x="75" y="138" width="10" height="10" fill="none" stroke="#141b2d" strokeWidth="1.4" />
              <text x="170" y="168" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">{w} {unit}</text>
              <text x="64" y="98" textAnchor="end" className="fill-[#141b2d] font-mono text-[12px] font-bold">{h} {unit}</text>
              <text x={(75 + stepX) / 2} y="30" textAnchor="middle" className="fill-[#066381] font-mono text-[12px] font-bold">{topW} {unit}</text>
              <text x="276" y={(stepY + 148) / 2 + 4} textAnchor="start" className="fill-[#066381] font-mono text-[12px] font-bold">{rightH} {unit}</text>
            </svg>
          </MihurFigureFrame>
        );
      }
      if (shape === 'inscribed_circle') {
        const side = Number(spec.data.side ?? 14);
        return (
          <MihurFigureFrame caption={spec.caption} badge="Shaded region">
            <svg viewBox="0 0 300 185" className="h-44 w-full max-w-sm" role="img" aria-label={`Circle inscribed inside a ${side} ${unit} square`}>
              <rect x="85" y="22" width="130" height="130" fill="#087ea430" stroke="#087ea4" strokeWidth="2.2" />
              <circle cx="150" cy="87" r="65" fill="#ffffff" stroke="#141b2d" strokeWidth="2" />
              <line x1="150" y1="87" x2="215" y2="87" stroke="#546078" strokeWidth="1.4" strokeDasharray="4 4" />
              <rect x="205" y="142" width="10" height="10" fill="none" stroke="#141b2d" strokeWidth="1.3" />
              <text x="150" y="172" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">side = {side} {unit}</text>
            </svg>
          </MihurFigureFrame>
        );
      }
      if (shape === 'annulus') {
        const outerR = Number(spec.data.outerR ?? 10);
        const innerR = Number(spec.data.innerR ?? 5);
        return (
          <MihurFigureFrame caption={spec.caption} badge="Concentric ring (annulus)">
            <svg viewBox="0 0 300 185" className="h-44 w-full max-w-sm" role="img" aria-label={`Shaded ring with outer radius ${outerR} ${unit} and inner radius ${innerR} ${unit}`}>
              <circle cx="150" cy="88" r="68" fill="#087ea434" stroke="#087ea4" strokeWidth="2.2" />
              <circle cx="150" cy="88" r="34" fill="#ffffff" stroke="#141b2d" strokeWidth="2" />
              <circle cx="150" cy="88" r="2.8" fill="#141b2d" />
              <line x1="150" y1="88" x2="184" y2="88" stroke="#141b2d" strokeWidth="1.8" />
              <text x="167" y="81" textAnchor="middle" className="fill-[#141b2d] font-mono text-[11px] font-bold">r={innerR}</text>
              <line x1="150" y1="88" x2="150" y2="20" stroke="#066381" strokeWidth="1.8" strokeDasharray="4 3" />
              <text x="142" y="42" textAnchor="end" className="fill-[#066381] font-mono text-[11px] font-bold">R={outerR}</text>
              <text x="150" y="176" textAnchor="middle" className="fill-[#546078] text-[11px] font-medium">Units: {unit}</text>
            </svg>
          </MihurFigureFrame>
        );
      }
      // Semicircle
      const d = Number(spec.data.d ?? 10);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Semicircle">
          <svg viewBox="0 0 300 160" className="h-36 w-full max-w-sm" role="img" aria-label={`Semicircle with diameter ${d} ${unit}`}>
            <path d="M 75 112 A 75 75 0 0 1 225 112 Z" fill="#087ea41c" stroke="#087ea4" strokeWidth="2.4" />
            <circle cx="150" cy="112" r="2.8" fill="#141b2d" />
            <text x="150" y="135" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">d = {d} {unit}</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'cylinder_cone_3d': {
      const solid = String(spec.data.solid ?? 'cylinder');
      const r = Number(spec.data.r ?? 5);
      const h = Number(spec.data.h ?? 8);
      const hCyl = Number(spec.data.hCyl ?? 4);
      const unit = String(spec.data.unit ?? 'cm');
      const slant = spec.data.slant !== undefined ? Number(spec.data.slant) : undefined;
      if (solid === 'cone') {
        return (
          <MihurFigureFrame caption={spec.caption} badge="Right circular cone">
            <svg viewBox="0 0 320 190" className="h-44 w-full max-w-sm" role="img" aria-label={`Cone with radius ${r} ${unit} and height ${h} ${unit}`}>
              <ellipse cx="160" cy="144" rx="68" ry="18" fill="#087ea412" stroke="#087ea4" strokeWidth="2" />
              <line x1="92" y1="144" x2="160" y2="28" stroke="#087ea4" strokeWidth="2.2" />
              <line x1="228" y1="144" x2="160" y2="28" stroke="#087ea4" strokeWidth="2.2" />
              <line x1="160" y1="28" x2="160" y2="144" stroke="#141b2d" strokeWidth="1.6" strokeDasharray="4 4" />
              <line x1="160" y1="144" x2="228" y2="144" stroke="#059669" strokeWidth="2" />
              <rect x="160" y="135" width="9" height="9" fill="none" stroke="#141b2d" strokeWidth="1.2" />
              <text x="150" y="96" textAnchor="end" className="fill-[#141b2d] font-mono text-[12px] font-bold">h={h} {unit}</text>
              <text x="194" y="160" textAnchor="middle" className="fill-[#047857] font-mono text-[12px] font-bold">r={r} {unit}</text>
              {slant !== undefined && (
                <text x="206" y="82" textAnchor="start" className="fill-[#066381] font-mono text-[12px] font-bold">s={slant} {unit}</text>
              )}
            </svg>
          </MihurFigureFrame>
        );
      }
      if (solid === 'composite_cone_cyl') {
        return (
          <MihurFigureFrame caption={spec.caption} badge="Composite 3D figure">
            <svg viewBox="0 0 320 210" className="h-48 w-full max-w-sm" role="img" aria-label={`Cone of height ${h} ${unit} on top of cylinder of height ${hCyl} ${unit} with shared radius ${r} ${unit}`}>
              {/* Cylinder body */}
              <path d="M 96 104 L 96 168 A 64 15 0 0 0 224 168 L 224 104" fill="#087ea416" stroke="#087ea4" strokeWidth="2.2" />
              <ellipse cx="160" cy="104" rx="64" ry="15" fill="none" stroke="#546078" strokeWidth="1.5" strokeDasharray="4 4" />
              {/* Cone top */}
              <line x1="96" y1="104" x2="160" y2="26" stroke="#087ea4" strokeWidth="2.2" />
              <line x1="224" y1="104" x2="160" y2="26" stroke="#087ea4" strokeWidth="2.2" />
              {/* Heights and radius */}
              <line x1="160" y1="26" x2="160" y2="104" stroke="#141b2d" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="160" y1="104" x2="224" y2="104" stroke="#059669" strokeWidth="2" />
              <text x="152" y="72" textAnchor="end" className="fill-[#141b2d] font-mono text-[11px] font-bold">h_cone={h}</text>
              <text x="192" y="121" textAnchor="middle" className="fill-[#047857] font-mono text-[11px] font-bold">r={r} {unit}</text>
              <text x="234" y="140" textAnchor="start" className="fill-[#066381] font-mono text-[11px] font-bold">h_cyl={hCyl}</text>
              <text x="160" y="198" textAnchor="middle" className="fill-[#546078] text-[10px]">All lengths in {unit}</text>
            </svg>
          </MihurFigureFrame>
        );
      }
      // Cylinder
      return (
        <MihurFigureFrame caption={spec.caption} badge="Right cylinder">
          <svg viewBox="0 0 320 190" className="h-44 w-full max-w-sm" role="img" aria-label={`Cylinder with radius ${r} ${unit} and height ${h} ${unit}`}>
            <path d="M 92 48 L 92 144 A 68 18 0 0 0 228 144 L 228 48" fill="#087ea416" stroke="#087ea4" strokeWidth="2.2" />
            <ellipse cx="160" cy="48" rx="68" ry="18" fill="#087ea424" stroke="#087ea4" strokeWidth="2.2" />
            <line x1="160" y1="48" x2="228" y2="48" stroke="#059669" strokeWidth="2" />
            <circle cx="160" cy="48" r="2.5" fill="#141b2d" />
            <text x="194" y="42" textAnchor="middle" className="fill-[#047857] font-mono text-[12px] font-bold">r={r} {unit}</text>
            <text x="238" y="100" textAnchor="start" className="fill-[#141b2d] font-mono text-[12px] font-bold">h={h} {unit}</text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'box_plot': {
      type PlotSeries = { label: string; min: number; q1: number; median: number; q3: number; max: number; color?: string };
      const series = (spec.data.series as PlotSeries[]) ?? [];
      const axisMin = Number(spec.data.axisMin ?? 0);
      const axisMax = Number(spec.data.axisMax ?? 100);
      const tickStep = Number(spec.data.tickStep ?? 10);
      const xLeft = 58;
      const xRight = 358;
      const span = Math.max(1, axisMax - axisMin);
      const toX = (v: number) => xLeft + ((v - axisMin) / span) * (xRight - xLeft);
      const ticks: number[] = [];
      for (let t = axisMin; t <= axisMax + 0.001; t += tickStep) ticks.push(Math.round(t * 100) / 100);
      const svgH = series.length > 1 ? 168 : 122;
      const axisY = svgH - 28;
      return (
        <MihurFigureFrame caption={spec.caption} badge={series.length > 1 ? 'Comparative box plots' : 'Box-and-whisker plot'}>
          <svg viewBox={`0 0 390 ${svgH}`} className="w-full max-w-lg" role="img" aria-label="Box-and-whisker plot">
            {/* Axis */}
            <line x1={xLeft} y1={axisY} x2={xRight} y2={axisY} stroke="#141b2d" strokeWidth="1.6" />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={toX(t)} y1={axisY - 4} x2={toX(t)} y2={axisY + 4} stroke="#141b2d" strokeWidth="1.2" />
                <text x={toX(t)} y={axisY + 17} textAnchor="middle" className="fill-[#546078] font-mono text-[10px]">
                  {t}
                </text>
              </g>
            ))}
            {series.map((s, idx) => {
              const y = series.length > 1 ? 38 + idx * 54 : 52;
              const stroke = s.color ?? (idx === 0 ? '#087ea4' : '#059669');
              const fill = idx === 0 ? '#087ea422' : '#05966922';
              return (
                <g key={s.label}>
                  {series.length > 1 && (
                    <text x="10" y={y + 4} textAnchor="start" className="fill-[#141b2d] text-[11px] font-bold">
                      {s.label}
                    </text>
                  )}
                  <line x1={toX(s.min)} y1={y} x2={toX(s.q1)} y2={y} stroke={stroke} strokeWidth="2" />
                  <line x1={toX(s.q3)} y1={y} x2={toX(s.max)} y2={y} stroke={stroke} strokeWidth="2" />
                  <line x1={toX(s.min)} y1={y - 8} x2={toX(s.min)} y2={y + 8} stroke={stroke} strokeWidth="2.2" />
                  <line x1={toX(s.max)} y1={y - 8} x2={toX(s.max)} y2={y + 8} stroke={stroke} strokeWidth="2.2" />
                  <rect x={toX(s.q1)} y={y - 14} width={Math.max(2, toX(s.q3) - toX(s.q1))} height="28" fill={fill} stroke={stroke} strokeWidth="2" />
                  <line x1={toX(s.median)} y1={y - 14} x2={toX(s.median)} y2={y + 14} stroke="#141b2d" strokeWidth="2.4" />
                  <text x={toX(s.min)} y={y - 16} textAnchor="middle" className="fill-[#546078] font-mono text-[9px] font-semibold">{s.min}</text>
                  <text x={toX(s.q1)} y={y - 18} textAnchor="middle" className="fill-[#066381] font-mono text-[9px] font-bold">{s.q1}</text>
                  <text x={toX(s.median)} y={y + 26} textAnchor="middle" className="fill-[#141b2d] font-mono text-[9px] font-bold">{s.median}</text>
                  <text x={toX(s.q3)} y={y - 18} textAnchor="middle" className="fill-[#066381] font-mono text-[9px] font-bold">{s.q3}</text>
                  <text x={toX(s.max)} y={y - 16} textAnchor="middle" className="fill-[#546078] font-mono text-[9px] font-semibold">{s.max}</text>
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'pseudocode': {
      const lines = (spec.data.lines as string[]) ?? [];
      return (
        <MihurFigureFrame caption={spec.caption} badge="MTH1W pseudocode">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-slate-900 p-4 text-left font-mono text-[13px] leading-relaxed text-slate-100 shadow-inner">
            {lines.map((line, i) => (
              <div key={i} className="whitespace-pre-wrap">
                <span className="mr-3 inline-block w-4 select-none text-right text-[11px] text-slate-500">
                  {i + 1}
                </span>
                {line}
              </div>
            ))}
          </div>
        </MihurFigureFrame>
      );
    }

    default:
      return <MihurExtendedVisuals spec={spec} />;
  }
}

function renderShapeIcon(shape: string, cx: number, cy: number, r: number, color: string) {
  if (shape === 'star') {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const ang = (i * 36 - 90) * (Math.PI / 180);
      const rad = i % 2 === 0 ? r : r * 0.44;
      pts.push(`${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`);
    }
    return <polygon points={pts.join(' ')} fill={color} stroke="#141b2d" strokeWidth="1" />;
  }
  if (shape === 'square') {
    return (
      <rect
        x={cx - r * 0.85}
        y={cy - r * 0.85}
        width={r * 1.7}
        height={r * 1.7}
        rx="2.5"
        fill={color}
        stroke="#141b2d"
        strokeWidth="1"
      />
    );
  }
  if (shape === 'triangle') {
    return (
      <polygon
        points={`${cx},${cy - r} ${cx - r * 0.95},${cy + r * 0.8} ${cx + r * 0.95},${cy + r * 0.8}`}
        fill={color}
        stroke="#141b2d"
        strokeWidth="1"
      />
    );
  }
  return <circle cx={cx} cy={cy} r={r * 0.88} fill={color} stroke="#141b2d" strokeWidth="1" />;
}

  function MihurExtendedVisuals({ spec }: { spec: MihurSpec }) {
  switch (spec.type) {
    case 'object_array': {
      const count = Math.max(1, Math.min(20, Number(spec.data.count ?? 8)));
      const shape = String(spec.data.shape ?? 'star');
      const color = String(spec.data.color ?? '#087ea4');
      const layout = String(spec.data.layout ?? 'scattered'); // 'scattered' | 'rows' | 'clusters'
      const positions = Array.from({ length: count }, (_, i) => {
        if (layout === 'rows') {
          const cols = count <= 10 ? 5 : 6;
          const col = i % cols;
          const row = Math.floor(i / cols);
          return { x: 46 + col * 48, y: 38 + row * 44 };
        }
        if (layout === 'clusters') {
          const cluster = Math.floor(i / 5);
          const idx = i % 5;
          const baseX = (cluster % 2) * 165 + 48;
          const baseY = Math.floor(cluster / 2) * 80 + 36;
          const offsets = [
            [0, 0],
            [36, -6],
            [72, 4],
            [18, 30],
            [56, 32],
          ];
          return { x: baseX + offsets[idx][0], y: baseY + offsets[idx][1] };
        }
        // Deterministic scattered grid with organic jitter
        const cols = 5;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const jx = ((i * 37 + count * 13) % 19) - 9;
        const jy = ((i * 29 + count * 7) % 15) - 7;
        return { x: 46 + col * 62 + jx, y: 34 + row * 40 + jy };
      });
      const maxY = Math.max(130, ...positions.map((p) => p.y + 28));
      return (
        <MihurFigureFrame caption={spec.caption} badge="Countable objects">
          <svg
            viewBox={`0 0 360 ${maxY}`}
            className="w-full max-w-md"
            role="img"
            aria-label={`Collection of ${count} ${shape} objects`}
          >
            <rect
              x="12"
              y="8"
              width="336"
              height={maxY - 16}
              rx="10"
              fill="#f8fafc"
              stroke="#e2e8f0"
              strokeWidth="1.5"
            />
            {positions.map((p, idx) => (
              <g key={idx}>{renderShapeIcon(shape, p.x, p.y, 12, color)}</g>
            ))}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'compare_groups': {
      const leftCount = Math.max(0, Math.min(20, Number(spec.data.leftCount ?? 6)));
      const rightCount = Math.max(0, Math.min(20, Number(spec.data.rightCount ?? 9)));
      const leftLabel = String(spec.data.leftLabel ?? 'Group A');
      const rightLabel = String(spec.data.rightLabel ?? 'Group B');
      const shape = String(spec.data.shape ?? 'circle');
      const renderBox = (count: number, x0: number, label: string, color: string) => {
        const cols = count > 12 ? 5 : 4;
        return (
          <g>
            <text x={x0 + 78} y="20" textAnchor="middle" className="fill-[#141b2d] text-[12px] font-bold">
              {label}
            </text>
            <rect x={x0} y="28" width="156" height="126" rx="10" fill="#f8fafc" stroke={color} strokeWidth="2" />
            {Array.from({ length: count }, (_, i) => {
              const col = i % cols;
              const row = Math.floor(i / cols);
              const spacingX = cols === 5 ? 28 : 34;
              const startX = x0 + (156 - (cols - 1) * spacingX) / 2;
              return (
                <g key={i}>
                  {renderShapeIcon(shape, startX + col * spacingX, 50 + row * 28, 9.5, color)}
                </g>
              );
            })}
          </g>
        );
      };
      return (
        <MihurFigureFrame caption={spec.caption} badge="Compare quantities">
          <svg
            viewBox="0 0 380 168"
            className="w-full max-w-md"
            role="img"
            aria-label={`${leftLabel} has ${leftCount} items and ${rightLabel} has ${rightCount} items`}
          >
            {renderBox(leftCount, 14, leftLabel, '#087ea4')}
            <text x="190" y="96" textAnchor="middle" className="fill-[#64748b] font-mono text-[16px] font-bold">
              vs
            </text>
            {renderBox(rightCount, 210, rightLabel, '#059669')}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'part_whole_bonds': {
      const whole = spec.data.whole !== undefined ? String(spec.data.whole) : '?';
      const partA = spec.data.partA !== undefined ? String(spec.data.partA) : '?';
      const partB = spec.data.partB !== undefined ? String(spec.data.partB) : '?';
      const wholeUnknown = whole === '?';
      const aUnknown = partA === '?';
      const bUnknown = partB === '?';
      return (
        <MihurFigureFrame caption={spec.caption} badge="Part-whole number bond">
          <svg
            viewBox="0 0 320 180"
            className="h-44 w-full max-w-sm"
            role="img"
            aria-label={`Number bond with whole ${whole} and parts ${partA} and ${partB}`}
          >
            <line x1="160" y1="48" x2="96" y2="128" stroke="#64748b" strokeWidth="3" />
            <line x1="160" y1="48" x2="224" y2="128" stroke="#64748b" strokeWidth="3" />
            <circle
              cx="160"
              cy="46"
              r="30"
              fill={wholeUnknown ? '#fef3c7' : '#e0f2fe'}
              stroke={wholeUnknown ? '#d97706' : '#087ea4'}
              strokeWidth="2.8"
            />
            <text x="160" y="53" textAnchor="middle" className="fill-[#141b2d] font-mono text-[20px] font-bold">
              {whole}
            </text>
            <text x="160" y="12" textAnchor="middle" className="fill-[#64748b] text-[10px] font-semibold">
              Whole
            </text>

            <circle
              cx="96"
              cy="132"
              r="26"
              fill={aUnknown ? '#fef3c7' : '#ecfdf5'}
              stroke={aUnknown ? '#d97706' : '#059669'}
              strokeWidth="2.5"
            />
            <text x="96" y="139" textAnchor="middle" className="fill-[#141b2d] font-mono text-[18px] font-bold">
              {partA}
            </text>

            <circle
              cx="224"
              cy="132"
              r="26"
              fill={bUnknown ? '#fef3c7' : '#ecfdf5'}
              stroke={bUnknown ? '#d97706' : '#059669'}
              strokeWidth="2.5"
            />
            <text x="224" y="139" textAnchor="middle" className="fill-[#141b2d] font-mono text-[18px] font-bold">
              {partB}
            </text>
            <text x="96" y="172" textAnchor="middle" className="fill-[#64748b] text-[10px] font-semibold">
              Part
            </text>
            <text x="224" y="172" textAnchor="middle" className="fill-[#64748b] text-[10px] font-semibold">
              Part
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'shape_set': {
      const shape = String(spec.data.shape ?? 'hexagon');
      const color = String(spec.data.color ?? '#087ea4');
      const showTicks = Boolean(spec.data.showTicks ?? false);
      const showRightAngles = Boolean(spec.data.showRightAngles ?? false);
      const renderPrimaryShape = () => {
        switch (shape) {
          case 'circle':
            return <circle cx="160" cy="92" r="56" fill={`${color}22`} stroke={color} strokeWidth="3" />;
          case 'square':
            return (
              <g>
                <rect x="108" y="40" width="104" height="104" fill={`${color}22`} stroke={color} strokeWidth="3" />
                {showRightAngles && (
                  <>
                    <rect x="108" y="132" width="12" height="12" fill="none" stroke="#141b2d" strokeWidth="1.5" />
                    <rect x="200" y="132" width="12" height="12" fill="none" stroke="#141b2d" strokeWidth="1.5" />
                  </>
                )}
                {showTicks && (
                  <>
                    <line x1="160" y1="34" x2="160" y2="46" stroke="#141b2d" strokeWidth="2" />
                    <line x1="160" y1="138" x2="160" y2="150" stroke="#141b2d" strokeWidth="2" />
                    <line x1="102" y1="92" x2="114" y2="92" stroke="#141b2d" strokeWidth="2" />
                    <line x1="206" y1="92" x2="218" y2="92" stroke="#141b2d" strokeWidth="2" />
                  </>
                )}
              </g>
            );
          case 'rectangle':
            return (
              <g>
                <rect x="76" y="50" width="168" height="84" fill={`${color}22`} stroke={color} strokeWidth="3" />
                {showRightAngles && (
                  <>
                    <rect x="76" y="122" width="12" height="12" fill="none" stroke="#141b2d" strokeWidth="1.5" />
                    <rect x="232" y="122" width="12" height="12" fill="none" stroke="#141b2d" strokeWidth="1.5" />
                  </>
                )}
              </g>
            );
          case 'triangle':
            return (
              <polygon
                points="160,32 88,144 232,144"
                fill={`${color}22`}
                stroke={color}
                strokeWidth="3"
                strokeLinejoin="round"
              />
            );
          case 'trapezoid':
            return (
              <polygon
                points="114,46 206,46 244,138 76,138"
                fill={`${color}22`}
                stroke={color}
                strokeWidth="3"
                strokeLinejoin="round"
              />
            );
          case 'parallelogram':
            return (
              <polygon
                points="112,48 242,48 208,136 78,136"
                fill={`${color}22`}
                stroke={color}
                strokeWidth="3"
                strokeLinejoin="round"
              />
            );
          case 'rhombus':
            return (
              <g>
                <polygon
                  points="160,30 232,92 160,154 88,92"
                  fill={`${color}22`}
                  stroke={color}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {showTicks && (
                  <>
                    <line x1="120" y1="57" x2="128" y2="65" stroke="#141b2d" strokeWidth="2" />
                    <line x1="200" y1="57" x2="192" y2="65" stroke="#141b2d" strokeWidth="2" />
                    <line x1="120" y1="127" x2="128" y2="119" stroke="#141b2d" strokeWidth="2" />
                    <line x1="200" y1="127" x2="192" y2="119" stroke="#141b2d" strokeWidth="2" />
                  </>
                )}
              </g>
            );
          case 'pentagon': {
            const pts = Array.from({ length: 5 }, (_, i) => {
              const ang = ((i * 72 - 90) * Math.PI) / 180;
              return `${(160 + 60 * Math.cos(ang)).toFixed(1)},${(96 + 60 * Math.sin(ang)).toFixed(1)}`;
            }).join(' ');
            return <polygon points={pts} fill={`${color}22`} stroke={color} strokeWidth="3" strokeLinejoin="round" />;
          }
          default: {
            // hexagon
            const pts = Array.from({ length: 6 }, (_, i) => {
              const ang = ((i * 60) * Math.PI) / 180;
              return `${(160 + 60 * Math.cos(ang)).toFixed(1)},${(92 + 60 * Math.sin(ang)).toFixed(1)}`;
            }).join(' ');
            return <polygon points={pts} fill={`${color}22`} stroke={color} strokeWidth="3" strokeLinejoin="round" />;
          }
        }
      };
      return (
        <MihurFigureFrame caption={spec.caption} badge="2D geometric figure">
          <svg viewBox="0 0 320 184" className="h-44 w-full max-w-sm" role="img" aria-label={`2D shape figure`}>
            {renderPrimaryShape()}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'base_ten_blocks': {
      const hundreds = Math.max(0, Math.min(4, Number(spec.data.hundreds ?? 0)));
      const tens = Math.max(0, Math.min(9, Number(spec.data.tens ?? 0)));
      const ones = Math.max(0, Math.min(9, Number(spec.data.ones ?? 0)));
      const unitLabel = String(spec.data.unitLabel ?? 'Base-ten blocks');
      let cursorX = 18;
      const elements: ReactNode[] = [];
      for (let h = 0; h < hundreds; h++) {
        const x = cursorX;
        elements.push(
          <g key={`h-${h}`}>
            <rect x={x} y="24" width="60" height="60" fill="#bae6fd" stroke="#087ea4" strokeWidth="1.6" />
            {Array.from({ length: 9 }, (_, g) => (
              <g key={g}>
                <line x1={x + (g + 1) * 6} y1="24" x2={x + (g + 1) * 6} y2="84" stroke="#087ea4" strokeOpacity="0.35" strokeWidth="0.8" />
                <line x1={x} y1={24 + (g + 1) * 6} x2={x + 60} y2={24 + (g + 1) * 6} stroke="#087ea4" strokeOpacity="0.35" strokeWidth="0.8" />
              </g>
            ))}
          </g>
        );
        cursorX += 68;
      }
      if (hundreds > 0 && (tens > 0 || ones > 0)) cursorX += 10;
      for (let t = 0; t < tens; t++) {
        const x = cursorX;
        elements.push(
          <g key={`t-${t}`}>
            <rect x={x} y="24" width="12" height="90" fill="#a7f3d0" stroke="#059669" strokeWidth="1.4" />
            {Array.from({ length: 9 }, (_, seg) => (
              <line key={seg} x1={x} y1={24 + (seg + 1) * 9} x2={x + 12} y2={24 + (seg + 1) * 9} stroke="#059669" strokeWidth="0.8" />
            ))}
          </g>
        );
        cursorX += 17;
      }
      if (tens > 0 && ones > 0) cursorX += 12;
      for (let o = 0; o < ones; o++) {
        const col = Math.floor(o / 5);
        const row = o % 5;
        const x = cursorX + col * 18;
        const y = 26 + row * 18;
        elements.push(
          <rect key={`o-${o}`} x={x} y={y} width="13" height="13" rx="2" fill="#fde68a" stroke="#d97706" strokeWidth="1.4" />
        );
      }
      const totalW = Math.max(300, cursorX + (ones > 5 ? 48 : ones > 0 ? 30 : 20));
      return (
        <MihurFigureFrame caption={spec.caption} badge={unitLabel}>
          <svg
            viewBox={`0 0 ${totalW} 136`}
            className="h-36 w-full max-w-lg"
            role="img"
            aria-label={`Base-ten blocks: ${hundreds} flats, ${tens} rods, ${ones} units`}
          >
            {elements}
            <text x={totalW / 2} y="128" textAnchor="middle" className="fill-[#64748b] text-[10px] font-medium">
              {hundreds > 0 ? `${hundreds} flat${hundreds === 1 ? '' : 's'} · ` : ''}
              {tens} rod{tens === 1 ? '' : 's'} · {ones} unit{ones === 1 ? '' : 's'}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'pictograph': {
      const title = String(spec.data.title ?? 'Pictograph');
      const keyVal = Number(spec.data.keyVal ?? 1);
      const symbolName = String(spec.data.symbolName ?? 'star');
      const isTally = Boolean(spec.data.isTally ?? false);
      const rows = (spec.data.rows as { label: string; count: number; color?: string }[]) ?? [];
      const svgH = 54 + rows.length * 36 + 24;
      return (
        <MihurFigureFrame caption={spec.caption} badge={isTally ? 'Tally chart' : 'Pictograph'}>
          <svg viewBox={`0 0 380 ${svgH}`} className="w-full max-w-md" role="img" aria-label={title}>
            <text x="190" y="22" textAnchor="middle" className="fill-[#141b2d] text-[13px] font-bold">
              {title}
            </text>
            <rect x="14" y="34" width="352" height={rows.length * 36 + 8} rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            {rows.map((r, idx) => {
              const y = 56 + idx * 36;
              return (
                <g key={r.label}>
                  {idx > 0 && <line x1="14" y1={y - 18} x2="366" y2={y - 18} stroke="#e2e8f0" strokeWidth="1" />}
                  <text x="26" y={y + 4} className="fill-[#141b2d] text-[12px] font-semibold">
                    {r.label}
                  </text>
                  <line x1="112" y1={y - 18} x2="112" y2={y + 18} stroke="#cbd5e1" strokeWidth="1" />
                  {isTally
                    ? Array.from({ length: r.count }, (_, t) => {
                        const group = Math.floor(t / 5);
                        const pos = t % 5;
                        const gx = 128 + group * 34;
                        if (pos === 4) {
                          return (
                            <line
                              key={t}
                              x1={gx - 3}
                              y1={y + 9}
                              x2={gx + 21}
                              y2={y - 9}
                              stroke="#087ea4"
                              strokeWidth="2.2"
                            />
                          );
                        }
                        return (
                          <line
                            key={t}
                            x1={gx + pos * 6}
                            y1={y - 9}
                            x2={gx + pos * 6}
                            y2={y + 9}
                            stroke="#141b2d"
                            strokeWidth="2"
                          />
                        );
                      })
                    : Array.from({ length: Math.min(10, r.count) }, (_, s) => (
                        <g key={s}>
                          {renderShapeIcon(symbolName, 132 + s * 24, y, 8.5, r.color ?? '#087ea4')}
                        </g>
                      ))}
                </g>
              );
            })}
            <text x="190" y={svgH - 6} textAnchor="middle" className="fill-[#475569] text-[11px] font-semibold">
              {isTally
                ? 'Each bundle of 5 tallies = 5'
                : `Key: Each symbol = ${keyVal} ${keyVal === 1 ? 'item' : 'items'}`}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'coin_set': {
      const coins = (spec.data.coins as { type: 'quarter' | 'dime' | 'nickel' | 'penny'; count: number }[]) ?? [];
      const meta: Record<string, { label: string; r: number; fill: string; stroke: string; text: string }> = {
        quarter: { label: '25¢', r: 24, fill: '#e2e8f0', stroke: '#475569', text: '#0f172a' },
        dime: { label: '10¢', r: 16, fill: '#f1f5f9', stroke: '#64748b', text: '#0f172a' },
        nickel: { label: '5¢', r: 20, fill: '#e2e8f0', stroke: '#64748b', text: '#0f172a' },
        penny: { label: '1¢', r: 17, fill: '#fed7aa', stroke: '#c2410c', text: '#7c2d12' },
      };
      const flat: string[] = [];
      for (const c of coins) {
        for (let i = 0; i < c.count; i++) flat.push(c.type);
      }
      const cols = Math.min(6, Math.max(1, flat.length));
      const rows = Math.ceil(flat.length / cols);
      const svgH = Math.max(96, rows * 62 + 24);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Coins">
          <svg
            viewBox={`0 0 380 ${svgH}`}
            className="w-full max-w-md"
            role="img"
            aria-label={`Set of ${flat.length} coins`}
          >
            {flat.map((t, i) => {
              const m = meta[t] ?? meta.penny;
              const col = i % cols;
              const row = Math.floor(i / cols);
              const spacing = 340 / Math.max(1, cols);
              const cx = 20 + spacing * col + spacing / 2;
              const cy = 40 + row * 60;
              return (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={m.r} fill={m.fill} stroke={m.stroke} strokeWidth="2.4" />
                  <circle cx={cx} cy={cy} r={m.r - 3.5} fill="none" stroke={m.stroke} strokeOpacity="0.4" strokeWidth="1" />
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    fill={m.text}
                    className="font-mono text-[11px] font-bold"
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'angle_single': {
      const degrees = Math.max(15, Math.min(180, Number(spec.data.degrees ?? 60)));
      const showLabel = Boolean(spec.data.showLabel ?? true);
      const vx = 140;
      const vy = 135;
      const len = 105;
      const rad = (degrees * Math.PI) / 180;
      const x2 = vx + len * Math.cos(rad);
      const y2 = vy - len * Math.sin(rad);
      const arcR = 34;
      const ax2 = vx + arcR * Math.cos(rad);
      const ay2 = vy - arcR * Math.sin(rad);
      const isRight = degrees === 90;
      const labelRad = rad / 2;
      const lx = vx + 54 * Math.cos(labelRad);
      const ly = vy - 54 * Math.sin(labelRad);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Angle diagram">
          <svg viewBox="0 0 320 175" className="h-44 w-full max-w-sm" role="img" aria-label={`Angle measuring ${degrees} degrees`}>
            <line x1={vx} y1={vy} x2={vx + len} y2={vy} stroke="#141b2d" strokeWidth="2.8" strokeLinecap="round" />
            <line x1={vx} y1={vy} x2={x2} y2={y2} stroke="#087ea4" strokeWidth="2.8" strokeLinecap="round" />
            {isRight ? (
              <path
                d={`M ${vx + 18} ${vy} L ${vx + 18} ${vy - 18} L ${vx} ${vy - 18}`}
                fill="none"
                stroke="#d97706"
                strokeWidth="2.2"
              />
            ) : (
              <path
                d={`M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 ${degrees > 180 ? 1 : 0} 0 ${ax2.toFixed(1)} ${ay2.toFixed(1)}`}
                fill="none"
                stroke="#d97706"
                strokeWidth="2.4"
              />
            )}
            <circle cx={vx} cy={vy} r="4" fill="#141b2d" />
            {showLabel && (
              <text x={lx} y={ly} textAnchor="middle" className="fill-[#087ea4] font-mono text-[13px] font-bold">
                {degrees}°
              </text>
            )}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'qb_line_plot': {
      const title = String(spec.data.title ?? 'Line Plot');
      const unit = String(spec.data.unit ?? 'inches');
      const ticks = (spec.data.ticks as { label: string; count: number }[]) ?? [];
      const xLeft = 40;
      const xRight = 350;
      const axisY = 140;
      const maxCount = Math.max(1, ...ticks.map((t) => t.count));
      return (
        <MihurFigureFrame caption={spec.caption} badge="Fractional line plot">
          <svg viewBox="0 0 390 185" className="w-full max-w-lg" role="img" aria-label={title}>
            <text x="195" y="20" textAnchor="middle" className="fill-[#141b2d] text-[12px] font-bold">
              {title} ({unit})
            </text>
            <line x1={xLeft - 14} y1={axisY} x2={xRight + 14} y2={axisY} stroke="#141b2d" strokeWidth="2" />
            {ticks.map((t, i) => {
              const x = ticks.length > 1 ? xLeft + (i / (ticks.length - 1)) * (xRight - xLeft) : 195;
              const stepY = Math.min(18, 92 / Math.max(1, maxCount));
              return (
                <g key={t.label}>
                  <line x1={x} y1={axisY - 5} x2={x} y2={axisY + 5} stroke="#141b2d" strokeWidth="1.6" />
                  <text x={x} y={axisY + 20} textAnchor="middle" className="fill-[#334155] font-mono text-[11px] font-semibold">
                    {t.label}
                  </text>
                  {Array.from({ length: t.count }, (_, k) => (
                    <text
                      key={k}
                      x={x}
                      y={axisY - 11 - k * stepY}
                      textAnchor="middle"
                      className="fill-[#087ea4] font-mono text-[14px] font-bold"
                    >
                      ×
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'ratio_table': {
      const headers = (spec.data.headers as [string, string]) ?? ['Quantity A', 'Quantity B'];
      const rows = (spec.data.rows as [string | number, string | number][]) ?? [];
      return (
        <MihurFigureFrame caption={spec.caption} badge="Proportional ratio table">
          <div className="w-full max-w-sm overflow-hidden rounded-lg border border-slate-300">
            <table className="w-full border-collapse text-center text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border-b border-r border-slate-300 px-4 py-2 font-semibold">{headers[0]}</th>
                  <th className="border-b border-slate-300 px-4 py-2 font-semibold">{headers[1]}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="border-b border-r border-slate-200 px-4 py-2 font-mono font-semibold text-slate-900">
                      {r[0] === '?' ? <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">?</span> : r[0]}
                    </td>
                    <td className="border-b border-slate-200 px-4 py-2 font-mono font-semibold text-slate-900">
                      {r[1] === '?' ? <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">?</span> : r[1]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </MihurFigureFrame>
      );
    }

    case 'prob_tree': {
      type Branch = { label: string; prob: string; children?: { label: string; prob: string }[] };
      const branches = (spec.data.branches as Branch[]) ?? [];
      const rootX = 34;
      const rootY = 100;
      const midX = 164;
      const endX = 308;
      const yTop = 52;
      const yBot = 148;
      return (
        <MihurFigureFrame caption={spec.caption} badge="Probability tree diagram">
          <svg viewBox="0 0 385 200" className="w-full max-w-lg" role="img" aria-label="Two-stage probability tree">
            <circle cx={rootX} cy={rootY} r="5" fill="#141b2d" />
            {branches.slice(0, 2).map((b, i) => {
              const my = i === 0 ? yTop : yBot;
              return (
                <g key={b.label}>
                  <line x1={rootX} y1={rootY} x2={midX} y2={my} stroke="#087ea4" strokeWidth="2.2" />
                  <text x={(rootX + midX) / 2 - 4} y={(rootY + my) / 2 - (i === 0 ? 8 : -16)} textAnchor="middle" className="fill-[#087ea4] font-mono text-[11px] font-bold">
                    {b.prob}
                  </text>
                  <circle cx={midX} cy={my} r="5" fill="#087ea4" />
                  <text x={midX} y={my - 10} textAnchor="middle" className="fill-[#141b2d] text-[11px] font-bold">
                    {b.label}
                  </text>
                  {(b.children ?? []).slice(0, 2).map((ch, j) => {
                    const ey = my + (j === 0 ? -26 : 26);
                    return (
                      <g key={`${b.label}-${ch.label}`}>
                        <line x1={midX} y1={my} x2={endX} y2={ey} stroke="#059669" strokeWidth="2" />
                        <text x={(midX + endX) / 2} y={(my + ey) / 2 + (j === 0 ? -6 : 14)} textAnchor="middle" className="fill-[#059669] font-mono text-[10px] font-bold">
                          {ch.prob}
                        </text>
                        <circle cx={endX} cy={ey} r="4.5" fill="#059669" />
                        <text x={endX + 10} y={ey + 4} textAnchor="start" className="fill-[#141b2d] text-[11px] font-semibold">
                          {ch.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'scatter_plot': {
      const points = (spec.data.points as [number, number][]) ?? [];
      const xLabel = String(spec.data.xLabel ?? 'x');
      const yLabel = String(spec.data.yLabel ?? 'y');
      const xMax = Number(spec.data.xMax ?? 10);
      const yMax = Number(spec.data.yMax ?? 10);
      const trendLine = spec.data.trendLine as { m: number; b: number } | undefined;
      const x0 = 48;
      const y0 = 165;
      const w = 290;
      const h = 135;
      const toX = (v: number) => x0 + (v / Math.max(1, xMax)) * w;
      const toY = (v: number) => y0 - (v / Math.max(1, yMax)) * h;
      return (
        <MihurFigureFrame caption={spec.caption} badge="Scatterplot">
          <svg viewBox="0 0 380 205" className="w-full max-w-md" role="img" aria-label={`Scatterplot of ${yLabel} vs ${xLabel}`}>
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <g key={f}>
                <line x1={x0} y1={y0 - f * h} x2={x0 + w} y2={y0 - f * h} stroke="#e2e8f0" strokeWidth="1" />
                <line x1={x0 + f * w} y1={y0 - h} x2={x0 + f * w} y2={y0} stroke="#e2e8f0" strokeWidth="1" />
                <text x={x0 - 8} y={y0 - f * h + 4} textAnchor="end" className="fill-[#64748b] font-mono text-[9px]">
                  {Math.round(f * yMax)}
                </text>
                <text x={x0 + f * w} y={y0 + 15} textAnchor="middle" className="fill-[#64748b] font-mono text-[9px]">
                  {Math.round(f * xMax)}
                </text>
              </g>
            ))}
            <line x1={x0} y1={y0} x2={x0 + w + 8} y2={y0} stroke="#141b2d" strokeWidth="2" />
            <line x1={x0} y1={y0} x2={x0} y2={y0 - h - 8} stroke="#141b2d" strokeWidth="2" />
            {trendLine && (
              <line
                x1={toX(0)}
                y1={toY(Math.max(0, Math.min(yMax, trendLine.b)))}
                x2={toX(xMax)}
                y2={toY(Math.max(0, Math.min(yMax, trendLine.m * xMax + trendLine.b)))}
                stroke="#d97706"
                strokeWidth="2.2"
                strokeDasharray="6 4"
              />
            )}
            {points.map(([px, py], i) => (
              <circle key={i} cx={toX(px)} cy={toY(py)} r="4.2" fill="#087ea4" stroke="#ffffff" strokeWidth="1.2" />
            ))}
            <text x={x0 + w / 2} y="196" textAnchor="middle" className="fill-[#141b2d] text-[11px] font-semibold">
              {xLabel}
            </text>
            <text x="14" y={y0 - h / 2} textAnchor="middle" transform={`rotate(-90 14 ${y0 - h / 2})`} className="fill-[#141b2d] text-[11px] font-semibold">
              {yLabel}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'function_graph': {
      type CurveSpec = { points: [number, number][]; color?: string; dashed?: boolean; label?: string };
      const curves = (spec.data.curves as CurveSpec[]) ?? [];
      const xMin = Number(spec.data.xMin ?? -6);
      const xMax = Number(spec.data.xMax ?? 6);
      const yMin = Number(spec.data.yMin ?? -6);
      const yMax = Number(spec.data.yMax ?? 6);
      const openCircles = (spec.data.openCircles as [number, number][]) ?? [];
      const solidPoints = (spec.data.solidPoints as { x: number; y: number; label?: string }[]) ?? [];
      const shadedArea = spec.data.shadedArea as { points: [number, number][] } | undefined;
      const x0 = 36;
      const y0 = 16;
      const w = 288;
      const h = 188;
      const toX = (x: number) => x0 + ((x - xMin) / Math.max(1, xMax - xMin)) * w;
      const toY = (y: number) => y0 + h - ((y - yMin) / Math.max(1, yMax - yMin)) * h;
      const clampedY = (y: number) => Math.max(y0 - 4, Math.min(y0 + h + 4, toY(y)));
      const axisX = toY(0);
      const axisY = toX(0);
      return (
        <MihurFigureFrame caption={spec.caption} badge="Function graph">
          <svg viewBox="0 0 360 226" className="w-full max-w-md" role="img" aria-label="Coordinate function graph">
            <rect x={x0} y={y0} width={w} height={h} fill="#fafcff" stroke="#cbd5e1" strokeWidth="1" />
            {/* Gridlines */}
            {Array.from({ length: 5 }, (_, i) => {
              const frac = (i + 1) / 6;
              return (
                <g key={i}>
                  <line x1={x0 + frac * w} y1={y0} x2={x0 + frac * w} y2={y0 + h} stroke="#e2e8f0" strokeWidth="0.9" />
                  <line x1={x0} y1={y0 + frac * h} x2={x0 + w} y2={y0 + frac * h} stroke="#e2e8f0" strokeWidth="0.9" />
                </g>
              );
            })}
            {/* Axes */}
            {axisX >= y0 && axisX <= y0 + h && (
              <line x1={x0} y1={axisX} x2={x0 + w} y2={axisX} stroke="#141b2d" strokeWidth="1.8" />
            )}
            {axisY >= x0 && axisY <= x0 + w && (
              <line x1={axisY} y1={y0} x2={axisY} y2={y0 + h} stroke="#141b2d" strokeWidth="1.8" />
            )}
            <text x={x0 + w - 4} y={Math.min(y0 + h - 4, Math.max(y0 + 14, axisX - 6))} textAnchor="end" className="fill-[#475569] font-mono text-[10px]">
              x
            </text>
            <text x={Math.min(x0 + w - 12, Math.max(x0 + 8, axisY + 8))} y={y0 + 12} className="fill-[#475569] font-mono text-[10px]">
              y
            </text>
            {/* Shaded integral region */}
            {shadedArea && shadedArea.points.length >= 2 && (
              <polygon
                points={[
                  `${toX(shadedArea.points[0][0]).toFixed(1)},${clampedY(0).toFixed(1)}`,
                  ...shadedArea.points.map(([px, py]) => `${toX(px).toFixed(1)},${clampedY(py).toFixed(1)}`),
                  `${toX(shadedArea.points[shadedArea.points.length - 1][0]).toFixed(1)},${clampedY(0).toFixed(1)}`,
                ].join(' ')}
                fill="#087ea433"
                stroke="none"
              />
            )}
            {/* Curves */}
            {curves.map((c, idx) => {
              const pts = c.points
                .filter(([, py]) => Number.isFinite(py) && py >= yMin - 2 && py <= yMax + 2)
                .map(([px, py]) => `${toX(px).toFixed(1)},${clampedY(py).toFixed(1)}`)
                .join(' ');
              return (
                <g key={idx}>
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={c.color ?? (idx === 0 ? '#087ea4' : '#059669')}
                    strokeWidth={c.dashed ? '1.8' : '2.6'}
                    strokeDasharray={c.dashed ? '5 4' : undefined}
                  />
                  {c.label && (
                    <text
                      x={x0 + 8 + idx * 110}
                      y={y0 + h + 16}
                      fill={c.color ?? (idx === 0 ? '#087ea4' : '#059669')}
                      className="font-mono text-[10px] font-bold"
                    >
                      {c.label}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Solid points */}
            {solidPoints.map((pt, i) => (
              <g key={`sp-${i}`}>
                <circle cx={toX(pt.x)} cy={clampedY(pt.y)} r="4.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.5" />
                {pt.label && (
                  <text x={toX(pt.x) + 8} y={clampedY(pt.y) - 6} className="fill-[#141b2d] font-mono text-[10px] font-bold">
                    {pt.label}
                  </text>
                )}
              </g>
            ))}
            {/* Open limit holes */}
            {openCircles.map(([ox, oy], i) => (
              <circle key={`oc-${i}`} cx={toX(ox)} cy={clampedY(oy)} r="4.8" fill="#ffffff" stroke="#d97706" strokeWidth="2.4" />
            ))}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'unit_circle': {
      const deg = Number(spec.data.degrees ?? 60);
      const angleLabel = String(spec.data.angleLabel ?? `${deg}°`);
      const rad = (deg * Math.PI) / 180;
      const cx = 160;
      const cy = 105;
      const r = 74;
      const tx = cx + r * Math.cos(rad);
      const ty = cy - r * Math.sin(rad);
      const arcR = 24;
      const ax = cx + arcR * Math.cos(rad);
      const ay = cy - arcR * Math.sin(rad);
      const largeArc = deg > 180 ? 1 : 0;
      return (
        <MihurFigureFrame caption={spec.caption} badge="Unit circle (r = 1)">
          <svg viewBox="0 0 320 210" className="h-52 w-full max-w-sm" role="img" aria-label={`Unit circle at angle ${angleLabel}`}>
            <line x1="40" y1={cy} x2="280" y2={cy} stroke="#94a3b8" strokeWidth="1.4" />
            <line x1={cx} y1="16" x2={cx} y2="194" stroke="#94a3b8" strokeWidth="1.4" />
            <circle cx={cx} cy={cy} r={r} fill="#f8fafc" stroke="#141b2d" strokeWidth="2" />
            {/* Reference legs */}
            <line x1={tx} y1={ty} x2={tx} y2={cy} stroke="#059669" strokeWidth="1.8" strokeDasharray="4 3" />
            <line x1={cx} y1={cy} x2={tx} y2={cy} stroke="#087ea4" strokeWidth="2" />
            {/* Radius */}
            <line x1={cx} y1={cy} x2={tx} y2={ty} stroke="#d97706" strokeWidth="2.6" />
            {deg > 0 && deg < 360 && (
              <path
                d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`}
                fill="none"
                stroke="#d97706"
                strokeWidth="2"
              />
            )}
            <circle cx={tx} cy={ty} r="5" fill="#d97706" stroke="#ffffff" strokeWidth="1.5" />
            <text x={cx + r + 10} y={cy + 4} className="fill-[#64748b] font-mono text-[10px]">(1, 0)</text>
            <text x={cx + 6} y={cy - r - 6} className="fill-[#64748b] font-mono text-[10px]">(0, 1)</text>
            <text x={cx + 34 * Math.cos(rad / 2)} y={cy - 34 * Math.sin(rad / 2) + 4} textAnchor="middle" className="fill-[#b45309] font-mono text-[11px] font-bold">
              {angleLabel}
            </text>
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'normal_curve': {
      const mean = Number(spec.data.mean ?? 100);
      const sd = Number(spec.data.sd ?? 15);
      const shadeFromZ = Number(spec.data.shadeFromZ ?? -1);
      const shadeToZ = Number(spec.data.shadeToZ ?? 1);
      const x0 = 36;
      const w = 318;
      const baseY = 148;
      const amp = 104;
      const toX = (z: number) => x0 + ((z + 3.5) / 7) * w;
      const pdf = (z: number) => Math.exp(-0.5 * z * z);
      const curvePts: string[] = [];
      const shadePts: string[] = [];
      for (let i = 0; i <= 70; i++) {
        const z = -3.5 + (i / 70) * 7;
        const px = toX(z);
        const py = baseY - amp * pdf(z);
        curvePts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        if (z >= shadeFromZ - 0.01 && z <= shadeToZ + 0.01) {
          shadePts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        }
      }
      const shadePoly =
        shadePts.length > 1
          ? [`${toX(shadeFromZ).toFixed(1)},${baseY}`, ...shadePts, `${toX(shadeToZ).toFixed(1)},${baseY}`].join(' ')
          : '';
      return (
        <MihurFigureFrame caption={spec.caption} badge="Normal distribution (68–95–99.7 rule)">
          <svg viewBox="0 0 390 190" className="w-full max-w-lg" role="img" aria-label={`Normal curve with mean ${mean} and standard deviation ${sd}`}>
            {shadePoly && <polygon points={shadePoly} fill="#087ea433" />}
            <polyline points={curvePts.join(' ')} fill="none" stroke="#087ea4" strokeWidth="2.6" />
            <line x1={x0} y1={baseY} x2={x0 + w} y2={baseY} stroke="#141b2d" strokeWidth="1.8" />
            {[-3, -2, -1, 0, 1, 2, 3].map((z) => {
              const x = toX(z);
              const val = Math.round((mean + z * sd) * 10) / 10;
              return (
                <g key={z}>
                  <line x1={x} y1={baseY - (z === 0 ? amp : 5)} x2={x} y2={baseY + 5} stroke={z === 0 ? '#64748b' : '#141b2d'} strokeDasharray={z === 0 ? '4 3' : undefined} strokeWidth="1.2" />
                  <text x={x} y={baseY + 18} textAnchor="middle" className="fill-[#141b2d] font-mono text-[10px] font-bold">
                    {val}
                  </text>
                  <text x={x} y={baseY + 32} textAnchor="middle" className="fill-[#64748b] font-mono text-[9px]">
                    {z === 0 ? 'μ' : `${z > 0 ? '+' : ''}${z}σ`}
                  </text>
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    case 'vector_grid': {
      type Vec = { x: number; y: number; label: string; color?: string };
      const vectors = (spec.data.vectors as Vec[]) ?? [{ x: 3, y: 4, label: 'v' }];
      const maxRange = Math.max(5, ...vectors.flatMap((v) => [Math.abs(v.x) + 1, Math.abs(v.y) + 1]));
      const cx = 180;
      const cy = 105;
      const scale = 82 / maxRange;
      const toX = (x: number) => cx + x * scale;
      const toY = (y: number) => cy - y * scale;
      return (
        <MihurFigureFrame caption={spec.caption} badge="2D Vector plane">
          <svg viewBox="0 0 360 210" className="h-52 w-full max-w-md" role="img" aria-label="2D coordinate vector diagram">
            <defs>
              <marker id="vec-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#087ea4" />
              </marker>
            </defs>
            <rect x="30" y="14" width="300" height="182" fill="#fafcff" stroke="#cbd5e1" strokeWidth="1" />
            <line x1="30" y1={cy} x2="330" y2={cy} stroke="#141b2d" strokeWidth="1.6" />
            <line x1={cx} y1="14" x2={cx} y2="196" stroke="#141b2d" strokeWidth="1.6" />
            {vectors.map((v, i) => {
              const ex = toX(v.x);
              const ey = toY(v.y);
              const stroke = v.color ?? (i === 0 ? '#087ea4' : '#059669');
              return (
                <g key={i}>
                  <line x1={cx} y1={cy} x2={ex} y2={cy} stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 3" />
                  <line x1={ex} y1={cy} x2={ex} y2={ey} stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 3" />
                  <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={stroke} strokeWidth="2.8" markerEnd="url(#vec-arrow)" />
                  <text x={ex + (v.x >= 0 ? 8 : -8)} y={ey + (v.y >= 0 ? -6 : 14)} textAnchor={v.x >= 0 ? 'start' : 'end'} fill={stroke} className="font-mono text-[11px] font-bold">
                    {v.label} = ⟨{v.x}, {v.y}⟩
                  </text>
                </g>
              );
            })}
          </svg>
        </MihurFigureFrame>
      );
    }

    default:
      return null;
  }
}

// Visual types emitted by the Mihur question-bank pack. Five names are
// prefixed to avoid colliding with ai-tutor's own renderers of the same
// name but different spec shape.
const MIHUR_TYPES = new Set([
  "ten_frame",
  "polygon_id",
  "rect_grid",
  "triangle_area",
  "circle_diagram",
  "qb_angle_pair",
  "transversal",
  "qb_right_triangle",
  "prism_3d",
  "coordinate_grid",
  "similar_triangles",
  "exterior_angle",
  "qb_area_model",
  "triangle",
  "bar_model",
  "fraction_bars",
  "qb_number_line",
  "analog_clock",
  "bar_chart",
  "qb_balance_scale",
  "composite_2d",
  "cylinder_cone_3d",
  "box_plot",
  "pseudocode",
  "object_array",
  "compare_groups",
  "part_whole_bonds",
  "shape_set",
  "base_ten_blocks",
  "pictograph",
  "coin_set",
  "angle_single",
  "qb_line_plot",
  "ratio_table",
  "prob_tree",
  "scatter_plot",
  "function_graph",
  "unit_circle",
  "normal_curve",
  "vector_grid",
]);

export default function ProblemVisual({ spec }: { spec: VisualSpec | null }) {
  if (!spec) return null;
  if (MIHUR_TYPES.has(spec.type)) {
    const s = spec as VisualSpec & { caption?: string; data?: Record<string, unknown> };
    return (
      <MihurFigure
        spec={{ type: s.type, caption: s.caption, data: s.data ?? {} }}
      />
    );
  }
  const registeredRenderer = getRenderer(spec.type);
  if (registeredRenderer) {
    const RegisteredRenderer = registeredRenderer;
    return <RegisteredRenderer spec={spec} />;
  }
  if (spec.type === "area_model") return <AreaModel spec={spec} />;
  if (spec.type === "balance_scale") return <BalanceScale spec={spec} />;
  if (spec.type === "fraction_operation") return <FractionOperation spec={spec} />;
  if (spec.type === "tape_diagram") return <TapeDiagram spec={spec} />;
  if (spec.type === "polynomial_sign_change") return <PolynomialSignChange spec={spec} />;
  if (spec.type === "radical_line") return <RadicalLine spec={spec} />;
  if (spec.type === "inequality_line") return <InequalityLine spec={spec} />;
  if (spec.type === "dot_plot" || spec.type === "line_plot") return <DotPlot spec={spec} />;
  if (spec.type === "array_model") return <ArrayModel spec={spec} />;
  if (spec.type === "decimal_place_value") return <DecimalPlaceValue spec={spec} />;
  if (spec.type === "frequency_table") return <FrequencyTable spec={spec} />;
  if (spec.type === "spinner") return <Spinner spec={spec} />;
  if (spec.type === "marble_bag") return <MarbleBag spec={spec} />;
  if (spec.type === "probability_tree") return <ProbabilityTree spec={spec} />;
  if (spec.type === "right_triangle") return <RightTriangle spec={spec} />;
  if (spec.type === "distance_segment") return <DistanceSegment spec={spec} />;
  return null;
}
