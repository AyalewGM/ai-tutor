import { useEffect, useState } from 'react';
import type { VisualSpec } from '../types/bank';
import ExtendedVisuals from './ExtendedVisuals';

interface ProblemVisualProps {
  spec: VisualSpec;
  interactive?: boolean;
  onSendValue?: (val: string) => void;
}

function FigureFrame({
  children,
  caption,
  badge,
}: {
  children: React.ReactNode;
  caption?: string;
  badge?: string;
}) {
  return (
    <figure className="my-4 rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 sm:p-5">
      {badge && (
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[var(--color-ink-muted)]">
          <span>{badge}</span>
          <span>Not drawn to scale unless noted</span>
        </div>
      )}
      <div className="flex items-center justify-center rounded-md bg-white p-3">{children}</div>
      {caption && (
        <figcaption className="mt-2.5 text-center text-xs text-[var(--color-ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export default function ProblemVisual({ spec, interactive = false, onSendValue }: ProblemVisualProps) {
  const [markedParts, setMarkedParts] = useState<number[]>([]);
  const [selectedTick, setSelectedTick] = useState<number | null>(null);
  const [tappedClockNum, setTappedClockNum] = useState<number | null>(null);

  useEffect(() => {
    setMarkedParts([]);
    setSelectedTick(null);
    setTappedClockNum(null);
  }, [spec]);

  switch (spec.type) {
    case 'ten_frame': {
      const count = Number(spec.data.count ?? 0);
      const frames = count > 10 ? 2 : 1;
      const shape = String(spec.data.shape ?? 'circle');
      const color = String(spec.data.color ?? '#087ea4');
      return (
        <FigureFrame caption={spec.caption} badge="Visual counting frame">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Parametrized polygon">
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
        </FigureFrame>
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
        <FigureFrame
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
        </FigureFrame>
      );
    }

    case 'triangle_area': {
      const base = Number(spec.data.base ?? 10);
      const height = Number(spec.data.height ?? 6);
      const unit = String(spec.data.unit ?? 'cm');
      const flip = Boolean(spec.data.flip);
      const apexX = flip ? 235 : 145;
      return (
        <FigureFrame caption={spec.caption} badge="Triangle base & altitude">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge={isDiameter ? 'Circle diameter' : 'Circle radius'}>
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
        </FigureFrame>
      );
    }

    case 'angle_pair': {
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
          <FigureFrame caption={spec.caption} badge="Complementary angles (90°)">
            <svg viewBox="0 0 320 175" className="h-44 w-full max-w-sm" role="img" aria-label={`Complementary angle pair with ${given} degrees and x degrees`}>
              <line x1={cx} y1={cy} x2={cx + 125} y2={cy} stroke="#141b2d" strokeWidth="2.5" />
              <line x1={cx} y1={cy} x2={cx} y2={cy - 115} stroke="#141b2d" strokeWidth="2.5" />
              <line x1={cx} y1={cy} x2={rx} y2={ry} stroke="#087ea4" strokeWidth="2.2" />
              <rect x={cx} y={cy - 16} width="16" height="16" fill="none" stroke="#546078" strokeWidth="1.5" />
              <text x={cx + 52} y={cy - 14} className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
              <text x={cx + 14} y={cy - 58} className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            </svg>
          </FigureFrame>
        );
      }
      if (kind === 'vertical') {
        const dx = 95;
        const dy = Math.max(25, Math.min(72, Math.tan((Math.min(given, 75) * Math.PI) / 180) * dx * 0.65));
        return (
          <FigureFrame caption={spec.caption} badge="Intersecting lines — vertical angles">
            <svg viewBox="0 0 360 190" className="h-44 w-full max-w-md" role="img" aria-label={`Intersecting lines with angle ${given} degrees and opposite angle x`}>
              <line x1={cx - 110} y1={cy} x2={cx + 110} y2={cy} stroke="#141b2d" strokeWidth="2.3" />
              <line x1={cx - dx} y1={cy + dy} x2={cx + dx} y2={cy - dy} stroke="#087ea4" strokeWidth="2.3" />
              <circle cx={cx} cy={cy} r="3.5" fill="#141b2d" />
              <text x={cx + 42} y={cy - 10} className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
              <text x={cx - 56} y={cy + 20} className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
            </svg>
          </FigureFrame>
        );
      }
      const rx = cx + len * Math.cos(givenRad);
      const ry = cy - len * Math.sin(givenRad);
      return (
        <FigureFrame caption={spec.caption} badge="Supplementary angles (180°)">
          <svg viewBox="0 0 360 175" className="h-44 w-full max-w-md" role="img" aria-label={`Supplementary straight angle with ${given} degrees and x degrees`}>
            <line x1={40} y1={cy} x2={320} y2={cy} stroke="#141b2d" strokeWidth="2.5" />
            <line x1={cx} y1={cy} x2={rx} y2={ry} stroke="#087ea4" strokeWidth="2.3" />
            <circle cx={cx} cy={cy} r="3.5" fill="#141b2d" />
            <path d={`M ${cx - 32} ${cy} A 32 32 0 0 1 ${cx + 32} ${cy}`} fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
            <text x={cx + 40} y={cy - 14} className="fill-[#087ea4] font-mono text-[13px] font-bold">{given}°</text>
            <text x={cx - 60} y={cy - 18} className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
          </svg>
        </FigureFrame>
      );
    }

    case 'transversal': {
      const relation = String(spec.data.relation ?? 'corresponding');
      const given = Number(spec.data.given ?? 68);
      const tilt = given < 90 ? 42 : -42;
      const topX = 180 + tilt / 2;
      const botX = 180 - tilt / 2;
      return (
        <FigureFrame caption={spec.caption} badge={`Parallel lines · ${relation} angles`}>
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
        </FigureFrame>
      );
    }

    case 'right_triangle': {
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
        <FigureFrame caption={spec.caption} badge={theta ? 'Right-triangle trigonometry' : 'Right triangle (Pythagorean)'}>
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
        </FigureFrame>
      );
    }

    case 'prism_3d': {
      const l = Number(spec.data.l ?? 6);
      const w = Number(spec.data.w ?? 4);
      const h = Number(spec.data.h ?? 5);
      const unit = String(spec.data.unit ?? 'cm');
      return (
        <FigureFrame caption={spec.caption} badge="3D rectangular prism">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Coordinate plane">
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
        </FigureFrame>
      );
    }

    case 'similar_triangles': {
      const a1 = Number(spec.data.a1 ?? 4);
      const b1 = Number(spec.data.b1 ?? 6);
      const a2 = Number(spec.data.a2 ?? 10);
      return (
        <FigureFrame caption={spec.caption} badge="Similar triangles (ΔABC ~ ΔDEF)">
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
        </FigureFrame>
      );
    }

    case 'exterior_angle': {
      const a = Number(spec.data.a ?? 48);
      const b = Number(spec.data.b ?? 62);
      return (
        <FigureFrame caption={spec.caption} badge="Exterior angle theorem">
          <svg viewBox="0 0 360 175" className="h-44 w-full max-w-md" role="img" aria-label={`Triangle with remote interior angles ${a} and ${b} degrees and exterior angle x`}>
            <polygon points="50,135 230,135 135,34" fill="#087ea412" stroke="#087ea4" strokeWidth="2.3" strokeLinejoin="round" />
            <line x1="230" y1="135" x2="325" y2="135" stroke="#141b2d" strokeWidth="2.3" />
            <path d="M 218 117 A 22 22 0 0 1 252 135" fill="none" stroke="#b45309" strokeWidth="2" />
            <text x="86" y="124" className="fill-[#141b2d] font-mono text-[12px] font-bold">{a}°</text>
            <text x="135" y="68" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">{b}°</text>
            <text x="256" y="122" className="fill-[#b45309] font-mono text-[13px] font-bold">x°</text>
          </svg>
        </FigureFrame>
      );
    }

    case 'area_model': {
      const outer = String(spec.data.outer ?? '');
      const term1 = String(spec.data.term1 ?? '');
      const term2 = String(spec.data.term2 ?? '');
      return (
        <FigureFrame caption={spec.caption} badge="Area model">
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
        </FigureFrame>
      );
    }

    case 'triangle': {
      const a = Number(spec.data.a ?? 60);
      const b = Number(spec.data.b ?? 60);
      return (
        <FigureFrame caption={spec.caption} badge="Triangle interior angles">
          <svg viewBox="0 0 320 155" className="h-36 w-full max-w-sm" role="img" aria-label={`Triangle with angles ${a} degrees, ${b} degrees, and unknown angle x`}>
            <polygon points="40,130 280,130 140,24" fill="#087ea412" stroke="#087ea4" strokeWidth="2.2" />
            <path d="M 68 130 A 28 28 0 0 0 62 113" fill="none" stroke="#546078" strokeWidth="1.5" />
            <path d="M 250 130 A 30 30 0 0 1 257 112" fill="none" stroke="#546078" strokeWidth="1.5" />
            <path d="M 124 37 A 22 22 0 0 0 156 36" fill="none" stroke="#b45309" strokeWidth="1.8" />
            <text x="76" y="121" className="fill-[#141b2d] font-mono text-[13px] font-semibold">{a}°</text>
            <text x="218" y="121" className="fill-[#141b2d] font-mono text-[13px] font-semibold">{b}°</text>
            <text x="140" y="57" textAnchor="middle" className="fill-[#b45309] font-mono text-[14px] font-bold">x°</text>
          </svg>
        </FigureFrame>
      );
    }

    case 'bar_model': {
      const base = Number(spec.data.base ?? 100);
      const pct = Number(spec.data.pct ?? 20);
      const isIncrease = Boolean(spec.data.isIncrease);
      return (
        <FigureFrame caption={spec.caption} badge="Percent bar model">
          <div className="mx-auto w-full max-w-md space-y-2 py-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)] tabular-nums">
              <span>Original (100%): {base}</span>
              <span>{isIncrease ? `+${pct}% change` : `−${pct}% discount`}</span>
            </div>
            <div className="flex h-9 w-full overflow-hidden rounded border border-[var(--color-line)] bg-white">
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
        </FigureFrame>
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
        setMarkedParts((prev) =>
          prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
        );
      };
      return (
        <FigureFrame caption={spec.caption} badge={interactive ? 'Interactive fraction bar' : 'Fraction bar model'}>
          <div className="w-full max-w-md space-y-3 py-2">
            {bars.map((bar, bIdx) => {
              const color = bar.color ?? (bIdx === 0 ? '#087ea4' : '#059669');
              return (
                <div key={bIdx} className="space-y-1">
                  {bar.label && (
                    <div className="flex items-center justify-between text-xs font-mono font-semibold text-[var(--color-ink-muted)]">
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
                <span className="font-medium text-[var(--color-ink-muted)] tabular-nums">
                  Counted: <strong className="font-mono text-[var(--color-ink)]">{markedParts.length}/{primaryDen}</strong>
                </span>
                <div className="flex items-center gap-2">
                  {markedParts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMarkedParts([])}
                      className="text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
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
        </FigureFrame>
      );
    }

    case 'number_line': {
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
        <FigureFrame caption={spec.caption} badge={interactive ? 'Interactive number line' : 'Number line'}>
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
                    onClick={() => interactive && setSelectedTick(v)}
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
                <span className="text-[var(--color-ink-muted)] tabular-nums">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge={interactive ? 'Interactive analog clock' : 'Analog clock'}>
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
                    onClick={() => interactive && setTappedClockNum(n)}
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
              <p className="text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums">
                {tappedClockNum === null
                  ? 'Tap any hour number to check its minute value (×5)'
                  : `Number ${tappedClockNum} = ${String(tappedClockNum === 12 ? 0 : tappedClockNum * 5).padStart(2, '0')} minutes`}
              </p>
            )}
          </div>
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Bar graph">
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
        </FigureFrame>
      );
    }

    case 'balance_scale': {
      const a = Number(spec.data.a ?? 2);
      const b = Number(spec.data.b ?? 3);
      const c = Number(spec.data.c ?? 11);
      return (
        <FigureFrame caption={spec.caption} badge="Algebraic balance scale">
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
        </FigureFrame>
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
          <FigureFrame caption={spec.caption} badge="Composite L-shape">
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
          </FigureFrame>
        );
      }
      if (shape === 'inscribed_circle') {
        const side = Number(spec.data.side ?? 14);
        return (
          <FigureFrame caption={spec.caption} badge="Shaded region">
            <svg viewBox="0 0 300 185" className="h-44 w-full max-w-sm" role="img" aria-label={`Circle inscribed inside a ${side} ${unit} square`}>
              <rect x="85" y="22" width="130" height="130" fill="#087ea430" stroke="#087ea4" strokeWidth="2.2" />
              <circle cx="150" cy="87" r="65" fill="#ffffff" stroke="#141b2d" strokeWidth="2" />
              <line x1="150" y1="87" x2="215" y2="87" stroke="#546078" strokeWidth="1.4" strokeDasharray="4 4" />
              <rect x="205" y="142" width="10" height="10" fill="none" stroke="#141b2d" strokeWidth="1.3" />
              <text x="150" y="172" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">side = {side} {unit}</text>
            </svg>
          </FigureFrame>
        );
      }
      if (shape === 'annulus') {
        const outerR = Number(spec.data.outerR ?? 10);
        const innerR = Number(spec.data.innerR ?? 5);
        return (
          <FigureFrame caption={spec.caption} badge="Concentric ring (annulus)">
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
          </FigureFrame>
        );
      }
      // Semicircle
      const d = Number(spec.data.d ?? 10);
      return (
        <FigureFrame caption={spec.caption} badge="Semicircle">
          <svg viewBox="0 0 300 160" className="h-36 w-full max-w-sm" role="img" aria-label={`Semicircle with diameter ${d} ${unit}`}>
            <path d="M 75 112 A 75 75 0 0 1 225 112 Z" fill="#087ea41c" stroke="#087ea4" strokeWidth="2.4" />
            <circle cx="150" cy="112" r="2.8" fill="#141b2d" />
            <text x="150" y="135" textAnchor="middle" className="fill-[#141b2d] font-mono text-[12px] font-bold">d = {d} {unit}</text>
          </svg>
        </FigureFrame>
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
          <FigureFrame caption={spec.caption} badge="Right circular cone">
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
          </FigureFrame>
        );
      }
      if (solid === 'composite_cone_cyl') {
        return (
          <FigureFrame caption={spec.caption} badge="Composite 3D figure">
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
          </FigureFrame>
        );
      }
      // Cylinder
      return (
        <FigureFrame caption={spec.caption} badge="Right cylinder">
          <svg viewBox="0 0 320 190" className="h-44 w-full max-w-sm" role="img" aria-label={`Cylinder with radius ${r} ${unit} and height ${h} ${unit}`}>
            <path d="M 92 48 L 92 144 A 68 18 0 0 0 228 144 L 228 48" fill="#087ea416" stroke="#087ea4" strokeWidth="2.2" />
            <ellipse cx="160" cy="48" rx="68" ry="18" fill="#087ea424" stroke="#087ea4" strokeWidth="2.2" />
            <line x1="160" y1="48" x2="228" y2="48" stroke="#059669" strokeWidth="2" />
            <circle cx="160" cy="48" r="2.5" fill="#141b2d" />
            <text x="194" y="42" textAnchor="middle" className="fill-[#047857] font-mono text-[12px] font-bold">r={r} {unit}</text>
            <text x="238" y="100" textAnchor="start" className="fill-[#141b2d] font-mono text-[12px] font-bold">h={h} {unit}</text>
          </svg>
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge={series.length > 1 ? 'Comparative box plots' : 'Box-and-whisker plot'}>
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
        </FigureFrame>
      );
    }

    case 'pseudocode': {
      const lines = (spec.data.lines as string[]) ?? [];
      return (
        <FigureFrame caption={spec.caption} badge="MTH1W pseudocode">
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
        </FigureFrame>
      );
    }

    default:
      return <ExtendedVisuals spec={spec} />;
  }
}
