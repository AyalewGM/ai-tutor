import type { VisualSpec } from '../types/bank';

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

export default function ExtendedVisuals({ spec }: { spec: VisualSpec }) {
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
        <FigureFrame caption={spec.caption} badge="Countable objects">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Compare quantities">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Part-whole number bond">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="2D geometric figure">
          <svg viewBox="0 0 320 184" className="h-44 w-full max-w-sm" role="img" aria-label={`2D shape figure`}>
            {renderPrimaryShape()}
          </svg>
        </FigureFrame>
      );
    }

    case 'base_ten_blocks': {
      const hundreds = Math.max(0, Math.min(4, Number(spec.data.hundreds ?? 0)));
      const tens = Math.max(0, Math.min(9, Number(spec.data.tens ?? 0)));
      const ones = Math.max(0, Math.min(9, Number(spec.data.ones ?? 0)));
      const unitLabel = String(spec.data.unitLabel ?? 'Base-ten blocks');
      let cursorX = 18;
      const elements: React.ReactNode[] = [];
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
        <FigureFrame caption={spec.caption} badge={unitLabel}>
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge={isTally ? 'Tally chart' : 'Pictograph'}>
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Coins">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Angle diagram">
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
        </FigureFrame>
      );
    }

    case 'line_plot': {
      const title = String(spec.data.title ?? 'Line Plot');
      const unit = String(spec.data.unit ?? 'inches');
      const ticks = (spec.data.ticks as { label: string; count: number }[]) ?? [];
      const xLeft = 40;
      const xRight = 350;
      const axisY = 140;
      const maxCount = Math.max(1, ...ticks.map((t) => t.count));
      return (
        <FigureFrame caption={spec.caption} badge="Fractional line plot">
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
        </FigureFrame>
      );
    }

    case 'ratio_table': {
      const headers = (spec.data.headers as [string, string]) ?? ['Quantity A', 'Quantity B'];
      const rows = (spec.data.rows as [string | number, string | number][]) ?? [];
      return (
        <FigureFrame caption={spec.caption} badge="Proportional ratio table">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Probability tree diagram">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Scatterplot">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Function graph">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Unit circle (r = 1)">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="Normal distribution (68–95–99.7 rule)">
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
        </FigureFrame>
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
        <FigureFrame caption={spec.caption} badge="2D Vector plane">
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
        </FigureFrame>
      );
    }

    default:
      return null;
  }
}
