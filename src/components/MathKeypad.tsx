import { Delete } from 'lucide-react';
import type { AnswerContract } from '../types/bank';

interface MathKeypadProps {
  onKey: (token: string) => void;
  disabled?: boolean;
  variables?: boolean;
  contract?: AnswerContract;
}

const ROWS: { label: string; token: string; aria?: string; varKey?: boolean }[][] = [
  [
    { label: 'x', token: 'x', varKey: true },
    { label: '(', token: '(', varKey: true },
    { label: ')', token: ')', varKey: true },
    { label: '−', token: '-', aria: 'minus' },
    { label: '+', token: '+', aria: 'plus' },
  ],
  [
    { label: '7', token: '7' },
    { label: '8', token: '8' },
    { label: '9', token: '9' },
    { label: '/', token: '/', aria: 'fraction slash' },
    { label: '⌫', token: '\b', aria: 'backspace' },
  ],
  [
    { label: '4', token: '4' },
    { label: '5', token: '5' },
    { label: '6', token: '6' },
    { label: '1', token: '1' },
    { label: '2', token: '2' },
  ],
  [
    { label: '3', token: '3' },
    { label: '0', token: '0' },
    { label: '.', token: '.', aria: 'decimal point' },
    { label: '=', token: '=', aria: 'equals', varKey: true },
  ],
];

const EXTRA_ROWS: Partial<Record<AnswerContract, { label: string; token: string; aria?: string }[]>> = {
  INEQUALITY_V1: [
    { label: '<', token: ' < ', aria: 'less than' },
    { label: '≤', token: ' <= ', aria: 'less than or equal' },
    { label: '>', token: ' > ', aria: 'greater than' },
    { label: '≥', token: ' >= ', aria: 'greater than or equal' },
  ],
  ORDERED_PAIR_V1: [
    { label: '(', token: '(', aria: 'open parenthesis' },
    { label: ',', token: ', ', aria: 'comma' },
    { label: ')', token: ')', aria: 'close parenthesis' },
  ],
  EXACT_RADICAL_V1: [
    { label: '√', token: '√', aria: 'square root' },
    { label: '2', token: '2', aria: 'two' },
    { label: '3', token: '3', aria: 'three' },
    { label: '5', token: '5', aria: 'five' },
  ],
};

export default function MathKeypad({ onKey, disabled = false, variables = true, contract }: MathKeypadProps) {
  const extra = contract ? EXTRA_ROWS[contract] : undefined;
  return (
    <div className="space-y-1.5" aria-label="Math input keypad">
      {extra && (
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${extra.length}, minmax(0, 1fr))` }}>
          {extra.map((key) => (
            <button
              key={key.label}
              type="button"
              aria-label={key.aria ?? key.label}
              disabled={disabled}
              onClick={() => onKey(key.token)}
              className="flex h-10 items-center justify-center rounded-md border border-[var(--color-brand)]/40 bg-[var(--color-surface-subtle)] text-sm font-bold text-[var(--color-brand)] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {key.label}
            </button>
          ))}
        </div>
      )}
      {ROWS.map((row, rIdx) => {
        const visible = row.filter((k) => !k.varKey || variables);
        if (visible.length === 0) return null;
        return (
          <div key={rIdx} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${visible.length}, minmax(0, 1fr))` }}>
            {visible.map((key) => (
              <button
                key={key.label}
                type="button"
                aria-label={key.aria ?? key.label}
                disabled={disabled}
                onClick={() => onKey(key.token)}
                className="flex h-10 items-center justify-center rounded-md border border-[var(--color-line)] bg-white text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {key.token === '\b' ? <Delete className="h-4 w-4" aria-hidden="true" /> : key.label}
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
