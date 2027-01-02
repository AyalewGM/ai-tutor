import type { AnswerContract, GradeResult, MisconceptionRule } from '../types/bank';

export interface Rational {
  n: number;
  d: number; // always > 0
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function makeRational(n: number, d = 1): Rational {
  if (d === 0) {
    throw new Error('Division by zero in rational');
  }
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { n: (sign * n) / g, d: Math.abs(d) / g };
}

export function rationalEq(a: Rational, b: Rational): boolean {
  return a.n * b.d === b.n * a.d;
}

export function rationalToNumber(r: Rational): number {
  return r.n / r.d;
}

export function formatRational(r: Rational): string {
  const s = makeRational(r.n, r.d);
  return s.d === 1 ? `${s.n}` : `${s.n}/${s.d}`;
}

export function formatRationalLatex(r: Rational): string {
  const s = makeRational(r.n, r.d);
  if (s.d === 1) return `${s.n}`;
  if (s.n < 0) return `-\\frac{${Math.abs(s.n)}}{${s.d}}`;
  return `\\frac{${s.n}}{${s.d}}`;
}

/** Format a linear expression ax + b cleanly as plain ASCII. */
export function formatLinear(a: number, b: number, variable = 'x'): string {
  const parts: string[] = [];
  if (a !== 0) {
    if (a === 1) parts.push(variable);
    else if (a === -1) parts.push(`-${variable}`);
    else parts.push(`${a}${variable}`);
  }
  if (b !== 0) {
    if (parts.length === 0) {
      parts.push(`${b}`);
    } else if (b > 0) {
      parts.push(`+ ${b}`);
    } else {
      parts.push(`- ${Math.abs(b)}`);
    }
  }
  return parts.length ? parts.join(' ') : '0';
}

/** Format a linear expression ax + b cleanly for KaTeX. */
export function formatLinearLatex(a: number, b: number, variable = 'x'): string {
  return formatLinear(a, b, variable);
}

/** Parse integers, fractions (-7/3), or decimals (-2.5) into an exact Rational. */
export function parseRational(raw: string): Rational | null {
  const cleaned = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/,/g, '')
    .replace(/%$/, '')
    .replace(/^\$/, '')
    .trim();

  if (!cleaned) return null;

  // Mixed number e.g. "1 1/2" or "-2 3/4"
  const mixedMatch = cleaned.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0) return null;
    const sign = whole < 0 || cleaned.startsWith('-') ? -1 : 1;
    return makeRational(sign * (Math.abs(whole) * den + num), den);
  }

  // Fraction e.g. "-7/3"
  const fracMatch = cleaned.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0) return null;
    return makeRational(num, den);
  }

  // Integer
  if (/^[+-]?\d+$/.test(cleaned)) {
    return makeRational(Number(cleaned), 1);
  }

  // Decimal
  const decMatch = cleaned.match(/^([+-]?)(\d*)\.(\d+)$/);
  if (decMatch) {
    const sign = decMatch[1] === '-' ? -1 : 1;
    const intPart = decMatch[2] || '0';
    const fracPart = decMatch[3];
    const scale = 10 ** fracPart.length;
    const num = sign * (Number(intPart) * scale + Number(fracPart));
    return makeRational(num, scale);
  }

  return null;
}

/**
 * Strip optional "x = " or "= x" wrappers when a student answers a variable equation.
 */
export function parseVariableRational(raw: string, variable = 'x'): Rational | null {
  const cleaned = raw.trim().replace(/−/g, '-').replace(/–/g, '-').replace(/\s+/g, ' ');
  if (!cleaned) return null;
  const v = variable.toLowerCase();
  const left = new RegExp(`^${v}\\s*=\\s*(.+)$`, 'i');
  const right = new RegExp(`^(.+)\\s*=\\s*${v}$`, 'i');
  const lm = cleaned.match(left);
  if (lm) return parseRational(lm[1]);
  const rm = cleaned.match(right);
  if (rm) return parseRational(rm[1]);
  return parseRational(cleaned);
}

