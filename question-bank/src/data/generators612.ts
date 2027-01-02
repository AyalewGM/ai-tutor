import {
  formatLinear,
  formatLinearLatex,
  formatRational,
  formatRationalLatex,
  makeRational,
  nonZeroRandInt,
  pick,
  randInt,
} from '../lib/math';
import type { GeneratedProblem } from '../types/bank';
import { buildShuffledChoices, type GeneratorContext } from './generatorsK5';

function sampleCurve(fn: (x: number) => number, xMin: number, xMax: number, steps = 40): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const x = xMin + (i / steps) * (xMax - xMin);
    const y = fn(x);
    if (Number.isFinite(y)) pts.push([Number(x.toFixed(2)), Number(y.toFixed(2))]);
  }
  return pts;
}

function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let num = 1;
  let den = 1;
  for (let i = 1; i <= Math.min(r, n - r); i++) {
    num *= n - i + 1;
    den *= i;
  }
  return Math.round(num / den);
}

function nPr(n: number, r: number): number {
  let out = 1;
  for (let i = 0; i < r; i++) out *= n - i;
  return out;
}

export function build612Problem(ctx: GeneratorContext): GeneratedProblem | null {
  const { skill, seed, difficulty, mode, rng, id } = ctx;

  switch (skill.familyCode) {
    // ======================== 6–8 (6 SKILLS) ========================
    case 'MATH.NS.DIV_FRAC_SIGNED': {
      const signed = difficulty >= 3;
      const d1 = pick(rng, [2, 3, 4, 5, 6] as const);
      const n1 = randInt(rng, 1, d1 - 1) * (signed && rng() < 0.65 ? -1 : 1);
      const d2 = difficulty === 1 ? 1 : pick(rng, [2, 3, 4, 5] as const);
      const n2Raw = difficulty === 1 ? randInt(rng, 2, 5) : randInt(rng, 1, Math.max(2, d2 - 1));
      const n2 = n2Raw * (signed && rng() < 0.5 ? -1 : 1);
      const r1 = makeRational(n1, d1);
      const r2 = makeRational(n2, d2);
      const ans = makeRational(r1.n * r2.d, r1.d * r2.n);
      const ansStr = formatRational(ans);
      const wrongMult = formatRational(makeRational(r1.n * r2.n, r1.d * r2.d));
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Divide and write your answer as a simplified fraction or integer.',
        promptLatex: `\\left(${formatRationalLatex(r1)}\\right) \\div \\left(${formatRationalLatex(r2)}\\right)`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: ansStr,
        expectedLatex: formatRationalLatex(ans),
        inputPlaceholder: 'e.g. -3/4 or 2',
        visualSpec: !signed
          ? {
              type: 'fraction_bars',
              caption: `How many groups of ${formatRational(r2)} fit inside ${formatRational(r1)}?`,
              data: {
                bars: [
                  { label: formatRational(r1), numerator: Math.abs(r1.n), denominator: r1.d, color: '#087ea4' },
                  { label: formatRational(r2), numerator: Math.min(r2.d, Math.abs(r2.n)), denominator: r2.d, color: '#059669' },
                ],
              },
            }
          : {
              type: 'number_line',
              caption: 'Same signs → positive quotient; opposite signs → negative quotient',
              data: { min: -4, max: 4, step: 1, highlight: [0] },
            },
        hints: [
          'Keep the first fraction, change ÷ to ×, and flip the second fraction (multiply by its reciprocal).',
          signed ? 'Check the sign: same signs give a positive result; different signs give a negative result.' : 'Simplify numerator and denominator by their greatest common factor.',
        ],
        workedSteps: [
          {
            title: 'Multiply by reciprocal',
            text: `Rewrite division as multiplication by the reciprocal: (${formatRational(r1)}) × (${formatRational(makeRational(r2.d, r2.n))}).`,
          },
          {
            title: 'Multiply numerators & denominators',
            text: `(${r1.n} × ${r2.d}) / (${r1.d} × ${r2.n}) = ${r1.n * r2.d}/${r1.d * r2.n}.`,
          },
          { title: 'Simplify', text: ansStr, latex: formatRationalLatex(ans) },
        ],
        misconceptions:
          wrongMult !== ansStr
            ? [
                {
                  code: 'DIV_FORGOT_RECIPROCAL',
                  label: 'Multiplied instead of flipping divisor',
                  triggerValue: wrongMult,
                  feedback: 'Remember to flip the second fraction (take its reciprocal) before multiplying!',
                },
              ]
            : [],
      };
    }

    case 'MATH.RP.UNIT_RATE_TABLE': {
      const themes = [
        { a: 'Hours', b: 'Miles', unit: 'miles per hour' },
        { a: 'Boxes', b: 'Markers', unit: 'markers per box' },
        { a: 'Pounds', b: 'Cost ($)', unit: 'dollars per pound' },
        { a: 'Minutes', b: 'Pages', unit: 'pages per minute' },
      ] as const;
      const theme = pick(rng, themes);
      const rate = difficulty === 1 ? randInt(rng, 3, 9) : difficulty === 2 ? randInt(rng, 6, 15) : randInt(rng, 8, 24);
      const x1 = randInt(rng, 2, 4);
      const x2 = x1 + randInt(rng, 2, 4);
      const x3 = x2 + randInt(rng, 2, 5);
      const askUnitRate = difficulty <= 2 && rng() < 0.5;
      const ans = askUnitRate ? rate : rate * x3;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askUnitRate
          ? `The ratio table represents a proportional relationship. What is the unit rate (${theme.unit})?`
          : `The ratio table represents a proportional relationship. Find the missing value (?) when ${theme.a} = ${x3}.`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: askUnitRate ? 'Enter unit rate' : 'Enter missing value',
        visualSpec: {
          type: 'ratio_table',
          caption: 'Constant ratio between the two quantities',
          data: {
            headers: [theme.a, theme.b],
            rows: askUnitRate
              ? [
                  [1, '?'],
                  [x1, rate * x1],
                  [x2, rate * x2],
                  [x3, rate * x3],
                ]
              : [
                  [x1, rate * x1],
                  [x2, rate * x2],
                  [x3, '?'],
                ],
          },
        },
        hints: [
          `Divide a complete row: ${rate * x1} ÷ ${x1} = ${rate} (${theme.unit}).`,
          askUnitRate ? 'The unit rate is the output value when the input equals 1.' : `Multiply the unit rate (${rate}) by ${x3}.`,
        ],
        workedSteps: [
          { title: 'Find unit rate', text: `Unit rate = ${rate * x1} ÷ ${x1} = ${rate} ${theme.unit}.` },
          {
            title: askUnitRate ? 'Read row for 1' : 'Scale to target row',
            text: askUnitRate ? `For 1 unit of ${theme.a}, ${theme.b} = ${rate}.` : `${x3} × ${rate} = ${ans}.`,
          },
          { title: 'Answer', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.RP.PERCENT_PART_WHOLE': {
      const pct = pick(rng, difficulty <= 2 ? ([10, 20, 25, 50, 75] as const) : ([15, 20, 25, 30, 40, 60, 80] as const));
      const baseUnit = pick(rng, [20, 40, 60, 80, 100, 120, 160, 200] as const);
      const whole = baseUnit;
      const part = (pct * whole) / 100;
      const findWhole = difficulty >= 3;
      const ans = findWhole ? whole : part;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: findWhole
          ? `${part} is ${pct}% of what number?`
          : `What is ${pct}% of ${whole}?`,
        promptLatex: findWhole
          ? `${pct}\\% \\text{ of } \\square = ${part}`
          : `${pct}\\% \\text{ of } ${whole}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: findWhole ? 'Enter the whole' : 'Enter the part',
        visualSpec: {
          type: 'bar_model',
          caption: `Percent bar: ${pct}% corresponds to ${findWhole ? part : '?'} out of 100% (${findWhole ? '?' : whole})`,
          data: {
            total: findWhole ? '?' : whole,
            parts: [
              { label: `${pct}% = ${findWhole ? part : '?'}`, value: pct, unknown: !findWhole },
              { label: `${100 - pct}%`, value: 100 - pct },
            ],
          },
        },
        hints: [
          'Use the percent equation: part = (percent ÷ 100) × whole.',
          findWhole ? `Divide the part (${part}) by ${pct / 100}.` : `Multiply ${pct / 100} × ${whole}.`,
        ],
        workedSteps: [
          { title: 'Convert percent to decimal', text: `${pct}% = ${pct / 100}.` },
          {
            title: findWhole ? 'Solve for whole' : 'Solve for part',
            text: findWhole ? `whole = ${part} ÷ ${pct / 100} = ${whole}.` : `part = ${pct / 100} × ${whole} = ${part}.`,
          },
          { title: 'Exact answer', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.SURFACE_AREA_PRISM': {
      const l = randInt(rng, 3, difficulty <= 2 ? 8 : 12);
      const w = randInt(rng, 2, difficulty <= 2 ? 6 : 9);
      const h = randInt(rng, 2, difficulty <= 2 ? 6 : 10);
      const unit = pick(rng, ['cm', 'm', 'in'] as const);
      const lateralOnly = difficulty === 4 && rng() < 0.45;
      const totalSA = 2 * (l * w + l * h + w * h);
      const lateralSA = 2 * h * (l + w);
      const ans = lateralOnly ? lateralSA : totalSA;
      const vol = l * w * h;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: lateralOnly
          ? `Find the LATERAL surface area (the 4 side faces, excluding top and bottom) of the rectangular prism in square ${unit}.`
          : `Find the TOTAL surface area of the rectangular prism in square ${unit}.`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\text{ ${unit}}^2`,
        inputPlaceholder: `Surface area in ${unit}²`,
        visualSpec: {
          type: 'prism_3d',
          caption: `Rectangular prism: l = ${l} ${unit}, w = ${w} ${unit}, h = ${h} ${unit}`,
          data: { l, w, h, unit },
        },
        hints: [
          lateralOnly
            ? 'Lateral surface area = perimeter of base × height = 2h(l + w).'
            : 'Total surface area adds all 6 rectangular faces: SA = 2(lw + lh + wh).',
          `Face areas: top/bottom = ${l * w}, front/back = ${l * h}, left/right = ${w * h}.`,
        ],
        workedSteps: [
          { title: 'Compute face pairs', text: `lw = ${l * w}, lh = ${l * h}, wh = ${w * h}.` },
          {
            title: 'Sum faces',
            text: lateralOnly
              ? `Lateral SA = 2(${l * h} + ${w * h}) = ${lateralSA}.`
              : `Total SA = 2(${l * w} + ${l * h} + ${w * h}) = 2(${l * w + l * h + w * h}) = ${totalSA}.`,
          },
          { title: 'Surface area', text: `${ans} ${unit}²`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'SA_COMPUTED_VOLUME',
            label: 'Computed volume instead of surface area',
            triggerValue: `${vol}`,
            feedback: 'l × w × h gives VOLUME. Surface area sums the areas of the outer flat faces!',
          },
          {
            code: 'SA_FORGOT_FACTOR_2',
            label: 'Forgot opposite faces (missing ×2)',
            triggerValue: `${ans / 2}`,
            feedback: 'Each face has a matching opposite face—remember to multiply the sum by 2!',
          },
        ],
      };
    }

    case 'MATH.PROB.COMPOUND_TREE': {
      const dependent = difficulty >= 3;
      if (!dependent) {
        const red = randInt(rng, 2, 4);
        const blue = randInt(rng, 2, 4);
        const tot1 = red + blue;
        const heads = 1;
        const tails = 1;
        const targetFirst = rng() < 0.5 ? 'Red' : 'Blue';
        const p1 = targetFirst === 'Red' ? makeRational(red, tot1) : makeRational(blue, tot1);
        const p2 = makeRational(1, 2);
        const ans = makeRational(p1.n * p2.n, p1.d * p2.d);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A bag has ${red} Red and ${blue} Blue marbles. You draw 1 marble and flip a fair coin. Using the tree diagram, find P(${targetFirst} and Heads) as a simplified fraction.`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: formatRational(ans),
          expectedLatex: formatRationalLatex(ans),
          inputPlaceholder: 'Simplified fraction (e.g. 3/10)',
          visualSpec: {
            type: 'prob_tree',
            caption: 'Multiply probabilities along the matching branch path',
            data: {
              branches: [
                {
                  label: 'Red',
                  prob: `${red}/${tot1}`,
                  children: [
                    { label: 'Heads', prob: `${heads}/2` },
                    { label: 'Tails', prob: `${tails}/2` },
                  ],
                },
                {
                  label: 'Blue',
                  prob: `${blue}/${tot1}`,
                  children: [
                    { label: 'Heads', prob: `${heads}/2` },
                    { label: 'Tails', prob: `${tails}/2` },
                  ],
                },
              ],
            },
          },
          hints: [
            'For independent events, multiply the probabilities along the tree path: P(A and B) = P(A) × P(B).',
            `Multiply ${formatRational(p1)} × 1/2 and simplify.`,
          ],
          workedSteps: [
            { title: 'Read branch probabilities', text: `P(${targetFirst}) = ${formatRational(p1)} and P(Heads) = 1/2.` },
            { title: 'Multiply along path', text: `${formatRational(p1)} × 1/2 = ${p1.n}/${p1.d * 2}.` },
            { title: 'Simplify', text: formatRational(ans), latex: formatRationalLatex(ans) },
          ],
          misconceptions: [],
        };
      }
      // Without replacement dependent tree
      const red = randInt(rng, 3, 5);
      const blue = randInt(rng, 2, 4);
      const total = red + blue;
      const askBothRed = rng() < 0.5;
      const ans = askBothRed
        ? makeRational(red * (red - 1), total * (total - 1))
        : makeRational(red * blue, total * (total - 1));
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askBothRed
          ? `A bag has ${red} Red and ${blue} Blue marbles. Two marbles are drawn WITHOUT replacement. Find P(Red, then Red) as a simplified fraction.`
          : `A bag has ${red} Red and ${blue} Blue marbles. Two marbles are drawn WITHOUT replacement. Find P(Red, then Blue) as a simplified fraction.`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: formatRational(ans),
        expectedLatex: formatRationalLatex(ans),
        inputPlaceholder: 'Simplified fraction',
        visualSpec: {
          type: 'prob_tree',
          caption: 'Without replacement: the denominator drops by 1 on the second draw',
          data: {
            branches: [
              {
                label: 'Red',
                prob: `${red}/${total}`,
                children: [
                  { label: 'Red', prob: `${red - 1}/${total - 1}` },
                  { label: 'Blue', prob: `${blue}/${total - 1}` },
                ],
              },
              {
                label: 'Blue',
                prob: `${blue}/${total}`,
                children: [
                  { label: 'Red', prob: `${red}/${total - 1}` },
                  { label: 'Blue', prob: `${blue - 1}/${total - 1}` },
                ],
              },
            ],
          },
        },
        hints: [
          `After drawing the first marble without replacement, ${total - 1} marbles remain.`,
          askBothRed
            ? `Multiply (${red}/${total}) × (${red - 1}/${total - 1}).`
            : `Multiply (${red}/${total}) × (${blue}/${total - 1}).`,
        ],
        workedSteps: [
          { title: 'First draw', text: `P(1st is Red) = ${red}/${total}.` },
          {
            title: 'Second draw (without replacement)',
            text: askBothRed ? `P(2nd is Red | 1st Red) = ${red - 1}/${total - 1}.` : `P(2nd is Blue | 1st Red) = ${blue}/${total - 1}.`,
          },
          { title: 'Multiply & simplify', text: formatRational(ans), latex: formatRationalLatex(ans) },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.DATA.SCATTER_LOBF': {
      if (difficulty <= 2) {
        const assoc = pick(rng, ['positive', 'negative', 'none'] as const);
        const pts: [number, number][] = [];
        for (let i = 1; i <= 9; i++) {
          const jitter = (rng() - 0.5) * 1.4;
          const y =
            assoc === 'positive'
              ? Math.max(0.5, Math.min(9.5, 0.85 * i + 0.8 + jitter))
              : assoc === 'negative'
                ? Math.max(0.5, Math.min(9.5, 9.5 - 0.85 * i + jitter))
                : Math.max(1, Math.min(9, 1 + rng() * 8));
          pts.push([i, Number(y.toFixed(1))]);
        }
        const correct =
          assoc === 'positive'
            ? 'Positive linear association'
            : assoc === 'negative'
              ? 'Negative linear association'
              : 'No clear association';
        const distractors = [
          'Positive linear association',
          'Negative linear association',
          'No clear association',
          'Nonlinear quadratic U-shape',
        ].filter((d) => d !== correct);
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, distractors);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Which description best matches the association shown in the scatterplot?',
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'scatter_plot',
            caption: 'Observe whether y tends to rise, fall, or scatter randomly as x increases',
            data: {
              points: pts,
              xLabel: 'Hours Studied (x)',
              yLabel: 'Quiz Score (y)',
              xMax: 10,
              yMax: 10,
              trendLine: assoc === 'positive' ? { m: 0.85, b: 0.8 } : assoc === 'negative' ? { m: -0.85, b: 9.5 } : undefined,
            },
          },
          choices,
          hints: [
            'Read the scatterplot from left to right as x increases.',
            'Upward trend = positive; downward trend = negative; random cloud = no association.',
          ],
          workedSteps: [
            { title: 'Scan left to right', text: 'Check how y changes as x increases from 1 to 9.' },
            { title: 'Match pattern', text: `The cluster shows: ${correct}.` },
            { title: 'Answer', text: correct },
          ],
          misconceptions: [],
        };
      }
      // Line of best fit prediction
      const m = pick(rng, [2, 3, 4, 5] as const);
      const b = randInt(rng, 10, 30);
      const targetX = randInt(rng, 6, 10);
      const predY = m * targetX + b;
      const pts: [number, number][] = [1, 2, 3, 4, 5, 6, 7, 8].map((x) => [
        x,
        Math.max(2, m * x + b + Math.round((rng() - 0.5) * 4)),
      ]);
      const yMax = Math.ceil((m * 10 + b + 10) / 10) * 10;
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(
        rng,
        `${predY}`,
        [`${predY + m * 2}`, `${predY - b}`, `${m + b + targetX}`]
      );
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `The dashed line of best fit is modeled by y = ${m}x + ${b}. Use the line of best fit to predict y when x = ${targetX}.`,
        promptLatex: `y = ${m}x + ${b},\\quad x = ${targetX}`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'scatter_plot',
          caption: `Line of best fit: y = ${m}x + ${b}`,
          data: { points: pts, xLabel: 'x', yLabel: 'y', xMax: 10, yMax, trendLine: { m, b } },
        },
        choices,
        hints: [`Substitute x = ${targetX} into y = ${m}x + ${b}.`],
        workedSteps: [
          { title: 'Substitute x', text: `y = ${m}(${targetX}) + ${b}.` },
          { title: 'Evaluate', text: `y = ${m * targetX} + ${b} = ${predY}.` },
          { title: 'Prediction', text: `${predY}`, latex: `${predY}` },
        ],
        misconceptions: [],
      };
    }

    // ======================== 9–12 (14 SKILLS) ========================
    case 'MATH.FUNC.DOMAIN_RANGE': {
      const kind =
        difficulty === 1 ? 'parabola_range' : difficulty === 2 ? 'sqrt_domain' : difficulty === 3 ? 'rational_domain' : 'parabola_down_range';
      if (kind === 'parabola_range' || kind === 'parabola_down_range') {
        const h = nonZeroRandInt(rng, -3, 3);
        const k = randInt(rng, -3, 3);
        const up = kind === 'parabola_range';
        const fn = (x: number) => (up ? 1 : -1) * (x - h) ** 2 + k;
        const eq = `f(x) = ${up ? '' : '-'}(x ${h >= 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2 ${k >= 0 ? `+ ${k}` : `- ${Math.abs(k)}`}`;
        const correct = up ? `y ≥ ${k}` : `y ≤ ${k}`;
        const distractors = [up ? `y ≤ ${k}` : `y ≥ ${k}`, `x ≥ ${h}`, 'All real numbers'];
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, distractors);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `What is the RANGE of the quadratic function ${eq}?`,
          promptLatex: eq,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'function_graph',
            caption: `Vertex at (${h}, ${k})`,
            data: {
              xMin: -6,
              xMax: 6,
              yMin: -6,
              yMax: 6,
              curves: [{ points: sampleCurve(fn, -6, 6, 48), color: '#087ea4', label: 'f(x)' }],
              solidPoints: [{ x: h, y: k, label: `(${h}, ${k})` }],
            },
          },
          choices,
          hints: [
            `The vertex is at (${h}, ${k}), which gives the ${up ? 'minimum' : 'maximum'} y-value.`,
            `Since the parabola opens ${up ? 'upward' : 'downward'}, all outputs are ${up ? `at least ${k}` : `at most ${k}`}.`,
          ],
          workedSteps: [
            { title: 'Locate vertex', text: `Vertex = (${h}, ${k}).` },
            { title: 'Check opening direction', text: `Opens ${up ? 'upward (a > 0)' : 'downward (a < 0)'}.` },
            { title: 'State range', text: correct },
          ],
          misconceptions: [],
        };
      }
      if (kind === 'sqrt_domain') {
        const h = nonZeroRandInt(rng, -4, 4);
        const fn = (x: number) => Math.sqrt(x - h);
        const eq = `f(x) = \\sqrt{x ${h >= 0 ? `- ${h}` : `+ ${Math.abs(h)}`}}`;
        const correct = `x ≥ ${h}`;
        const distractors = [`x ≤ ${h}`, `x ≥ ${-h}`, 'All real numbers'];
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, distractors);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `What is the DOMAIN of the square-root function shown?`,
          promptLatex: eq,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'function_graph',
            caption: `Starts at (${h}, 0) and extends right`,
            data: {
              xMin: -6,
              xMax: 6,
              yMin: -2,
              yMax: 6,
              curves: [{ points: sampleCurve(fn, h, 6, 40), color: '#087ea4', label: 'f(x)' }],
              solidPoints: [{ x: h, y: 0, label: `(${h}, 0)` }],
            },
          },
          choices,
          hints: [`The expression under the square root must be ≥ 0: x ${h >= 0 ? `- ${h}` : `+ ${Math.abs(h)}`} ≥ 0.`],
          workedSteps: [
            { title: 'Set radicand ≥ 0', text: `x − (${h}) ≥ 0.` },
            { title: 'Solve inequality', text: `x ≥ ${h}.` },
            { title: 'Domain', text: correct },
          ],
          misconceptions: [],
        };
      }
      // Rational domain restriction
      const a = nonZeroRandInt(rng, -4, 4);
      const eq = `f(x) = \\frac{1}{x ${a >= 0 ? `- ${a}` : `+ ${Math.abs(a)}`}}`;
      const correct = `All real numbers except x = ${a}`;
      const distractors = [`All real numbers except x = ${-a}`, `x ≥ ${a}`, 'All real numbers'];
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'What is the DOMAIN of this rational function?',
        promptLatex: eq,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'function_graph',
          caption: `Vertical asymptote at x = ${a}`,
          data: {
            xMin: -6,
            xMax: 6,
            yMin: -6,
            yMax: 6,
            curves: [
              { points: sampleCurve((x) => 1 / (x - a), -6, a - 0.18, 24), color: '#087ea4', label: 'f(x)' },
              { points: sampleCurve((x) => 1 / (x - a), a + 0.18, 6, 24), color: '#087ea4' },
            ],
          },
        },
        choices,
        hints: ['A rational function is undefined wherever its denominator equals 0.'],
        workedSteps: [
          { title: 'Set denominator = 0', text: `x − (${a}) = 0 ⇒ x = ${a}.` },
          { title: 'Exclude restriction', text: `x cannot equal ${a}.` },
          { title: 'Domain', text: correct },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.FUNC.EXPONENTIAL': {
      const isDecay = difficulty >= 3 && rng() < 0.5;
      const a = isDecay ? pick(rng, [64, 80, 96, 128, 160, 200] as const) : pick(rng, [3, 4, 5, 6, 10, 12] as const);
      const t = randInt(rng, 2, difficulty <= 2 ? 3 : 4);
      const base = isDecay ? 0.5 : pick(rng, [2, 3] as const);
      const ans = isDecay ? a / 2 ** t : a * base ** t;
      const baseLatex = isDecay ? '\\left(\\frac{1}{2}\\right)' : `${base}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isDecay
          ? `A substance starts at ${a} grams and halves every hour: y = ${a}(1/2)^t. How many grams remain after t = ${t} hours?`
          : `A population starts at ${a} and multiplies by ${base} each period: y = ${a}·${base}^t. What is the population at t = ${t}?`,
        promptLatex: `y = ${a} \\cdot ${baseLatex}^{${t}}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter exact value',
        visualSpec: {
          type: 'function_graph',
          caption: isDecay ? 'Exponential decay curve' : 'Exponential growth curve',
          data: {
            xMin: 0,
            xMax: t + 1,
            yMin: 0,
            yMax: Math.max(a * 1.2, ans * 1.15),
            curves: [{ points: sampleCurve((x) => a * base ** x, 0, t + 0.4, 30), color: '#087ea4', label: `y = ${a}·b^t` }],
            solidPoints: [{ x: 0, y: a, label: `(0, ${a})` }],
          },
        },
        hints: [
          'Evaluate the exponent first before multiplying by the initial value a.',
          isDecay ? `(1/2)^${t} = 1/${2 ** t}. Multiply by ${a}.` : `${base}^${t} = ${base ** t}. Multiply by ${a}.`,
        ],
        workedSteps: [
          { title: 'Compute power', text: isDecay ? `(1/2)^${t} = 1/${2 ** t}.` : `${base}^${t} = ${base ** t}.` },
          { title: 'Multiply by initial value', text: `${a} × ${isDecay ? `1/${2 ** t}` : base ** t} = ${ans}.` },
          { title: 'Answer', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'EXP_LINEAR_MULT',
            label: 'Multiplied by t instead of raising to power t',
            triggerValue: `${a * base * t}`,
            feedback: 'Exponential functions use repeated multiplication (b^t), not b × t!',
          },
        ],
      };
    }

    case 'MATH.FUNC.QUAD_FORMULA_NONMONIC': {
      // Construct clean non-monic (p*x - r1)(x - r2) = p*x^2 - (p*r2 + r1)*x + r1*r2
      const p = pick(rng, [2, 3, 4] as const);
      const r1 = nonZeroRandInt(rng, -5, 5);
      let r2 = nonZeroRandInt(rng, -4, 4);
      if (r1 === p * r2) r2 += 1;
      const A = p;
      const B = -(p * r2 + r1);
      const C = r1 * r2;
      const disc = B * B - 4 * A * C;
      const askDiscriminant = difficulty <= 2;
      const rootA = makeRational(r1, p);
      const rootB = makeRational(r2, 1);
      const largerRoot = rootA.n / rootA.d >= rootB.n / rootB.d ? rootA : rootB;
      const eqStr = `${A}x^2 ${B >= 0 ? `+ ${B}x` : `- ${Math.abs(B)}x`} ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`} = 0`;
      const ansStr = askDiscriminant ? `${disc}` : formatRational(largerRoot);
      const ansLatex = askDiscriminant ? `${disc}` : formatRationalLatex(largerRoot);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askDiscriminant
          ? 'Find the discriminant Δ = b² − 4ac of the quadratic equation.'
          : 'Solve the non-monic quadratic equation using factoring or the quadratic formula. Enter the LARGER root (as an integer or simplified fraction).',
        promptLatex: eqStr,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: ansStr,
        expectedLatex: ansLatex,
        inputPlaceholder: askDiscriminant ? 'Enter Δ = b² − 4ac' : 'Enter larger root (e.g. 3/2)',
        visualSpec: {
          type: 'function_graph',
          caption: `Parabola y = ${A}x² ${B >= 0 ? `+ ${B}x` : `- ${Math.abs(B)}x`} ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`,
          data: {
            xMin: -6,
            xMax: 6,
            yMin: -12,
            yMax: 12,
            curves: [{ points: sampleCurve((x) => A * x * x + B * x + C, -6, 6, 48), color: '#087ea4', label: 'y = ax²+bx+c' }],
          },
        },
        hints: [
          `Identify a = ${A}, b = ${B}, c = ${C}.`,
          askDiscriminant
            ? `Compute (${B})² − 4(${A})(${C}).`
            : `Use x = (-b ± √(b² − 4ac)) / (2a), where √Δ = ${Math.round(Math.sqrt(disc))}.`,
        ],
        workedSteps: [
          { title: 'Compute discriminant', text: `Δ = (${B})² − 4(${A})(${C}) = ${B * B} − ${4 * A * C} = ${disc}.` },
          {
            title: askDiscriminant ? 'Discriminant result' : 'Apply quadratic formula',
            text: askDiscriminant
              ? `Since Δ = ${disc} > 0, there are 2 real rational roots.`
              : `x = (${-B} ± ${Math.round(Math.sqrt(disc))}) / ${2 * A} gives x = ${formatRational(rootA)} and x = ${formatRational(rootB)}.`,
          },
          { title: 'Final answer', text: ansStr, latex: ansLatex },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.FUNC.TRANSFORMATIONS': {
      const h = nonZeroRandInt(rng, -4, 4);
      const k = nonZeroRandInt(rng, -4, 4);
      const reflect = difficulty >= 3 && rng() < 0.5;
      const stretch = difficulty === 4 ? 2 : 1;
      const a = (reflect ? -1 : 1) * stretch;
      const hDir = h > 0 ? `right ${h}` : `left ${Math.abs(h)}`;
      const kDir = k > 0 ? `up ${k}` : `down ${Math.abs(k)}`;
      const extra =
        a === -2
          ? 'reflected over x-axis, vertically stretched by 2, '
          : a === -1
            ? 'reflected over x-axis, '
            : a === 2
              ? 'vertically stretched by 2, '
              : '';
      const correct = `${extra}shifted ${hDir} and ${kDir}`;
      const oppH = h > 0 ? `left ${h}` : `right ${Math.abs(h)}`;
      const oppK = k > 0 ? `down ${k}` : `up ${Math.abs(k)}`;
      const distractors = [
        `${extra}shifted ${oppH} and ${kDir}`,
        `${extra}shifted ${hDir} and ${oppK}`,
        `${extra}shifted ${oppH} and ${oppK}`,
      ];
      const eq = `g(x) = ${a === 1 ? '' : a === -1 ? '-' : a}(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2 ${k > 0 ? `+ ${k}` : `- ${Math.abs(k)}`}`;
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `How is the parent graph f(x) = x² (dashed) transformed to produce g(x) (solid)?`,
        promptLatex: eq,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'function_graph',
          caption: 'Dashed: parent f(x) = x² · Solid: transformed g(x)',
          data: {
            xMin: -6,
            xMax: 6,
            yMin: -6,
            yMax: 6,
            curves: [
              { points: sampleCurve((x) => x * x, -3, 3, 30), color: '#94a3b8', dashed: true, label: 'f(x)=x²' },
              { points: sampleCurve((x) => a * (x - h) ** 2 + k, -6, 6, 48), color: '#087ea4', label: 'g(x)' },
            ],
            solidPoints: [{ x: h, y: k, label: `(${h}, ${k})` }],
          },
        },
        choices,
        hints: [
          'In a·f(x − h) + k, watch the sign on h: (x − 3) shifts RIGHT 3; (x + 3) shifts LEFT 3.',
          'The outer constant +k shifts up/down directly; negative a reflects across the x-axis.',
        ],
        workedSteps: [
          { title: 'Read h and k', text: `h = ${h} (${hDir}), k = ${k} (${kDir}).` },
          { title: 'Check leading factor a', text: `a = ${a}${reflect ? ' (reflection across x-axis)' : ''}${stretch > 1 ? ' (vertical stretch by 2)' : ''}.` },
          { title: 'Transformation', text: correct },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.FUNC.INVERSE': {
      // Pick clean linear functions whose inverses have exact integer/clean linear form:
      // f(x) = (1/m)x + b  =>  f^-1(x) = m*x - m*b   (or m=1: f(x) = x + b => f^-1(x) = x - b)
      const invSlope =
        difficulty === 1 ? 1 : difficulty === 2 ? pick(rng, [-1, 2] as const) : pick(rng, [2, 3, -2, 4] as const);
      const b = nonZeroRandInt(rng, -4, 4);
      const invConst = -invSlope * b;
      const fLatex =
        invSlope === 1
          ? `f(x) = x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`
          : invSlope === -1
            ? `f(x) = -x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`
            : `f(x) = ${invSlope < 0 ? '-' : ''}\\frac{1}{${Math.abs(invSlope)}}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`;
      const expectedAnswer = formatLinear(invSlope, invConst, 'x');
      const expectedLatex = formatLinearLatex(invSlope, invConst, 'x');
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Find the inverse function f⁻¹(x). Write your answer as a simplified linear expression in x.',
        promptLatex: fLatex,
        answerContract: 'LINEAR_EXPRESSION_V1',
        variable: 'x',
        expectedAnswer,
        expectedLatex: `f^{-1}(x) = ${expectedLatex}`,
        inputPlaceholder: 'e.g. 2x - 6',
        visualSpec: {
          type: 'function_graph',
          caption: 'The inverse graph reflects f(x) across the dashed line y = x',
          data: {
            xMin: -6,
            xMax: 6,
            yMin: -6,
            yMax: 6,
            curves: [
              { points: [[-6, -6], [6, 6]], color: '#94a3b8', dashed: true, label: 'y = x' },
              { points: sampleCurve((x) => x / invSlope + b, -6, 6, 20), color: '#087ea4', label: 'f(x)' },
              { points: sampleCurve((x) => invSlope * x + invConst, -6, 6, 20), color: '#059669', label: 'f⁻¹(x)' },
            ],
          },
        },
        hints: [
          'Step 1: Replace f(x) with y, then swap x and y.',
          'Step 2: Solve the swapped equation for y.',
        ],
        workedSteps: [
          { title: 'Swap x and y', text: `x = (1/${invSlope})y ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}.` },
          { title: 'Isolate y', text: `Subtract ${b}, then multiply both sides by ${invSlope}: y = ${expectedAnswer}.` },
          { title: 'Inverse rule', text: `f⁻¹(x) = ${expectedAnswer}`, latex: `f^{-1}(x) = ${expectedLatex}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.TRIG.UNIT_CIRCLE': {
      const angles = [
        { deg: 0, rad: '0', sin: '0', cos: '1', tan: '0' },
        { deg: 30, rad: '\\frac{\\pi}{6}', sin: '1/2', cos: '√3/2', tan: '√3/3' },
        { deg: 45, rad: '\\frac{\\pi}{4}', sin: '√2/2', cos: '√2/2', tan: '1' },
        { deg: 60, rad: '\\frac{\\pi}{3}', sin: '√3/2', cos: '1/2', tan: '√3' },
        { deg: 90, rad: '\\frac{\\pi}{2}', sin: '1', cos: '0', tan: 'Undefined' },
        { deg: 120, rad: '\\frac{2\\pi}{3}', sin: '√3/2', cos: '-1/2', tan: '-√3' },
        { deg: 135, rad: '\\frac{3\\pi}{4}', sin: '√2/2', cos: '-√2/2', tan: '-1' },
        { deg: 150, rad: '\\frac{5\\pi}{6}', sin: '1/2', cos: '-√3/2', tan: '-√3/3' },
        { deg: 180, rad: '\\pi', sin: '0', cos: '-1', tan: '0' },
        { deg: 210, rad: '\\frac{7\\pi}{6}', sin: '-1/2', cos: '-√3/2', tan: '√3/3' },
        { deg: 225, rad: '\\frac{5\\pi}{4}', sin: '-√2/2', cos: '-√2/2', tan: '1' },
        { deg: 240, rad: '\\frac{4\\pi}{3}', sin: '-√3/2', cos: '-1/2', tan: '√3' },
        { deg: 270, rad: '\\frac{3\\pi}{2}', sin: '-1', cos: '0', tan: 'Undefined' },
        { deg: 300, rad: '\\frac{5\\pi}{3}', sin: '-√3/2', cos: '1/2', tan: '-√3' },
        { deg: 315, rad: '\\frac{7\\pi}{4}', sin: '-√2/2', cos: '√2/2', tan: '-1' },
        { deg: 330, rad: '\\frac{11\\pi}{6}', sin: '-1/2', cos: '√3/2', tan: '-√3/3' },
      ];
      const pool = difficulty === 1 ? angles.slice(0, 5) : difficulty === 2 ? angles.slice(0, 9) : angles;
      const item = pick(rng, pool);
      const fn = difficulty === 1 ? pick(rng, ['sin', 'cos'] as const) : pick(rng, ['sin', 'cos', 'tan'] as const);
      const useRadians = difficulty >= 3;
      const correct = item[fn];
      const valuePool = ['0', '1', '-1', '1/2', '-1/2', '√2/2', '-√2/2', '√3/2', '-√3/2', '√3', '-√3', '√3/3', '-√3/3'];
      const distractors = valuePool.filter((v) => v !== correct).slice(0, 3);
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Use the unit circle to find the exact value of ${fn}(${useRadians ? 'θ' : `${item.deg}°`}).`,
        promptLatex: `\\${fn}\\left(${useRadians ? item.rad : `${item.deg}^\\circ`}\\right)`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'unit_circle',
          caption: 'On the unit circle, cos θ = x, sin θ = y, and tan θ = y/x',
          data: { degrees: item.deg, angleLabel: `${item.deg}°` },
        },
        choices,
        hints: [
          'Remember: (cos θ, sin θ) are the (x, y) coordinates on the unit circle.',
          'Check the quadrant sign (ASTC: All, Sin, Tan, Cos positive in Q1–Q4).',
        ],
        workedSteps: [
          { title: 'Locate terminal point', text: `At ${item.deg}°, cos θ = ${item.cos} and sin θ = ${item.sin}.` },
          { title: 'Evaluate trig ratio', text: `${fn}(${item.deg}°) = ${correct}.` },
          { title: 'Exact value', text: correct },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.TRIG.SINE_COSINE_LAW': {
      const useCosine = difficulty >= 2 && rng() < 0.65;
      if (useCosine) {
        // Exact integer Eisenstein triples for 60° (c² = a²+b²-ab) and 120° (c² = a²+b²+ab)
        const triples60: readonly [number, number, number][] = [
          [3, 8, 7],
          [5, 8, 7],
          [7, 15, 13],
          [8, 15, 13],
        ];
        const triples120: readonly [number, number, number][] = [
          [3, 5, 7],
          [7, 8, 13],
          [5, 16, 19],
        ];
        const is120 = difficulty >= 3 && rng() < 0.5;
        const [a0, b0, c0] = pick(rng, is120 ? triples120 : triples60);
        const scale = difficulty === 4 ? pick(rng, [2, 3] as const) : 1;
        const a = a0 * scale;
        const b = b0 * scale;
        const c = c0 * scale;
        const ang = is120 ? 120 : 60;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `In triangle ABC, side a = ${a}, side b = ${b}, and the included angle C = ${ang}°. Use the Law of Cosines to find the exact length of side c.`,
          promptLatex: `c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos(${ang}^\\circ)`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${c}`,
          expectedLatex: `${c}`,
          inputPlaceholder: 'Enter exact side length c',
          visualSpec: {
            type: 'triangle',
            caption: `Oblique triangle: a = ${a}, b = ${b}, ∠C = ${ang}° (cos ${ang}° = ${is120 ? '-1/2' : '1/2'})`,
            data: {
              a: `a = ${a}`,
              b: `b = ${b}`,
              c: 'c = ?',
              angleC: `${ang}°`,
            },
          },
          hints: [
            `Law of Cosines: c² = a² + b² − 2ab cos(C).`,
            `Use exact value cos(${ang}°) = ${is120 ? '-1/2' : '1/2'}.`,
          ],
          workedSteps: [
            { title: 'Substitute into Law of Cosines', text: `c² = ${a}² + ${b}² − 2(${a})(${b})(${is120 ? '-1/2' : '1/2'}).` },
            { title: 'Simplify', text: `c² = ${a * a} + ${b * b} ${is120 ? '+' : '−'} ${a * b} = ${c * c}.` },
            { title: 'Take square root', text: `c = √${c * c} = ${c}.`, latex: `${c}` },
          ],
          misconceptions: [
            {
              code: 'COS_FORGOT_SQRT',
              label: 'Forgot final square root',
              triggerValue: `${c * c}`,
              feedback: `${c * c} is c²! Take the square root to find side c.`,
            },
          ],
        };
      }
      // Exact Law of Sines: a / sin(30°) = b / sin(B) with exact sin B ratio
      const a = randInt(rng, 4, 10) * 2;
      const sinBRat = pick(rng, [
        { label: '0.6', num: 3, den: 5 },
        { label: '0.75', num: 3, den: 4 },
        { label: '0.8', num: 4, den: 5 },
      ] as const);
      // b = a * sinB / sin(30°) = 2 * a * num / den
      const bRat = makeRational(2 * a * sinBRat.num, sinBRat.den);
      const bStr = formatRational(bRat);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `In triangle ABC, side a = ${a}, ∠A = 30° (sin 30° = 0.5), and sin(B) = ${sinBRat.label}. Use the Law of Sines to find side b.`,
        promptLatex: `\\frac{a}{\\sin A} = \\frac{b}{\\sin B}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: bStr,
        expectedLatex: formatRationalLatex(bRat),
        inputPlaceholder: 'Enter exact length b',
        visualSpec: {
          type: 'triangle',
          caption: `Law of Sines: a = ${a}, ∠A = 30°, sin(B) = ${sinBRat.label}`,
          data: { a: `a = ${a}`, b: 'b = ?', c: 'c', angleA: '30°' },
        },
        hints: [
          'Set up a / sin(30°) = b / sin(B).',
          `Since sin(30°) = 1/2, b = 2 × ${a} × ${sinBRat.label}.`,
        ],
        workedSteps: [
          { title: 'Apply Law of Sines', text: `${a} / 0.5 = b / ${sinBRat.label}.` },
          { title: 'Solve for b', text: `b = ${2 * a} × (${sinBRat.num}/${sinBRat.den}) = ${bStr}.` },
          { title: 'Exact side length', text: bStr, latex: formatRationalLatex(bRat) },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.ALG.SEQ_SERIES': {
      const isGeom = difficulty === 2 || difficulty === 4;
      const isSeries = difficulty >= 3;
      if (!isGeom) {
        const a1 = randInt(rng, 2, 12);
        const d = randInt(rng, 2, 7);
        const n = isSeries ? randInt(rng, 5, 10) : randInt(rng, 6, 15);
        const an = a1 + (n - 1) * d;
        const sn = (n * (a1 + an)) / 2;
        const ans = isSeries ? sn : an;
        const first4 = [0, 1, 2, 3].map((i) => a1 + i * d);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: isSeries
            ? `Find the sum S_${n} of the first ${n} terms of the arithmetic series: ${first4.join(' + ')} + ...`
            : `Find the ${n}th term (a_${n}) of the arithmetic sequence: ${first4.join(', ')}, ...`,
          promptLatex: isSeries ? `S_{${n}} = \\sum_{k=1}^{${n}} (${a1} + ${d}(k-1))` : `a_1 = ${a1},\\; d = ${d},\\; a_{${n}} = ?`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: isSeries ? 'Enter partial sum' : 'Enter nth term',
          visualSpec: {
            type: 'bar_chart',
            caption: `First 4 terms of arithmetic sequence (a₁ = ${a1}, d = ${d})`,
            data: {
              title: 'Sequence Terms',
              bars: first4.map((v, i) => ({ label: `a${i + 1}`, value: v })),
            },
          },
          hints: [
            `Common difference d = ${d}.`,
            isSeries ? `First find a_${n} = ${an}, then use S_n = n(a₁ + a_n) / 2.` : `Use a_n = a₁ + (n − 1)d.`,
          ],
          workedSteps: [
            { title: 'Find nth term', text: `a_${n} = ${a1} + (${n} − 1)(${d}) = ${an}.` },
            {
              title: isSeries ? 'Sum first n terms' : 'Verify term',
              text: isSeries ? `S_${n} = ${n}(${a1} + ${an})/2 = ${sn}.` : `The ${n}th term is ${an}.`,
            },
            { title: 'Answer', text: `${ans}`, latex: `${ans}` },
          ],
          misconceptions: [],
        };
      }
      // Geometric sequence or finite geometric series
      const a1 = randInt(rng, 2, 5);
      const r = pick(rng, [2, 3] as const);
      const n = isSeries ? (r === 2 ? randInt(rng, 4, 6) : randInt(rng, 3, 5)) : randInt(rng, 5, 6);
      const an = a1 * r ** (n - 1);
      const sn = (a1 * (r ** n - 1)) / (r - 1);
      const ans = isSeries ? sn : an;
      const first4 = [0, 1, 2, 3].map((i) => a1 * r ** i);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isSeries
          ? `Find the sum S_${n} of the first ${n} terms of the geometric series: ${first4.join(' + ')} + ...`
          : `Find the ${n}th term (a_${n}) of the geometric sequence: ${first4.join(', ')}, ...`,
        promptLatex: isSeries ? `S_{${n}} = ${a1}\\frac{${r}^{${n}} - 1}{${r} - 1}` : `a_n = ${a1} \\cdot ${r}^{n-1},\\; n = ${n}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: isSeries ? 'Enter finite sum' : 'Enter nth term',
        visualSpec: {
          type: 'bar_chart',
          caption: `First 4 terms of geometric sequence (a₁ = ${a1}, r = ${r})`,
          data: {
            title: 'Geometric Sequence Terms',
            bars: first4.map((v, i) => ({ label: `a${i + 1}`, value: v })),
          },
        },
        hints: [
          `Common ratio r = ${first4[1]} ÷ ${first4[0]} = ${r}.`,
          isSeries ? `Use S_n = a₁(r^n − 1) / (r − 1).` : `Use a_n = a₁ · r^(n − 1).`,
        ],
        workedSteps: [
          { title: 'Identify a₁ and r', text: `a₁ = ${a1}, r = ${r}.` },
          {
            title: isSeries ? 'Apply geometric sum formula' : 'Apply geometric term formula',
            text: isSeries ? `S_${n} = ${a1}(${r ** n} − 1) / (${r} − 1) = ${sn}.` : `a_${n} = ${a1} × ${r}^${n - 1} = ${an}.`,
          },
          { title: 'Answer', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.PROB.CONDITIONAL_COMB': {
      const isCombinatorics = difficulty <= 2;
      if (isCombinatorics) {
        const isPerm = difficulty === 2 && rng() < 0.45;
        const n = randInt(rng, 5, 9);
        const r = randInt(rng, 2, 3);
        const ans = isPerm ? nPr(n, r) : nCr(n, r);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: isPerm
            ? `From ${n} runners, how many different ways can 1st${r >= 2 ? ', 2nd' : ''}${r === 3 ? ', and 3rd' : ''} place be awarded (order matters)?`
            : `From a club of ${n} students, how many different committees of ${r} students can be chosen (order does NOT matter)?`,
          promptLatex: isPerm ? `_{${n}}P_{${r}}` : `\\binom{${n}}{${r}} = _{${n}}C_{${r}}`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: 'Enter count',
          visualSpec: {
            type: 'ratio_table',
            caption: isPerm ? 'Permutation: order matters (nPr)' : 'Combination: order does not matter (nCr)',
            data: {
              headers: ['Parameter', 'Value'],
              rows: [
                ['Total items (n)', n],
                ['Chosen (r)', r],
                ['Order matters?', isPerm ? 'Yes (nPr)' : 'No (nCr)'],
              ],
            },
          },
          hints: [
            isPerm ? `nPr = n! / (n − r)!` : `nCr = n! / (r!(n − r)!)`,
            `Compute the top ${r} factors starting from ${n}${isPerm ? '.' : ` and divide by ${r}!.`}`,
          ],
          workedSteps: [
            { title: 'Choose formula', text: isPerm ? `Order matters → permutation P(${n}, ${r}).` : `Order does not matter → combination C(${n}, ${r}).` },
            { title: 'Evaluate', text: isPerm ? `P(${n}, ${r}) = ${ans}.` : `C(${n}, ${r}) = ${nPr(n, r)} / ${r === 2 ? 2 : 6} = ${ans}.` },
            { title: 'Total ways', text: `${ans}`, latex: `${ans}` },
          ],
          misconceptions: [
            {
              code: 'COMB_PERM_SWAP',
              label: isPerm ? 'Used combinations instead of permutations' : 'Used permutations instead of combinations',
              triggerValue: `${isPerm ? nCr(n, r) : nPr(n, r)}`,
              feedback: isPerm
                ? 'Positions (1st, 2nd, 3rd) mean order matters—do not divide by r!'
                : 'A committee has no ranked roles—divide by r! so duplicate orderings are not double-counted.',
            },
          ],
        };
      }
      // Conditional probability P(A | B) from two-way counts
      const ab = randInt(rng, 6, 18);
      const aNotB = randInt(rng, 4, 14);
      const notAB = randInt(rng, 6, 18);
      const notANotB = randInt(rng, 4, 14);
      const totalB = ab + notAB;
      const ansRat = makeRational(ab, totalB);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `From the survey table, find the conditional probability P(Plays Sports | In Band) as a simplified fraction.`,
        promptLatex: `P(\\text{Sports} \\mid \\text{Band}) = \\frac{P(\\text{Sports} \\cap \\text{Band})}{P(\\text{Band})}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: formatRational(ansRat),
        expectedLatex: formatRationalLatex(ansRat),
        inputPlaceholder: 'Simplified fraction',
        visualSpec: {
          type: 'ratio_table',
          caption: 'Restrict the denominator to the given condition (In Band)',
          data: {
            headers: ['Category', 'In Band | Not in Band'],
            rows: [
              ['Plays Sports', `${ab}  |  ${aNotB}`],
              ['No Sports', `${notAB}  |  ${notANotB}`],
            ],
          },
        },
        hints: [
          'Given "In Band", restrict your sample space to only the "In Band" column.',
          `Divide (Sports AND Band = ${ab}) by (Total In Band = ${ab} + ${notAB} = ${totalB}).`,
        ],
        workedSteps: [
          { title: 'Find condition total', text: `Total students In Band = ${ab} + ${notAB} = ${totalB}.` },
          { title: 'Form conditional ratio', text: `P(Sports | Band) = ${ab}/${totalB}.` },
          { title: 'Simplify', text: formatRational(ansRat), latex: formatRationalLatex(ansRat) },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.DATA.NORMAL_SD': {
      const mean = pick(rng, [50, 70, 80, 100, 120] as const);
      const sd = pick(rng, [4, 5, 8, 10, 15] as const);
      if (difficulty <= 2) {
        const z = pick(rng, [-2, -1, 1, 2, 3] as const);
        const xVal = mean + z * sd;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A normal distribution has mean μ = ${mean} and standard deviation σ = ${sd}. Find the z-score for x = ${xVal}.`,
          promptLatex: `z = \\frac{x - \\mu}{\\sigma} = \\frac{${xVal} - ${mean}}{${sd}}`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${z}`,
          expectedLatex: `${z}`,
          inputPlaceholder: 'Enter z-score',
          visualSpec: {
            type: 'normal_curve',
            caption: `Mean μ = ${mean}, standard deviation σ = ${sd}`,
            data: { mean, sd, shadeFromZ: Math.min(0, z), shadeToZ: Math.max(0, z) },
          },
          hints: ['Use z = (x − μ) / σ.', 'Positive z means above the mean; negative z means below the mean.'],
          workedSteps: [
            { title: 'Subtract mean', text: `x − μ = ${xVal} − ${mean} = ${xVal - mean}.` },
            { title: 'Divide by σ', text: `(${xVal - mean}) ÷ ${sd} = ${z}.` },
            { title: 'z-score', text: `z = ${z}`, latex: `${z}` },
          ],
          misconceptions: [
            {
              code: 'ZSCORE_SIGN_FLIP',
              label: 'Reversed x − μ',
              triggerValue: `${-z}`,
              feedback: 'Always compute (x − μ), not (μ − x)!',
            },
          ],
        };
      }
      // 68-95-99.7 empirical rule regions
      const regions = [
        { fromZ: -1, toZ: 1, pct: '68', desc: 'within 1 standard deviation of the mean' },
        { fromZ: -2, toZ: 2, pct: '95', desc: 'within 2 standard deviations of the mean' },
        { fromZ: 0, toZ: 1, pct: '34', desc: 'between μ and μ + 1σ' },
        { fromZ: 0, toZ: 2, pct: '47.5', desc: 'between μ and μ + 2σ' },
        { fromZ: 1, toZ: 3.5, pct: '16', desc: 'above μ + 1σ' },
        { fromZ: -3.5, toZ: 1, pct: '84', desc: 'below μ + 1σ' },
      ] as const;
      const reg = pick(rng, regions);
      const loVal = mean + reg.fromZ * sd;
      const hiVal = mean + reg.toZ * sd;
      const prompt =
        reg.toZ > 3
          ? `Using the 68–95–99.7 empirical rule, approximately what PERCENT of data lies ABOVE ${loVal}? (Enter the number without %)`
          : reg.fromZ < -3
            ? `Using the 68–95–99.7 empirical rule, approximately what PERCENT of data lies BELOW ${hiVal}? (Enter the number without %)`
            : `Using the 68–95–99.7 empirical rule, approximately what PERCENT of data lies between ${loVal} and ${hiVal}? (Enter the number without %)`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: reg.pct,
        expectedLatex: `${reg.pct}\\%`,
        inputPlaceholder: 'Enter percent (e.g. 68 or 34)',
        visualSpec: {
          type: 'normal_curve',
          caption: `Shaded region: ${reg.desc} (μ = ${mean}, σ = ${sd})`,
          data: { mean, sd, shadeFromZ: reg.fromZ, shadeToZ: reg.toZ },
        },
        hints: [
          'Empirical rule: 68% within ±1σ, 95% within ±2σ, 99.7% within ±3σ.',
          'The normal curve is symmetric around the mean μ (50% on each side).',
        ],
        workedSteps: [
          { title: 'Convert bounds to z-scores', text: `The shaded interval corresponds to ${reg.desc}.` },
          { title: 'Apply empirical rule', text: `By symmetry of the 68–95–99.7 rule, the shaded area is ${reg.pct}%.` },
          { title: 'Percentage', text: `${reg.pct}%`, latex: `${reg.pct}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.CALC.LIMITS_INTRO': {
      if (difficulty === 1) {
        const a = nonZeroRandInt(rng, -3, 3);
        const m = nonZeroRandInt(rng, 1, 4);
        const c = randInt(rng, -5, 5);
        const ans = m * a * a + c;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Evaluate the limit by direct substitution.',
          promptLatex: `\\lim_{x \\to ${a}} \\left(${m}x^2 ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`}\\right)`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: 'Enter limit value',
          visualSpec: {
            type: 'function_graph',
            caption: `Continuous polynomial approaching x = ${a}`,
            data: {
              xMin: -5,
              xMax: 5,
              yMin: Math.min(-6, ans - 4),
              yMax: Math.max(6, ans + 4),
              curves: [{ points: sampleCurve((x) => m * x * x + c, -5, 5, 40), color: '#087ea4', label: 'f(x)' }],
              solidPoints: [{ x: a, y: ans, label: `(${a}, ${ans})` }],
            },
          },
          hints: [`Polynomials are continuous everywhere—substitute x = ${a} directly.`],
          workedSteps: [
            { title: 'Direct substitution', text: `Substitute x = ${a}: ${m}(${a})² ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`}.` },
            { title: 'Simplify', text: `${m * a * a} ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = ${ans}.` },
            { title: 'Limit', text: `${ans}`, latex: `${ans}` },
          ],
          misconceptions: [],
        };
      }
      if (difficulty <= 3) {
        // Removable 0/0 discontinuity: (x^2 - a^2)/(x - a) -> 2a, or (x-a)(x+b)/(x-a) -> a+b
        const a = nonZeroRandInt(rng, -4, 4);
        const b = difficulty === 2 ? a : nonZeroRandInt(rng, -4, 5);
        const B = b - a;
        const C = -a * b;
        const ans = a + b;
        const numLatex =
          B === 0
            ? `x^2 ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`
            : `x^2 ${B > 0 ? `+ ${B}x` : `- ${Math.abs(B)}x`} ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`;
        const denLatex = `x ${a >= 0 ? `- ${a}` : `+ ${Math.abs(a)}`}`;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Evaluate the limit by factoring and cancelling the removable 0/0 discontinuity.',
          promptLatex: `\\lim_{x \\to ${a}} \\frac{${numLatex}}{${denLatex}}`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: 'Enter limit value',
          visualSpec: {
            type: 'function_graph',
            caption: `Open hole at x = ${a}; the limit is the y-value the line approaches`,
            data: {
              xMin: -6,
              xMax: 6,
              yMin: Math.min(-6, ans - 5),
              yMax: Math.max(6, ans + 5),
              curves: [{ points: sampleCurve((x) => x + b, -6, 6, 20), color: '#087ea4', label: 'y = x + b (hole)' }],
              openCircles: [[a, ans]],
            },
          },
          hints: [
            `Direct substitution gives 0/0, so factor the numerator as (x − ${a})(x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}).`,
            `Cancel the common factor (x − ${a}), then substitute x = ${a}.`,
          ],
          workedSteps: [
            { title: 'Factor numerator', text: `Factor into (${denLatex})(x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}).` },
            { title: 'Cancel common factor', text: `For x ≠ ${a}, the expression simplifies to x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}.` },
            { title: 'Evaluate limit', text: `${a} + (${b}) = ${ans}.`, latex: `${ans}` },
          ],
          misconceptions: [],
        };
      }
      // Limit at infinity: (p*x^2 + q*x) / (s*x^2 + t) -> p/s
      const p = randInt(rng, 2, 12);
      const s = pick(rng, [2, 3, 4] as const);
      const q = nonZeroRandInt(rng, -5, 5);
      const t = randInt(rng, 1, 9);
      const ansRat = makeRational(p, s);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Evaluate the limit at infinity (horizontal asymptote). Write your answer as an exact integer or simplified fraction.',
        promptLatex: `\\lim_{x \\to \\infty} \\frac{${p}x^2 ${q >= 0 ? `+ ${q}x` : `- ${Math.abs(q)}x`}}{${s}x^2 + ${t}}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: formatRational(ansRat),
        expectedLatex: formatRationalLatex(ansRat),
        inputPlaceholder: 'Enter exact limit',
        visualSpec: {
          type: 'function_graph',
          caption: 'Approaches the ratio of leading coefficients as x → ∞',
          data: {
            xMin: 0,
            xMax: 12,
            yMin: 0,
            yMax: Math.ceil(p / s) + 3,
            curves: [
              { points: sampleCurve((x) => (p * x * x + q * x) / (s * x * x + t), 0.2, 12, 40), color: '#087ea4', label: 'f(x)' },
              { points: [[0, p / s], [12, p / s]], color: '#d97706', dashed: true, label: `y = ${formatRational(ansRat)}` },
            ],
          },
        },
        hints: ['When numerator and denominator have the same highest degree, divide the leading coefficients.'],
        workedSteps: [
          { title: 'Divide by x²', text: `Divide every term by x²: (${p} + ${q}/x) / (${s} + ${t}/x²).` },
          { title: 'Let x → ∞', text: `Terms with 1/x and 1/x² go to 0, leaving ${p}/${s}.` },
          { title: 'Simplify', text: formatRational(ansRat), latex: formatRationalLatex(ansRat) },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.CALC.CHAIN_PRODUCT_RULE': {
      const useProduct = difficulty >= 3 && rng() < 0.5;
      if (!useProduct) {
        // Chain rule: f(x) = (m*x + b)^n, find f'(a)
        const m = pick(rng, [2, 3, -2] as const);
        const b = nonZeroRandInt(rng, -3, 3);
        const n = difficulty === 1 ? 2 : 3;
        const a = randInt(rng, 0, 2);
        const inner = m * a + b;
        const ans = n * inner ** (n - 1) * m;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Use the Chain Rule to find f′(${a}) for the composite function shown.`,
          promptLatex: `f(x) = (${m}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`})^{${n}},\\quad f'(${a}) = ?`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: `Enter f'(${a})`,
          visualSpec: {
            type: 'function_graph',
            caption: `Slope of tangent line to f(x) at x = ${a}`,
            data: {
              xMin: -3,
              xMax: 4,
              yMin: -10,
              yMax: 15,
              curves: [{ points: sampleCurve((x) => (m * x + b) ** n, -3, 4, 40), color: '#087ea4', label: 'f(x)' }],
              solidPoints: [{ x: a, y: inner ** n, label: `x = ${a}` }],
            },
          },
          hints: [
            `Chain Rule: d/dx [u^${n}] = ${n}·u^${n - 1} · u′.`,
            `Outer derivative times inner derivative (${m}): f′(x) = ${n * m}(${m}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`})^${n - 1}.`,
          ],
          workedSteps: [
            { title: 'Apply Chain Rule', text: `f′(x) = ${n}(${m}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`})^${n - 1} · (${m}).` },
            { title: `Substitute x = ${a}`, text: `f′(${a}) = ${n * m}(${inner})^${n - 1}.` },
            { title: 'Exact slope', text: `${ans}`, latex: `${ans}` },
          ],
          misconceptions: [
            {
              code: 'CHAIN_FORGOT_INNER',
              label: 'Forgot to multiply by inner derivative',
              triggerValue: `${n * inner ** (n - 1)}`,
              feedback: `Don't forget the Chain Rule factor! Multiply by the inner derivative (${m}).`,
            },
          ],
        };
      }
      // Product rule: f(x) = (p*x + q)(x^2 + r), find f'(a)
      const p = randInt(rng, 1, 3);
      const q = nonZeroRandInt(rng, -3, 3);
      const r = randInt(rng, 1, 4);
      const a = randInt(rng, 1, 2);
      // u = p*x + q, u' = p; v = x^2 + r, v' = 2x
      const uVal = p * a + q;
      const vVal = a * a + r;
      const ans = p * vVal + uVal * (2 * a);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Use the Product Rule to evaluate f′(${a}).`,
        promptLatex: `f(x) = (${p === 1 ? '' : p}x ${q >= 0 ? `+ ${q}` : `- ${Math.abs(q)}`})(x^2 + ${r}),\\quad f'(${a}) = ?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: `Enter f'(${a})`,
        visualSpec: {
          type: 'function_graph',
          caption: `Product function f(x) at x = ${a}`,
          data: {
            xMin: -3,
            xMax: 4,
            yMin: -10,
            yMax: 25,
            curves: [{ points: sampleCurve((x) => (p * x + q) * (x * x + r), -3, 4, 40), color: '#087ea4', label: 'f(x)' }],
            solidPoints: [{ x: a, y: uVal * vVal, label: `x = ${a}` }],
          },
        },
        hints: [
          'Product Rule: (uv)′ = u′v + uv′.',
          `At x = ${a}: u = ${uVal}, u′ = ${p}, v = ${vVal}, v′ = ${2 * a}.`,
        ],
        workedSteps: [
          { title: 'Identify u, v and derivatives', text: `u(${a}) = ${uVal}, u′(${a}) = ${p}; v(${a}) = ${vVal}, v′(${a}) = ${2 * a}.` },
          { title: 'Apply u′v + uv′', text: `(${p})(${vVal}) + (${uVal})(${2 * a}) = ${p * vVal} + ${uVal * 2 * a}.` },
          { title: 'Exact derivative', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'PROD_MULT_DERIVS',
            label: 'Multiplied u′ × v′ directly',
            triggerValue: `${p * 2 * a}`,
            feedback: 'The derivative of a product is NOT u′·v′! Use the Product Rule: u′v + uv′.',
          },
        ],
      };
    }

    case 'MATH.CALC.INTEGRALS_INTRO': {
      if (difficulty <= 2) {
        // ∫_0^b (2*m*x + c) dx = m*b^2 + c*b (guaranteed integer!)
        const m = randInt(rng, 1, 3);
        const c = randInt(rng, 1, 5);
        const b = randInt(rng, 2, 4);
        const ans = m * b * b + c * b;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Evaluate the definite integral (exact area under the linear curve).',
          promptLatex: `\\int_{0}^{${b}} (${2 * m}x + ${c})\\,dx`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: 'Enter exact integral value',
          visualSpec: {
            type: 'function_graph',
            caption: `Shaded area under y = ${2 * m}x + ${c} from x = 0 to x = ${b}`,
            data: {
              xMin: 0,
              xMax: b + 1,
              yMin: 0,
              yMax: 2 * m * b + c + 3,
              curves: [{ points: sampleCurve((x) => 2 * m * x + c, 0, b + 0.5, 20), color: '#087ea4', label: `y = ${2 * m}x + ${c}` }],
              shadedArea: { points: sampleCurve((x) => 2 * m * x + c, 0, b, 16) },
            },
          },
          hints: [
            `Antiderivative of ${2 * m}x + ${c} is F(x) = ${m}x² + ${c}x.`,
            `Evaluate F(${b}) − F(0).`,
          ],
          workedSteps: [
            { title: 'Find antiderivative', text: `F(x) = ${m}x² + ${c}x.` },
            { title: 'Apply Fundamental Theorem', text: `F(${b}) − F(0) = (${m}(${b})² + ${c}(${b})) − 0 = ${m * b * b} + ${c * b}.` },
            { title: 'Exact integral', text: `${ans}`, latex: `${ans}` },
          ],
          misconceptions: [],
        };
      }
      // Quadratic definite integral: ∫_a^b (3*k*x^2 + 2*m*x) dx = [k*x^3 + m*x^2]_a^b
      const k = randInt(rng, 1, 2);
      const m = randInt(rng, 1, 3);
      const a = difficulty === 3 ? 0 : 1;
      const b = randInt(rng, a + 2, a + 3);
      const F = (x: number) => k * x ** 3 + m * x ** 2;
      const ans = F(b) - F(a);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Evaluate the definite integral using the power rule for antiderivatives.',
        promptLatex: `\\int_{${a}}^{${b}} (${3 * k}x^2 + ${2 * m}x)\\,dx`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter exact integral value',
        visualSpec: {
          type: 'function_graph',
          caption: `Shaded area under y = ${3 * k}x² + ${2 * m}x on [${a}, ${b}]`,
          data: {
            xMin: 0,
            xMax: b + 1,
            yMin: 0,
            yMax: 3 * k * b * b + 2 * m * b + 4,
            curves: [{ points: sampleCurve((x) => 3 * k * x * x + 2 * m * x, 0, b + 0.3, 30), color: '#087ea4', label: 'f(x)' }],
            shadedArea: { points: sampleCurve((x) => 3 * k * x * x + 2 * m * x, a, b, 24) },
          },
        },
        hints: [
          `Antiderivative: F(x) = ${k === 1 ? '' : k}x³ + ${m === 1 ? '' : m}x².`,
          `Compute F(${b}) − F(${a}).`,
        ],
        workedSteps: [
          { title: 'Antiderivative', text: `F(x) = ${k}x³ + ${m}x².` },
          { title: 'Evaluate bounds', text: `F(${b}) = ${F(b)} and F(${a}) = ${F(a)}.` },
          { title: 'Subtract', text: `${F(b)} − ${F(a)} = ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.VEC.COMPONENTS_MAG': {
      const triples = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [8, 15, 17],
        [9, 12, 15],
      ] as const;
      if (difficulty <= 2) {
        const [a, b, mag] = pick(rng, triples);
        const sx = difficulty === 2 && rng() < 0.5 ? -1 : 1;
        const sy = difficulty === 2 && rng() < 0.5 ? -1 : 1;
        const vx = a * sx;
        const vy = b * sy;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Find the exact magnitude ‖v‖ of the 2D vector v = ⟨${vx}, ${vy}⟩.`,
          promptLatex: `\\vec{v} = \\langle ${vx},\\; ${vy} \\rangle,\\quad \\|\\vec{v}\\| = ?`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${mag}`,
          expectedLatex: `${mag}`,
          inputPlaceholder: 'Enter exact magnitude',
          visualSpec: {
            type: 'vector_grid',
            caption: `Vector v = ⟨${vx}, ${vy}⟩ with horizontal and vertical components`,
            data: { vectors: [{ x: vx, y: vy, label: 'v', color: '#087ea4' }] },
          },
          hints: ['Magnitude formula: ‖v‖ = √(v_x² + v_y²).', `Square both components: (${vx})² + (${vy})² = ${mag * mag}.`],
          workedSteps: [
            { title: 'Square components', text: `(${vx})² + (${vy})² = ${vx * vx} + ${vy * vy} = ${mag * mag}.` },
            { title: 'Take square root', text: `‖v‖ = √${mag * mag} = ${mag}.` },
            { title: 'Magnitude', text: `${mag}`, latex: `${mag}` },
          ],
          misconceptions: [
            {
              code: 'VEC_SUM_COMPONENTS',
              label: 'Added components instead of Pythagorean theorem',
              triggerValue: `${Math.abs(vx) + Math.abs(vy)}`,
              feedback: 'Use the Pythagorean theorem √(x² + y²), not |x| + |y|!',
            },
          ],
        };
      }
      // Dot product u · v (d3) or magnitude of u + v (d4)
      if (difficulty === 3) {
        const ux = nonZeroRandInt(rng, -5, 5);
        const uy = nonZeroRandInt(rng, -5, 5);
        const vx = nonZeroRandInt(rng, -5, 5);
        const vy = nonZeroRandInt(rng, -5, 5);
        const dot = ux * vx + uy * vy;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Compute the dot product u · v for u = ⟨${ux}, ${uy}⟩ and v = ⟨${vx}, ${vy}⟩.`,
          promptLatex: `\\langle ${ux},\\; ${uy} \\rangle \\cdot \\langle ${vx},\\; ${vy} \\rangle`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${dot}`,
          expectedLatex: `${dot}`,
          inputPlaceholder: 'Enter scalar dot product',
          visualSpec: {
            type: 'vector_grid',
            caption: `u = ⟨${ux}, ${uy}⟩ (blue) and v = ⟨${vx}, ${vy}⟩ (green)`,
            data: {
              vectors: [
                { x: ux, y: uy, label: 'u', color: '#087ea4' },
                { x: vx, y: vy, label: 'v', color: '#059669' },
              ],
            },
          },
          hints: ['Dot product: u · v = u_x·v_x + u_y·v_y (the result is a single scalar number).'],
          workedSteps: [
            { title: 'Multiply matching components', text: `(${ux})(${vx}) = ${ux * vx} and (${uy})(${vy}) = ${uy * vy}.` },
            { title: 'Add products', text: `${ux * vx} + (${uy * vy}) = ${dot}.` },
            { title: 'Dot product', text: `${dot}`, latex: `${dot}` },
          ],
          misconceptions: [],
        };
      }
      // Resultant vector magnitude ‖u + v‖ where u + v is a Pythagorean triple
      const [rx, ry, mag] = pick(rng, triples);
      const ux = randInt(rng, 1, rx - 1);
      const uy = randInt(rng, 1, ry - 1);
      const vx = rx - ux;
      const vy = ry - uy;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Given u = ⟨${ux}, ${uy}⟩ and v = ⟨${vx}, ${vy}⟩, find the exact magnitude ‖u + v‖ of the resultant vector.`,
        promptLatex: `\\vec{u} = \\langle ${ux},\\; ${uy} \\rangle,\\; \\vec{v} = \\langle ${vx},\\; ${vy} \\rangle,\\quad \\|\\vec{u} + \\vec{v}\\| = ?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${mag}`,
        expectedLatex: `${mag}`,
        inputPlaceholder: 'Enter resultant magnitude',
        visualSpec: {
          type: 'vector_grid',
          caption: 'First add matching components, then find the magnitude',
          data: {
            vectors: [
              { x: ux, y: uy, label: 'u', color: '#087ea4' },
              { x: vx, y: vy, label: 'v', color: '#059669' },
            ],
          },
        },
        hints: [`Add components first: u + v = ⟨${ux} + ${vx}, ${uy} + ${vy}⟩ = ⟨${rx}, ${ry}⟩.`, `Then compute √(${rx}² + ${ry}²).`],
        workedSteps: [
          { title: 'Add components', text: `u + v = ⟨${rx}, ${ry}⟩.` },
          { title: 'Compute magnitude', text: `√(${rx}² + ${ry}²) = √${mag * mag} = ${mag}.` },
          { title: 'Resultant magnitude', text: `${mag}`, latex: `${mag}` },
        ],
        misconceptions: [],
      };
    }

    default:
      return null;
  }
}
