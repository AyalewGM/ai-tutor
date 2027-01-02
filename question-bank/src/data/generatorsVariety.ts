import {
  formatRadical,
  formatRadicalLatex,
  formatRational,
  formatRationalLatex,
  makeRational,
  nonZeroRandInt,
  pick,
  randInt,
} from '../lib/math';
import type { GeneratedProblem } from '../types/bank';
import { buildShuffledChoices, type GeneratorContext } from './generatorsK5';

/**
 * Expanded procedural templates for the 9 existing families flagged for deeper
 * generator variety (B.16, G.11, G.19, G.20, G.22, B.14, K.1, K.2, K.5).
 * Returns null ~45% of the time so the original templates in generators.ts
 * remain active and overall variety strictly multiplies.
 */
export function buildExpandedVarietyProblem(ctx: GeneratorContext): GeneratedProblem | null {
  const { skill, seed, difficulty, mode, rng, id } = ctx;

  // Only intercept the 9 targeted families; roll deterministically to blend new + original templates
  const targeted = new Set([
    'MATH.ALG.CODING.PSEUDOCODE',
    'MATH.GEO.TRIG.RATIO',
    'MATH.GEO.SPECIAL.RIGHT',
    'MATH.GEO.COMPOSITE.2D',
    'MATH.GEO.COMPOSITE.3D',
    'MATH.ALG.POLY.DIV_MONOMIAL',
    'MATH.EARLY.TENFRAME.COUNT',
    'MATH.GEO.POLYGON.SIDES',
    'MATH.EARLY.NUMBERLINE.ID',
  ]);
  if (!targeted.has(skill.familyCode)) return null;
  if (rng() < 0.42) return null;

  switch (skill.familyCode) {
    // 1. B.16 — Pseudocode: while-loop, modulo filter, step-2 loop, nested/accumulator
    case 'MATH.ALG.CODING.PSEUDOCODE': {
      const tpl = pick(rng, ['while_countdown', 'if_even_sum', 'step2_linear', 'nested_count'] as const);
      if (tpl === 'while_countdown') {
        const start = randInt(rng, 14, 28);
        const dec = pick(rng, [3, 4, 5] as const);
        const limit = randInt(rng, 2, 6);
        let x = start;
        let steps = 0;
        while (x > limit) {
          x -= dec;
          steps++;
        }
        const askSteps = difficulty >= 3 && rng() < 0.5;
        const ans = askSteps ? steps : x;
        const lines = [
          `x ← ${start}`,
          `count ← 0`,
          `WHILE x > ${limit}:`,
          `    x ← x − ${dec}`,
          `    count ← count + 1`,
          `END WHILE`,
          askSteps ? `OUTPUT count` : `OUTPUT x`,
        ];
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(
          rng,
          `${ans}`,
          [`${ans + 1}`, `${Math.max(0, ans - dec)}`, `${ans + dec}`]
        );
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Trace the WHILE loop pseudocode step by step. What value is displayed by OUTPUT?',
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'pseudocode',
            caption: 'Trace x and count on each iteration until the condition becomes FALSE',
            data: { lines },
          },
          choices,
          hints: [
            `Keep subtracting ${dec} from x as long as x > ${limit}.`,
            'Stop immediately once x ≤ ' + limit + '.',
          ],
          workedSteps: [
            { title: 'Trace iterations', text: `Start at x = ${start}. Subtract ${dec} repeatedly (${steps} iterations).` },
            { title: 'Check loop exit', text: `Loop stops when x = ${x} (since ${x} ≤ ${limit}), count = ${steps}.` },
            { title: 'Output', text: `${ans}`, latex: `${ans}` },
          ],
          misconceptions: [],
        };
      }
      if (tpl === 'if_even_sum') {
        const n = randInt(rng, 5, 8);
        const targetEven = rng() < 0.5;
        let total = 0;
        for (let i = 1; i <= n; i++) {
          if (targetEven ? i % 2 === 0 : i % 2 === 1) total += i;
        }
        const fullSum = (n * (n + 1)) / 2;
        const lines = [
          `total ← 0`,
          `FOR i ← 1 TO ${n}:`,
          `    IF i MOD 2 = ${targetEven ? 0 : 1} THEN`,
          `        total ← total + i`,
          `    END IF`,
          `END FOR`,
          `OUTPUT total`,
        ];
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(
          rng,
          `${total}`,
          [`${fullSum}`, `${fullSum - total}`, `${total + n}`]
        );
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Trace this loop with a MOD conditional branch. What is the final OUTPUT?',
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'pseudocode',
            caption: 'i MOD 2 gives the remainder when i is divided by 2',
            data: { lines },
          },
          choices,
          hints: [
            `i MOD 2 = ${targetEven ? '0 selects EVEN numbers' : '1 selects ODD numbers'} from 1 to ${n}.`,
            'Add only the values of i that satisfy the IF condition.',
          ],
          workedSteps: [
            {
              title: 'Filter matching i',
              text: `Matching values: ${Array.from({ length: n }, (_, k) => k + 1).filter((v) => (targetEven ? v % 2 === 0 : v % 2 === 1)).join(', ')}.`,
            },
            { title: 'Accumulate total', text: `Sum = ${total}.` },
            { title: 'Output', text: `${total}`, latex: `${total}` },
          ],
          misconceptions: [],
        };
      }
      if (tpl === 'step2_linear') {
        const start = randInt(rng, 2, 7);
        const mult = pick(rng, [2, 3] as const);
        const add = randInt(rng, 1, 5);
        const iters = randInt(rng, 3, 4);
        let val = start;
        for (let i = 0; i < iters; i++) val = val * mult + add;
        const lines = [
          `v ← ${start}`,
          `FOR step ← 1 TO ${iters}:`,
          `    v ← ${mult} * v + ${add}`,
          `END FOR`,
          `OUTPUT v`,
        ];
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(
          rng,
          `${val}`,
          [`${start + iters * (mult + add)}`, `${Math.round((val - add) / mult)}`, `${val + add}`]
        );
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Trace the recursive update inside the FOR loop. What is displayed by OUTPUT?',
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'pseudocode',
            caption: `Update v using the newest value on every pass (${iters} iterations)`,
            data: { lines },
          },
          choices,
          hints: [`Start at v = ${start} and apply v ← ${mult}·v + ${add} exactly ${iters} times.`],
          workedSteps: [
            { title: 'Run loop step by step', text: `Start v = ${start}; after ${iters} passes of (${mult}v + ${add}), v = ${val}.` },
            { title: 'Output', text: `${val}`, latex: `${val}` },
          ],
          misconceptions: [],
        };
      }
      // Nested loop counter
      const outer = randInt(rng, 2, 4);
      const inner = randInt(rng, 3, 5);
      const inc = pick(rng, [1, 2, 3] as const);
      const total = outer * inner * inc;
      const lines = [
        `sum ← 0`,
        `FOR r ← 1 TO ${outer}:`,
        `    FOR c ← 1 TO ${inner}:`,
        `        sum ← sum + ${inc}`,
        `    END FOR`,
        `END FOR`,
        `OUTPUT sum`,
      ];
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(
        rng,
        `${total}`,
        [`${(outer + inner) * inc}`, `${outer * inner}`, `${total + inc}`]
      );
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Trace the nested FOR loops. What is the final value of sum?',
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'pseudocode',
          caption: 'The inner loop runs completely for EACH pass of the outer loop',
          data: { lines },
        },
        choices,
        hints: [`The inner statement executes ${outer} × ${inner} = ${outer * inner} times.`],
        workedSteps: [
          { title: 'Count total passes', text: `${outer} outer passes × ${inner} inner passes = ${outer * inner} total updates.` },
          { title: 'Multiply by increment', text: `${outer * inner} × ${inc} = ${total}.` },
          { title: 'Output', text: `${total}`, latex: `${total}` },
        ],
        misconceptions: [],
      };
    }

    // 2. G.11 — Right-triangle trig: exact Pythagorean triple ratios & scaled legs
    case 'MATH.GEO.TRIG.RATIO': {
      const triples = [
        { opp: 5, adj: 12, hyp: 13 },
        { opp: 8, adj: 15, hyp: 17 },
        { opp: 7, adj: 24, hyp: 25 },
        { opp: 9, adj: 12, hyp: 15 },
        { opp: 6, adj: 8, hyp: 10 },
      ] as const;
      const base = pick(rng, triples);
      const swap = rng() < 0.5;
      const opp = swap ? base.adj : base.opp;
      const adj = swap ? base.opp : base.adj;
      const hyp = base.hyp;
      const ratioType = pick(rng, ['sin', 'cos', 'tan'] as const);
      const ansRat =
        ratioType === 'sin'
          ? makeRational(opp, hyp)
          : ratioType === 'cos'
            ? makeRational(adj, hyp)
            : makeRational(opp, adj);
      const ansStr = formatRational(ansRat);
      const swappedRat =
        ratioType === 'sin'
          ? makeRational(adj, hyp)
          : ratioType === 'cos'
            ? makeRational(opp, hyp)
            : makeRational(adj, opp);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `In the right triangle shown, opposite = ${opp}, adjacent = ${adj}, and hypotenuse = ${hyp} relative to angle θ. Find the exact simplified fraction for ${ratioType}(θ).`,
        promptLatex: `\\${ratioType}(\\theta) = ?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: ansStr,
        expectedLatex: formatRationalLatex(ansRat),
        inputPlaceholder: 'Simplified fraction (e.g. 8/17)',
        visualSpec: {
          type: 'right_triangle',
          caption: `SOH-CAH-TOA relative to angle θ (opp = ${opp}, adj = ${adj}, hyp = ${hyp})`,
          data: {
            legA: `${opp}`,
            legB: `${adj}`,
            hyp: `${hyp}`,
            angleLabel: 'θ',
          },
        },
        hints: [
          'SOH-CAH-TOA: sin θ = opp/hyp, cos θ = adj/hyp, tan θ = opp/adj.',
          `Substitute opp = ${opp}, adj = ${adj}, hyp = ${hyp}, then reduce.`,
        ],
        workedSteps: [
          {
            title: 'Identify ratio',
            text:
              ratioType === 'sin'
                ? `sin(θ) = opposite / hypotenuse = ${opp}/${hyp}.`
                : ratioType === 'cos'
                  ? `cos(θ) = adjacent / hypotenuse = ${adj}/${hyp}.`
                  : `tan(θ) = opposite / adjacent = ${opp}/${adj}.`,
          },
          { title: 'Simplify fraction', text: ansStr, latex: formatRationalLatex(ansRat) },
        ],
        misconceptions: [
          {
            code: 'TRIG_SWAPPED_OPP_ADJ',
            label: 'Swapped opposite and adjacent sides',
            triggerValue: formatRational(swappedRat),
            feedback: 'Double-check which side is OPPOSITE angle θ and which side is ADJACENT to angle θ.',
          },
        ],
      };
    }

    // 3. G.19 — Special right triangles: reverse & geometric contexts (square diagonal, equilateral altitude)
    case 'MATH.GEO.SPECIAL.RIGHT': {
      const variant = pick(rng, ['sq_diag', 'eq_alt', 'rev_45_hyp', 'rev_30_long'] as const);
      if (variant === 'sq_diag') {
        const s = randInt(rng, 3, 12);
        const ans = formatRadical({ coeff: s, radicand: 2 });
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A square has side length ${s}. Its diagonal divides it into two 45°–45°–90° triangles. Find the exact length of the diagonal in simplest radical form.`,
          answerContract: 'EXACT_RADICAL_V1',
          expectedAnswer: ans,
          expectedLatex: formatRadicalLatex({ coeff: s, radicand: 2 }),
          inputPlaceholder: 'e.g. 5sqrt(2)',
          visualSpec: {
            type: 'right_triangle',
            caption: `45°–45°–90° half-square with legs ${s} and ${s}`,
            data: { legA: `${s}`, legB: `${s}`, hyp: 'd = ?', angleLabel: '45°' },
          },
          hints: ['In a 45°–45°–90° triangle, hypotenuse = leg × √2.'],
          workedSteps: [
            { title: 'Recognize 45–45–90', text: `The diagonal is the hypotenuse of an isosceles right triangle with leg ${s}.` },
            { title: 'Multiply by √2', text: `d = ${s}√2.`, latex: formatRadicalLatex({ coeff: s, radicand: 2 }) },
          ],
          misconceptions: [],
        };
      }
      if (variant === 'eq_alt') {
        const half = randInt(rng, 2, 10);
        const side = half * 2;
        const ans = formatRadical({ coeff: half, radicand: 3 });
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `An equilateral triangle has side length ${side}. Its altitude splits it into two 30°–60°–90° triangles. Find the exact length of the altitude in simplest radical form.`,
          answerContract: 'EXACT_RADICAL_V1',
          expectedAnswer: ans,
          expectedLatex: formatRadicalLatex({ coeff: half, radicand: 3 }),
          inputPlaceholder: 'e.g. 4sqrt(3)',
          visualSpec: {
            type: 'right_triangle',
            caption: `30°–60°–90° half-equilateral triangle: base = ${half}, hypotenuse = ${side}`,
            data: { legA: 'h = ?', legB: `${half}`, hyp: `${side}`, angleLabel: '60°' },
          },
          hints: [`Short leg = ${side} ÷ 2 = ${half}. Long leg (altitude) = short leg × √3.`],
          workedSteps: [
            { title: 'Find short leg', text: `Half the base is ${side} ÷ 2 = ${half}.` },
            { title: 'Multiply by √3', text: `Altitude h = ${half}√3.`, latex: formatRadicalLatex({ coeff: half, radicand: 3 }) },
          ],
          misconceptions: [],
        };
      }
      if (variant === 'rev_45_hyp') {
        const k = randInt(rng, 2, 9);
        const hyp = 2 * k;
        const ans = formatRadical({ coeff: k, radicand: 2 });
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A 45°–45°–90° right triangle has hypotenuse ${hyp}. Find the exact length of each leg (rationalize the denominator).`,
          answerContract: 'EXACT_RADICAL_V1',
          expectedAnswer: ans,
          expectedLatex: formatRadicalLatex({ coeff: k, radicand: 2 }),
          inputPlaceholder: 'e.g. 3sqrt(2)',
          visualSpec: {
            type: 'right_triangle',
            caption: `45°–45°–90° triangle with hypotenuse ${hyp}`,
            data: { legA: 'x', legB: 'x', hyp: `${hyp}`, angleLabel: '45°' },
          },
          hints: [`Divide hypotenuse by √2: ${hyp}/√2 = (${hyp}√2)/2 = ${k}√2.`],
          workedSteps: [
            { title: 'Divide by √2', text: `leg = ${hyp} / √2.` },
            { title: 'Rationalize', text: `(${hyp}√2) / 2 = ${k}√2.`, latex: formatRadicalLatex({ coeff: k, radicand: 2 }) },
          ],
          misconceptions: [],
        };
      }
      // rev_30_long: long leg = 3k => short leg = k*sqrt(3)
      const k = randInt(rng, 2, 7);
      const longLeg = 3 * k;
      const ans = formatRadical({ coeff: k, radicand: 3 });
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `In a 30°–60°–90° right triangle, the side opposite 60° (long leg) has length ${longLeg}. Find the exact length of the short leg opposite 30°.`,
        answerContract: 'EXACT_RADICAL_V1',
        expectedAnswer: ans,
        expectedLatex: formatRadicalLatex({ coeff: k, radicand: 3 }),
        inputPlaceholder: 'e.g. 2sqrt(3)',
        visualSpec: {
          type: 'right_triangle',
          caption: `30°–60°–90° triangle with long leg = ${longLeg}`,
          data: { legA: `${longLeg}`, legB: 'x', hyp: '2x', angleLabel: '60°' },
        },
        hints: [`Divide the long leg by √3 and rationalize: ${longLeg}/√3 = (${longLeg}√3)/3 = ${k}√3.`],
        workedSteps: [
          { title: 'Divide by √3', text: `short leg = ${longLeg} / √3.` },
          { title: 'Rationalize', text: `(${longLeg}√3) / 3 = ${k}√3.`, latex: formatRadicalLatex({ coeff: k, radicand: 3 }) },
        ],
        misconceptions: [],
      };
    }

    // 4. G.20 — Composite 2D figures: frame/border cutout, house gable, L-shape perimeter
    case 'MATH.GEO.COMPOSITE.2D': {
      const variant = pick(rng, ['cutout_frame', 'house_gable', 'l_perimeter'] as const);
      const unit = pick(rng, ['cm', 'm'] as const);
      if (variant === 'cutout_frame') {
        const outerW = randInt(rng, 10, 18);
        const outerH = randInt(rng, 8, 14);
        const innerW = randInt(rng, 3, outerW - 4);
        const innerH = randInt(rng, 3, outerH - 4);
        const ans = outerW * outerH - innerW * innerH;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A rectangular wooden board measures ${outerW} ${unit} by ${outerH} ${unit} with a smaller ${innerW} ${unit} by ${innerH} ${unit} rectangular window cut out of the center. Find the remaining shaded area in ${unit}².`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}\\text{ ${unit}}^2`,
          inputPlaceholder: `Shaded area in ${unit}²`,
          visualSpec: {
            type: 'composite_2d',
            caption: `Outer rectangle (${outerW} × ${outerH}) minus inner cutout (${innerW} × ${innerH})`,
            data: { variant: 'cutout', w: outerW, h: outerH, cutW: innerW, cutH: innerH, unit },
          },
          hints: ['Subtract the cutout rectangle area from the outer rectangle area.'],
          workedSteps: [
            { title: 'Outer area', text: `${outerW} × ${outerH} = ${outerW * outerH} ${unit}².` },
            { title: 'Inner cutout area', text: `${innerW} × ${innerH} = ${innerW * innerH} ${unit}².` },
            { title: 'Subtract', text: `${outerW * outerH} − ${innerW * innerH} = ${ans} ${unit}².`, latex: `${ans}` },
          ],
          misconceptions: [
            {
              code: 'COMP_ADDED_CUTOUT',
              label: 'Added cutout instead of subtracting',
              triggerValue: `${outerW * outerH + innerW * innerH}`,
              feedback: 'The inner window is removed (cut out), so subtract its area instead of adding!',
            },
          ],
        };
      }
      if (variant === 'house_gable') {
        const w = randInt(rng, 6, 14);
        const rectH = randInt(rng, 4, 10);
        const triH = randInt(rng, 2, 4) * 2; // even for exact integer triangle area
        const rectA = w * rectH;
        const triA = (w * triH) / 2;
        const ans = rectA + triA;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A pentagon house front consists of a ${w} ${unit} × ${rectH} ${unit} rectangle topped by a triangle of base ${w} ${unit} and height ${triH} ${unit}. Find the total area in ${unit}².`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}\\text{ ${unit}}^2`,
          inputPlaceholder: `Total area in ${unit}²`,
          visualSpec: {
            type: 'composite_2d',
            caption: `Rectangle (${w} × ${rectH}) + triangle (base ${w}, height ${triH})`,
            data: { variant: 'rect_tri', w, h: rectH, triH, unit },
          },
          hints: ['Total area = (base × rectHeight) + ½(base × triHeight).'],
          workedSteps: [
            { title: 'Rectangle area', text: `${w} × ${rectH} = ${rectA}.` },
            { title: 'Triangle roof area', text: `½ × ${w} × ${triH} = ${triA}.` },
            { title: 'Add areas', text: `${rectA} + ${triA} = ${ans} ${unit}².`, latex: `${ans}` },
          ],
          misconceptions: [
            {
              code: 'COMP_TRI_FORGOT_HALF',
              label: 'Forgot ½ in triangle area',
              triggerValue: `${rectA + w * triH}`,
              feedback: 'Remember that triangle area is ½ × base × height!',
            },
          ],
        };
      }
      // L-shape perimeter
      const W = randInt(rng, 10, 18);
      const H = randInt(rng, 8, 16);
      const cutW = randInt(rng, 3, W - 4);
      const cutH = randInt(rng, 3, H - 4);
      const perim = 2 * (W + H); // Neat property: L-shape perimeter equals bounding rectangle perimeter!
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `An L-shaped floor plan fits inside a ${W} ${unit} by ${H} ${unit} rectangle with a ${cutW} ${unit} by ${cutH} ${unit} corner notch removed. Find the PERIMETER around the outside of the L-shape in ${unit}.`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${perim}`,
        expectedLatex: `${perim}\\text{ ${unit}}`,
        inputPlaceholder: `Perimeter in ${unit}`,
        visualSpec: {
          type: 'composite_2d',
          caption: `L-shape bounding ${W} × ${H} with ${cutW} × ${cutH} notch`,
          data: { variant: 'l_shape', w: W, h: H, cutW, cutH, unit },
        },
        hints: [
          'Find all 6 outer edge lengths around the L-shape and add them.',
          `The two inner notch edges have the same total horizontal & vertical length as the missing corner!`,
        ],
        workedSteps: [
          { title: 'List all 6 sides', text: `${W} + ${H} + ${W - cutW} + ${cutH} + ${cutW} + ${H - cutH}.` },
          { title: 'Sum perimeter', text: `Total perimeter = 2(${W} + ${H}) = ${perim} ${unit}.`, latex: `${perim}` },
        ],
        misconceptions: [],
      };
    }

    // 5. G.22 — Composite 3D solids: stacked rectangular prisms & hollow prism cutout
    case 'MATH.GEO.COMPOSITE.3D': {
      const unit = pick(rng, ['cm', 'm'] as const);
      const hollow = rng() < 0.5;
      if (hollow) {
        const L = randInt(rng, 8, 12);
        const W = randInt(rng, 6, 10);
        const H = randInt(rng, 4, 8);
        const innerL = randInt(rng, 2, L - 4);
        const innerW = randInt(rng, 2, W - 3);
        const outerV = L * W * H;
        const holeV = innerL * innerW * H;
        const ans = outerV - holeV;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A solid rectangular block (${L} × ${W} × ${H} ${unit}) has a rectangular channel (${innerL} × ${innerW} × ${H} ${unit}) cut straight through it. Find the remaining volume in ${unit}³.`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}\\text{ ${unit}}^3`,
          inputPlaceholder: `Volume in ${unit}³`,
          visualSpec: {
            type: 'prism_3d',
            caption: `Outer block ${L}×${W}×${H} minus inner channel ${innerL}×${innerW}×${H}`,
            data: { l: L, w: W, h: H, unit },
          },
          hints: ['Subtract the inner cutout prism volume from the outer prism volume.'],
          workedSteps: [
            { title: 'Outer volume', text: `${L} × ${W} × ${H} = ${outerV} ${unit}³.` },
            { title: 'Cutout volume', text: `${innerL} × ${innerW} × ${H} = ${holeV} ${unit}³.` },
            { title: 'Remaining volume', text: `${outerV} − ${holeV} = ${ans} ${unit}³.`, latex: `${ans}` },
          ],
          misconceptions: [
            {
              code: 'COMP3D_ADDED_HOLE',
              label: 'Added hole volume instead of subtracting',
              triggerValue: `${outerV + holeV}`,
              feedback: 'The channel is hollow (removed), so subtract its volume from the outer block.',
            },
          ],
        };
      }
      // Two stacked prisms (stepped pedestal)
      const l1 = randInt(rng, 6, 10);
      const w1 = randInt(rng, 4, 8);
      const h1 = randInt(rng, 2, 5);
      const l2 = randInt(rng, 3, l1 - 2);
      const w2 = randInt(rng, 2, w1 - 1);
      const h2 = randInt(rng, 3, 6);
      const v1 = l1 * w1 * h1;
      const v2 = l2 * w2 * h2;
      const ans = v1 + v2;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A two-tier pedestal is built from a bottom rectangular prism (${l1} × ${w1} × ${h1} ${unit}) with a smaller prism (${l2} × ${w2} × ${h2} ${unit}) stacked on top. Find the total volume in ${unit}³.`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\text{ ${unit}}^3`,
        inputPlaceholder: `Total volume in ${unit}³`,
        visualSpec: {
          type: 'prism_3d',
          caption: `Base prism ${l1}×${w1}×${h1} plus top prism ${l2}×${w2}×${h2}`,
          data: { l: l1, w: w1, h: h1 + h2, unit },
        },
        hints: ['Compute each prism volume separately (l × w × h), then add them.'],
        workedSteps: [
          { title: 'Bottom prism', text: `${l1} × ${w1} × ${h1} = ${v1} ${unit}³.` },
          { title: 'Top prism', text: `${l2} × ${w2} × ${h2} = ${v2} ${unit}³.` },
          { title: 'Sum volumes', text: `${v1} + ${v2} = ${ans} ${unit}³.`, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    // 6. B.14 — Polynomial division: 3-term trinomial ÷ monomial, negative divisor, exact binomial division
    case 'MATH.ALG.POLY.DIV_MONOMIAL': {
      if (difficulty >= 3 && rng() < 0.5) {
        // Exact quadratic ÷ linear binomial: (x + a)(x + b) / (x + a) = x + b
        const a = nonZeroRandInt(rng, -6, 6);
        let b = nonZeroRandInt(rng, -6, 6);
        if (b === a) b = a + 2;
        const B = a + b;
        const C = a * b;
        const numLatex = `x^2 ${B === 0 ? '' : B > 0 ? `+ ${B}x` : `- ${Math.abs(B)}x`} ${C >= 0 ? `+ ${C}` : `- ${Math.abs(C)}`}`;
        const denLatex = `x ${a >= 0 ? `+ ${a}` : `- ${Math.abs(a)}`}`;
        const correct = `x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`;
        const d1 = `x ${b >= 0 ? `- ${b}` : `+ ${Math.abs(b)}`}`;
        const d2 = `x ${a >= 0 ? `+ ${a}` : `- ${Math.abs(a)}`}`;
        const d3 = `x ${B >= 0 ? `+ ${B}` : `- ${Math.abs(B)}`}`;
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, [d1, d2, d3]);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Divide the quadratic polynomial by the binomial factor (x ≠ ' + -a + ').',
          promptLatex: `\\frac{${numLatex}}{${denLatex}}`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          choices,
          hints: [`Factor the numerator into (${denLatex})(x + ?) and cancel the matching factor.`],
          workedSteps: [
            { title: 'Factor numerator', text: `(${denLatex})(${correct}).` },
            { title: 'Cancel common factor', text: `Cancelling (${denLatex}) leaves ${correct}.`, latex: correct },
          ],
          misconceptions: [],
        };
      }
      // 3-term trinomial ÷ negative or positive monomial
      const d = pick(rng, [-3, -2, 2, 3, 4] as const);
      const c3 = nonZeroRandInt(rng, -5, 5);
      const c2 = nonZeroRandInt(rng, -5, 5);
      const c1 = nonZeroRandInt(rng, -5, 5);
      const a3 = c3 * d;
      const a2 = c2 * d;
      const a1 = c1 * d;
      const fmtTerm = (coef: number, exp: number, first: boolean) => {
        const sign = coef < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ';
        const abs = Math.abs(coef);
        if (exp === 0) return `${sign}${abs}`;
        const cPart = abs === 1 ? '' : `${abs}`;
        return `${sign}${cPart}${exp === 1 ? 'x' : `x^${exp}`}`;
      };
      const numLatex = `${fmtTerm(a3, 3, true)}${fmtTerm(a2, 2, false)}${fmtTerm(a1, 1, false)}`;
      const denLatex = `${d}x`;
      const correct = `${fmtTerm(c3, 2, true)}${fmtTerm(c2, 1, false)}${fmtTerm(c1, 0, false)}`;
      const wrongExp = `${fmtTerm(c3, 3, true)}${fmtTerm(c2, 2, false)}${fmtTerm(c1, 1, false)}`;
      const wrongSign = `${fmtTerm(c3, 2, true)}${fmtTerm(-c2, 1, false)}${fmtTerm(c1, 0, false)}`;
      const wrongLast = `${fmtTerm(c3, 2, true)}${fmtTerm(c2, 1, false)}${fmtTerm(a1, 0, false)}`;
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correct, [wrongExp, wrongSign, wrongLast]);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Divide EVERY term of the polynomial by the monomial divisor (x ≠ 0).',
        promptLatex: `\\frac{${numLatex}}{${denLatex}}`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        choices,
        hints: [
          `Divide each coefficient by ${d} (watch negative signs!) and subtract 1 from every exponent of x.`,
        ],
        workedSteps: [
          { title: 'Split into 3 fractions', text: `Divide each term by ${denLatex}.` },
          { title: 'Simplify each term', text: `${correct}`, latex: correct },
        ],
        misconceptions: [],
      };
    }

    // 7. K.1 — Early counting variety: scattered object arrays & make-10 bonds
    case 'MATH.EARLY.TENFRAME.COUNT': {
      if (difficulty >= 3 && rng() < 0.5) {
        const shown = randInt(rng, 2, 9);
        const need = 10 - shown;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `There are ${shown} counters in the ten-frame. How many MORE counters are needed to make 10?`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${need}`,
          expectedLatex: `${need}`,
          inputPlaceholder: 'How many more to make 10?',
          visualSpec: {
            type: 'ten_frame',
            caption: 'Count the empty squares in the ten-frame',
            data: { count: shown, shape: pick(rng, ['circle', 'square', 'diamond'] as const), color: '#059669' },
          },
          hints: ['Count the empty white boxes in the ten-frame.', `${shown} + ? = 10.`],
          workedSteps: [
            { title: 'Count filled', text: `There are ${shown} filled squares.` },
            { title: 'Count empty', text: `10 − ${shown} = ${need} empty squares.`, latex: `${need}` },
          ],
          misconceptions: [
            {
              code: 'TENFRAME_COUNTED_FILLED',
              label: 'Entered filled counters instead of empty spaces',
              triggerValue: `${shown}`,
              feedback: `There are ${shown} filled counters—count the EMPTY boxes needed to reach 10!`,
            },
          ],
        };
      }
      const count = randInt(rng, difficulty === 1 ? 3 : 6, difficulty <= 2 ? 12 : 18);
      const shape = pick(rng, ['star', 'circle', 'triangle'] as const);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Count all the shapes arranged in clusters. How many are there in total?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${count}`,
        expectedLatex: `${count}`,
        inputPlaceholder: 'Enter total count',
        visualSpec: {
          type: 'object_array',
          caption: 'Count each cluster of 5 and the leftover shapes',
          data: { count, shape, color: '#087ea4', layout: 'clusters' },
        },
        hints: ['Count by 5s for full clusters, then count on by 1s.'],
        workedSteps: [
          { title: 'Count clusters', text: `${Math.floor(count / 5)} cluster(s) of 5 + ${count % 5} more = ${count}.` },
          { title: 'Total', text: `${count}`, latex: `${count}` },
        ],
        misconceptions: [],
      };
    }

    // 8. K.2 — Polygon sides variety: vertices & combined shape side sums
    case 'MATH.GEO.POLYGON.SIDES': {
      const shapes = [
        { shape: 'triangle', name: 'triangle', sides: 3 },
        { shape: 'square', name: 'square', sides: 4 },
        { shape: 'pentagon', name: 'pentagon', sides: 5 },
        { shape: 'hexagon', name: 'hexagon', sides: 6 },
      ] as const;
      const chosen = pick(rng, shapes);
      const askCorners = rng() < 0.5;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askCorners
          ? `How many vertices (corners) does this ${chosen.name} have?`
          : `How many straight sides does this ${chosen.name} have?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${chosen.sides}`,
        expectedLatex: `${chosen.sides}`,
        inputPlaceholder: 'Enter a whole number',
        visualSpec: {
          type: 'shape_set',
          caption: `Count every ${askCorners ? 'corner' : 'straight side'} carefully`,
          data: { shape: chosen.shape, color: '#059669' },
        },
        hints: ['Every closed polygon has the exact same number of straight sides and corners (vertices).'],
        workedSteps: [
          { title: 'Count attributes', text: `A ${chosen.name} has ${chosen.sides} sides and ${chosen.sides} corners.` },
          { title: 'Answer', text: `${chosen.sides}`, latex: `${chosen.sides}` },
        ],
        misconceptions: [],
      };
    }

    // 9. K.5 — Number line variety: jump forward/backward & midpoint
    case 'MATH.EARLY.NUMBERLINE.ID': {
      const step = difficulty <= 2 ? 1 : pick(rng, [2, 5] as const);
      const start = randInt(rng, 2, 6) * step;
      const hops = randInt(rng, 2, 4);
      const goRight = rng() < 0.6;
      const ans = goRight ? start + hops * step : Math.max(0, start - hops * step);
      const actualHops = Math.abs(ans - start) / step;
      const minVal = Math.max(0, Math.min(start, ans) - step * 2);
      const maxVal = Math.max(start, ans) + step * 2;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Start at ${start} on the number line and jump ${goRight ? 'RIGHT (forward)' : 'LEFT (backward)'} by ${actualHops * step}. What number do you land on?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter landing number',
        visualSpec: {
          type: 'number_line',
          caption: `Start at ${start} and move ${goRight ? '+' : '−'}${actualHops * step}`,
          data: { min: minVal, max: maxVal, step, highlight: [start] },
        },
        hints: [
          goRight ? `Moving right adds: ${start} + ${actualHops * step}.` : `Moving left subtracts: ${start} − ${actualHops * step}.`,
        ],
        workedSteps: [
          { title: 'Start position', text: `Begin at ${start}.` },
          { title: 'Make jumps', text: `${start} ${goRight ? '+' : '−'} ${actualHops * step} = ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'NUMLINE_WRONG_DIR',
            label: 'Moved in opposite direction',
            triggerValue: `${goRight ? Math.max(0, start - actualHops * step) : start + actualHops * step}`,
            feedback: goRight ? 'Right means ADD (numbers grow larger).' : 'Left means SUBTRACT (numbers grow smaller).',
          },
        ],
      };
    }

    default:
      return null;
  }
}