export interface LinearTerms {
  a: number;
  b: number;
}

/**
 * Parse a linear expression in one variable into exact coefficients {a, b} (a*x + b).
 * Handles sums/differences, implicit multiplication ("3x", "-x", "12 + 3x"),
 * and simple parentheses like "3(x + 4)".
 */
export function parseLinearExpression(raw: string, variable = 'x'): LinearTerms | null {
  let s = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/×/g, '*')
    .replace(/\s+/g, '')
    .toLowerCase();
  if (!s) return null;

  const v = variable.toLowerCase();

  // Reject unexpected characters
  const allowed = new RegExp(`^[0-9+\\-*/().${v}]+$`);
  if (!allowed.test(s)) return null;

  // Insert explicit multiplication for simple cases like 3x, 3(, )(, )x
  s = s.replace(new RegExp(`(\\d)(${v})`, 'g'), '$1*$2');
  s = s.replace(new RegExp(`(${v})(\\d)`, 'g'), '$1*$2');
  s = s.replace(/(\d)\(/g, '$1*(');
  s = s.replace(/\)\(/g, ')*(');
  s = s.replace(new RegExp(`\\)(${v})`, 'g'), ')*$1');
  s = s.replace(new RegExp(`(${v})\\(`, 'g'), '$1*(');

  // Recursive descent parser returning LinearTerms { a, b }
  let pos = 0;

  function parseExpr(): LinearTerms | null {
    let left = parseTerm();
    if (!left) return null;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const right = parseTerm();
      if (!right) return null;
      left =
        op === '+'
          ? { a: left.a + right.a, b: left.b + right.b }
          : { a: left.a - right.a, b: left.b - right.b };
    }
    return left;
  }

  function parseTerm(): LinearTerms | null {
    let left = parseFactor();
    if (!left) return null;
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const right = parseFactor();
      if (!right) return null;
      if (op === '*') {
        // Reject quadratic+ terms (degree > 1)
        if (left.a !== 0 && right.a !== 0) return null;
        left = {
          a: left.a * right.b + right.a * left.b,
          b: left.b * right.b,
        };
      } else {
        if (right.a !== 0 || right.b === 0) return null;
        left = {
          a: left.a / right.b,
          b: left.b / right.b,
        };
      }
    }
    return left;
  }

  function parseFactor(): LinearTerms | null {
    if (s[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (s[pos] === '-') {
      pos++;
      const inner = parseFactor();
      return inner ? { a: -inner.a, b: -inner.b } : null;
    }
    if (s[pos] === '(') {
      pos++;
      const inner = parseExpr();
      if (!inner || s[pos] !== ')') return null;
      pos++;
      return inner;
    }
    if (s[pos] === v) {
      pos++;
      return { a: 1, b: 0 };
    }
    const numStart = pos;
    while (pos < s.length && /[0-9.]/.test(s[pos])) pos++;
    if (pos === numStart) return null;
    const val = Number(s.slice(numStart, pos));
    if (!Number.isFinite(val)) return null;
    return { a: 0, b: val };
  }

  const res = parseExpr();
  if (!res || pos !== s.length) return null;
  if (!Number.isFinite(res.a) || !Number.isFinite(res.b)) return null;
  return res;
}

/** Deterministic PRNG keyed identically to Mihur's familyCode|seed|difficulty model. */
export function createSeededRng(key: string): { rng: () => number; hash: string } {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  const hash = state.toString(16).padStart(8, '0');
  const rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { rng, hash };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function nonZeroRandInt(rng: () => number, min: number, max: number): number {
  let val = 0;
  while (val === 0) val = randInt(rng, min, max);
  return val;
}

export interface ParsedOrderedPair {
  x: Rational;
  y: Rational;
}

/** Parse ordered pairs like "(3, -4)", "3, -4", or "(-1/2, 5/2)" into exact Rationals. */
export function parseOrderedPair(raw: string): ParsedOrderedPair | null {
  let s = raw.trim().replace(/−/g, '-').replace(/–/g, '-');
  if (!s) return null;
  if (s.startsWith('(') && s.endsWith(')')) {
    s = s.slice(1, -1).trim();
  }
  const parts = s.split(',');
  if (parts.length !== 2) return null;
  const x = parseRational(parts[0]);
  const y = parseRational(parts[1]);
  if (!x || !y) return null;
  return { x, y };
}

export type InequalityOp = '<' | '<=' | '>' | '>=';

export interface ParsedInequality {
  op: InequalityOp;
  value: Rational;
}

function flipOp(op: InequalityOp): InequalityOp {
  if (op === '<') return '>';
  if (op === '<=') return '>=';
  if (op === '>') return '<';
  return '<=';
}

/** Parse linear inequalities like "x > 4", "x <= -3/2", "x ≥ 5", or flipped "4 < x". */
export function parseInequality(raw: string, variable = 'x'): ParsedInequality | null {
  const s = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/\s+/g, '');
  if (!s) return null;
  const v = variable.toLowerCase();
  const varLeft = new RegExp(`^${v}(<=|>=|<|>)(.+)$`, 'i');
  const mLeft = s.match(varLeft);
  if (mLeft) {
    const val = parseRational(mLeft[2]);
    if (!val) return null;
    return { op: mLeft[1] as InequalityOp, value: val };
  }
  const varRight = new RegExp(`^(.+?)(<=|>=|<|>)${v}$`, 'i');
  const mRight = s.match(varRight);
  if (mRight) {
    const val = parseRational(mRight[1]);
    if (!val) return null;
    return { op: flipOp(mRight[2] as InequalityOp), value: val };
  }
  return null;
}

export interface ParsedRadical {
  coeff: number;
  radicand: number;
}

/** Reduce a√b to simplest radical form (e.g. 1√8 -> 2√2, 1√9 -> 3√1). */
export function simplifyRadical(coeff: number, radicand: number): ParsedRadical {
  if (coeff === 0 || radicand === 0) return { coeff: 0, radicand: 1 };
  let c = coeff;
  let r = radicand;
  for (let d = 2; d * d <= r; d++) {
    while (r % (d * d) === 0) {
      c *= d;
      r /= d * d;
    }
  }
  return { coeff: c, radicand: r };
}

/** Format a simplified radical as plain text ("2√3", "√5", "4"). */
export function formatRadical(rad: ParsedRadical): string {
  const s = simplifyRadical(rad.coeff, rad.radicand);
  if (s.radicand === 1 || s.coeff === 0) return `${s.coeff}`;
  const lead = s.coeff === 1 ? '' : s.coeff === -1 ? '-' : `${s.coeff}`;
  return `${lead}√${s.radicand}`;
}

/** Format a simplified radical as LaTeX ("2\\sqrt{3}", "\\sqrt{5}", "4"). */
export function formatRadicalLatex(rad: ParsedRadical): string {
  const s = simplifyRadical(rad.coeff, rad.radicand);
  if (s.radicand === 1 || s.coeff === 0) return `${s.coeff}`;
  const lead = s.coeff === 1 ? '' : s.coeff === -1 ? '-' : `${s.coeff}`;
  return `${lead}\\sqrt{${s.radicand}}`;
}

/** Parse exact radicals like "2√3", "-√5", "2sqrt(3)", "sqrt12", or integers like "6". */
export function parseRadical(raw: string): ParsedRadical | null {
  const s = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/\s+/g, '')
    .replace(/sqrt/gi, '√')
    .replace(/√\(([0-9]+)\)/g, '√$1');
  if (!s) return null;

  // Plain integer
  if (/^-?[0-9]+$/.test(s)) {
    return { coeff: Number(s), radicand: 1 };
  }
  // [coeff][*]√radicand
  const m = s.match(/^(-?[0-9]*)\*?√([0-9]+)$/);
  if (!m) return null;
  const coeffStr = m[1];
  const coeff = coeffStr === '' ? 1 : coeffStr === '-' ? -1 : Number(coeffStr);
  const radicand = Number(m[2]);
  if (!Number.isInteger(coeff) || !Number.isInteger(radicand) || radicand < 0) return null;
  return { coeff, radicand };
}

