import katex from 'katex';
import { useEffect, useRef } from 'react';

interface MathExprProps {
  latex: string;
  display?: boolean;
  className?: string;
}

/**
 * Renders LaTeX safely into a DOM node via KaTeX without raw HTML string injection.
 */
export default function MathExpr({ latex, display = false, className = '' }: MathExprProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      katex.render(latex, el, {
        displayMode: display,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      el.textContent = latex;
    }
  }, [latex, display]);

  return (
    <span
      ref={ref}
      className={`${display ? 'block overflow-x-auto py-1' : 'math-inline inline-block align-middle'} ${className}`}
    />
  );
}
