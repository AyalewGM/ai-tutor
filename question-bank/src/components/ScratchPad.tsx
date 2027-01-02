import { Eraser, PenLine, Trash2, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  width: number;
  isEraser: boolean;
  points: Point[];
}

const COLORS = [
  { label: 'Navy ink', value: '#141b2d' },
  { label: 'Teal', value: '#087ea4' },
  { label: 'Emerald', value: '#059669' },
  { label: 'Amber', value: '#b45309' },
  { label: 'Crimson', value: '#b42318' },
];

interface ScratchPadProps {
  promptReference?: string;
}

export default function ScratchPad({ promptReference }: ScratchPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(COLORS[0].value);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<Stroke | null>(null);

  const redraw = (list: Stroke[], active?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle dot grid background for graph/algebra alignment
    ctx.fillStyle = '#dce3ee';
    for (let x = 20; x < canvas.width; x += 24) {
      for (let y = 20; y < canvas.height; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    const drawStroke = (s: Stroke) => {
      if (s.points.length < 1) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = s.width;
      if (s.isEraser) {
        ctx.strokeStyle = '#ffffff';
      } else {
        ctx.strokeStyle = s.color;
      }
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.1, s.points[0].y + 0.1);
      }
      ctx.stroke();
      ctx.restore();
    };

    list.forEach(drawStroke);
    if (active) drawStroke(active);
  };

  useEffect(() => {
    redraw(strokes);
  }, [strokes]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setConfirmClearAll(false);
    const stroke: Stroke = {
      color,
      width: tool === 'eraser' ? 18 : 2.6,
      isEraser: tool === 'eraser',
      points: [getPoint(e)],
    };
    currentStrokeRef.current = stroke;
    redraw(strokes, stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    currentStrokeRef.current.points.push(getPoint(e));
    redraw(strokes, currentStrokeRef.current);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    drawingRef.current = false;
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;
    setStrokes((prev) => [...prev, finished]);
  };

  const clearMyWriting = () => {
    setStrokes([]);
    setConfirmClearAll(false);
  };

  const clearAll = () => {
    setStrokes([]);
    setConfirmClearAll(false);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--color-line)] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-line)] bg-[var(--color-surface-subtle)] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              tool === 'pen'
                ? 'bg-white text-[var(--color-ink)] shadow-sm'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Pen
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              tool === 'eraser'
                ? 'bg-white text-[var(--color-ink)] shadow-sm'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Eraser
          </button>

          <div className="mx-1 h-4 w-px bg-[var(--color-line)]" aria-hidden="true" />

          <div className="flex items-center gap-1" role="group" aria-label="Pen color">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-label={c.label}
                aria-pressed={color === c.value && tool === 'pen'}
                onClick={() => {
                  setColor(c.value);
                  setTool('pen');
                }}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  color === c.value && tool === 'pen'
                    ? 'scale-110 border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/25'
                    : 'border-slate-300'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={strokes.length === 0}
            onClick={() => setStrokes((prev) => prev.slice(0, -1))}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--color-ink-muted)] whitespace-nowrap hover:bg-white hover:text-[var(--color-ink)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            disabled={strokes.length === 0}
            onClick={clearMyWriting}
            className="inline-flex h-8 items-center rounded-md px-2 text-xs font-medium text-[var(--color-ink-muted)] whitespace-nowrap hover:bg-white hover:text-[var(--color-ink)] disabled:opacity-40"
          >
            Clear My Writing
          </button>
          {confirmClearAll ? (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--color-err)] px-2.5 text-xs font-medium text-white whitespace-nowrap"
            >
              Confirm Clear All
            </button>
          ) : (
            <button
              type="button"
              disabled={strokes.length === 0}
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--color-err)] whitespace-nowrap hover:bg-[var(--color-err-soft)] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All
            </button>
          )}
        </div>
      </div>

      <div className="relative bg-white">
        {promptReference && (
          <div className="pointer-events-none px-3 pt-2 text-[11px] font-mono text-[var(--color-ink-muted)]">
            Work space: {promptReference}
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={760}
          height={240}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-[220px] w-full touch-none cursor-crosshair bg-white"
        />
      </div>
    </div>
  );
}