export function gradeAnswer(
  submitted: string,
  expected: string,
  contract: AnswerContract,
  misconceptions: MisconceptionRule[] = [],
  variable = 'x'
): GradeResult {
  const raw = submitted.trim();
  if (!raw) {
    return {
      valid: false,
      correct: false,
      normalizedSubmitted: '',
      message: 'Enter an answer before submitting.',
    };
  }

  if (contract === 'MULTIPLE_CHOICE_V1') {
    const correct = raw.toLowerCase() === expected.trim().toLowerCase();
    const matched = !correct
      ? misconceptions.find((m) => m.triggerValue.toLowerCase() === raw.toLowerCase())
      : undefined;
    return {
      valid: true,
      correct,
      normalizedSubmitted: raw,
      message: correct ? 'Correct!' : 'Not quite right.',
      misconception: matched
        ? { code: matched.code, label: matched.label, feedback: matched.feedback }
        : undefined,
    };
  }

  if (contract === 'ORDERED_PAIR_V1') {
    const sub = parseOrderedPair(raw);
    const exp = parseOrderedPair(expected);
    if (!sub || !exp) {
      return {
        valid: false,
        correct: false,
        normalizedSubmitted: raw,
        message: 'Enter an ordered pair as (x, y), for example (3, -2).',
      };
    }
    const correct = rationalEq(sub.x, exp.x) && rationalEq(sub.y, exp.y);
    let matched: MisconceptionRule | undefined;
    if (!correct) {
      for (const m of misconceptions) {
        const trig = parseOrderedPair(m.triggerValue);
        if (trig && rationalEq(sub.x, trig.x) && rationalEq(sub.y, trig.y)) {
          matched = m;
          break;
        }
      }
    }
    return {
      valid: true,
      correct,
      normalizedSubmitted: `(${formatRational(sub.x)}, ${formatRational(sub.y)})`,
      message: correct ? 'Exact coordinate match.' : 'Coordinates do not match.',
      misconception: matched
        ? { code: matched.code, label: matched.label, feedback: matched.feedback }
        : undefined,
    };
  }

  if (contract === 'INEQUALITY_V1') {
    const sub = parseInequality(raw, variable);
    const exp = parseInequality(expected, variable);
    if (!sub || !exp) {
      return {
        valid: false,
        correct: false,
        normalizedSubmitted: raw,
        message: `Enter an inequality using ${variable} and <, >, <=, or >= (for example, ${variable} > -3).`,
      };
    }
    const correct = sub.op === exp.op && rationalEq(sub.value, exp.value);
    let matched: MisconceptionRule | undefined;
    if (!correct) {
      for (const m of misconceptions) {
        const trig = parseInequality(m.triggerValue, variable);
        if (trig && trig.op === sub.op && rationalEq(sub.value, trig.value)) {
          matched = m;
          break;
        }
      }
    }
    return {
      valid: true,
      correct,
      normalizedSubmitted: `${variable} ${sub.op} ${formatRational(sub.value)}`,
      message: correct ? 'Exact inequality match.' : 'Inequality does not match.',
      misconception: matched
        ? { code: matched.code, label: matched.label, feedback: matched.feedback }
        : undefined,
    };
  }

  if (contract === 'EXACT_RADICAL_V1') {
    const sub = parseRadical(raw);
    const exp = parseRadical(expected);
    if (!sub || !exp) {
      return {
        valid: false,
        correct: false,
        normalizedSubmitted: raw,
        message: 'Enter an exact simplified radical like 2√3 or 2sqrt(3) (or a whole number).',
      };
    }
    const subSimp = simplifyRadical(sub.coeff, sub.radicand);
    const expSimp = simplifyRadical(exp.coeff, exp.radicand);
    const sameValue = subSimp.coeff === expSimp.coeff && subSimp.radicand === expSimp.radicand;
    const isAlreadySimplified = sub.radicand === subSimp.radicand && sub.coeff === subSimp.coeff;
    const correct = sameValue && isAlreadySimplified;
    let matched: MisconceptionRule | undefined;
    if (!correct && sameValue && !isAlreadySimplified) {
      const rawRadStr = sub.radicand === 1 ? `${sub.coeff}` : `${sub.coeff === 1 ? '' : sub.coeff === -1 ? '-' : sub.coeff}√${sub.radicand}`;
      return {
        valid: true,
        correct: false,
        normalizedSubmitted: rawRadStr,
        message: 'Value is equivalent, but the radical is not fully simplified.',
        misconception: {
          code: 'RAD_UNSIMPLIFIED',
          label: 'Equivalent radical not in simplest form',
          feedback: `Your value matches ${formatRadical(expSimp)}, but pull out the largest perfect square factor inside √${sub.radicand} to write it in simplest form.`,
        },
      };
    }
    if (!correct) {
      for (const m of misconceptions) {
        const trig = parseRadical(m.triggerValue);
        if (trig) {
          const ts = simplifyRadical(trig.coeff, trig.radicand);
          if (ts.coeff === subSimp.coeff && ts.radicand === subSimp.radicand) {
            matched = m;
            break;
          }
        }
      }
    }
    return {
      valid: true,
      correct,
      normalizedSubmitted: sub.radicand === 1 ? `${sub.coeff}` : `${sub.coeff === 1 ? '' : sub.coeff === -1 ? '-' : sub.coeff}√${sub.radicand}`,
      message: correct ? 'Exact simplified radical match.' : 'Radical does not match.',
      misconception: matched
        ? { code: matched.code, label: matched.label, feedback: matched.feedback }
        : undefined,
    };
  }

  if (contract === 'LINEAR_EXPRESSION_V1') {
    const exp = parseLinearExpression(expected, variable);
    const sub = parseLinearExpression(raw, variable);
    if (!sub || !exp) {
      return {
        valid: false,
        correct: false,
        normalizedSubmitted: raw,
        message: `Enter an expression using ${variable}, numbers, +, and - (for example, 3${variable} + 12).`,
      };
    }
    const correct = Math.abs(sub.a - exp.a) < 1e-9 && Math.abs(sub.b - exp.b) < 1e-9;
    let matched: MisconceptionRule | undefined;
    if (!correct) {
      for (const m of misconceptions) {
        const trig = parseLinearExpression(m.triggerValue, variable);
        if (trig && Math.abs(sub.a - trig.a) < 1e-9 && Math.abs(sub.b - trig.b) < 1e-9) {
          matched = m;
          break;
        }
      }
    }
    return {
      valid: true,
      correct,
      normalizedSubmitted: formatLinear(sub.a, sub.b, variable),
      message: correct ? 'Exact algebraic match.' : 'Expression is not equivalent.',
      misconception: matched
        ? { code: matched.code, label: matched.label, feedback: matched.feedback }
        : undefined,
    };
  }

  // Numeric exact or variable rational
  const parser = contract === 'EXACT_VARIABLE_RATIONAL_V1' ? parseVariableRational : parseRational;
  const sub = parser(raw, variable);
  const exp = parser(expected, variable);

  if (!sub || !exp) {
    return {
      valid: false,
      correct: false,
      normalizedSubmitted: raw,
      message:
        contract === 'EXACT_VARIABLE_RATIONAL_V1'
          ? `Enter a number or fraction (for example, -7/3 or ${variable} = 5).`
          : 'Enter a whole number, decimal, or fraction (for example, -3/4).',
    };
  }

  const correct = rationalEq(sub, exp);
  let matched: MisconceptionRule | undefined;
  if (!correct) {
    for (const m of misconceptions) {
      const trig = parser(m.triggerValue, variable);
      if (trig && rationalEq(sub, trig)) {
        matched = m;
        break;
      }
    }
  }
  return {
    valid: true,
    correct,
    normalizedSubmitted: formatRational(sub),
    message: correct ? 'Exact match.' : 'Value does not match the exact solution.',
    misconception: matched
      ? { code: matched.code, label: matched.label, feedback: matched.feedback }
      : undefined,
  };
}
