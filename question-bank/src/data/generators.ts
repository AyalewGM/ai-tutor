import {
  createSeededRng,
  formatLinear,
  formatLinearLatex,
  formatRadical,
  formatRadicalLatex,
  formatRational,
  formatRationalLatex,
  makeRational,
  nonZeroRandInt,
  pick,
  randInt,
  rationalEq,
  simplifyRadical,
} from '../lib/math';
import type { CustomQuestion, GeneratedProblem, LearningMode, MisconceptionRule, SkillDefinition } from '../types/bank';
import { build612Problem } from './generators612';
import { buildK5Problem } from './generatorsK5';
import { buildExpandedVarietyProblem } from './generatorsVariety';
import { SKILL_MAP } from './skills';

function signedConst(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function buildProblem(
  skill: SkillDefinition,
  seed: number,
  difficulty: 1 | 2 | 3 | 4,
  mode: LearningMode
): GeneratedProblem {
  const key = `${skill.familyCode}|${seed}|${difficulty}${mode === 'INDEPENDENT' ? '' : `|mode=${mode}`}`;
  const { rng, hash } = createSeededRng(key);
  const id = `${skill.code}-${seed}-d${difficulty}-${hash}`;

  const k5Hit = buildK5Problem({ skill, seed, difficulty, mode, rng, id });
  if (k5Hit) return k5Hit;
  const g612Hit = build612Problem({ skill, seed, difficulty, mode, rng, id });
  if (g612Hit) return g612Hit;
  const varietyHit = buildExpandedVarietyProblem({ skill, seed, difficulty, mode, rng, id });
  if (varietyHit) return varietyHit;

  switch (skill.familyCode) {
    case 'MATH.NS.INT.OPS': {
      const bound = difficulty === 1 ? 10 : difficulty === 2 ? 15 : difficulty === 3 ? 25 : 40;
      const a = nonZeroRandInt(rng, -bound, bound);
      const b = nonZeroRandInt(rng, -bound, bound);
      const op =
        difficulty === 1 ? pick(rng, ['+', '-'] as const) : pick(rng, ['+', '-', '*'] as const);
      let ans: number;
      let latex: string;
      let prompt: string;
      let step2: string;
      let trigSign = '';
      if (op === '+') {
        ans = a + b;
        latex = `${a} + (${b})`;
        prompt = 'Add the integers.';
        step2 = `Combine ${a} and ${b} on the number line to get ${ans}.`;
        trigSign = `${Math.abs(a) + Math.abs(b)}`;
      } else if (op === '-') {
        ans = a - b;
        latex = `${a} - (${b})`;
        prompt = 'Subtract the integers.';
        step2 = `Rewrite subtraction as adding the opposite: ${a} + (${-b}) = ${ans}.`;
        trigSign = `${a + b}`;
      } else {
        const ma = nonZeroRandInt(rng, -12, 12);
        const mb = nonZeroRandInt(rng, -12, 12);
        ans = ma * mb;
        latex = `${ma} \\times (${mb})`;
        prompt = 'Multiply the integers.';
        step2 = `Multiply the absolute values: ${Math.abs(ma)} × ${Math.abs(mb)} = ${Math.abs(ans)}. Same signs give positive; different signs give negative.`;
        trigSign = `${-ans}`;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt,
          promptLatex: latex,
          answerContract: skill.answerContract,
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: 'Enter an integer',
          hints: [
            'First multiply the numbers ignoring their signs.',
            'Two negatives make a positive; one negative and one positive make a negative.',
          ],
          workedSteps: [
            { title: 'Review', text: 'Determine the sign rule for multiplication.', latex },
            { title: 'Remember', text: step2 },
            { title: 'Solve', text: `The exact product is ${ans}.`, latex: `${latex} = ${ans}` },
          ],
          misconceptions: [
            {
              code: 'INT_SIGN_001',
              label: 'Sign rule error',
              triggerValue: trigSign,
              feedback: 'Check the sign rule: matching signs produce a positive product, opposite signs produce a negative product.',
            },
          ],
          example: {
            prompt: 'Multiply the integers.',
            promptLatex: '-6 \\times (-4)',
            steps: [
              { title: 'Review', text: 'Multiply magnitudes: 6 × 4 = 24.' },
              { title: 'Remember', text: 'Both factors are negative, so the product is positive.' },
            ],
            answerLatex: '24',
          },
        };
      }
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt,
        promptLatex: latex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter an integer',
        hints: [
          op === '-' ? 'Subtracting a negative is the same as adding a positive.' : 'Start at the first number on a number line.',
          'Keep careful track of which value has the greater distance from zero.',
        ],
        workedSteps: [
          { title: 'Review', text: 'Identify the operation and signs of both integers.', latex },
          { title: 'Remember', text: step2 },
          { title: 'Solve', text: `The result is ${ans}.`, latex: `${latex} = ${ans}` },
        ],
        misconceptions:
          trigSign !== `${ans}`
            ? [
                {
                  code: 'INT_SIGN_002',
                  label: 'Opposite sign confusion',
                  triggerValue: trigSign,
                  feedback:
                    op === '-'
                      ? 'When subtracting, flip the sign of the second integer before combining.'
                      : 'Check whether the two integers move in the same direction or opposite directions.',
                },
              ]
            : [],
        example: {
          prompt: 'Evaluate.',
          promptLatex: '-5 - (-8)',
          steps: [
            { title: 'Review', text: 'Rewrite subtracting -8 as adding +8.' },
            { title: 'Solve', text: '-5 + 8 = 3.' },
          ],
          answerLatex: '3',
        },
      };
    }

    case 'MATH.NS.ORDER.OPS': {
      const a = randInt(rng, 2, difficulty === 1 ? 6 : 9);
      const b = randInt(rng, 2, difficulty === 1 ? 5 : 8);
      const c = difficulty >= 3 ? nonZeroRandInt(rng, -5, 5) : randInt(rng, 1, 5);
      const exp = difficulty >= 2 ? 2 : 1;
      const ans = difficulty >= 3 ? c + a * b ** exp : a + b * c;
      const latex =
        difficulty >= 3
          ? `${c} + ${a} \\cdot (${b}^{${exp}})`
          : `${a} + ${b} \\times ${c}`;
      const mistake = difficulty >= 3 ? (c + a) * b ** exp : (a + b) * c;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Evaluate the expression using the order of operations.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the value',
        hints: [
          'Evaluate exponents first, then multiplication, then addition or subtraction.',
          difficulty >= 3 ? `Start by calculating ${b}^${exp}.` : `Start by calculating ${b} × ${c}.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: 'Follow parentheses, exponents, multiplication/division, then addition/subtraction.',
            latex,
          },
          {
            title: 'Remember',
            text:
              difficulty >= 3
                ? `${b}^${exp} = ${b ** exp}, then multiply by ${a} to get ${a * b ** exp}.`
                : `Multiply before adding: ${b} × ${c} = ${b * c}.`,
          },
          {
            title: 'Solve',
            text:
              difficulty >= 3
                ? `Add ${c} + ${a * b ** exp} = ${ans}.`
                : `Add ${a} + ${b * c} = ${ans}.`,
            latex: `${latex} = ${ans}`,
          },
        ],
        misconceptions:
          mistake !== ans
            ? [
                {
                  code: 'OOO_LEFT_TO_RIGHT',
                  label: 'Evaluated left to right',
                  triggerValue: `${mistake}`,
                  feedback: 'Remember to evaluate exponents and multiplication before performing addition.',
                },
              ]
            : [],
      };
    }

    case 'M8.ALG.DIST': {
      const a =
        difficulty === 1
          ? randInt(rng, 2, 6)
          : difficulty === 2
            ? pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5, 6])
            : pick(rng, [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8]);
      const coeff = difficulty >= 3 ? randInt(rng, 2, 4) : 1;
      const b = nonZeroRandInt(rng, -9, 9);
      const inside = formatLinearLatex(coeff, b, 'x');
      const latex = `${a}(${inside})`;
      const expA = a * coeff;
      const expB = a * b;
      const expected = formatLinear(expA, expB, 'x');
      const partialDist = formatLinear(expA, b, 'x');
      const signFlip = formatLinear(expA, -expB, 'x');
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Expand the expression using the distributive property.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: expected,
        expectedLatex: formatLinearLatex(expA, expB, 'x'),
        inputPlaceholder: 'Example: 3x + 12',
        visualSpec: {
          type: 'area_model',
          caption: 'Area model representation',
          data: { outer: a, term1: formatLinear(coeff, 0, 'x'), term2: b >= 0 ? `+${b}` : `${b}` },
        },
        hints: [
          `Multiply ${a} by the first term (${formatLinear(coeff, 0, 'x')}) AND by the constant term (${b}).`,
          a < 0
            ? `Watch the negative sign outside: (${a}) × (${b}) = ${expB}.`
            : `Calculate ${a} × (${b}) carefully.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: 'The distributive property multiplies the outside factor by every term inside the parentheses.',
            latex: `a(bx + c) = abx + ac`,
          },
          {
            title: 'Remember',
            text: `Multiply both terms by ${a}.`,
            latex: `${a} \\cdot (${formatLinearLatex(coeff, 0, 'x')}) + ${a} \\cdot (${b}) = ${formatLinearLatex(expA, 0, 'x')} ${signedConst(expB)}`,
          },
          {
            title: 'Solve',
            text: 'Combine into simplified linear form.',
            latex: expected,
          },
        ],
        misconceptions: [
          {
            code: 'DIST_001',
            label: 'Partial distribution',
            triggerValue: partialDist,
            feedback: `You distributed ${a} to the variable term, but left the constant ${b} unchanged. Multiply ${a} × (${b}) = ${expB} as well.`,
          },
          {
            code: 'DIST_SIGN_001',
            label: 'Constant sign error',
            triggerValue: signFlip,
            feedback: `Check the sign when multiplying ${a} by ${b}. The product is ${expB}, not ${-expB}.`,
          },
        ],
        example: {
          prompt: 'Expand.',
          promptLatex: '3(x + 4)',
          steps: [
            { title: 'Review', text: 'Multiply 3 by x to get 3x.' },
            { title: 'Remember', text: 'Multiply 3 by 4 to get 12.' },
          ],
          answerLatex: '3x + 12',
        },
      };
    }

    case 'MATH.ALG.EXPR.ERROR.DISTRIBUTE': {
      const a = difficulty === 1 ? randInt(rng, 2, 5) : pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
      const b = nonZeroRandInt(rng, -8, 8);
      const expr = `${a}(x ${signedConst(b)})`;
      const correct = formatLinear(a, a * b, 'x');
      const partial = formatLinear(a, b, 'x');
      const flipped = formatLinear(a, -a * b, 'x');
      const added = formatLinear(a + 1, a + b, 'x');
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A student rewrote ${expr} as ${partial}. What mistake was made and what is the correct expansion?`,
        promptLatex: `${expr} \\stackrel{?}{=} ${partial}`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: 'A',
        expectedLatex: correct,
        inputPlaceholder: 'Select an option',
        choices: [
          {
            id: 'A',
            label: `The student forgot to multiply ${b} by ${a}. Correct answer: ${correct}`,
            latex: correct,
          },
          {
            id: 'B',
            label: `The student flipped the sign on the constant. Correct answer: ${flipped}`,
            latex: flipped,
          },
          {
            id: 'C',
            label: `The student multiplied instead of adding. Correct answer: ${added}`,
            latex: added,
          },
          {
            id: 'D',
            label: 'The student made no mistake — both expressions are equivalent.',
          },
        ],
        hints: [
          'Check whether the factor outside the parentheses was applied to EVERY term inside.',
          `Compute ${a} × (${b}) and compare it with the constant shown.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: 'Expanding a(x + b) requires multiplying both x and b by a.',
            latex: expr,
          },
          {
            title: 'Remember',
            text: `Compare ${partial} with the required second product ${a} × (${b}) = ${a * b}.`,
          },
          {
            title: 'Solve',
            text: `This is a partial-distribution error (DIST_001). The correct expansion is ${correct}.`,
            latex: `${expr} = ${correct}`,
          },
        ],
        misconceptions: [
          {
            code: 'DIST_001',
            label: 'Did not recognize partial distribution',
            triggerValue: 'D',
            feedback: `${expr} is not equivalent to ${partial}. The outside factor ${a} must multiply both terms.`,
          },
        ],
      };
    }

    case 'MATH.ALG.LIKE.COMBINE': {
      const a1 = nonZeroRandInt(rng, -9, 9);
      const a2 = nonZeroRandInt(rng, -9, 9);
      const b1 = nonZeroRandInt(rng, -10, 10);
      const b2 = nonZeroRandInt(rng, -10, 10);
      const sumA = a1 + a2;
      const sumB = b1 + b2;
      const latex =
        difficulty === 1
          ? `${Math.abs(a1)}x + ${Math.abs(b1)} + ${Math.abs(a2)}x + ${Math.abs(b2)}`
          : `${a1}x ${signedConst(b1)} ${a2 >= 0 ? `+ ${a2}x` : `- ${Math.abs(a2)}x`} ${signedConst(b2)}`;
      const effA = difficulty === 1 ? Math.abs(a1) + Math.abs(a2) : sumA;
      const effB = difficulty === 1 ? Math.abs(b1) + Math.abs(b2) : sumB;
      const expected = formatLinear(effA, effB, 'x');
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Simplify by combining like terms.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: expected,
        expectedLatex: expected,
        inputPlaceholder: 'Example: 5x - 3',
        hints: [
          'Group the x-terms together and the constant numbers together.',
          'Keep the sign immediately to the left of each term.',
        ],
        workedSteps: [
          { title: 'Review', text: 'Identify like terms: terms with x and constant terms.', latex },
          {
            title: 'Remember',
            text:
              difficulty === 1
                ? `(${Math.abs(a1)}x + ${Math.abs(a2)}x) + (${Math.abs(b1)} + ${Math.abs(b2)})`
                : `(${a1}x ${a2 >= 0 ? `+ ${a2}x` : `- ${Math.abs(a2)}x`}) + (${b1} ${signedConst(b2)})`,
          },
          { title: 'Solve', text: `Simplified expression: ${expected}`, latex: expected },
        ],
        misconceptions:
          effA !== 0
            ? [
                {
                  code: 'LIKE_COMBINE_ALL',
                  label: 'Combined coefficient and constant',
                  triggerValue: `${effA + effB}`,
                  feedback: 'Variable terms and constants are not like terms and cannot be added into a single number.',
                },
              ]
            : [],
      };
    }

    case 'MATH.ALG.EXPR.EVALUATE': {
      const a = nonZeroRandInt(rng, -5, 7);
      const b = nonZeroRandInt(rng, -9, 9);
      const x = difficulty === 1 ? randInt(rng, 2, 7) : nonZeroRandInt(rng, -6, 8);
      const ans = a * x + b;
      const expr = formatLinearLatex(a, b, 'x');
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Evaluate the expression when x = ${x}.`,
        promptLatex: `${expr}, \\quad x = ${x}`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the value',
        hints: [
          `Replace x with (${x}) using parentheses to preserve the sign.`,
          `Multiply ${a} × (${x}) first, then add ${b}.`,
        ],
        workedSteps: [
          { title: 'Review', text: `Substitute x = ${x} into the expression.`, latex: `${a}(${x}) ${signedConst(b)}` },
          { title: 'Remember', text: `Compute the product: ${a} × (${x}) = ${a * x}.` },
          { title: 'Solve', text: `Add the constant: ${a * x} ${signedConst(b)} = ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'EVAL_SUB_SIGN',
            label: 'Dropped sign on constant',
            triggerValue: `${a * x - b}`,
            feedback: `Double-check the operation in front of ${Math.abs(b)}.`,
          },
        ],
      };
    }

    case 'MATH.ALG.EQ.ONE.MULT': {
      const xVal = difficulty === 1 ? randInt(rng, 2, 10) : nonZeroRandInt(rng, -12, 12);
      const a = difficulty === 1 ? randInt(rng, 2, 7) : nonZeroRandInt(rng, -9, 9);
      if (a === 1) return buildProblem(skill, seed + 17, difficulty, mode);
      const c = a * xVal;
      const latex = `${a}x = ${c}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve for x.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: `${xVal}`,
        expectedLatex: `x = ${xVal}`,
        inputPlaceholder: 'Enter x value',
        hints: [`Undo multiplication by ${a} by dividing both sides by ${a}.`],
        workedSteps: [
          { title: 'Review', text: `x is being multiplied by ${a}.`, latex },
          { title: 'Remember', text: `Divide both sides by ${a}.`, latex: `x = \\frac{${c}}{${a}}` },
          { title: 'Solve', text: `Check: ${a}(${xVal}) = ${c}.`, latex: `x = ${xVal}` },
        ],
        misconceptions:
          c * a !== xVal
            ? [
                {
                  code: 'EQ1_MULT_INSTEAD_DIV',
                  label: 'Multiplied instead of dividing',
                  triggerValue: `${c * a}`,
                  feedback: `To isolate x, use the inverse of multiplying by ${a}, which is dividing by ${a}.`,
                },
              ]
            : [],
      };
    }

    case 'TWO_STEP_SIGNED_RATIONAL': {
      const a =
        difficulty === 1
          ? randInt(rng, 2, 6)
          : pick(rng, [-7, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
      const b = nonZeroRandInt(rng, -12, 12);
      let c: number;
      if (difficulty <= 2) {
        const xInt = nonZeroRandInt(rng, -8, 8);
        c = a * xInt + b;
      } else {
        c = nonZeroRandInt(rng, -16, 16);
      }
      const sol = makeRational(c - b, a);
      const ansStr = formatRational(sol);
      const latex = `${formatLinearLatex(a, b, 'x')} = ${c}`;
      const forgotDivide = `${c - b}`;
      const wrongSign = formatRational(makeRational(c + b, a));
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve for x. Enter an exact integer or reduced fraction.',
        promptLatex: latex,
        contextNote: 'MTH1W pilot package family · EXACT_VARIABLE_RATIONAL_V1',
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: ansStr,
        expectedLatex: `x = ${formatRationalLatex(sol)}`,
        inputPlaceholder: 'Example: -7/3 or 5',
        hints: [
          `First undo ${b >= 0 ? `adding ${b}` : `subtracting ${Math.abs(b)}`} on both sides.`,
          `Then divide both sides by ${a}. Keep fractions reduced.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: `Isolate the ${a}x term by moving the constant ${b}.`,
            latex: `${a}x = ${c} ${b >= 0 ? `- ${b}` : `+ ${Math.abs(b)}`} = ${c - b}`,
          },
          {
            title: 'Remember',
            text: `Divide both sides by ${a} and simplify the fraction.`,
            latex: `x = \\frac{${c - b}}{${a}}`,
          },
          {
            title: 'Solve',
            text: `Exact rational solution:`,
            latex: `x = ${formatRationalLatex(sol)}`,
          },
        ],
        misconceptions: [
          ...(forgotDivide !== ansStr
            ? [
                {
                  code: 'EQ2_NO_DIV',
                  label: 'Stopped before dividing',
                  triggerValue: forgotDivide,
                  feedback: `You found ${a}x = ${c - b}, which is a great first step. Now divide both sides by ${a}.`,
                },
              ]
            : []),
          ...(wrongSign !== ansStr
            ? [
                {
                  code: 'EQ2_SIGN_MOVE',
                  label: 'Added instead of subtracting constant',
                  triggerValue: wrongSign,
                  feedback: `Check the inverse operation used to eliminate ${signedConst(b)}.`,
                },
              ]
            : []),
        ],
        example: {
          prompt: 'Solve for x.',
          promptLatex: '-3x + 4 = 11',
          steps: [
            { title: 'Review', text: 'Subtract 4 from both sides: -3x = 7.' },
            { title: 'Solve', text: 'Divide by -3: x = -7/3.' },
          ],
          answerLatex: 'x = -\\frac{7}{3}',
        },
      };
    }

    case 'MATH.ALG.EQ.MULTISTEP.DISTRIBUTE': {
      const a = difficulty === 1 ? randInt(rng, 2, 4) : pick(rng, [-4, -3, -2, 2, 3, 4, 5]);
      const xVal = nonZeroRandInt(rng, -7, 8);
      const b = nonZeroRandInt(rng, -8, 8);
      const c = a * (xVal + b);
      const latex = `${a}(x ${signedConst(b)}) = ${c}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve the equation for x.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: `${xVal}`,
        expectedLatex: `x = ${xVal}`,
        inputPlaceholder: 'Enter x value',
        hints: [
          `Either distribute ${a} across (x ${signedConst(b)}) or divide both sides by ${a} first.`,
          `If distributing, remember ${a} × (${b}) = ${a * b}.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: `Distribute ${a} to both terms inside the parentheses.`,
            latex: `${a}x ${signedConst(a * b)} = ${c}`,
          },
          {
            title: 'Remember',
            text: `Isolate ${a}x by subtracting ${a * b} from both sides.`,
            latex: `${a}x = ${c - a * b}`,
          },
          {
            title: 'Solve',
            text: `Divide both sides by ${a}.`,
            latex: `x = ${xVal}`,
          },
        ],
        misconceptions: [
          {
            code: 'DIST_001',
            label: 'Partial distribution while solving',
            triggerValue: formatRational(makeRational(c - b, a)),
            feedback: `It looks like you distributed ${a} to x, but not to ${b}. Remember ${a} × (${b}) = ${a * b}.`,
          },
        ],
      };
    }

    case 'MATH.ALG.EQ.MULTISTEP.BOTH_SIDES': {
      const a1 = randInt(rng, 3, 8);
      const a2 = randInt(rng, 1, a1 - 1);
      const xVal = nonZeroRandInt(rng, -6, 8);
      const b1 = nonZeroRandInt(rng, -10, 10);
      const b2 = (a1 - a2) * xVal + b1;
      const lhs = formatLinearLatex(a1, b1, 'x');
      const rhs = formatLinearLatex(a2, b2, 'x');
      const latex = `${lhs} = ${rhs}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve for x.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: `${xVal}`,
        expectedLatex: `x = ${xVal}`,
        inputPlaceholder: 'Enter x value',
        hints: [
          `Subtract ${a2}x from both sides so all variable terms are on the left.`,
          `Then isolate x by removing the constant ${b1}.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: `Subtract ${a2}x from both sides.`,
            latex: `${a1 - a2}x ${signedConst(b1)} = ${b2}`,
          },
          {
            title: 'Remember',
            text: `Move ${b1} to the right side.`,
            latex: `${a1 - a2}x = ${b2 - b1}`,
          },
          {
            title: 'Solve',
            text: `Divide both sides by ${a1 - a2}.`,
            latex: `x = ${xVal}`,
          },
        ],
        misconceptions: [
          {
            code: 'BOTH_SIDES_ADD',
            label: 'Added variable terms across equals sign',
            triggerValue: formatRational(makeRational(b2 - b1, a1 + a2)),
            feedback: `To move ${a2}x across the equals sign, subtract ${a2}x from both sides rather than adding it.`,
          },
        ],
      };
    }

    case 'MATH.FUNC.LINEAR.EVALUATE': {
      const m = nonZeroRandInt(rng, -6, 7);
      const b = nonZeroRandInt(rng, -10, 10);
      const x = difficulty === 1 ? randInt(rng, 1, 6) : nonZeroRandInt(rng, -7, 8);
      const ans = m * x + b;
      const rule = formatLinearLatex(m, b, 'x');
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Given the function below, find f(${x}).`,
        promptLatex: `f(x) = ${rule}`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `f(${x}) = ${ans}`,
        inputPlaceholder: 'Enter f(x) value',
        hints: [`Replace every x in the rule with ${x}.`, `Compute ${m}(${x}) ${signedConst(b)}.`],
        workedSteps: [
          { title: 'Review', text: 'Function notation f(a) means evaluate the expression at x = a.', latex: `f(${x}) = ${m}(${x}) ${signedConst(b)}` },
          { title: 'Remember', text: `Multiply ${m} × (${x}) = ${m * x}.` },
          { title: 'Solve', text: `Combine with ${b}.`, latex: `f(${x}) = ${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.FUNC.LINEAR.SLOPE.TABLE': {
      const run = pick(rng, [1, 2, 3, 4]);
      const rise = nonZeroRandInt(rng, difficulty === 1 ? 1 : -8, 8);
      const x0 = randInt(rng, -3, 2);
      const y0 = randInt(rng, -6, 6);
      const rows = [0, 1, 2, 3].map((k) => [x0 + k * run, y0 + k * rise]);
      const slope = makeRational(rise, run);
      const invSlope = makeRational(run, rise);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Find the slope (rate of change) of the linear relationship shown in the table.',
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(slope),
        expectedLatex: formatRationalLatex(slope),
        inputPlaceholder: 'Example: 3/2 or -2',
        table: { headers: ['x', 'y'], rows },
        hints: [
          'Slope equals change in y divided by change in x (Δy / Δx).',
          `Look at the jump from (${rows[0][0]}, ${rows[0][1]}) to (${rows[1][0]}, ${rows[1][1]}).`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: 'Choose any two ordered pairs from the table and compute the slope formula.',
            latex: `m = \\frac{y_2 - y_1}{x_2 - x_1}`,
          },
          {
            title: 'Remember',
            text: `Using the first two rows:`,
            latex: `m = \\frac{${rows[1][1]} - (${rows[0][1]})}{${rows[1][0]} - (${rows[0][0]})} = \\frac{${rise}}{${run}}`,
          },
          { title: 'Solve', text: 'Simplify the fraction.', latex: `m = ${formatRationalLatex(slope)}` },
        ],
        misconceptions:
          formatRational(invSlope) !== formatRational(slope)
            ? [
                {
                  code: 'SLOPE_INVERTED',
                  label: 'Inverted slope (run/rise)',
                  triggerValue: formatRational(invSlope),
                  feedback: 'Slope is Δy ÷ Δx (vertical change over horizontal change), not Δx ÷ Δy.',
                },
              ]
            : [],
      };
    }

    case 'MATH.RP.PROPORTION.SOLVE': {
      const a = randInt(rng, 2, 7);
      const b = randInt(rng, 2, 9);
      const k = randInt(rng, 2, difficulty >= 3 ? 6 : 4);
      const c = a * k;
      const ans = b * k;
      const latex = `\\frac{${a}}{${b}} = \\frac{${c}}{x}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve the proportion for x.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `x = ${ans}`,
        inputPlaceholder: 'Enter x value',
        hints: [`Notice that ${a} × ${k} = ${c}. Apply the same scale factor to ${b}.`],
        workedSteps: [
          { title: 'Review', text: 'Cross-multiply or find the multiplicative scale factor between numerators.', latex },
          { title: 'Remember', text: `Since ${c} ÷ ${a} = ${k}, multiply the denominator ${b} by ${k}.` },
          { title: 'Solve', text: `x = ${b} × ${k} = ${ans}.`, latex: `x = ${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.RP.PERCENT.CHANGE': {
      const base = pick(rng, [40, 50, 60, 80, 100, 120, 150, 200]);
      const pct = pick(rng, [10, 15, 20, 25, 30, 40]);
      const isIncrease = difficulty === 1 ? true : rng() > 0.45;
      const change = (base * pct) / 100;
      const ans = isIncrease ? base + change : base - change;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isIncrease
          ? `A value of ${base} increases by ${pct}%. What is the new value?`
          : `A price of $${base} is discounted by ${pct}%. What is the sale price?`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the new value',
        visualSpec: {
          type: 'bar_model',
          caption: `${pct}% ${isIncrease ? 'increase' : 'decrease'} on ${base}`,
          data: { base, pct, isIncrease, change, ans },
        },
        hints: [
          `Find ${pct}% of ${base} first.`,
          isIncrease ? `Add that amount to ${base}.` : `Subtract that amount from ${base}.`,
        ],
        workedSteps: [
          { title: 'Review', text: `Convert ${pct}% to a decimal: ${(pct / 100).toFixed(2)}.` },
          { title: 'Remember', text: `Change amount = ${(pct / 100).toFixed(2)} × ${base} = ${change}.` },
          {
            title: 'Solve',
            text: isIncrease
              ? `${base} + ${change} = ${ans}.`
              : `${base} - ${change} = ${ans}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions: [
          {
            code: 'PCT_CHANGE_ONLY',
            label: 'Entered change amount instead of final value',
            triggerValue: `${change}`,
            feedback: `${change} is the amount of ${isIncrease ? 'increase' : 'discount'}. Combine it with ${base} to find the final value.`,
          },
        ],
      };
    }

    case 'MATH.G.ANGLE.TRIANGLE': {
      const a = randInt(rng, 25, 85);
      const b = randInt(rng, 25, 145 - a);
      const ans = 180 - a - b;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A triangle has interior angles measuring ${a}° and ${b}°. What is the measure of the third angle (in degrees)?`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}^\\circ`,
        inputPlaceholder: 'Enter degrees',
        visualSpec: {
          type: 'triangle',
          caption: 'Interior angle sum = 180°',
          data: { a, b },
        },
        hints: ['The three interior angles of any triangle add up to 180°.', `Add ${a} + ${b}, then subtract from 180.`],
        workedSteps: [
          { title: 'Review', text: 'Sum of interior angles in a triangle equals 180°.', latex: `${a}^\\circ + ${b}^\\circ + x = 180^\\circ` },
          { title: 'Remember', text: `Known angle sum: ${a} + ${b} = ${a + b}°.`, latex: `x = 180^\\circ - ${a + b}^\\circ` },
          { title: 'Solve', text: `The missing angle is ${ans}°.`, latex: `x = ${ans}^\\circ` },
        ],
        misconceptions:
          a + b !== ans
            ? [
                {
                  code: 'TRI_SUM_ONLY',
                  label: 'Stopped at sum of known angles',
                  triggerValue: `${a + b}`,
                  feedback: `${a + b}° is the sum of the two given angles. Subtract from 180° to find the third angle.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.EARLY.TENFRAME.COUNT': {
      const count = difficulty === 1 ? randInt(rng, 2, 10) : difficulty === 2 ? randInt(rng, 6, 15) : randInt(rng, 10, 20);
      const shape = pick(rng, ['circle', 'square', 'diamond'] as const);
      const color = pick(rng, ['#087ea4', '#059669', '#b45309', '#141b2d'] as const);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `How many ${shape} counters are shown in the ten-frame${count > 10 ? 's' : ''}?`,
        answerContract: skill.answerContract,
        expectedAnswer: `${count}`,
        expectedLatex: `${count}`,
        inputPlaceholder: 'Enter count',
        visualSpec: {
          type: 'ten_frame',
          caption: 'Each full row holds 5 counters; each full frame holds 10.',
          data: { count, shape, color },
        },
        hints: [
          count > 10 ? 'Start with 10 for the full top frame, then count on.' : 'A full row has 5 counters.',
          'Count left to right across each row.',
        ],
        workedSteps: [
          { title: 'Review', text: count > 10 ? 'The first frame is full (10 counters).' : 'Count each filled row of 5.' },
          { title: 'Remember', text: count > 10 ? `Count the remaining counters in the second frame: ${count - 10}.` : `Count the counters one by one.` },
          { title: 'Solve', text: `Total counters: ${count}.`, latex: `${count}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.POLYGON.SIDES': {
      const pool = [
        { sides: 3, name: 'triangle' },
        { sides: 4, name: 'quadrilateral' },
        { sides: 5, name: 'pentagon' },
        { sides: 6, name: 'hexagon' },
        { sides: 7, name: 'heptagon' },
        { sides: 8, name: 'octagon' },
        { sides: 10, name: 'decagon' },
      ];
      const maxIdx = difficulty === 1 ? 3 : difficulty === 2 ? 5 : pool.length - 1;
      const chosen = pool[randInt(rng, 0, maxIdx)];
      const rotation = randInt(rng, 0, 7) * 23;
      const color = pick(rng, ['#087ea4', '#059669', '#b45309'] as const);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'How many sides does this polygon have?',
        contextNote: `Parametrized rotation: ${rotation}°`,
        answerContract: skill.answerContract,
        expectedAnswer: `${chosen.sides}`,
        expectedLatex: `${chosen.sides}`,
        inputPlaceholder: 'Enter number of sides',
        visualSpec: {
          type: 'polygon_id',
          caption: 'Follow the outline around the shape and count each straight side once.',
          data: { sides: chosen.sides, rotation, color, showVertices: true },
        },
        hints: [
          'The number of straight sides equals the number of corner dots (vertices).',
          'Pick one corner as your start point and count clockwise.',
        ],
        workedSteps: [
          { title: 'Review', text: 'A closed shape with straight segments is a polygon.' },
          { title: 'Remember', text: `Counting around the rotated outline gives ${chosen.sides} straight sides.` },
          { title: 'Solve', text: `A ${chosen.sides}-sided polygon is called a ${chosen.name}.`, latex: `${chosen.sides}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.EARLY.ADD_SUB.FACTS': {
      const bound = difficulty === 1 ? 9 : difficulty === 2 ? 19 : difficulty === 3 ? 45 : 95;
      const isAdd = rng() > 0.4;
      const a = randInt(rng, difficulty === 1 ? 1 : 6, bound);
      const b = isAdd ? randInt(rng, 1, bound) : randInt(rng, 1, a);
      const ans = isAdd ? a + b : a - b;
      const latex = isAdd ? `${a} + ${b}` : `${a} - ${b}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isAdd ? 'Add the numbers.' : 'Subtract the numbers.',
        promptLatex: latex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter result',
        hints: [
          isAdd ? 'Try breaking the second number into tens and ones.' : 'Count up from the smaller number to the larger number.',
        ],
        workedSteps: [
          { title: 'Review', text: isAdd ? 'Combine tens first, then ones.' : 'Subtract ones and tens carefully.', latex },
          { title: 'Solve', text: `Exact result: ${ans}.`, latex: `${latex} = ${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.FUNC.QUAD.VERTEX': {
      const a = pick(rng, [-1, 1] as const);
      const h = randInt(rng, -3, 3);
      const k = a > 0 ? randInt(rng, -4, 1) : randInt(rng, -1, 4);
      const askH = difficulty >= 2 && rng() > 0.5;
      const ans = askH ? h : k;
      const hExpr = h === 0 ? 'x^2' : h > 0 ? `(x - ${h})^2` : `(x + ${Math.abs(h)})^2`;
      const lead = a === -1 ? '-' : '';
      const kExpr = k === 0 ? '' : k > 0 ? ` + ${k}` : ` - ${Math.abs(k)}`;
      const ruleLatex = `f(x) = ${lead}${hExpr}${kExpr}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askH
          ? 'From the graph and vertex-form equation below, what is the x-coordinate (axis of symmetry h) of the vertex?'
          : 'From the graph and vertex-form equation below, what is the y-coordinate (maximum/minimum value k) of the vertex?',
        promptLatex: ruleLatex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: askH ? 'Enter h' : 'Enter k',
        visualSpec: {
          type: 'coordinate_grid',
          caption: `Axis of symmetry shown dashed at x = ${h}`,
          data: {
            parabola: { a, h, k },
            points: [{ x: h, y: k, label: 'V', color: '#b45309' }],
          },
        },
        hints: [
          'Vertex form is f(x) = a(x − h)² + k, with vertex at (h, k).',
          askH ? 'Watch the sign inside (x − h)² — it shifts right when h > 0.' : 'Read the vertical height of the turning point V on the grid.',
        ],
        workedSteps: [
          { title: 'Review', text: 'Compare the equation to vertex form f(x) = a(x − h)² + k.', latex: ruleLatex },
          { title: 'Remember', text: `The turning point (vertex) is located at (${h}, ${k}).` },
          { title: 'Solve', text: askH ? `So h = ${h}.` : `So k = ${k}.`, latex: `${ans}` },
        ],
        misconceptions:
          askH && h !== 0
            ? [
                {
                  code: 'QUAD_SIGN_H',
                  label: 'Inverted sign on vertex h',
                  triggerValue: `${-h}`,
                  feedback: `In vertex form (x − h)², the x-coordinate has the opposite sign of the number inside the parentheses. Here h = ${h}.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.RECT.PERIMETER': {
      const unit = pick(rng, ['cm', 'm', 'in', 'ft'] as const);
      const w = randInt(rng, 3, difficulty <= 2 ? 9 : 12);
      const h = randInt(rng, 2, difficulty <= 2 ? 7 : 9);
      const ans = 2 * (w + h);
      const area = w * h;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the perimeter of the rectangle shown (in ${unit}).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\text{ ${unit}}`,
        inputPlaceholder: `Enter perimeter in ${unit}`,
        visualSpec: {
          type: 'rect_grid',
          caption: `Opposite sides of a rectangle are equal: ${w} ${unit} and ${h} ${unit}.`,
          data: { width: w, height: h, unit, showGrid: difficulty <= 2, mode: 'perimeter' },
        },
        hints: ['Perimeter is the total distance around all four sides.', `Add ${w} + ${h} + ${w} + ${h}.`],
        workedSteps: [
          { title: 'Review', text: 'Perimeter formula for a rectangle:', latex: 'P = 2(l + w)' },
          { title: 'Remember', text: `Substitute l = ${w} and w = ${h}.`, latex: `P = 2(${w} + ${h}) = 2(${w + h})` },
          { title: 'Solve', text: `The perimeter is ${ans} ${unit}.`, latex: `P = ${ans}\\text{ ${unit}}` },
        ],
        misconceptions: [
          ...(area !== ans
            ? [
                {
                  code: 'PERIM_AREA_CONFUSE',
                  label: 'Calculated area instead of perimeter',
                  triggerValue: `${area}`,
                  feedback: `${area} is the area (length × width). Perimeter is the distance around the outside: 2(${w} + ${h}) = ${ans}.`,
                },
              ]
            : []),
          ...(w + h !== ans
            ? [
                {
                  code: 'PERIM_HALF',
                  label: 'Added only two sides',
                  triggerValue: `${w + h}`,
                  feedback: `Remember a rectangle has four sides. Double ${w + h} to include the opposite two sides.`,
                },
              ]
            : []),
        ],
      };
    }

    case 'MATH.GEO.RECT.AREA': {
      const unit = pick(rng, ['cm', 'm', 'in', 'ft'] as const);
      const w = randInt(rng, 3, difficulty <= 2 ? 8 : 12);
      const h = randInt(rng, 2, difficulty <= 2 ? 6 : 9);
      const ans = w * h;
      const perim = 2 * (w + h);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the area of the rectangle (in square ${unit}).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\text{ ${unit}}^2`,
        inputPlaceholder: `Enter area in ${unit}²`,
        visualSpec: {
          type: 'rect_grid',
          caption: difficulty <= 2 ? 'Count the unit squares or multiply rows × columns.' : 'Grid hidden — multiply base × height.',
          data: { width: w, height: h, unit, showGrid: difficulty <= 2, mode: 'area' },
        },
        hints: ['Area measures the space covered inside the rectangle.', `Multiply ${w} × ${h}.`],
        workedSteps: [
          { title: 'Review', text: 'Area formula for a rectangle:', latex: 'A = l \\times w' },
          { title: 'Remember', text: `There are ${h} rows of ${w} unit squares.`, latex: `A = ${w} \\times ${h}` },
          { title: 'Solve', text: `The area is ${ans} square ${unit}.`, latex: `A = ${ans}\\text{ ${unit}}^2` },
        ],
        misconceptions:
          perim !== ans
            ? [
                {
                  code: 'AREA_PERIM_CONFUSE',
                  label: 'Calculated perimeter instead of area',
                  triggerValue: `${perim}`,
                  feedback: `${perim} is the perimeter. For area, multiply length by width: ${w} × ${h} = ${ans}.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.TRIANGLE.AREA': {
      const unit = pick(rng, ['cm', 'm', 'in'] as const);
      const base = randInt(rng, 2, difficulty <= 2 ? 6 : 10) * 2;
      const height = randInt(rng, 3, difficulty <= 2 ? 9 : 14);
      const ans = (base * height) / 2;
      const flip = rng() > 0.5;
      const forgotHalf = base * height;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the area of the triangle shown (in square ${unit}).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\text{ ${unit}}^2`,
        inputPlaceholder: `Enter area in ${unit}²`,
        visualSpec: {
          type: 'triangle_area',
          caption: 'Always use the perpendicular height marked with the right-angle square.',
          data: { base, height, unit, flip },
        },
        hints: ['A triangle is half of a rectangle with the same base and height.', `Compute (${base} × ${height}) ÷ 2.`],
        workedSteps: [
          { title: 'Review', text: 'Triangle area formula:', latex: 'A = \\frac{1}{2} b h' },
          { title: 'Remember', text: `Substitute b = ${base} and h = ${height}.`, latex: `A = \\frac{1}{2} \\times ${base} \\times ${height} = \\frac{${forgotHalf}}{2}` },
          { title: 'Solve', text: `The exact area is ${ans} ${unit}².`, latex: `A = ${ans}\\text{ ${unit}}^2` },
        ],
        misconceptions:
          forgotHalf !== ans
            ? [
                {
                  code: 'TRI_AREA_NO_HALF',
                  label: 'Forgot to divide by 2',
                  triggerValue: `${forgotHalf}`,
                  feedback: `${forgotHalf} is base × height (the area of a full rectangle). Divide by 2 for a triangle.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.CIRCLE.CIRCUM_AREA': {
      const unit = pick(rng, ['cm', 'm', 'in'] as const);
      const isArea = rng() > 0.5;
      const isDiameter = difficulty >= 2 && rng() > 0.45;
      const r = randInt(rng, 2, difficulty <= 2 ? 7 : 12);
      const shownVal = isDiameter ? r * 2 : r;
      const angle = randInt(rng, 0, 5) * 30;
      const ans = isArea ? r * r : 2 * r;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isArea
          ? `Find the exact area of the circle in terms of π (enter only the coefficient of π, e.g. for 25π enter 25).`
          : `Find the exact circumference of the circle in terms of π (enter only the coefficient of π, e.g. for 10π enter 10).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\pi`,
        inputPlaceholder: 'Enter coefficient of π',
        visualSpec: {
          type: 'circle_diagram',
          caption: isDiameter ? `Diameter shown (divide by 2 to get radius r = ${r} ${unit}).` : `Radius shown: r = ${r} ${unit}.`,
          data: { value: shownVal, isDiameter, unit, angle },
        },
        hints: [
          isDiameter ? `First divide the diameter by 2 to get the radius r = ${r}.` : `The radius is r = ${r}.`,
          isArea ? 'Area = πr²' : 'Circumference = 2πr = πd',
        ],
        workedSteps: [
          { title: 'Review', text: isArea ? 'Circle area formula:' : 'Circle circumference formula:', latex: isArea ? 'A = \\pi r^2' : 'C = 2\\pi r' },
          { title: 'Remember', text: `Using radius r = ${r} ${unit}:` },
          { title: 'Solve', text: isArea ? `A = ${r}²π = ${ans}π.` : `C = 2(${r})π = ${ans}π.`, latex: `${ans}\\pi` },
        ],
        misconceptions:
          isArea && 2 * r !== ans
            ? [
                {
                  code: 'CIRCLE_CONFUSE_C',
                  label: 'Used circumference formula instead of area',
                  triggerValue: `${2 * r}`,
                  feedback: `${2 * r}π is the circumference. For area, square the radius: ${r}²π = ${ans}π.`,
                },
              ]
            : !isArea && r * r !== ans
              ? [
                  {
                    code: 'CIRCLE_CONFUSE_A',
                    label: 'Used area formula instead of circumference',
                    triggerValue: `${r * r}`,
                    feedback: `${r * r}π is the area. For circumference, multiply the radius by 2: 2(${r})π = ${ans}π.`,
                  },
                ]
              : [],
      };
    }

    case 'MATH.GEO.ANGLE.PAIR': {
      const kind = pick(rng, ['complementary', 'supplementary', 'vertical'] as const);
      const given =
        kind === 'complementary'
          ? randInt(rng, 18, 72)
          : kind === 'supplementary'
            ? randInt(rng, 32, 138)
            : randInt(rng, 28, 78);
      const ans =
        kind === 'complementary' ? 90 - given : kind === 'supplementary' ? 180 - given : given;
      const suppMistake = kind === 'vertical' ? 180 - given : undefined;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the measure of angle x (in degrees) using the ${kind} angle relationship.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}^\\circ`,
        inputPlaceholder: 'Enter degrees',
        visualSpec: {
          type: 'angle_pair',
          caption:
            kind === 'complementary'
              ? 'Complementary angles sum to 90°.'
              : kind === 'supplementary'
                ? 'Supplementary angles on a straight line sum to 180°.'
                : 'Vertical angles across intersecting lines are equal.',
          data: { kind, given },
        },
        hints: [
          kind === 'complementary'
            ? 'Subtract the given angle from 90°.'
            : kind === 'supplementary'
              ? 'Subtract the given angle from 180°.'
              : 'Angles directly across from each other at an intersection are congruent.',
        ],
        workedSteps: [
          {
            title: 'Review',
            text:
              kind === 'complementary'
                ? 'Right angle sum = 90°.'
                : kind === 'supplementary'
                  ? 'Straight line sum = 180°.'
                  : 'Vertical angles are equal.',
          },
          {
            title: 'Solve',
            text: `x = ${ans}°.`,
            latex:
              kind === 'complementary'
                ? `x = 90^\\circ - ${given}^\\circ = ${ans}^\\circ`
                : kind === 'supplementary'
                  ? `x = 180^\\circ - ${given}^\\circ = ${ans}^\\circ`
                  : `x = ${given}^\\circ`,
          },
        ],
        misconceptions:
          suppMistake !== undefined && suppMistake !== ans
            ? [
                {
                  code: 'VERT_AS_SUPP',
                  label: 'Treated vertical angles as supplementary',
                  triggerValue: `${suppMistake}`,
                  feedback: 'These angles are opposite (vertical) across the intersection, so they are equal rather than summing to 180°.',
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.TRANSVERSAL': {
      const relation = pick(rng, ['corresponding', 'alternate interior', 'same-side interior'] as const);
      const given = randInt(rng, 42, 134);
      if (given === 90) return buildProblem(skill, seed + 13, difficulty, mode);
      const ans = relation === 'same-side interior' ? 180 - given : given;
      const other = 180 - ans;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Lines ℓ₁ and ℓ₂ are parallel (ℓ₁ ∥ ℓ₂). Find the measure of angle x (in degrees).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}^\\circ`,
        inputPlaceholder: 'Enter degrees',
        visualSpec: {
          type: 'transversal',
          caption: `Relationship highlighted: ${relation} angles`,
          data: { relation, given },
        },
        hints: [
          relation === 'same-side interior'
            ? 'Same-side (co-interior) angles are supplementary — they add to 180°.'
            : `${relation === 'corresponding' ? 'Corresponding' : 'Alternate interior'} angles on parallel lines are congruent (equal).`,
        ],
        workedSteps: [
          { title: 'Review', text: `Since ℓ₁ ∥ ℓ₂, the marked pair forms ${relation} angles.` },
          {
            title: 'Solve',
            text:
              relation === 'same-side interior'
                ? `x = 180° − ${given}° = ${ans}°.`
                : `x = ${given}° (congruent).`,
            latex: `x = ${ans}^\\circ`,
          },
        ],
        misconceptions:
          other !== ans
            ? [
                {
                  code: 'TRANS_SUPP_CONG',
                  label: 'Confused congruent and supplementary pairs',
                  triggerValue: `${other}`,
                  feedback:
                    relation === 'same-side interior'
                      ? 'Same-side interior angles sum to 180° rather than being equal.'
                      : `${relation === 'corresponding' ? 'Corresponding' : 'Alternate interior'} angles are equal when lines are parallel.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.PYTHAGOREAN': {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17],
        [7, 24, 25],
      ];
      const base = pick(rng, triples);
      const scale = difficulty === 1 ? 1 : difficulty === 2 ? pick(rng, [1, 2]) : randInt(rng, 2, 4);
      const a = base[0] * scale;
      const b = base[1] * scale;
      const c = base[2] * scale;
      const findHyp = difficulty === 1 ? true : rng() > 0.45;
      const flipX = rng() > 0.5;
      const flipY = rng() > 0.5;
      const vertexSets = [
        ['A', 'B', 'C'],
        ['P', 'Q', 'R'],
        ['K', 'L', 'M'],
        ['D', 'E', 'F'],
      ];
      const vertices = pick(rng, vertexSets);
      const ans = findHyp ? c : b;
      const sumMistake = findHyp ? a + b : c - a;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: findHyp
          ? `Find the length of the hypotenuse x in right triangle ${vertices.join('')}.`
          : `Find the length of the missing leg x in right triangle ${vertices.join('')}.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter length x',
        visualSpec: {
          type: 'right_triangle',
          caption: 'Apply a² + b² = c² with right angle at ' + vertices[0],
          data: {
            aLabel: `${a}`,
            bLabel: findHyp ? `${b}` : 'x',
            cLabel: findHyp ? 'x' : `${c}`,
            vertices,
            flipX,
            flipY,
          },
        },
        hints: [
          'The hypotenuse is always the longest side directly across from the right-angle square.',
          findHyp ? `Compute √(${a}² + ${b}²).` : `Compute √(${c}² − ${a}²).`,
        ],
        workedSteps: [
          { title: 'Review', text: 'Pythagorean theorem:', latex: 'a^2 + b^2 = c^2' },
          {
            title: 'Remember',
            text: findHyp
              ? `${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`
              : `${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}`,
            latex: findHyp ? `x^2 = ${c * c}` : `x^2 = ${b * b}`,
          },
          { title: 'Solve', text: 'Take the positive square root.', latex: `x = ${ans}` },
        ],
        misconceptions:
          sumMistake !== ans
            ? [
                {
                  code: 'PYTH_LINEAR',
                  label: 'Added or subtracted sides without squaring',
                  triggerValue: `${sumMistake}`,
                  feedback: 'Remember to square each side length first before adding or subtracting, then take the square root.',
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.PRISM.VOLUME': {
      const unit = pick(rng, ['cm', 'm', 'in', 'ft'] as const);
      const l = randInt(rng, 3, difficulty <= 2 ? 8 : 12);
      const w = randInt(rng, 2, difficulty <= 2 ? 6 : 9);
      const h = randInt(rng, 2, difficulty <= 2 ? 7 : 10);
      const ans = l * w * h;
      const sumSides = l + w + h;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the volume of the rectangular prism (in cubic ${unit}).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}\\text{ ${unit}}^3`,
        inputPlaceholder: `Enter volume in ${unit}³`,
        visualSpec: {
          type: 'prism_3d',
          caption: 'Volume equals base area (l × w) times height (h).',
          data: { l, w, h, unit },
        },
        hints: ['Use V = l × w × h.', `Multiply ${l} × ${w} first, then multiply by ${h}.`],
        workedSteps: [
          { title: 'Review', text: 'Volume formula for a rectangular prism:', latex: 'V = l \\cdot w \\cdot h' },
          { title: 'Remember', text: `Base area = ${l} × ${w} = ${l * w} ${unit}².` },
          { title: 'Solve', text: `Multiply by height ${h}: ${l * w} × ${h} = ${ans} ${unit}³.`, latex: `V = ${ans}\\text{ ${unit}}^3` },
        ],
        misconceptions:
          sumSides !== ans
            ? [
                {
                  code: 'VOL_ADDED',
                  label: 'Added dimensions instead of multiplying',
                  triggerValue: `${sumSides}`,
                  feedback: 'To find 3D volume, multiply length × width × height rather than adding them.',
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.COORD.DISTANCE': {
      const triple = pick(rng, [[3, 4, 5], [6, 8, 10]] as const);
      const swap = rng() > 0.5;
      const dx = (swap ? triple[1] : triple[0]) * (rng() > 0.5 ? 1 : -1);
      const dy = (swap ? triple[0] : triple[1]) * (rng() > 0.5 ? 1 : -1);
      const x1 = randInt(rng, dx > 0 ? -5 : -5 - dx, dx > 0 ? 5 - dx : 5);
      const y1 = randInt(rng, dy > 0 ? -5 : -5 - dy, dy > 0 ? 5 - dy : 5);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      const ans = triple[2];
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the exact distance between points A(${x1}, ${y1}) and B(${x2}, ${y2}) on the coordinate plane.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter distance',
        visualSpec: {
          type: 'coordinate_grid',
          caption: 'Dashed segments show horizontal run (Δx) and vertical rise (Δy).',
          data: {
            segment: { x1, y1, x2, y2, showRiseRun: true },
            points: [
              { x: x1, y: y1, label: `A(${x1},${y1})`, color: '#087ea4' },
              { x: x2, y: y2, label: `B(${x2},${y2})`, color: '#059669' },
            ],
          },
        },
        hints: [`Find Δx = |${x2} − (${x1})| = ${Math.abs(dx)} and Δy = |${y2} − (${y1})| = ${Math.abs(dy)}.`, 'Use d = √(Δx² + Δy²).'],
        workedSteps: [
          { title: 'Review', text: 'Distance formula:', latex: 'd = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}' },
          { title: 'Remember', text: `Δx = ${Math.abs(dx)}, Δy = ${Math.abs(dy)}.`, latex: `d = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${ans * ans}}` },
          { title: 'Solve', text: `The exact distance is ${ans} units.`, latex: `d = ${ans}` },
        ],
        misconceptions: [
          {
            code: 'DIST_MANHATTAN',
            label: 'Used taxicab sum instead of Euclidean distance',
            triggerValue: `${Math.abs(dx) + Math.abs(dy)}`,
            feedback: 'The straight-line distance is the hypotenuse of the right triangle formed by Δx and Δy, not Δx + Δy.',
          },
        ],
      };
    }

    case 'MATH.GEO.SIMILAR.TRIANGLES': {
      const a1 = randInt(rng, 3, 7);
      const b1 = randInt(rng, a1 + 1, a1 + 5);
      const k = pick(rng, [2, 3, 4] as const);
      const a2 = a1 * k;
      const ans = b1 * k;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Triangles ΔABC and ΔDEF are similar (ΔABC ~ ΔDEF). Find the length of side x.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `x = ${ans}`,
        inputPlaceholder: 'Enter length x',
        visualSpec: {
          type: 'similar_triangles',
          caption: `Corresponding sides are proportional by a constant scale factor.`,
          data: { a1, b1, a2 },
        },
        hints: [`Find the scale factor by dividing DE by AB: ${a2} ÷ ${a1} = ${k}.`, `Multiply side AC (${b1}) by ${k}.`],
        workedSteps: [
          { title: 'Review', text: 'Set up a proportion between corresponding sides.', latex: `\\frac{${a1}}{${a2}} = \\frac{${b1}}{x}` },
          { title: 'Remember', text: `Scale factor k = ${a2} ÷ ${a1} = ${k}.` },
          { title: 'Solve', text: `x = ${b1} × ${k} = ${ans}.`, latex: `x = ${ans}` },
        ],
        misconceptions:
          b1 + (a2 - a1) !== ans
            ? [
                {
                  code: 'SIM_ADDITIVE',
                  label: 'Used additive difference instead of scale factor',
                  triggerValue: `${b1 + (a2 - a1)}`,
                  feedback: 'Similar triangles grow by multiplying by a scale factor, not by adding a fixed amount to each side.',
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.TRIG.RATIO': {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17],
      ];
      const [opp, adj, hyp] = pick(rng, triples);
      const fn = pick(rng, ['sin', 'cos', 'tan'] as const);
      const rat =
        fn === 'sin'
          ? makeRational(opp, hyp)
          : fn === 'cos'
            ? makeRational(adj, hyp)
            : makeRational(opp, adj);
      const flipX = rng() > 0.5;
      const flipY = rng() > 0.5;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `In the right triangle shown, find the exact value of ${fn}(θ) as a reduced fraction.`,
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(rat),
        expectedLatex: `\\${fn}(\\theta) = ${formatRationalLatex(rat)}`,
        inputPlaceholder: 'Example: 3/5',
        visualSpec: {
          type: 'right_triangle',
          caption: 'SOH-CAH-TOA: opposite side is across from θ.',
          data: {
            aLabel: `${opp}`,
            bLabel: `${adj}`,
            cLabel: `${hyp}`,
            vertices: ['C', 'A', 'B'],
            theta: 'θ',
            flipX,
            flipY,
          },
        },
        hints: [
          fn === 'sin' ? 'sin(θ) = opposite / hypotenuse' : fn === 'cos' ? 'cos(θ) = adjacent / hypotenuse' : 'tan(θ) = opposite / adjacent',
          `Relative to θ: opposite = ${opp}, adjacent = ${adj}, hypotenuse = ${hyp}.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: `Identify sides relative to θ: opposite = ${opp}, adjacent = ${adj}, hypotenuse = ${hyp}.`,
          },
          {
            title: 'Remember',
            text: fn === 'sin' ? 'sin(θ) = opp / hyp' : fn === 'cos' ? 'cos(θ) = adj / hyp' : 'tan(θ) = opp / adj',
          },
          { title: 'Solve', text: 'Exact ratio:', latex: `\\${fn}(\\theta) = ${formatRationalLatex(rat)}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.EXTERIOR.ANGLE': {
      const a = randInt(rng, 28, 76);
      const b = randInt(rng, 32, 82);
      const ans = a + b;
      const supp = 180 - ans;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Use the Exterior Angle Theorem to find the measure of angle x (in degrees).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}^\\circ`,
        inputPlaceholder: 'Enter degrees',
        visualSpec: {
          type: 'exterior_angle',
          caption: 'An exterior angle equals the sum of the two remote interior angles.',
          data: { a, b },
        },
        hints: [`Add the two non-adjacent interior angles: ${a}° + ${b}°.`],
        workedSteps: [
          { title: 'Review', text: 'Exterior angle theorem:', latex: 'x = a + b' },
          { title: 'Solve', text: `Add ${a}° + ${b}° = ${ans}°.`, latex: `x = ${a}^\\circ + ${b}^\\circ = ${ans}^\\circ` },
        ],
        misconceptions:
          supp > 0 && supp !== ans
            ? [
                {
                  code: 'EXT_INTERIOR_ADJ',
                  label: 'Found adjacent interior angle instead of exterior',
                  triggerValue: `${supp}`,
                  feedback: `${supp}° is the interior angle inside the triangle. The exterior angle x equals the sum of the two remote angles: ${a} + ${b} = ${ans}°.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.NGON.ANGLE_SUM': {
      const n = randInt(rng, 5, difficulty <= 2 ? 8 : 12);
      const ans = (n - 2) * 180;
      const rotation = randInt(rng, 0, 5) * 25;
      const names: Record<number, string> = {
        5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 11: 'hendecagon', 12: 'dodecagon',
      };
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the sum of the interior angles (in degrees) of this ${n}-sided ${names[n] ?? 'polygon'}.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}^\\circ`,
        inputPlaceholder: 'Enter degrees',
        visualSpec: {
          type: 'polygon_id',
          caption: `Divide into ${n - 2} triangles from one vertex: (${n} − 2) × 180°.`,
          data: { sides: n, rotation, color: '#087ea4', showVertices: true },
        },
        hints: [`Use the polygon interior angle sum formula: S = (n − 2) × 180°.`, `Substitute n = ${n}.`],
        workedSteps: [
          { title: 'Review', text: 'Polygon interior angle sum formula:', latex: 'S = (n - 2) \\times 180^\\circ' },
          { title: 'Remember', text: `With n = ${n} sides, there are ${n - 2} non-overlapping triangles.` },
          { title: 'Solve', text: `${n - 2} × 180° = ${ans}°.`, latex: `S = ${ans}^\\circ` },
        ],
        misconceptions: [
          {
            code: 'NGON_FORGOT_SUB2',
            label: 'Multiplied n × 180 instead of (n − 2) × 180',
            triggerValue: `${n * 180}`,
            feedback: `Subtract 2 from the number of sides (${n} − 2 = ${n - 2}) before multiplying by 180°.`,
          },
        ],
      };
    }

    case 'MATH.GEO.COORD.MIDPOINT': {
      const x1 = randInt(rng, -5, 4);
      const y1 = randInt(rng, -5, 4);
      const dx = nonZeroRandInt(rng, -2, 2) * 2;
      const dy = nonZeroRandInt(rng, -2, 2) * 2;
      const x2 = Math.max(-5, Math.min(5, x1 + dx));
      const y2 = Math.max(-5, Math.min(5, y1 + dy));
      if (x1 === x2 && y1 === y2) return buildProblem(skill, seed + 29, difficulty, mode);
      const askX = rng() > 0.5;
      const mxRat = makeRational(x1 + x2, 2);
      const myRat = makeRational(y1 + y2, 2);
      const targetRat = askX ? mxRat : myRat;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askX
          ? `Find the x-coordinate of midpoint M of segment AB joining A(${x1}, ${y1}) and B(${x2}, ${y2}).`
          : `Find the y-coordinate of midpoint M of segment AB joining A(${x1}, ${y1}) and B(${x2}, ${y2}).`,
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(targetRat),
        expectedLatex: formatRationalLatex(targetRat),
        inputPlaceholder: askX ? 'Enter midpoint x' : 'Enter midpoint y',
        visualSpec: {
          type: 'coordinate_grid',
          caption: 'Midpoint M averages the coordinates of endpoints A and B.',
          data: {
            segment: { x1, y1, x2, y2, showRiseRun: false },
            points: [
              { x: x1, y: y1, label: `A(${x1},${y1})`, color: '#087ea4' },
              { x: x2, y: y2, label: `B(${x2},${y2})`, color: '#059669' },
            ],
          },
        },
        hints: [askX ? `Average the x-values: (${x1} + ${x2}) ÷ 2.` : `Average the y-values: (${y1} + ${y2}) ÷ 2.`],
        workedSteps: [
          { title: 'Review', text: 'Midpoint formula:', latex: 'M = \\left(\\frac{x_1 + x_2}{2},\\; \\frac{y_1 + y_2}{2}\\right)' },
          {
            title: 'Solve',
            text: askX ? `x-coordinate = (${x1} + ${x2}) ÷ 2` : `y-coordinate = (${y1} + ${y2}) ÷ 2`,
            latex: formatRationalLatex(targetRat),
          },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.TRANSFORM.TRANSLATE': {
      const basePts = [
        { x: randInt(rng, -4, 0), y: randInt(rng, -3, 1) },
        { x: randInt(rng, -1, 2), y: randInt(rng, -3, 1) },
        { x: randInt(rng, -3, 1), y: randInt(rng, 2, 4) },
      ];
      const tx = nonZeroRandInt(rng, -3, 3);
      const ty = nonZeroRandInt(rng, -3, 3);
      const askX = rng() > 0.5;
      const target = basePts[0];
      const ans = askX ? target.x + tx : target.y + ty;
      const oppositeSign = askX ? target.x - tx : target.y - ty;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Triangle ABC is translated by (x, y) → (x ${tx >= 0 ? `+ ${tx}` : `− ${Math.abs(tx)}`}, y ${ty >= 0 ? `+ ${ty}` : `− ${Math.abs(ty)}`}). Given A(${target.x}, ${target.y}), what is the ${askX ? 'x' : 'y'}-coordinate of image A′?`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: askX ? "Enter A' x-value" : "Enter A' y-value",
        visualSpec: {
          type: 'coordinate_grid',
          caption: 'Pre-image ΔABC shown before translation.',
          data: {
            polygon: basePts,
            points: [
              { x: basePts[0].x, y: basePts[0].y, label: `A(${basePts[0].x},${basePts[0].y})`, color: '#b45309' },
              { x: basePts[1].x, y: basePts[1].y, label: 'B', color: '#087ea4' },
              { x: basePts[2].x, y: basePts[2].y, label: 'C', color: '#087ea4' },
            ],
          },
        },
        hints: [askX ? `Add ${tx} to the x-coordinate ${target.x}.` : `Add ${ty} to the y-coordinate ${target.y}.`],
        workedSteps: [
          { title: 'Review', text: `Apply the translation rule to A(${target.x}, ${target.y}).` },
          {
            title: 'Solve',
            text: askX
              ? `${target.x} + (${tx}) = ${ans}.`
              : `${target.y} + (${ty}) = ${ans}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions:
          oppositeSign !== ans
            ? [
                {
                  code: 'TRANS_SIGN_FLIP',
                  label: 'Shifted in opposite direction',
                  triggerValue: `${oppositeSign}`,
                  feedback: `Check the sign of the shift: ${askX ? `add ${tx}` : `add ${ty}`} directly to the pre-image coordinate.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.CIRCLE.INVERSE_RADIUS': {
      const unit = pick(rng, ['cm', 'm', 'in'] as const);
      const r = randInt(rng, 2, difficulty <= 2 ? 9 : 14);
      const fromArea = rng() > 0.5;
      const givenCoeff = fromArea ? r * r : 2 * r;
      const angle = randInt(rng, 0, 5) * 30;
      const forgotSqrt = fromArea ? givenCoeff : givenCoeff;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: fromArea
          ? `A circle has an exact area of ${givenCoeff}π ${unit}². Find its radius r (in ${unit}).`
          : `A circle has an exact circumference of ${givenCoeff}π ${unit}. Find its radius r (in ${unit}).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${r}`,
        expectedLatex: `r = ${r}\\text{ ${unit}}`,
        inputPlaceholder: `Enter radius in ${unit}`,
        visualSpec: {
          type: 'circle_diagram',
          caption: fromArea ? `Given A = ${givenCoeff}π ${unit}²` : `Given C = ${givenCoeff}π ${unit}`,
          data: { value: '?', isDiameter: false, unit, angle },
        },
        hints: [
          fromArea ? `Set πr² = ${givenCoeff}π, cancel π, then take the positive square root.` : `Set 2πr = ${givenCoeff}π, cancel π, then divide by 2.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: fromArea ? 'Circle area formula:' : 'Circle circumference formula:',
            latex: fromArea ? `\\pi r^2 = ${givenCoeff}\\pi` : `2\\pi r = ${givenCoeff}\\pi`,
          },
          {
            title: 'Solve',
            text: fromArea ? `r² = ${givenCoeff} → r = ${r} ${unit}.` : `2r = ${givenCoeff} → r = ${r} ${unit}.`,
            latex: `r = ${r}`,
          },
        ],
        misconceptions:
          forgotSqrt !== r
            ? [
                {
                  code: fromArea ? 'CIRCLE_INV_NO_SQRT' : 'CIRCLE_INV_DIAMETER',
                  label: fromArea ? 'Stopped at r² instead of r' : 'Returned diameter instead of radius',
                  triggerValue: `${forgotSqrt}`,
                  feedback: fromArea
                    ? `Take the square root of ${givenCoeff} to find the radius r.`
                    : `${givenCoeff} is the diameter. Divide by 2 to find the radius r.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.EARLY.CLOCK.READ': {
      const hour = randInt(rng, 1, 12);
      const minutePool =
        difficulty === 1
          ? [0, 30]
          : difficulty === 2
            ? [0, 15, 30, 45]
            : [5, 10, 15, 20, 25, 35, 40, 45, 50, 55];
      const minute = pick(rng, minutePool);
      const fmtTime = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
      const correctStr = fmtTime(hour, minute);
      const candidates = [
        fmtTime(hour === 12 ? 1 : hour + 1, minute),
        fmtTime(hour === 1 ? 12 : hour - 1, minute),
        fmtTime(hour, (minute + 30) % 60),
        fmtTime(hour, (minute + 5) % 60),
        fmtTime(Math.max(1, Math.min(12, Math.floor(minute / 5) || 12)), (hour % 12) * 5),
      ];
      const uniqueDistractors: string[] = [];
      for (const c of candidates) {
        if (c !== correctStr && !uniqueDistractors.includes(c)) {
          uniqueDistractors.push(c);
        }
        if (uniqueDistractors.length === 3) break;
      }
      const optionTexts = [correctStr, ...uniqueDistractors];
      // Deterministic shuffle
      for (let i = optionTexts.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [optionTexts[i], optionTexts[j]] = [optionTexts[j], optionTexts[i]];
      }
      const ids = ['A', 'B', 'C', 'D'] as const;
      const choices = optionTexts.map((label, idx) => ({ id: ids[idx], label }));
      const expectedId = ids[optionTexts.indexOf(correctStr)];
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'What time is shown on the analog clock?',
        answerContract: skill.answerContract,
        expectedAnswer: expectedId,
        expectedLatex: `\\text{${correctStr}}`,
        inputPlaceholder: 'Select the time',
        choices,
        visualSpec: {
          type: 'analog_clock',
          caption: 'Short dark hand = hour, long blue hand = minutes.',
          data: { hour, minute },
        },
        hints: [
          `Look at the short hour hand first: it points to ${hour} or just past ${hour}.`,
          `Count by 5s around the clock from 12 to the long minute hand (${minute} minutes).`,
        ],
        workedSteps: [
          { title: 'Review', text: 'The short hand shows the hour; the long hand shows the minutes (each number = 5 minutes).' },
          { title: 'Remember', text: `The hour hand is at or just past ${hour}; the minute hand marks ${String(minute).padStart(2, '0')}.` },
          { title: 'Solve', text: `The clock shows ${correctStr}.`, latex: `\\text{${correctStr}}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.EARLY.NUMBERLINE.ID': {
      const useNegatives = difficulty >= 3;
      const step = difficulty === 1 ? 1 : difficulty === 2 ? 2 : pick(rng, [2, 5] as const);
      const min = useNegatives ? -5 * step : 0;
      const max = useNegatives ? 5 * step : 10 * step;
      const tickCount = (max - min) / step;
      const tickIdx = randInt(rng, 1, tickCount - 1);
      const point = min + tickIdx * step;
      const wrongOneUnit = point + 1;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'What number is marked by point A on the number line?',
        answerContract: skill.answerContract,
        expectedAnswer: `${point}`,
        expectedLatex: `${point}`,
        inputPlaceholder: 'Enter integer',
        visualSpec: {
          type: 'number_line',
          caption: `Each interval increases by ${step}.`,
          data: { min, max, step, point, label: 'A' },
        },
        hints: [
          `Check the spacing between consecutive tick marks: each jump equals ${step}.`,
          useNegatives ? `Count carefully left (negative) or right (positive) from 0.` : `Count forward from ${min} by ${step}s.`,
        ],
        workedSteps: [
          { title: 'Review', text: `The number line runs from ${min} to ${max} in steps of ${step}.` },
          { title: 'Remember', text: `Point A sits ${tickIdx} tick mark${tickIdx === 1 ? '' : 's'} to the right of ${min}.` },
          { title: 'Solve', text: `${min} + ${tickIdx} × ${step} = ${point}.`, latex: `${point}` },
        ],
        misconceptions:
          step > 1 && wrongOneUnit !== point
            ? [
                {
                  code: 'NLINE_UNIT_STEP',
                  label: 'Counted tick marks by 1 instead of the scale step',
                  triggerValue: `${min + tickIdx}`,
                  feedback: `Each tick mark represents ${step}, not 1. Multiply the number of jumps by ${step}.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.NUM.MULT.FLUENCY': {
      const aMin = difficulty === 1 ? 2 : difficulty === 2 ? 3 : difficulty === 3 ? 6 : 7;
      const aMax = difficulty === 1 ? 5 : difficulty === 2 ? 9 : difficulty === 3 ? 12 : 15;
      const bMin = 2;
      const bMax = difficulty === 1 ? 6 : difficulty === 2 ? 9 : 12;
      const a = randInt(rng, aMin, aMax);
      const b = randInt(rng, bMin, bMax);
      const ans = a * b;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Multiply.',
        promptLatex: `${a} \\times ${b}`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter product',
        hints: [`Think of ${a} equal groups of ${b}.`],
        workedSteps: [
          { title: 'Review', text: `Recall the product of ${a} and ${b}.`, latex: `${a} \\times ${b}` },
          { title: 'Solve', text: `${a} × ${b} = ${ans}.`, latex: `${a} \\times ${b} = ${ans}` },
        ],
        misconceptions:
          a + b !== ans
            ? [
                {
                  code: 'MULT_ADDED',
                  label: 'Added factors instead of multiplying',
                  triggerValue: `${a + b}`,
                  feedback: 'The × symbol means multiplication (repeated addition), not adding the two numbers once.',
                },
              ]
            : [],
      };
    }

    case 'MATH.NUM.DIV.FLUENCY': {
      const dMax = difficulty === 1 ? 5 : difficulty === 2 ? 9 : 12;
      const qMax = difficulty === 1 ? 6 : difficulty === 2 ? 9 : difficulty === 3 ? 12 : 15;
      const divisor = randInt(rng, 2, dMax);
      const quotient = randInt(rng, 2, qMax);
      const dividend = divisor * quotient;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Divide.',
        promptLatex: `${dividend} \\div ${divisor}`,
        answerContract: skill.answerContract,
        expectedAnswer: `${quotient}`,
        expectedLatex: `${quotient}`,
        inputPlaceholder: 'Enter quotient',
        hints: [`Use the inverse multiplication fact: ${divisor} × ? = ${dividend}.`],
        workedSteps: [
          { title: 'Review', text: 'Rewrite division as a missing-factor multiplication fact.' },
          { title: 'Remember', text: `${divisor} × ${quotient} = ${dividend}.` },
          { title: 'Solve', text: `The exact quotient is ${quotient}.`, latex: `${dividend} \\div ${divisor} = ${quotient}` },
        ],
        misconceptions:
          dividend - divisor !== quotient
            ? [
                {
                  code: 'DIV_SUBTRACTED',
                  label: 'Subtracted instead of dividing',
                  triggerValue: `${dividend - divisor}`,
                  feedback: `Find how many equal groups of ${divisor} fit into ${dividend}.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.FRAC.BAR.ID': {
      const denPool = difficulty === 1 ? [2, 3, 4] : difficulty === 2 ? [4, 5, 6, 8] : [6, 8, 9, 10, 12];
      const den = pick(rng, denPool);
      const num = randInt(rng, 1, den - 1);
      const rat = makeRational(num, den);
      const inv = makeRational(den, num);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'What fraction of the bar is shaded? Enter your answer as a reduced fraction.',
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(rat),
        expectedLatex: formatRationalLatex(rat),
        inputPlaceholder: 'Example: 3/4',
        visualSpec: {
          type: 'fraction_bars',
          caption: `${num} of ${den} equal parts are shaded.`,
          data: { bars: [{ num, den, label: 'Shaded part of 1 whole', color: '#087ea4' }] },
        },
        hints: [
          'Count the shaded equal pieces for the numerator (top).',
          'Count the total equal pieces in the whole bar for the denominator (bottom), then reduce if possible.',
        ],
        workedSteps: [
          { title: 'Review', text: `Numerator (shaded) = ${num}; denominator (total equal parts) = ${den}.` },
          { title: 'Solve', text: 'Write in lowest terms:', latex: `\\frac{${num}}{${den}} = ${formatRationalLatex(rat)}` },
        ],
        misconceptions:
          formatRational(inv) !== formatRational(rat)
            ? [
                {
                  code: 'FRAC_INVERTED',
                  label: 'Swapped numerator and denominator',
                  triggerValue: formatRational(inv),
                  feedback: 'Place the shaded parts on top (numerator) and the total equal parts on the bottom (denominator).',
                },
              ]
            : [],
      };
    }

    case 'MATH.FRAC.ADD_SUB': {
      const likeDen = difficulty <= 2;
      const isAdd = difficulty === 1 ? true : rng() > 0.4;
      let d1: number;
      let d2: number;
      let n1: number;
      let n2: number;
      if (likeDen) {
        const d = pick(rng, [4, 5, 6, 8, 10] as const);
        d1 = d;
        d2 = d;
        if (isAdd) {
          n1 = randInt(rng, 1, d - 2);
          n2 = randInt(rng, 1, d - n1);
        } else {
          n1 = randInt(rng, 2, d - 1);
          n2 = randInt(rng, 1, n1 - 1);
        }
      } else {
        const pair = pick(rng, [[2, 4], [2, 6], [3, 6], [4, 8], [2, 3], [3, 4]] as const);
        d1 = pair[0];
        d2 = pair[1];
        if (isAdd) {
          n1 = randInt(rng, 1, d1 - 1);
          n2 = randInt(rng, 1, d2 - 1);
        } else {
          n1 = d1 - 1;
          n2 = 1;
          if (n1 * d2 <= n2 * d1) {
            d1 = 3;
            n1 = 2;
            d2 = 4;
            n2 = 1;
          }
        }
      }
      const resNum = isAdd ? n1 * d2 + n2 * d1 : n1 * d2 - n2 * d1;
      const resDen = d1 * d2;
      const ans = makeRational(resNum, resDen);
      const opSign = isAdd ? '+' : '-';
      const naiveAdd = makeRational(isAdd ? n1 + n2 : Math.abs(n1 - n2), d1 + d2);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `${isAdd ? 'Add' : 'Subtract'} the fractions. Write your answer in simplest form.`,
        promptLatex: `\\frac{${n1}}{${d1}} ${opSign} \\frac{${n2}}{${d2}}`,
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(ans),
        expectedLatex: formatRationalLatex(ans),
        inputPlaceholder: 'Example: 5/6',
        visualSpec: {
          type: 'fraction_bars',
          caption: likeDen ? 'Like denominators: keep the denominator.' : 'Convert to a common denominator before combining.',
          data: {
            bars: [
              { num: n1, den: d1, label: `${n1}/${d1}`, color: '#087ea4' },
              { num: n2, den: d2, label: `${n2}/${d2}`, color: '#059669' },
            ],
          },
        },
        hints: [
          likeDen
            ? `Both fractions share denominator ${d1}. Combine the numerators.`
            : `Rewrite both fractions with a common denominator of ${d1 === d2 ? d1 : resDen}.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: likeDen
              ? `Keep denominator ${d1} and ${isAdd ? 'add' : 'subtract'} numerators.`
              : `Use common denominator ${resDen}: ${n1 * d2}/${resDen} ${opSign} ${n2 * d1}/${resDen}.`,
          },
          { title: 'Solve', text: 'Simplify to lowest terms:', latex: formatRationalLatex(ans) },
        ],
        misconceptions:
          !likeDen && formatRational(naiveAdd) !== formatRational(ans)
            ? [
                {
                  code: 'FRAC_ADD_DENS',
                  label: 'Added or subtracted denominators directly',
                  triggerValue: formatRational(naiveAdd),
                  feedback: 'Never add or subtract denominators directly. Rewrite using a common denominator first.',
                },
              ]
            : [],
      };
    }

    case 'MATH.FRAC.DEC_PCT': {
      const benchmarks: [number, number][] = [
        [1, 4], [1, 2], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [3, 20], [7, 20],
      ];
      const [n, d] = pick(rng, benchmarks);
      const pct = (n * 100) / d;
      const dec = n / d;
      const askPct = rng() > 0.45;
      const ans = askPct ? makeRational(pct, 1) : makeRational(n, d);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askPct
          ? `Convert ${dec} to a percent (enter the number without %).`
          : `Convert ${pct}% to a reduced fraction.`,
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(ans),
        expectedLatex: askPct ? `${pct}\\%` : formatRationalLatex(ans),
        inputPlaceholder: askPct ? 'Example: 75' : 'Example: 3/4',
        hints: [
          askPct
            ? 'Multiply the decimal by 100 (shift the decimal point two places right).'
            : `Write ${pct}/100 and reduce to lowest terms.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: askPct ? 'Percent means “per 100”.' : `Place ${pct} over 100.`,
          },
          {
            title: 'Solve',
            text: askPct ? `${dec} × 100 = ${pct}%.` : `${pct}/100 = ${formatRational(ans)}.`,
            latex: askPct ? `${pct}\\%` : formatRationalLatex(ans),
          },
        ],
        misconceptions:
          askPct
            ? [
                {
                  code: 'PCT_FORGOT_100',
                  label: 'Entered the decimal without multiplying by 100',
                  triggerValue: `${dec}`,
                  feedback: `Multiply ${dec} by 100 to convert it into a percent (${pct}%).`,
                },
              ]
            : [],
      };
    }

    case 'MATH.ALG.BALANCE.SOLVE': {
      const a = randInt(rng, 2, difficulty <= 2 ? 4 : 6);
      const xVal = randInt(rng, 1, difficulty <= 2 ? 8 : 12);
      const b = randInt(rng, 1, difficulty <= 2 ? 10 : 18);
      const c = a * xVal + b;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'The balance scale is level. Find the exact value of x.',
        promptLatex: `${a}x + ${b} = ${c}`,
        answerContract: skill.answerContract,
        expectedAnswer: `${xVal}`,
        expectedLatex: `x = ${xVal}`,
        inputPlaceholder: 'Enter value of x',
        visualSpec: {
          type: 'balance_scale',
          caption: 'Remove the constant weight from both pans, then divide equally.',
          data: { a, b, c },
        },
        hints: [
          `Subtract ${b} from both sides to isolate ${a}x.`,
          `Divide the remaining weight (${c - b}) by ${a}.`,
        ],
        workedSteps: [
          { title: 'Review', text: 'Write the equation modeled by the balanced pans.', latex: `${a}x + ${b} = ${c}` },
          { title: 'Remember', text: `Subtract ${b} from both sides: ${a}x = ${c - b}.` },
          { title: 'Solve', text: `Divide both sides by ${a}: x = ${xVal}.`, latex: `x = ${xVal}` },
        ],
        misconceptions:
          c - b !== xVal
            ? [
                {
                  code: 'BAL_NO_DIV',
                  label: 'Subtracted constant without dividing by coefficient',
                  triggerValue: `${c - b}`,
                  feedback: `After removing ${b} from both pans, ${a}x = ${c - b}. Divide by ${a} to find one x.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.ALG.QUAD.FACTOR_ROOT': {
      const bound = difficulty === 1 ? 5 : difficulty === 2 ? 7 : 9;
      let r1 = nonZeroRandInt(rng, -bound, bound);
      let r2 = nonZeroRandInt(rng, -bound, bound);
      if (r1 === r2) r2 = r1 > 0 ? r1 - 2 || -1 : r1 + 2 || 1;
      const smallRoot = Math.min(r1, r2);
      const largeRoot = Math.max(r1, r2);
      const b = -(r1 + r2);
      const c = r1 * r2;
      const askLarger = rng() > 0.5;
      const ans = askLarger ? largeRoot : smallRoot;
      const bTerm = b === 0 ? '' : b > 0 ? ` + ${b}x` : ` - ${Math.abs(b)}x`;
      const cTerm = c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`;
      const eqLatex = `x^2${bTerm}${cTerm} = 0`;
      const fac1 = r1 >= 0 ? `(x - ${r1})` : `(x + ${Math.abs(r1)})`;
      const fac2 = r2 >= 0 ? `(x - ${r2})` : `(x + ${Math.abs(r2)})`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Solve by factoring and enter the ${askLarger ? 'larger' : 'smaller'} root.`,
        promptLatex: eqLatex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `x = ${ans}`,
        inputPlaceholder: `Enter ${askLarger ? 'larger' : 'smaller'} root`,
        hints: [
          `Find two numbers that multiply to ${c} and add to ${b}.`,
          `Set each factor equal to 0 and pick the ${askLarger ? 'larger' : 'smaller'} solution.`,
        ],
        workedSteps: [
          { title: 'Review', text: 'Factor the quadratic into two linear binomials:', latex: `${fac1}${fac2} = 0` },
          { title: 'Remember', text: `Setting each factor to 0 gives x = ${smallRoot} and x = ${largeRoot}.` },
          { title: 'Solve', text: `The ${askLarger ? 'larger' : 'smaller'} root is ${ans}.`, latex: `x = ${ans}` },
        ],
        misconceptions: [
          {
            code: 'QUAD_SIGN_FLIP',
            label: 'Reported factor constant instead of zero-product root',
            triggerValue: `${-ans}`,
            feedback: 'Remember the Zero Product Property: if (x − r) = 0, then x = +r (opposite sign).',
          },
        ],
      };
    }

    case 'MATH.CALC.POWER_RULE': {
      const a = nonZeroRandInt(rng, difficulty <= 2 ? 1 : -4, 5);
      const n = difficulty === 1 ? 2 : pick(rng, [2, 3] as const);
      const b = nonZeroRandInt(rng, -5, 5);
      const x0 = nonZeroRandInt(rng, -3, 4);
      const ans = a * n * Math.pow(x0, n - 1) + b;
      const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
      const bTerm = b > 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`;
      const fLatex = `f(x) = ${aStr}x^${n} ${bTerm}`;
      const noMultN = a * Math.pow(x0, n - 1) + b;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Use the power rule to find f′(${x0}).`,
        promptLatex: fLatex,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `f'(${x0}) = ${ans}`,
        inputPlaceholder: 'Enter exact integer',
        hints: [
          `Apply d/dx [axⁿ] = n·axⁿ⁻¹ and d/dx [bx] = b.`,
          `Substitute x = ${x0} into f′(x) = ${a * n}x${n - 1 === 1 ? '' : `^${n - 1}`} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}.`,
        ],
        workedSteps: [
          { title: 'Review', text: 'Differentiate term by term using the power rule:', latex: `f'(x) = ${a * n}x${n - 1 === 1 ? '' : `^${n - 1}`} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}` },
          { title: 'Remember', text: `Substitute x = ${x0}.` },
          { title: 'Solve', text: `f′(${x0}) = ${ans}.`, latex: `f'(${x0}) = ${ans}` },
        ],
        misconceptions:
          noMultN !== ans
            ? [
                {
                  code: 'CALC_FORGOT_COEFF',
                  label: 'Lowered the exponent without multiplying by n',
                  triggerValue: `${noMultN}`,
                  feedback: `When applying the power rule to ${aStr}x^${n}, multiply by the original exponent ${n} before subtracting 1 from the power.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.DATA.BARGRAPH.READ': {
      const sets = [
        ['Books', 'Games', 'Music', 'Art'],
        ['Apples', 'Pears', 'Plums', 'Berries'],
        ['Dogs', 'Cats', 'Birds', 'Fish'],
      ];
      const labels = pick(rng, sets);
      const vals = labels.map(() => randInt(rng, 4, difficulty <= 2 ? 18 : 28));
      // Ensure distinct min/max for clean questions
      for (let i = 0; i < vals.length; i++) {
        for (let j = i + 1; j < vals.length; j++) {
          if (vals[i] === vals[j]) vals[j] += 1;
        }
      }
      const bars = labels.map((label, idx) => ({ label, value: vals[idx] }));
      const modeAsk = pick(rng, ['sum_two', 'diff_max_min', 'total_all'] as const);
      const sorted = [...vals].sort((x, y) => x - y);
      let promptText: string;
      let ans: number;
      let explanation: string;
      if (modeAsk === 'sum_two') {
        ans = vals[0] + vals[1];
        promptText = `How many ${labels[0].toLowerCase()} and ${labels[1].toLowerCase()} are there in total?`;
        explanation = `${vals[0]} + ${vals[1]} = ${ans}.`;
      } else if (modeAsk === 'diff_max_min') {
        ans = sorted[sorted.length - 1] - sorted[0];
        promptText = 'How many more items are in the tallest category than in the shortest category?';
        explanation = `${sorted[sorted.length - 1]} − ${sorted[0]} = ${ans}.`;
      } else {
        ans = vals.reduce((acc, v) => acc + v, 0);
        promptText = 'What is the total count across all four categories?';
        explanation = `${vals.join(' + ')} = ${ans}.`;
      }
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: promptText,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter total',
        visualSpec: {
          type: 'bar_chart',
          caption: 'Read the value labeled above each bar.',
          data: { bars },
        },
        hints: [explanation.split('=')[0].trim() + ' = ?'],
        workedSteps: [
          { title: 'Review', text: bars.map((b) => `${b.label}: ${b.value}`).join(' · ') },
          { title: 'Solve', text: explanation, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.PROB.SIMPLE': {
      const colors = ['blue', 'green', 'red', 'amber'] as const;
      const targetColor = pick(rng, colors);
      const fav = randInt(rng, 2, difficulty <= 2 ? 5 : 8);
      const other = randInt(rng, 3, difficulty <= 2 ? 8 : 12);
      const total = fav + other;
      const rat = makeRational(fav, total);
      const comp = makeRational(other, total);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A bag contains ${fav} ${targetColor} marbles and ${other} other marbles. What is the probability of randomly picking a ${targetColor} marble? Enter a reduced fraction.`,
        answerContract: skill.answerContract,
        expectedAnswer: formatRational(rat),
        expectedLatex: formatRationalLatex(rat),
        inputPlaceholder: 'Example: 2/5',
        hints: [
          `Find the total number of marbles first: ${fav} + ${other} = ${total}.`,
          `Divide favorable (${fav}) by total (${total}) and reduce.`,
        ],
        workedSteps: [
          { title: 'Review', text: 'Probability = favorable outcomes ÷ total possible outcomes.' },
          { title: 'Remember', text: `Favorable = ${fav}; total = ${fav} + ${other} = ${total}.` },
          { title: 'Solve', text: 'Reduce to lowest terms:', latex: `\\frac{${fav}}{${total}} = ${formatRationalLatex(rat)}` },
        ],
        misconceptions:
          formatRational(comp) !== formatRational(rat)
            ? [
                {
                  code: 'PROB_COMPLEMENT',
                  label: 'Found probability of the opposite event',
                  triggerValue: formatRational(comp),
                  feedback: `Use the ${fav} ${targetColor} marbles in the numerator, not the ${other} other marbles.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.ALG.INEQ.LINEAR': {
      const ops = ['<', '<=', '>', '>='] as const;
      const opLatexMap: Record<(typeof ops)[number], string> = {
        '<': '<',
        '<=': '\\le',
        '>': '>',
        '>=': '\\ge',
      };
      const flipIneq = (o: (typeof ops)[number]): (typeof ops)[number] =>
        o === '<' ? '>' : o === '<=' ? '>=' : o === '>' ? '<' : '<=';

      const negCoeff = difficulty >= 2 && (difficulty >= 3 || rng() > 0.35);
      const aMag = difficulty === 1 ? randInt(rng, 2, 5) : randInt(rng, 2, 7);
      const a = negCoeff ? -aMag : aMag;
      const xVal = randInt(rng, difficulty === 1 ? 1 : -8, difficulty === 1 ? 9 : 8);
      const useTwoStep = difficulty >= 2 || rng() > 0.4;
      const b = useTwoStep ? nonZeroRandInt(rng, -12, 12) : 0;
      const c = a * xVal + b;
      const startOp = pick(rng, ops);
      const finalOp = a < 0 ? flipIneq(startOp) : startOp;

      const bTerm = b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`;
      const promptLatex = `${a}x${bTerm} ${opLatexMap[startOp]} ${c}`;
      const expected = `x ${finalOp} ${xVal}`;
      const expectedLatex = `x ${opLatexMap[finalOp]} ${xVal}`;

      const misconceptions =
        a < 0
          ? [
              {
                code: 'INEQ_NO_FLIP',
                label: 'Did not flip the inequality sign when dividing by a negative',
                triggerValue: `x ${startOp} ${xVal}`,
                feedback: `Dividing both sides by a negative number (${a}) reverses the inequality symbol from ${startOp} to ${finalOp}.`,
              },
            ]
          : [];

      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve the inequality for x. Type <, >, <=, or >=.',
        promptLatex,
        answerContract: skill.answerContract,
        variable: 'x',
        expectedAnswer: expected,
        expectedLatex,
        inputPlaceholder: 'Example: x >= -3',
        hints: [
          b !== 0
            ? `First ${b > 0 ? `subtract ${b}` : `add ${Math.abs(b)}`} from both sides to isolate ${a}x.`
            : `Divide both sides by ${a}.`,
          a < 0
            ? `Remember: dividing or multiplying both sides by a negative number (${a}) flips the inequality symbol.`
            : `Since ${a} is positive, keep the inequality symbol pointing the same way.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: b !== 0 ? `Isolate the variable term by undoing ${b > 0 ? `+ ${b}` : `− ${Math.abs(b)}`}.` : 'Start with the given inequality.',
            latex: b !== 0 ? `${a}x ${opLatexMap[startOp]} ${c - b}` : promptLatex,
          },
          {
            title: 'Remember',
            text: a < 0
              ? `Divide both sides by ${a} and flip ${startOp} to ${finalOp}.`
              : `Divide both sides by ${a}; the symbol stays ${finalOp}.`,
          },
          { title: 'Solve', text: 'Solution set:', latex: expectedLatex },
        ],
        stepCheck:
          b !== 0
            ? {
                label: 'Step 1 check',
                prompt: `After ${b > 0 ? `subtracting ${b}` : `adding ${Math.abs(b)}`} on both sides, what constant is on the right-hand side?`,
                expectedAnswer: `${c - b}`,
                answerContract: 'NUMERIC_EXACT_V1',
                placeholder: 'Enter right-hand number',
                hint: `Compute ${c} ${b > 0 ? `− ${b}` : `+ ${Math.abs(b)}`}.`,
              }
            : undefined,
        misconceptions,
      };
    }

    case 'MATH.ALG.SYSTEM.PAIR': {
      const bound = difficulty === 1 ? 4 : difficulty === 2 ? 5 : 6;
      const x = randInt(rng, difficulty === 1 ? 0 : -bound, bound);
      const y = randInt(rng, difficulty === 1 ? 0 : -bound, bound);
      const slopePool = difficulty === 1 ? [1, 2, -1] : [-3, -2, -1, 1, 2, 3];
      const m1 = pick(rng, slopePool);
      let m2 = pick(rng, slopePool);
      if (m2 === m1) m2 = m1 > 0 ? -1 : 2;
      const b1 = y - m1 * x;
      const b2 = y - m2 * x;

      const fmtLine = (m: number, b: number) => {
        const mPart = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
        const bPart = b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`;
        return `y = ${mPart}${bPart}`;
      };
      const eq1 = fmtLine(m1, b1);
      const eq2 = fmtLine(m2, b2);
      const expected = `(${x}, ${y})`;

      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Solve the system of linear equations. Enter the solution as an ordered pair (x, y).',
        promptLatex: `\\begin{cases} ${eq1} \\\\ ${eq2} \\end{cases}`,
        answerContract: skill.answerContract,
        expectedAnswer: expected,
        expectedLatex: expected,
        inputPlaceholder: 'Example: (3, -2)',
        hints: [
          `Set the two expressions for y equal: ${eq1.slice(4)} = ${eq2.slice(4)}.`,
          'Solve for x first, then substitute x back into either equation to find y.',
        ],
        workedSteps: [
          {
            title: 'Review',
            text: 'Use substitution (both equations already equal y).',
            latex: `${eq1.slice(4)} = ${eq2.slice(4)}`,
          },
          {
            title: 'Remember',
            text: `Collecting terms gives ${m1 - m2}x = ${b2 - b1}, so x = ${x}. Substitute back to find y = ${y}.`,
          },
          { title: 'Solve', text: 'Intersection point:', latex: expected },
        ],
        stepCheck: {
          label: 'Step 1 check',
          prompt: 'Solve for the x-coordinate first before finding y. What is x?',
          expectedAnswer: `${x}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Enter x',
          hint: `Simplify ${m1 - m2}x = ${b2 - b1}.`,
        },
        misconceptions:
          x !== y
            ? [
                {
                  code: 'SYS_SWAPPED_XY',
                  label: 'Swapped x and y coordinates',
                  triggerValue: `(${y}, ${x})`,
                  feedback: `Ordered pairs are always written (x, y). Here x = ${x} comes first and y = ${y} comes second.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.COORD.MIDPOINT_PAIR': {
      const x1 = randInt(rng, -5, 4);
      const y1 = randInt(rng, -5, 4);
      const stepPool = difficulty === 1 ? [-2, 2] : [-3, -2, -1, 1, 2, 3];
      const dx = difficulty <= 2 ? pick(rng, [-2, 2, 4, -4] as const) : pick(rng, stepPool) * (rng() > 0.5 ? 2 : 1);
      const dy = difficulty <= 2 ? pick(rng, [-2, 2, 4, -4] as const) : pick(rng, stepPool) * (rng() > 0.5 ? 2 : 1);
      const x2 = Math.max(-5, Math.min(5, x1 + dx));
      const y2 = Math.max(-5, Math.min(5, y1 + dy));
      if (x1 === x2 && y1 === y2) return buildProblem(skill, seed + 37, difficulty, mode);
      const mxRat = makeRational(x1 + x2, 2);
      const myRat = makeRational(y1 + y2, 2);
      const expected = `(${formatRational(mxRat)}, ${formatRational(myRat)})`;
      const expectedLatex = `\\left(${formatRationalLatex(mxRat)},\\; ${formatRationalLatex(myRat)}\\right)`;

      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the midpoint M of segment AB joining A(${x1}, ${y1}) and B(${x2}, ${y2}). Enter as (x, y).`,
        answerContract: skill.answerContract,
        expectedAnswer: expected,
        expectedLatex,
        inputPlaceholder: 'Example: (1, -3/2)',
        visualSpec: {
          type: 'coordinate_grid',
          caption: 'Midpoint M averages the x-coordinates and the y-coordinates.',
          data: {
            segment: { x1, y1, x2, y2, showRiseRun: false },
            points: [
              { x: x1, y: y1, label: `A(${x1},${y1})`, color: '#087ea4' },
              { x: x2, y: y2, label: `B(${x2},${y2})`, color: '#059669' },
            ],
          },
        },
        hints: [
          `Average the x-values: (${x1} + ${x2}) ÷ 2.`,
          `Average the y-values: (${y1} + ${y2}) ÷ 2.`,
        ],
        workedSteps: [
          {
            title: 'Review',
            text: 'Midpoint formula:',
            latex: 'M = \\left(\\frac{x_1 + x_2}{2},\\; \\frac{y_1 + y_2}{2}\\right)',
          },
          {
            title: 'Solve',
            text: `Average x and y separately to get ${expected}.`,
            latex: `M = ${expectedLatex}`,
          },
        ],
        misconceptions:
          !rationalEq(mxRat, myRat)
            ? [
                {
                  code: 'MID_SWAPPED',
                  label: 'Swapped x and y coordinates of the midpoint',
                  triggerValue: `(${formatRational(myRat)}, ${formatRational(mxRat)})`,
                  feedback: `Write the horizontal average (${formatRational(mxRat)}) first and the vertical average (${formatRational(myRat)}) second.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.FUNC.QUAD.VERTEX_PAIR': {
      const a = pick(rng, [-1, 1] as const);
      const h = randInt(rng, difficulty === 1 ? -2 : -3, difficulty === 1 ? 2 : 3);
      const k = a > 0 ? randInt(rng, -4, 1) : randInt(rng, -1, 4);
      const hExpr = h === 0 ? 'x^2' : h > 0 ? `(x - ${h})^2` : `(x + ${Math.abs(h)})^2`;
      const lead = a === -1 ? '-' : '';
      const kExpr = k === 0 ? '' : k > 0 ? ` + ${k}` : ` - ${Math.abs(k)}`;
      const ruleLatex = `f(x) = ${lead}${hExpr}${kExpr}`;
      const expected = `(${h}, ${k})`;
      const miscs: MisconceptionRule[] = [];
      if (h !== 0) {
        miscs.push({
          code: 'VTX_SIGN_FLIP',
          label: 'Flipped the sign of h inside (x − h)²',
          triggerValue: `(${-h}, ${k})`,
          feedback: `In vertex form a(x − h)² + k, (x ${h > 0 ? `− ${h}` : `+ ${Math.abs(h)}`})² shifts the vertex to x = ${h}, not ${-h}.`,
        });
      }
      if (h !== k && !(h !== 0 && k === -h && h === k)) {
        miscs.push({
          code: 'VTX_SWAPPED',
          label: 'Swapped vertex coordinates (k, h)',
          triggerValue: `(${k}, ${h})`,
          feedback: `Write the vertex as (h, k): horizontal shift ${h} first, vertical height ${k} second.`,
        });
      }

      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'From the graph and vertex-form equation, enter the coordinates of the vertex V as (h, k).',
        promptLatex: ruleLatex,
        answerContract: skill.answerContract,
        expectedAnswer: expected,
        expectedLatex: `V = ${expected}`,
        inputPlaceholder: 'Example: (2, -3)',
        visualSpec: {
          type: 'coordinate_grid',
          caption: `Axis of symmetry shown dashed at x = ${h}`,
          data: {
            parabola: { a, h, k },
            points: [{ x: h, y: k, label: 'V', color: '#b45309' }],
          },
        },
        hints: [
          'Compare with vertex form f(x) = a(x − h)² + k.',
          'Read the turning point V on the graph: x-coordinate first, y-coordinate second.',
        ],
        workedSteps: [
          { title: 'Review', text: 'Vertex form f(x) = a(x − h)² + k has vertex (h, k).', latex: ruleLatex },
          { title: 'Remember', text: `Horizontal shift h = ${h}; vertical shift k = ${k}.` },
          { title: 'Solve', text: `The vertex is ${expected}.`, latex: `V = ${expected}` },
        ],
        misconceptions: miscs,
      };
    }

    case 'MATH.ALG.WORD.LINEAR_RATE': {
      const contexts = [
        { item: 'streaming bundle', unit: 'month', feeName: 'activation fee' },
        { item: 'bike rental', unit: 'hour', feeName: 'helmet deposit' },
        { item: 'tutoring pack', unit: 'session', feeName: 'workbook fee' },
        { item: 'gym membership', unit: 'month', feeName: 'signup fee' },
      ] as const;
      const ctx = pick(rng, contexts);
      const rate = randInt(rng, difficulty === 1 ? 5 : 8, difficulty <= 2 ? 18 : 28);
      const fee = randInt(rng, difficulty === 1 ? 10 : 15, difficulty <= 2 ? 40 : 65);
      const qty = randInt(rng, difficulty === 1 ? 3 : 4, difficulty <= 2 ? 9 : 14);
      const variableCost = rate * qty;
      const total = fee + variableCost;
      const askQty = difficulty >= 3 && rng() > 0.4;

      if (askQty) {
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A ${ctx.item} charges a one-time $${fee} ${ctx.feeName} plus $${rate} per ${ctx.unit}. If the total bill is $${total}, how many ${ctx.unit}s were purchased?`,
          answerContract: skill.answerContract,
          expectedAnswer: `${qty}`,
          expectedLatex: `${qty}\\text{ ${ctx.unit}s}`,
          inputPlaceholder: `Enter number of ${ctx.unit}s`,
          stepCheck: {
            label: 'Part 1 — Subtract fixed fee',
            prompt: `How much of the $${total} bill went toward the ${ctx.unit}ly charges (excluding the $${fee} ${ctx.feeName})?`,
            expectedAnswer: `${variableCost}`,
            answerContract: 'NUMERIC_EXACT_V1',
            placeholder: 'Enter dollar amount',
            hint: `Compute ${total} − ${fee}.`,
          },
          hints: [
            `Set up the linear equation: ${rate}n + ${fee} = ${total}.`,
            `Subtract the fixed $${fee} fee first, then divide by $${rate}.`,
          ],
          workedSteps: [
            { title: 'Part 1 (Model)', text: 'Let n be the quantity:', latex: `${rate}n + ${fee} = ${total}` },
            { title: 'Part 2 (Isolate)', text: `Subtract $${fee}: ${rate}n = ${variableCost}.` },
            { title: 'Solve', text: `Divide by ${rate}: n = ${qty} ${ctx.unit}s.`, latex: `n = ${qty}` },
          ],
          misconceptions:
            Math.round(total / rate) !== qty
              ? [
                  {
                    code: 'WORD_FORGOT_FEE',
                    label: 'Divided total directly without subtracting the fixed fee',
                    triggerValue: `${Math.round(total / rate)}`,
                    feedback: `Subtract the one-time $${fee} ${ctx.feeName} from $${total} before dividing by $${rate}.`,
                  },
                ]
              : [],
        };
      }

      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A ${ctx.item} charges a one-time $${fee} ${ctx.feeName} plus $${rate} per ${ctx.unit}. What is the total cost (in dollars) for ${qty} ${ctx.unit}s?`,
        answerContract: skill.answerContract,
        expectedAnswer: `${total}`,
        expectedLatex: `\\$${total}`,
        inputPlaceholder: 'Enter total dollars',
        stepCheck: {
          label: 'Part 1 — Variable cost',
          prompt: `First, what is the cost for just the ${qty} ${ctx.unit}s at $${rate} each (before the $${fee} fee)?`,
          expectedAnswer: `${variableCost}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Enter dollar amount',
          hint: `Multiply ${rate} × ${qty}.`,
        },
        hints: [
          `Find the variable cost: ${rate} × ${qty} = ${variableCost}.`,
          `Add the one-time $${fee} ${ctx.feeName}.`,
        ],
        workedSteps: [
          { title: 'Part 1 (Variable cost)', text: `${rate} × ${qty} = $${variableCost}.`, latex: `${rate} \\times ${qty} = ${variableCost}` },
          { title: 'Part 2 (Add fixed fee)', text: `$${variableCost} + $${fee} = $${total}.`, latex: `${variableCost} + ${fee} = ${total}` },
        ],
        misconceptions:
          variableCost !== total
            ? [
                {
                  code: 'WORD_NO_FIXED_FEE',
                  label: 'Omitted the one-time fixed fee',
                  triggerValue: `${variableCost}`,
                  feedback: `Remember to add the one-time $${fee} ${ctx.feeName} to the variable cost of $${variableCost}.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.GEO.PYTHAG.RADICAL': {
      const aPool = difficulty === 1 ? [1, 2, 3] : difficulty === 2 ? [2, 3, 4, 5] : [3, 4, 5, 6];
      const a = pick(rng, aPool);
      let b = pick(rng, aPool);
      let cSq = a * a + b * b;
      let tries = 0;
      while (Math.sqrt(cSq) === Math.floor(Math.sqrt(cSq)) && tries < 6) {
        b += 1;
        cSq = a * a + b * b;
        tries++;
      }
      const rad = simplifyRadical(1, cSq);
      const expected = formatRadical(rad);
      const expectedLatex = formatRadicalLatex(rad);
      const flipX = rng() > 0.5;
      const flipY = rng() > 0.5;

      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Find the exact length of hypotenuse c in simplest radical form (for example, 2√3).',
        answerContract: skill.answerContract,
        expectedAnswer: expected,
        expectedLatex: `c = ${expectedLatex}`,
        inputPlaceholder: 'Example: 2√5 or 2sqrt(5)',
        visualSpec: {
          type: 'right_triangle',
          caption: 'Exact simplified radical required (no decimal rounding).',
          data: {
            aLabel: `${a}`,
            bLabel: `${b}`,
            cLabel: 'c',
            vertices: ['C', 'A', 'B'],
            flipX,
            flipY,
          },
        },
        stepCheck: {
          label: 'Step 1 check',
          prompt: `Before taking the square root, what is c² = ${a}² + ${b}²?`,
          expectedAnswer: `${cSq}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Enter c²',
          hint: `Compute ${a * a} + ${b * b}.`,
        },
        hints: [
          `Compute c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${cSq}.`,
          rad.coeff > 1
            ? `Factor out the largest perfect square (${rad.coeff * rad.coeff}) from ${cSq} to simplify √${cSq}.`
            : `${cSq} has no perfect square factors larger than 1, so √${cSq} is already simplified.`,
        ],
        workedSteps: [
          { title: 'Review', text: 'Pythagorean theorem:', latex: 'a^2 + b^2 = c^2' },
          { title: 'Remember', text: `Substitute legs:`, latex: `c^2 = ${a}^2 + ${b}^2 = ${cSq}` },
          { title: 'Solve', text: 'Take the positive square root and simplify:', latex: `c = \\sqrt{${cSq}} = ${expectedLatex}` },
        ],
        misconceptions: [
          {
            code: 'PYTH_ADDED_LEGS',
            label: 'Added leg lengths instead of squaring',
            triggerValue: `${a + b}`,
            feedback: `Use a² + b² = c² (${a}² + ${b}² = ${cSq}), then take the square root.`,
          },
        ],
      };
    }

    case 'MATH.GEO.SPECIAL.RIGHT': {
      const is45 = rng() > 0.5;
      const leg = randInt(rng, difficulty === 1 ? 2 : 3, difficulty <= 2 ? 8 : 12);
      const flipX = rng() > 0.5;
      const flipY = rng() > 0.5;

      if (is45) {
        const expected = formatRadical({ coeff: leg, radicand: 2 });
        const expectedLatex = formatRadicalLatex({ coeff: leg, radicand: 2 });
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `In this 45°-45°-90° right triangle, both legs measure ${leg}. Find the exact hypotenuse c.`,
          answerContract: skill.answerContract,
          expectedAnswer: expected,
          expectedLatex: `c = ${expectedLatex}`,
          inputPlaceholder: 'Example: 5√2',
          visualSpec: {
            type: 'right_triangle',
            caption: '45°-45°-90° ratio: legs : hypotenuse = 1 : 1 : √2',
            data: {
              aLabel: `${leg}`,
              bLabel: `${leg}`,
              cLabel: 'c',
              vertices: ['C', 'A', 'B'],
              theta: '45°',
              flipX,
              flipY,
            },
          },
          stepCheck: {
            label: 'Step 1 check',
            prompt: `Compute leg² + leg² = ${leg}² + ${leg}². What is c²?`,
            expectedAnswer: `${2 * leg * leg}`,
            answerContract: 'NUMERIC_EXACT_V1',
            placeholder: 'Enter c²',
            hint: `Compute 2 × ${leg * leg}.`,
          },
          hints: [
            'In a 45°-45°-90° triangle, hypotenuse = leg × √2.',
            `Multiply ${leg} by √2.`,
          ],
          workedSteps: [
            { title: 'Review', text: '45°-45°-90° triangle ratio:', latex: '1 : 1 : \\sqrt{2}' },
            { title: 'Solve', text: `Multiply leg (${leg}) by √2:`, latex: `c = ${expectedLatex}` },
          ],
          misconceptions: [
            {
              code: 'SRT_DOUBLED',
              label: 'Multiplied leg by 2 instead of √2',
              triggerValue: `${leg * 2}`,
              feedback: `In a 45°-45°-90° triangle, the hypotenuse is leg × √2, not leg × 2.`,
            },
          ],
        };
      }

      // 30-60-90 triangle: short leg = leg, long leg = leg√3, hyp = 2*leg
      const askLong = rng() > 0.3;
      const expected = askLong ? formatRadical({ coeff: leg, radicand: 3 }) : `${2 * leg}`;
      const expectedLatex = askLong ? formatRadicalLatex({ coeff: leg, radicand: 3 }) : `${2 * leg}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askLong
          ? `In a 30°-60°-90° right triangle, the short leg (opposite 30°) is ${leg}. Find the exact length of the long leg (opposite 60°).`
          : `In a 30°-60°-90° right triangle, the short leg (opposite 30°) is ${leg}. Find the length of the hypotenuse c.`,
        answerContract: skill.answerContract,
        expectedAnswer: expected,
        expectedLatex: expectedLatex,
        inputPlaceholder: askLong ? 'Example: 4√3' : 'Enter hypotenuse',
        visualSpec: {
          type: 'right_triangle',
          caption: '30°-60°-90° ratio: short : long : hypotenuse = 1 : √3 : 2',
          data: {
            aLabel: `${leg}`,
            bLabel: askLong ? '?' : 'x',
            cLabel: askLong ? `${2 * leg}` : '?',
            vertices: ['C', 'A', 'B'],
            theta: '30°',
            flipX,
            flipY,
          },
        },
        stepCheck: {
          label: 'Step 1 check',
          prompt: 'What is the hypotenuse length (always twice the short leg)?',
          expectedAnswer: `${2 * leg}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Enter hypotenuse',
          hint: `Multiply ${leg} × 2.`,
        },
        hints: [
          '30°-60°-90° side ratios are 1 (short leg) : √3 (long leg) : 2 (hypotenuse).',
          askLong ? `Multiply the short leg (${leg}) by √3.` : `Double the short leg (${leg}).`,
        ],
        workedSteps: [
          { title: 'Review', text: '30°-60°-90° triangle ratio:', latex: '1 : \\sqrt{3} : 2' },
          {
            title: 'Solve',
            text: askLong ? `Long leg = short leg × √3:` : `Hypotenuse = 2 × short leg:`,
            latex: expectedLatex,
          },
        ],
        misconceptions: askLong
          ? [
              {
                code: 'SRT_USED_ROOT2',
                label: 'Used √2 instead of √3 for 30°-60°-90°',
                triggerValue: formatRadical({ coeff: leg, radicand: 2 }),
                feedback: '√2 is for 45°-45°-90° triangles. The long leg of a 30°-60°-90° triangle is short × √3.',
              },
            ]
          : [],
      };
    }

    case 'MATH.NUM.EXPONENT.LAWS': {
      // Directly from Nelson 2.3 Power of a Power & 2.9C Quotient Power Laws
      const variant = difficulty === 1 ? 'power_of_power' : difficulty === 2 ? 'quotient_law' : difficulty === 3 ? 'change_base' : 'multi_law';
      if (variant === 'power_of_power') {
        const base = pick(rng, [2, 3, 5, 7, 9, 10]);
        const m = randInt(rng, 2, 5);
        const n = randInt(rng, 2, 6);
        const exp = m * n;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Express (${base}^${m})^${n} as a single power ${base}^k. What is the value of exponent k?`,
          promptLatex: `(${base}^{${m}})^{${n}} = ${base}^{k}`,
          answerContract: skill.answerContract,
          expectedAnswer: `${exp}`,
          expectedLatex: `${exp}`,
          inputPlaceholder: 'Enter exponent k',
          hints: ['When raising a power to a power, keep the base and multiply the exponents.'],
          workedSteps: [
            { title: 'Rule', text: 'Power of a Power Law: (aᵐ)ⁿ = aᵐˣⁿ.' },
            { title: 'Multiply', text: `Multiply the exponents: ${m} × ${n} = ${exp}.` },
            { title: 'Result', text: `So (${base}^${m})^${n} = ${base}^${exp}, meaning k = ${exp}.`, latex: `${base}^{${exp}}` },
          ],
          misconceptions:
            m + n !== exp
              ? [
                  {
                    code: 'EXP_ADD_INSTEAD',
                    label: 'Added exponents instead of multiplying',
                    triggerValue: `${m + n}`,
                    feedback: `Multiply exponents for a power of a power: ${m} × ${n} = ${exp}, not ${m} + ${n}.`,
                  },
                ]
              : [],
        };
      }
      if (variant === 'quotient_law') {
        const base = pick(rng, [2, 3, 5, 7, 10]);
        const m = randInt(rng, 5, 11);
        const n = randInt(rng, 2, m);
        const exp = m - n;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Simplify ${base}^${m} ÷ ${base}^${n} as a single power ${base}^k. What is exponent k?`,
          promptLatex: `\\frac{${base}^{${m}}}{${base}^{${n}}} = ${base}^{k}`,
          answerContract: skill.answerContract,
          expectedAnswer: `${exp}`,
          expectedLatex: `${exp}`,
          inputPlaceholder: 'Enter exponent k',
          hints: ['Quotient Law: keep the same base and subtract the bottom exponent from the top exponent.'],
          workedSteps: [
            { title: 'Rule', text: 'Quotient Law: aᵐ ÷ aⁿ = aᵐ⁻ⁿ.' },
            { title: 'Subtract', text: `${m} − ${n} = ${exp}.` },
            { title: 'Note', text: exp === 0 ? 'Any non-zero base to the power 0 equals 1.' : `Simplified power: ${base}^${exp}.`, latex: `${base}^{${exp}}` },
          ],
          misconceptions: [
            {
              code: 'EXP_DIV_INSTEAD',
              label: 'Added exponents instead of subtracting',
              triggerValue: `${m + n}`,
              feedback: `For division with the same base, subtract exponents: ${m} − ${n} = ${exp}.`,
            },
          ],
        };
      }
      if (variant === 'change_base') {
        const cfg = pick(rng, [
          { orig: 4, newBase: 2, factor: 2 },
          { orig: 8, newBase: 2, factor: 3 },
          { orig: 16, newBase: 2, factor: 4 },
          { orig: 9, newBase: 3, factor: 2 },
          { orig: 27, newBase: 3, factor: 3 },
          { orig: 25, newBase: 5, factor: 2 },
        ]);
        const p = randInt(rng, 2, 5);
        const exp = cfg.factor * p;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Rewrite ${cfg.orig}^${p} as a power with base ${cfg.newBase}. What is the new exponent k?`,
          promptLatex: `${cfg.orig}^{${p}} = ${cfg.newBase}^{k}`,
          answerContract: skill.answerContract,
          expectedAnswer: `${exp}`,
          expectedLatex: `${exp}`,
          inputPlaceholder: 'Enter exponent k',
          stepCheck: {
            label: 'Step 1: Rewrite the base',
            prompt: `${cfg.orig} = ${cfg.newBase}^m. What is m?`,
            expectedAnswer: `${cfg.factor}`,
            answerContract: 'NUMERIC_EXACT_V1',
            placeholder: 'Enter m',
            hint: `Count how many times ${cfg.newBase} multiplies by itself to make ${cfg.orig}.`,
          },
          hints: [`First rewrite ${cfg.orig} as ${cfg.newBase}^${cfg.factor}, then apply the power-of-a-power law.`],
          workedSteps: [
            { title: 'Rewrite Base', text: `${cfg.orig} = ${cfg.newBase}^${cfg.factor}.` },
            { title: 'Substitute', text: `(${cfg.newBase}^${cfg.factor})^${p} = ${cfg.newBase}^(${cfg.factor} × ${p}).` },
            { title: 'Result', text: `The new exponent is k = ${exp}.`, latex: `${cfg.newBase}^{${exp}}` },
          ],
          misconceptions:
            cfg.factor + p !== exp
              ? [
                  {
                    code: 'EXP_BASE_ADD',
                    label: 'Added instead of multiplying exponents',
                    triggerValue: `${cfg.factor + p}`,
                    feedback: `Multiply ${cfg.factor} × ${p} = ${exp} rather than adding.`,
                  },
                ]
              : [],
        };
      }
      // Multi-law: (x^a)^b * x^c / (x^d)^e evaluated as exponent
      const a = randInt(rng, 2, 5);
      const b = randInt(rng, 2, 3);
      const c = randInt(rng, 2, 6);
      const d = randInt(rng, 2, 3);
      const e = randInt(rng, 1, 2);
      const top = a * b + c;
      const bot = d * e;
      const netExp = top - bot;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Simplify [(x^${a})^${b} · x^${c}] ÷ (x^${d})^${e} into the form x^k. What is the simplified exponent k?`,
        promptLatex: `\\frac{(x^{${a}})^{${b}} \\cdot x^{${c}}}{(x^{${d}})^{${e}}} = x^{k}`,
        answerContract: skill.answerContract,
        expectedAnswer: `${netExp}`,
        expectedLatex: `${netExp}`,
        inputPlaceholder: 'Enter exponent k',
        stepCheck: {
          label: 'Step 1: Simplify the numerator exponent',
          prompt: `What is the total exponent of x in the numerator (x^${a})^${b} · x^${c}?`,
          expectedAnswer: `${top}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Numerator exponent',
          hint: `Multiply ${a} × ${b}, then add ${c}.`,
        },
        hints: ['Apply power-of-a-power first, then add exponents in the numerator, then subtract the denominator exponent.'],
        workedSteps: [
          { title: 'Numerator', text: `(${a} × ${b}) + ${c} = ${top}.` },
          { title: 'Denominator', text: `${d} × ${e} = ${bot}.` },
          { title: 'Quotient Law', text: `${top} − ${bot} = ${netExp}.`, latex: `x^{${netExp}}` },
        ],
        misconceptions: [
          {
            code: 'EXP_SIGN_FLIP',
            label: 'Added denominator exponent instead of subtracting',
            triggerValue: `${top + bot}`,
            feedback: `Subtract the denominator exponent: ${top} − ${bot} = ${netExp}.`,
          },
        ],
      };
    }

    case 'MATH.NUM.SCI_NOTATION': {
      // Directly from Practice – Scientific Notation PDF
      const modeSci = difficulty === 1 ? 'to_sci' : difficulty === 2 ? 'normalize' : difficulty === 3 ? 'multiply' : 'divide';
      const fmtSci = (c: number, e: number) => `${c} × 10^${e}`;
      if (modeSci === 'to_sci') {
        const isSmall = pick(rng, [true, false]);
        const d1 = randInt(rng, 1, 9);
        const d2 = randInt(rng, 1, 9);
        const d3 = randInt(rng, 0, 9);
        const coeff = Number(`${d1}.${d2}${d3 === 0 ? '' : d3}`);
        const exp = isSmall ? -randInt(rng, 3, 6) : randInt(rng, 4, 7);
        const stdText = isSmall
          ? `0.${'0'.repeat(Math.abs(exp) - 1)}${d1}${d2}${d3 === 0 ? '' : d3}`
          : `${d1}${d2}${d3 === 0 ? '' : d3}${'0'.repeat(exp - (d3 === 0 ? 1 : 2))}`;
        const correct = fmtSci(coeff, exp);
        const wrong1 = fmtSci(coeff, exp + (isSmall ? 1 : -1));
        const wrong2 = fmtSci(coeff, -exp);
        const wrong3 = fmtSci(Number((coeff * 10).toFixed(2)), exp - 1);
        const opts = [
          { id: 'A', label: correct },
          { id: 'B', label: wrong1 },
          { id: 'C', label: wrong2 },
          { id: 'D', label: wrong3 },
        ];
        const rot = randInt(rng, 0, 3);
        const shuffled = [...opts.slice(rot), ...opts.slice(0, rot)].map((o, i) => ({
          id: ['A', 'B', 'C', 'D'][i],
          label: o.label,
          isAns: o.label === correct,
          isOffOne: o.label === wrong1,
        }));
        const ansId = shuffled.find((o) => o.isAns)!.id;
        const offId = shuffled.find((o) => o.isOffOne)!.id;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Write ${stdText} in proper scientific notation.`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: ansId,
          expectedLatex: correct.replace('^', '^{') + '}',
          inputPlaceholder: 'Select A, B, C, or D',
          choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
          hints: ['Proper scientific notation has exactly one non-zero digit before the decimal point.'],
          workedSteps: [
            { title: 'Place Decimal', text: `Shift the decimal to get coefficient ${coeff} (between 1 and 10).` },
            { title: 'Count Shifts', text: `The decimal shifted ${Math.abs(exp)} places (${isSmall ? 'right → negative exponent' : 'left → positive exponent'}).` },
            { title: 'Answer', text: correct },
          ],
          misconceptions: [
            {
              code: 'SCI_EXP_SHIFT',
              label: 'Off by one power of 10',
              triggerValue: offId,
              feedback: 'Re-count carefully how many decimal places you moved from the original position to right after the first non-zero digit.',
            },
          ],
        };
      }
      if (modeSci === 'normalize') {
        const typeSmall = pick(rng, [true, false]);
        const baseExp = pick(rng, [-9, -6, 4, 6, 8]);
        const d1 = randInt(rng, 2, 9);
        const d2 = randInt(rng, 1, 9);
        const rawCoeff = typeSmall ? Number(`0.${d1}${d2}`) : Number(`${d1}${d2}.${randInt(rng, 1, 9)}`);
        const normCoeff = typeSmall ? Number((rawCoeff * 10).toFixed(2)) : Number((rawCoeff / 10).toFixed(2));
        const shift = typeSmall ? -1 : 1;
        const normExp = baseExp + shift;
        const correct = fmtSci(normCoeff, normExp);
        const wrongOpp = fmtSci(normCoeff, baseExp - shift);
        const wrongCoeff = fmtSci(rawCoeff, normExp);
        const wrongExp = fmtSci(normCoeff, baseExp);
        const rawOpts = [
          { label: correct, kind: 'ok' },
          { label: wrongOpp, kind: 'opp' },
          { label: wrongCoeff, kind: 'raw' },
          { label: wrongExp, kind: 'same' },
        ];
        const rot = randInt(rng, 0, 3);
        const shuffled = [...rawOpts.slice(rot), ...rawOpts.slice(0, rot)].map((o, i) => ({
          id: ['A', 'B', 'C', 'D'][i],
          ...o,
        }));
        const ansId = shuffled.find((o) => o.kind === 'ok')!.id;
        const oppId = shuffled.find((o) => o.kind === 'opp')!.id;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Rewrite ${fmtSci(rawCoeff, baseExp)} in proper scientific notation (single digit before the decimal).`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: ansId,
          expectedLatex: correct,
          inputPlaceholder: 'Select A, B, C, or D',
          choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
          hints: [
            typeSmall
              ? 'If you make the coefficient 10× larger, lower the exponent by 1 to balance.'
              : 'If you make the coefficient 10× smaller, raise the exponent by 1 to balance.',
          ],
          workedSteps: [
            { title: 'Adjust Coefficient', text: `Move decimal so ${rawCoeff} becomes ${normCoeff}.` },
            { title: 'Balance Exponent', text: `Exponent changes from ${baseExp} to ${baseExp} ${shift >= 0 ? '+ 1' : '− 1'} = ${normExp}.` },
            { title: 'Result', text: correct },
          ],
          misconceptions: [
            {
              code: 'SCI_WRONG_DIR',
              label: 'Shifted exponent in wrong direction',
              triggerValue: oppId,
              feedback: 'When the coefficient gets smaller, the exponent must increase; when the coefficient gets larger, the exponent must decrease.',
            },
          ],
        };
      }
      // Multiply or divide in scientific notation
      const pairs = modeSci === 'multiply'
        ? [
            { c1: 2, c2: 3, resC: 6, adj: 0 },
            { c1: 5, c2: 4, resC: 2, adj: 1 },
            { c1: 4, c2: 3, resC: 1.2, adj: 1 },
            { c1: 2.5, c2: 4, resC: 1, adj: 1 },
            { c1: 6, c2: 5, resC: 3, adj: 1 },
          ]
        : [
            { c1: 6, c2: 2, resC: 3, adj: 0 },
            { c1: 8, c2: 4, resC: 2, adj: 0 },
            { c1: 1.2, c2: 3, resC: 4, adj: -1 },
            { c1: 2.5, c2: 5, resC: 5, adj: -1 },
          ];
      const pair = pick(rng, pairs);
      const e1 = randInt(rng, -4, 6);
      const e2 = randInt(rng, -3, 5);
      const ansExp = modeSci === 'multiply' ? e1 + e2 + pair.adj : e1 - e2 + pair.adj;
      const correct = fmtSci(pair.resC, ansExp);
      const rawNoAdj = modeSci === 'multiply' ? e1 + e2 : e1 - e2;
      const wrong1 = fmtSci(pair.resC, rawNoAdj + (pair.adj === 0 ? 1 : 0));
      const wrong2 = fmtSci(pair.resC, modeSci === 'multiply' ? e1 - e2 : e1 + e2);
      const wrong3 = fmtSci(pair.resC, ansExp - 1);
      const rawOpts = [
        { label: correct, kind: 'ok' },
        { label: wrong1, kind: 'noadj' },
        { label: wrong2, kind: 'op' },
        { label: wrong3, kind: 'shift' },
      ];
      const rot = randInt(rng, 0, 3);
      const shuffled = [...rawOpts.slice(rot), ...rawOpts.slice(0, rot)].map((o, i) => ({
        id: ['A', 'B', 'C', 'D'][i],
        ...o,
      }));
      const ansId = shuffled.find((o) => o.kind === 'ok')!.id;
      const promptOp = modeSci === 'multiply'
        ? `(${fmtSci(pair.c1, e1)}) × (${fmtSci(pair.c2, e2)})`
        : `(${fmtSci(pair.c1, e1)}) ÷ (${fmtSci(pair.c2, e2)})`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Simplify ${promptOp} and express in proper scientific notation.`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: ansId,
        expectedLatex: correct,
        inputPlaceholder: 'Select A, B, C, or D',
        choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
        hints: [
          modeSci === 'multiply'
            ? 'Multiply coefficients and add exponents, then normalize if the coefficient is ≥ 10.'
            : 'Divide coefficients and subtract exponents, then normalize if the coefficient is < 1.',
        ],
        workedSteps: [
          {
            title: 'Coefficients & Powers',
            text: modeSci === 'multiply'
              ? `${pair.c1} × ${pair.c2} = ${Number((pair.c1 * pair.c2).toFixed(2))}; 10^(${e1} + ${e2}) = 10^${e1 + e2}.`
              : `${pair.c1} ÷ ${pair.c2} = ${Number((pair.c1 / pair.c2).toFixed(2))}; 10^(${e1} − ${e2}) = 10^${e1 - e2}.`,
          },
          { title: 'Normalize', text: `Adjust to proper scientific notation: ${correct}.` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.ALG.POLY.DIV_MONOMIAL': {
      // Directly from Classifying Polynomials PDF & 1.7 Dividing Polynomials by a Monomial
      if (difficulty === 1) {
        const cases = [
          { expr: '-7a⁸b', ans: 'Monomial (1 term)' },
          { expr: '5d² + 2', ans: 'Binomial (2 terms)' },
          { expr: '3s²t − 10 + 8s³t', ans: 'Trinomial (3 terms)' },
          { expr: '−p²q + 5pq³', ans: 'Binomial (2 terms)' },
          { expr: '8wx³ − 6w²x + 12', ans: 'Trinomial (3 terms)' },
          { expr: '−11xy³z²', ans: 'Monomial (1 term)' },
          { expr: '3a + 8a⁵ − a² + 9a⁶', ans: 'Polynomial (4+ terms)' },
          { expr: '−b⁵ + 7b⁴ − 3b² − b', ans: 'Polynomial (4+ terms)' },
        ];
        const chosen = pick(rng, cases);
        const choices = [
          { id: 'A', label: 'Monomial (1 term)' },
          { id: 'B', label: 'Binomial (2 terms)' },
          { id: 'C', label: 'Trinomial (3 terms)' },
          { id: 'D', label: 'Polynomial (4+ terms)' },
        ];
        const ansId = choices.find((c) => c.label === chosen.ans)!.id;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Classify the polynomial ${chosen.expr} based on its number of terms.`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: ansId,
          expectedLatex: chosen.ans,
          inputPlaceholder: 'Select A, B, C, or D',
          choices,
          hints: ['Terms are separated by + and − signs (not multiplication or exponents).'],
          workedSteps: [
            { title: 'Count Terms', text: `Split ${chosen.expr} at + and − signs.` },
            { title: 'Classify', text: `It is a ${chosen.ans}.` },
          ],
          misconceptions: [],
        };
      }
      if (difficulty === 2) {
        // Monomial ÷ Monomial: e.g. 12a^7 / 4a^2 = 3a^5
        const q = nonZeroRandInt(rng, -6, 6);
        const d = randInt(rng, 2, 6);
        const num = q * d;
        const p1 = randInt(rng, 4, 9);
        const p2 = randInt(rng, 1, p1 - 1);
        const ans = `${q === 1 ? '' : q === -1 ? '-' : q}x^${p1 - p2}`;
        const wrongDivExp = `${q === 1 ? '' : q === -1 ? '-' : q}x^${p1 + p2}`;
        const wrongSubCoeff = `${num - d}x^${p1 - p2}`;
        const wrongSign = `${-q}x^${p1 - p2}`;
        const rawOpts = [
          { label: ans, kind: 'ok' },
          { label: wrongDivExp, kind: 'exp' },
          { label: wrongSubCoeff, kind: 'coeff' },
          { label: wrongSign, kind: 'sign' },
        ];
        const rot = randInt(rng, 0, 3);
        const shuffled = [...rawOpts.slice(rot), ...rawOpts.slice(0, rot)].map((o, i) => ({
          id: ['A', 'B', 'C', 'D'][i],
          ...o,
        }));
        const ansId = shuffled.find((o) => o.kind === 'ok')!.id;
        const expId = shuffled.find((o) => o.kind === 'exp')!.id;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Divide the monomial: (${num}x^${p1}) ÷ (${d}x^${p2}).`,
          promptLatex: `\\frac{${num}x^{${p1}}}{${d}x^{${p2}}}`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: ansId,
          expectedLatex: `${q}x^{${p1 - p2}}`,
          inputPlaceholder: 'Select A, B, C, or D',
          choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
          hints: ['Divide the coefficients, keep the base x, and subtract the exponents.'],
          workedSteps: [
            { title: 'Divide Coefficients', text: `${num} ÷ ${d} = ${q}.` },
            { title: 'Quotient Power Law', text: `x^${p1} ÷ x^${p2} = x^(${p1} − ${p2}) = x^${p1 - p2}.` },
            { title: 'Combine', text: ans },
          ],
          misconceptions: [
            {
              code: 'POLY_EXP_ADD',
              label: 'Added exponents instead of subtracting',
              triggerValue: expId,
              feedback: `When dividing powers with the same base, subtract exponents: ${p1} − ${p2} = ${p1 - p2}.`,
            },
          ],
        };
      }
      // Binomial ÷ Monomial: e.g. (12x^2 + 20x) / 4x = 3x + 5
      const div = randInt(rng, 2, 6);
      const q1 = randInt(rng, 2, 6);
      const q2 = nonZeroRandInt(rng, -7, 7);
      const b1 = div * q1;
      const b2 = div * q2;
      const ans = `${q1}x ${q2 >= 0 ? '+ ' + q2 : '− ' + Math.abs(q2)}`;
      const wrongNoSplit = `${q1}x ${b2 >= 0 ? '+ ' + b2 : '− ' + Math.abs(b2)}`;
      const wrongKeepX = `${q1}x² ${q2 >= 0 ? '+ ' + q2 : '− ' + Math.abs(q2)}x`;
      const wrongSign = `${q1}x ${q2 >= 0 ? '− ' + q2 : '+ ' + Math.abs(q2)}`;
      const rawOpts = [
        { label: ans, kind: 'ok' },
        { label: wrongNoSplit, kind: 'nosplit' },
        { label: wrongKeepX, kind: 'keepx' },
        { label: wrongSign, kind: 'sign' },
      ];
      const rot = randInt(rng, 0, 3);
      const shuffled = [...rawOpts.slice(rot), ...rawOpts.slice(0, rot)].map((o, i) => ({
        id: ['A', 'B', 'C', 'D'][i],
        ...o,
      }));
      const ansId = shuffled.find((o) => o.kind === 'ok')!.id;
      const nosplitId = shuffled.find((o) => o.kind === 'nosplit')!.id;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Simplify by splitting into two fractions: (${b1}x² ${b2 >= 0 ? '+ ' + b2 : '− ' + Math.abs(b2)}x) ÷ (${div}x).`,
        promptLatex: `\\frac{${b1}x^{2} ${b2 >= 0 ? '+' : '-'} ${Math.abs(b2)}x}{${div}x}`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: ansId,
        expectedLatex: ans.replace('−', '-'),
        inputPlaceholder: 'Select A, B, C, or D',
        choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
        hints: ['Split the numerator into two separate fractions over the denominator, then divide each term separately.'],
        workedSteps: [
          { title: 'Split', text: `(${b1}x² / ${div}x) ${b2 >= 0 ? '+' : '−'} (${Math.abs(b2)}x / ${div}x).` },
          { title: 'First Term', text: `${b1}x² ÷ ${div}x = ${q1}x.` },
          { title: 'Second Term', text: `${b2}x ÷ ${div}x = ${q2}. Result: ${ans}.` },
        ],
        misconceptions: [
          {
            code: 'POLY_PARTIAL_DIV',
            label: 'Only divided the first term',
            triggerValue: nosplitId,
            feedback: `Divide every term in the numerator by ${div}x, not just the first term.`,
          },
        ],
      };
    }

    case 'MATH.ALG.LINEAR.FROM_GRAPH_TOV': {
      // Directly from Graph to TOV to Equation HWK handout.notebook
      const m = difficulty === 1 ? randInt(rng, 2, 5) : pick(rng, [2, 3, 4, 5, 15, -2, -3]);
      const b = difficulty === 1 ? randInt(rng, 1, 6) : pick(rng, [0, 3, 10, 20, -5, 40]);
      const stepX = difficulty >= 3 ? 2 : 1;
      const rows = [0, 1, 2, 3].map((k) => {
        const xv = k * stepX;
        return [xv, m * xv + b];
      });
      const askInverse = difficulty === 4;
      const targetX = randInt(rng, 12, 24);
      const targetY = m * targetX + b;
      const ans = askInverse ? targetX : targetY;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askInverse
          ? `A linear relation is shown in the table of values. Find the value of x when y = ${targetY}.`
          : `A linear relation is shown in the table of values. Write its equation y = mx + b and determine y when x = ${targetX}.`,
        table: { headers: ['x', 'y'], rows },
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: askInverse ? 'Enter x' : 'Enter y',
        stepCheck: {
          label: 'Step 1: Rate of change (m)',
          prompt: 'Find the constant rate of change m = Δy / Δx from the table.',
          expectedAnswer: `${m}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Enter slope m',
          hint: `Pick two consecutive rows: (${rows[1][1]} − ${rows[0][1]}) ÷ (${rows[1][0]} − ${rows[0][0]}).`,
        },
        hints: ['Find m = Δy / Δx and read the initial value b where x = 0.', `Equation: y = ${m}x ${signedConst(b)}.`],
        workedSteps: [
          { title: 'Rate of Change', text: `m = (${rows[1][1]} − ${rows[0][1]}) / (${rows[1][0]} − ${rows[0][0]}) = ${m}.` },
          { title: 'Initial Value', text: `At x = 0, y = ${b}, so the equation is y = ${formatLinear(m, b)}.` },
          {
            title: askInverse ? 'Solve for x' : 'Substitute x',
            text: askInverse
              ? `${targetY} = ${formatLinear(m, b)} → x = ${targetX}.`
              : `y = ${m}(${targetX}) ${signedConst(b)} = ${targetY}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions:
          b !== 0
            ? [
                {
                  code: 'LIN_FORGOT_B',
                  label: 'Ignored initial value b',
                  triggerValue: `${askInverse ? Math.round(targetY / m) : m * targetX}`,
                  feedback: `Include the initial value b = ${b} in your equation y = ${formatLinear(m, b)}.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.ALG.CODING.PSEUDOCODE': {
      // Directly from uploaded EQAO Questions PDF (MTH1W Strand C2)
      const qType = pick(rng, ['trace_formula', 'reverse_perim', 'discount_code', 'above_line'] as const);
      if (qType === 'trace_formula') {
        const b = randInt(rng, 2, 10);
        const c = randInt(rng, 2, 9);
        const k = randInt(rng, 3, 6);
        const d = pick(rng, [2, 4]);
        const numer = k * c - b;
        const cAdj = numer % d === 0 ? c : c + (d - (Math.abs(numer) % d)) % d;
        const ansVal = (k * cAdj - b) / d;
        const wrongSwap = (k * b - cAdj) / d;
        const wrongNoDiv = k * cAdj - b;
        const wrongAdd = (k * cAdj + b) / d;
        const optsRaw = [
          { label: `${ansVal}`, kind: 'ok' },
          { label: `${wrongSwap}`, kind: 'swap' },
          { label: `${wrongNoDiv}`, kind: 'nodiv' },
          { label: `${wrongAdd}`, kind: 'add' },
        ];
        // Ensure unique labels
        const uniqueLabels = new Set<string>();
        const opts = optsRaw.filter((o) => {
          if (uniqueLabels.has(o.label)) return false;
          uniqueLabels.add(o.label);
          return true;
        });
        let extraOffset = 1;
        while (opts.length < 4) {
          const cand = `${ansVal + extraOffset}`;
          extraOffset++;
          if (!uniqueLabels.has(cand)) {
            uniqueLabels.add(cand);
            opts.push({ label: cand, kind: 'extra' });
          }
        }
        const rot = randInt(rng, 0, 3);
        const shuffled = [...opts.slice(rot), ...opts.slice(0, rot)].map((o, i) => ({
          id: ['A', 'B', 'C', 'D'][i],
          ...o,
        }));
        const ansId = shuffled.find((o) => o.kind === 'ok')!.id;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `What is the output value of variableA if the user enters ${b} for variableB and ${cAdj} for variableC?`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: ansId,
          expectedLatex: `${ansVal}`,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'pseudocode',
            caption: 'EQAO-style variable trace',
            data: {
              lines: [
                'variableB = 0',
                'variableC = 0',
                'output "Enter variable B."',
                'store input as variableB',
                'output "Enter variable C."',
                'store input as variableC',
                `variableA = ((${k} * variableC) - variableB) / ${d}`,
                'output "The value of variable A is ", variableA',
              ],
            },
          },
          choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
          hints: [`Replace variableB with ${b} and variableC with ${cAdj}, then follow BEDMAS.`],
          workedSteps: [
            { title: 'Substitute', text: `((${k} × ${cAdj}) − ${b}) / ${d}` },
            { title: 'Brackets', text: `${k * cAdj} − ${b} = ${k * cAdj - b}` },
            { title: 'Divide', text: `${k * cAdj - b} ÷ ${d} = ${ansVal}` },
          ],
          misconceptions: [],
        };
      }
      if (qType === 'reverse_perim') {
        const w = randInt(rng, 8, 26);
        const l = randInt(rng, 6, 22);
        const perim = 2 * w + 2 * l;
        const wrongSubOnly = perim - 2 * w;
        const wrongHalf = perim - w;
        const opts = [
          { id: 'A', label: `${l}`, ok: true },
          { id: 'B', label: `${wrongSubOnly}`, ok: false },
          { id: 'C', label: `${wrongHalf}`, ok: false },
          { id: 'D', label: `${perim + 2 * w}`, ok: false },
        ];
        const rot = randInt(rng, 0, 3);
        const shuffled = [...opts.slice(rot), ...opts.slice(0, rot)].map((o, i) => ({
          id: ['A', 'B', 'C', 'D'][i],
          label: o.label,
          ok: o.ok,
        }));
        const ansId = shuffled.find((o) => o.ok)!.id;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `If a user inputs ${w} as the width and the output is ${perim} cm, what length was entered?`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: ansId,
          expectedLatex: `${l}`,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'pseudocode',
            caption: 'Reverse-trace rectangle perimeter code',
            data: {
              lines: [
                'output "Enter the width in cm."',
                'store input as width',
                'output "Enter the length in cm."',
                'store input as length',
                'perimeter = 2 * width + 2 * length',
                'output perimeter, " cm"',
              ],
            },
          },
          choices: shuffled.map((o) => ({ id: o.id, label: o.label })),
          hints: [`Substitute width = ${w} and perimeter = ${perim}, then solve for length.`],
          workedSteps: [
            { title: 'Set Up', text: `${perim} = 2(${w}) + 2(length) = ${2 * w} + 2(length).` },
            { title: 'Subtract', text: `2(length) = ${perim} − ${2 * w} = ${2 * l}.` },
            { title: 'Divide', text: `length = ${2 * l} ÷ 2 = ${l}.` },
          ],
          misconceptions: [],
        };
      }
      if (qType === 'discount_code') {
        const opts = [
          { id: 'A', label: 'subtotal = itemPrice * (percentDiscount / 100)' },
          { id: 'B', label: 'subtotal = itemPrice - (percentDiscount / 100)' },
          { id: 'C', label: 'subtotal = itemPrice + (itemPrice * percentDiscount / 100)' },
          { id: 'D', label: 'subtotal = itemPrice - (itemPrice * percentDiscount / 100)' },
        ];
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: 'Which line of pseudocode correctly calculates the sale subtotal BEFORE tax?',
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: 'D',
          expectedLatex: 'subtotal = itemPrice - (itemPrice \\cdot percentDiscount/100)',
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'pseudocode',
            caption: 'Sale price subtotal formula',
            data: {
              lines: [
                '// itemPrice = initial price of the item',
                '// percentDiscount = discount in percent',
                '// Calculate subtotal before taxes:',
                'subtotal = ???',
              ],
            },
          },
          choices: opts,
          hints: ['First calculate the dollar discount (price × percent / 100), then subtract it from itemPrice.'],
          workedSteps: [
            { title: 'Discount Amount', text: 'discount = itemPrice * (percentDiscount / 100).' },
            { title: 'Sale Price', text: 'Subtract the discount from itemPrice: D.' },
          ],
          misconceptions: [],
        };
      }
      // Point above line conditional
      const mLine = nonZeroRandInt(rng, -5, 5);
      const bLine = randInt(rng, 2, 12);
      const px = randInt(rng, 1, 5);
      const py = mLine * px + bLine + pick(rng, [-3, 0, 4]);
      const yLine = mLine * px + bLine;
      const outcome = py > yLine ? 'The point is above the line.' : 'The point is not above the line.';
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `The user enters xInput = ${px} and yInput = ${py}. What does this pseudocode output?`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: py > yLine ? 'A' : 'B',
        expectedLatex: outcome,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'pseudocode',
          caption: 'Linear inequality conditional check',
          data: {
            lines: [
              `rateOfChange = ${mLine}`,
              `initialValue = ${bLine}`,
              'yValue = rateOfChange * xInput + initialValue',
              'if yInput > yValue',
              '    output "The point is above the line."',
              'else',
              '    output "The point is not above the line."',
            ],
          },
        },
        choices: [
          { id: 'A', label: 'The point is above the line.' },
          { id: 'B', label: 'The point is not above the line.' },
          { id: 'C', label: `yValue = ${yLine}` },
          { id: 'D', label: 'Error: division by zero' },
        ],
        hints: [`Compute yValue = ${mLine}(${px}) + ${bLine}, then compare yInput (${py}) to yValue.`],
        workedSteps: [
          { title: 'Evaluate Line', text: `yValue = ${mLine}(${px}) + ${bLine} = ${yLine}.` },
          { title: 'Compare', text: `Is ${py} > ${yLine}? ${py > yLine ? 'Yes → A.' : 'No → B.'}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.RP.UNIT.CONVERT': {
      // Directly from uploaded handwritten Unit Conversion notes PDF
      const convs = [
        { from: 'ft', to: 'm', factor: 0.3048, chart: '1 ft = 0.3048 m', vals: [10, 20, 50, 100, 330] },
        { from: 'gal', to: 'L', factor: 3.785, chart: '1 gal = 3.785 L', vals: [2, 4, 10, 20, 32] },
        { from: 'mi', to: 'km', factor: 1.609, chart: '1 mi = 1.609 km', vals: [10, 50, 100, 200, 440] },
        { from: 'lb', to: 'kg', factor: 0.454, chart: '1 lb = 0.454 kg', vals: [10, 25, 50, 100, 150] },
        { from: 'fl oz', to: 'mL', factor: 29.574, chart: '1 fl oz = 29.574 mL', vals: [4, 8, 10, 16, 20] },
      ];
      const c = pick(rng, convs);
      const qty = pick(rng, c.vals);
      const exact = Math.round(qty * c.factor * 100) / 100;
      const rounded1 = Math.round(exact * 10) / 10;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Using the conversion chart (${c.chart}), convert ${qty} ${c.from} to ${c.to}. Round to the nearest tenth.`,
        table: { headers: ['Conversion Fact', 'Ratio Form'], rows: [[c.chart, `${c.factor} ${c.to} / 1 ${c.from}`]] },
        answerContract: skill.answerContract,
        expectedAnswer: `${rounded1}`,
        expectedLatex: `${rounded1}\\text{ ${c.to}}`,
        inputPlaceholder: `Enter value in ${c.to}`,
        stepCheck: {
          label: 'Step 1: Set up multiplication',
          prompt: `Which factor do you multiply ${qty} by to convert ${c.from} → ${c.to}?`,
          expectedAnswer: `${c.factor}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Conversion factor',
          hint: `From ${c.chart}, cross-multiplying multiplies ${qty} by ${c.factor}.`,
        },
        hints: [`Set up a proportion: ${c.chart} and ${qty} ${c.from} = x ${c.to}. Cross-multiply to solve.`],
        workedSteps: [
          { title: 'Proportion', text: `1 ${c.from} / ${c.factor} ${c.to} = ${qty} ${c.from} / x ${c.to}.` },
          { title: 'Cross-Multiply', text: `x = ${qty} × ${c.factor} = ${exact} ${c.to}.` },
          { title: 'Round', text: `Rounded to the nearest tenth: ${rounded1} ${c.to}.` },
        ],
        misconceptions: [
          {
            code: 'CONV_DIV_INSTEAD',
            label: 'Divided instead of multiplying',
            triggerValue: `${Math.round((qty / c.factor) * 10) / 10}`,
            feedback: `Since 1 ${c.from} = ${c.factor} ${c.to}, multiply ${qty} × ${c.factor} to convert to ${c.to}.`,
          },
        ],
      };
    }

    case 'MATH.GEO.COMPOSITE.2D': {
      // Directly from Lesson 1: Perimeter/Area with Composite Shapes Homework PDF
      const shape = difficulty === 1 ? 'l_shape' : difficulty === 2 ? 'semicircle' : difficulty === 3 ? 'inscribed_circle' : 'annulus';
      const unit = pick(rng, ['cm', 'm', 'ft']);
      if (shape === 'l_shape') {
        const w = randInt(rng, 10, 18);
        const topW = randInt(rng, 4, w - 3);
        const h = randInt(rng, 7, 14);
        const rightH = randInt(rng, 3, h - 2);
        const area = topW * h + (w - topW) * rightH;
        const perim = 2 * w + 2 * h;
        const askPerim = pick(rng, [true, false]);
        const ans = askPerim ? perim : area;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Find the ${askPerim ? 'perimeter' : 'area'} of the L-shaped composite figure shown.`,
          answerContract: skill.answerContract,
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: askPerim ? `Perimeter (${unit})` : `Area (${unit}²)`,
          visualSpec: {
            type: 'composite_2d',
            caption: 'Split along the dashed line into two rectangles',
            data: { shape: 'l_shape', w, h, topW, rightH, unit },
          },
          stepCheck: !askPerim
            ? {
                label: 'Step 1: Left rectangle area',
                prompt: `What is the area of the tall left rectangle (${topW} × ${h})?`,
                expectedAnswer: `${topW * h}`,
                answerContract: 'NUMERIC_EXACT_V1',
                placeholder: 'Left area',
              }
            : undefined,
          hints: [
            askPerim
              ? 'An L-shape with no inward indent has the same perimeter as its bounding rectangle: 2w + 2h.'
              : `Split into two rectangles: (${topW} × ${h}) + (${w - topW} × ${rightH}).`,
          ],
          workedSteps: askPerim
            ? [
                { title: 'Missing Sides', text: `Horizontal gap = ${w} − ${topW} = ${w - topW}; vertical drop = ${h} − ${rightH} = ${h - rightH}.` },
                { title: 'Sum', text: `P = 2(${w}) + 2(${h}) = ${perim} ${unit}.` },
              ]
            : [
                { title: 'Left Rectangle', text: `${topW} × ${h} = ${topW * h} ${unit}².` },
                { title: 'Right Rectangle', text: `${w - topW} × ${rightH} = ${(w - topW) * rightH} ${unit}².` },
                { title: 'Total Area', text: `${topW * h} + ${(w - topW) * rightH} = ${area} ${unit}².` },
              ],
          misconceptions: [
            {
              code: 'COMP_WHOLE_RECT',
              label: 'Found full bounding rectangle area',
              triggerValue: `${w * h}`,
              feedback: `Subtract the missing top-right cutout corner: (${w - topW} × ${h - rightH}).`,
            },
          ],
        };
      }
      if (shape === 'semicircle') {
        const r = pick(rng, [4, 6, 8, 10]);
        const d = r * 2;
        const area = Math.round((0.5 * 3.14 * r * r) * 10) / 10;
        const perim = Math.round((3.14 * r + d) * 10) / 10;
        const askPerim = pick(rng, [true, false]);
        const ans = askPerim ? perim : area;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Using π ≈ 3.14, find the ${askPerim ? 'perimeter' : 'area'} of the semicircle with diameter ${d} ${unit}. Round to the nearest tenth.`,
          answerContract: skill.answerContract,
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: askPerim ? `Perimeter (${unit})` : `Area (${unit}²)`,
          visualSpec: {
            type: 'composite_2d',
            caption: `Remember: radius r = d ÷ 2 = ${r} ${unit}`,
            data: { shape: 'semicircle', d, unit },
          },
          hints: [
            askPerim
              ? 'Perimeter = curved half-circle (πr) + straight flat base (d).'
              : 'Area = ½πr² using the radius r = d / 2.',
          ],
          workedSteps: askPerim
            ? [
                { title: 'Radius', text: `r = ${d} ÷ 2 = ${r} ${unit}.` },
                { title: 'Curved Edge', text: `πr = 3.14 × ${r} = ${(3.14 * r).toFixed(2)}.` },
                { title: 'Add Diameter', text: `${(3.14 * r).toFixed(2)} + ${d} = ${perim} ${unit}.` },
              ]
            : [
                { title: 'Radius', text: `r = ${d} ÷ 2 = ${r} ${unit}.` },
                { title: 'Half Area', text: `½ × 3.14 × ${r}² = ${area} ${unit}².` },
              ],
          misconceptions: askPerim
            ? [
                {
                  code: 'SEMI_NO_DIAM',
                  label: 'Forgot the straight diameter edge',
                  triggerValue: `${Math.round(3.14 * r * 10) / 10}`,
                  feedback: `Add the straight diameter (${d} ${unit}) to the curved arc length.`,
                },
              ]
            : [],
        };
      }
      if (shape === 'inscribed_circle') {
        const r = pick(rng, [4, 5, 6, 7, 8]);
        const side = r * 2;
        const sqArea = side * side;
        const circArea = Math.round(3.14 * r * r * 100) / 100;
        const shaded = Math.round((sqArea - circArea) * 10) / 10;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A circle is inscribed inside a square of side ${side} ${unit}. Using π ≈ 3.14, find the area of the shaded corners (nearest tenth).`,
          answerContract: skill.answerContract,
          expectedAnswer: `${shaded}`,
          expectedLatex: `${shaded}`,
          inputPlaceholder: `Shaded area (${unit}²)`,
          visualSpec: {
            type: 'composite_2d',
            caption: 'Shaded region = Square area − Circle area',
            data: { shape: 'inscribed_circle', side, unit },
          },
          stepCheck: {
            label: 'Step 1: Square area',
            prompt: `What is the area of the outer square (${side} × ${side})?`,
            expectedAnswer: `${sqArea}`,
            answerContract: 'NUMERIC_EXACT_V1',
            placeholder: 'Square area',
          },
          hints: [`Circle diameter equals the square side (${side}), so r = ${r}. Subtract πr² from side².`],
          workedSteps: [
            { title: 'Square', text: `${side}² = ${sqArea} ${unit}².` },
            { title: 'Circle', text: `r = ${r} → 3.14 × ${r}² = ${circArea} ${unit}².` },
            { title: 'Subtract', text: `${sqArea} − ${circArea} ≈ ${shaded} ${unit}².` },
          ],
          misconceptions: [],
        };
      }
      // Annulus (concentric ring)
      const innerR = randInt(rng, 3, 6);
      const outerR = innerR + randInt(rng, 3, 5);
      const ringCoef = outerR * outerR - innerR * innerR;
      const ans = Math.round(3.14 * ringCoef * 10) / 10;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Using π ≈ 3.14, find the area of the shaded ring (annulus) with outer radius R = ${outerR} ${unit} and inner radius r = ${innerR} ${unit} (nearest tenth).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: `Ring area (${unit}²)`,
        visualSpec: {
          type: 'composite_2d',
          caption: 'A = πR² − πr² = π(R² − r²)',
          data: { shape: 'annulus', outerR, innerR, unit },
        },
        hints: [`Compute π(${outerR}² − ${innerR}²) = 3.14 × ${ringCoef}.`],
        workedSteps: [
          { title: 'Outer − Inner', text: `${outerR}² − ${innerR}² = ${outerR * outerR} − ${innerR * innerR} = ${ringCoef}.` },
          { title: 'Multiply by π', text: `3.14 × ${ringCoef} ≈ ${ans} ${unit}².` },
        ],
        misconceptions: [
          {
            code: 'ANNULUS_SUB_FIRST',
            label: 'Subtracted radii before squaring',
            triggerValue: `${Math.round(3.14 * (outerR - innerR) ** 2 * 10) / 10}`,
            feedback: `Square each radius first (R² − r²), do not compute (R − r)².`,
          },
        ],
      };
    }

    case 'MATH.GEO.CYLINDER_CONE': {
      // Directly from uploaded 5-page handwritten 3D notes PDF
      const unit = pick(rng, ['cm', 'm']);
      const mode3d = difficulty === 1 ? 'cyl_vol' : difficulty === 2 ? 'cyl_sa' : difficulty === 3 ? 'cone_vol' : 'cone_pythag';
      if (mode3d === 'cyl_vol') {
        const r = randInt(rng, 3, 8);
        const h = randInt(rng, 5, 14);
        const ans = Math.round(3.14 * r * r * h * 10) / 10;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Using π ≈ 3.14, find the volume of the right cylinder (nearest tenth).`,
          answerContract: skill.answerContract,
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: `Volume (${unit}³)`,
          visualSpec: { type: 'cylinder_cone_3d', caption: 'V = πr²h', data: { solid: 'cylinder', r, h, unit } },
          hints: [`Square the radius r = ${r}, multiply by height h = ${h}, then multiply by 3.14.`],
          workedSteps: [
            { title: 'Base Area', text: `πr² = 3.14 × ${r}² = ${(3.14 * r * r).toFixed(2)}.` },
            { title: 'Multiply by h', text: `${(3.14 * r * r).toFixed(2)} × ${h} ≈ ${ans} ${unit}³.` },
          ],
          misconceptions: [],
        };
      }
      if (mode3d === 'cyl_sa') {
        const r = randInt(rng, 3, 7);
        const h = randInt(rng, 6, 12);
        const ans = Math.round((2 * 3.14 * r * r + 2 * 3.14 * r * h) * 10) / 10;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Using π ≈ 3.14, find the total surface area of the closed cylinder (nearest tenth).`,
          answerContract: skill.answerContract,
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: `SA (${unit}²)`,
          visualSpec: { type: 'cylinder_cone_3d', caption: 'SA = 2πr² + 2πrh', data: { solid: 'cylinder', r, h, unit } },
          hints: ['Add the area of the two circular caps (2πr²) to the curved side (2πrh).'],
          workedSteps: [
            { title: 'Two Circles', text: `2 × 3.14 × ${r}² = ${(2 * 3.14 * r * r).toFixed(2)}.` },
            { title: 'Curved Side', text: `2 × 3.14 × ${r} × ${h} = ${(2 * 3.14 * r * h).toFixed(2)}.` },
            { title: 'Sum', text: `Total SA ≈ ${ans} ${unit}².` },
          ],
          misconceptions: [],
        };
      }
      if (mode3d === 'cone_vol') {
        const r = randInt(rng, 3, 8);
        const h = pick(rng, [6, 9, 12, 15]);
        const ans = Math.round(((3.14 * r * r * h) / 3) * 10) / 10;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Using π ≈ 3.14, find the volume of the cone (nearest tenth). Remember V_cone = V_cylinder ÷ 3.`,
          answerContract: skill.answerContract,
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: `Volume (${unit}³)`,
          visualSpec: { type: 'cylinder_cone_3d', caption: 'V = πr²h / 3', data: { solid: 'cone', r, h, unit } },
          hints: ['Calculate the matching cylinder volume πr²h, then divide by 3.'],
          workedSteps: [
            { title: 'Cylinder Volume', text: `3.14 × ${r}² × ${h} = ${(3.14 * r * r * h).toFixed(2)}.` },
            { title: 'Divide by 3', text: `V_cone ≈ ${ans} ${unit}³.` },
          ],
          misconceptions: [
            {
              code: 'CONE_NO_DIV3',
              label: 'Forgot to divide by 3',
              triggerValue: `${Math.round(3.14 * r * r * h * 10) / 10}`,
              feedback: `A cone has ⅓ the volume of a cylinder with the same base and height. Divide by 3.`,
            },
          ],
        };
      }
      // Cone volume using Pythagorean theorem to recover height h from slant s & radius r (exact triple!)
      const triple = pick(rng, [
        { r: 3, h: 4, s: 5 },
        { r: 5, h: 12, s: 13 },
        { r: 6, h: 8, s: 10 },
        { r: 8, h: 15, s: 17 },
      ]);
      const ans = Math.round(((3.14 * triple.r * triple.r * triple.h) / 3) * 10) / 10;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A cone has radius r = ${triple.r} ${unit} and slant height s = ${triple.s} ${unit}. Using π ≈ 3.14, find its volume (nearest tenth).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: `Volume (${unit}³)`,
        visualSpec: { type: 'cylinder_cone_3d', caption: 'Find vertical height h first using Pythagoras', data: { solid: 'cone', r: triple.r, h: '?', slant: triple.s, unit } },
        stepCheck: {
          label: 'Step 1: Vertical height h',
          prompt: `Use h² + ${triple.r}² = ${triple.s}² to find h.`,
          expectedAnswer: `${triple.h}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'Enter h',
          hint: `h = √(${triple.s}² − ${triple.r}²).`,
        },
        hints: [`Use the Pythagorean theorem h² = ${triple.s}² − ${triple.r}² before calculating V = πr²h/3.`],
        workedSteps: [
          { title: 'Height h', text: `h² = ${triple.s}² − ${triple.r}² = ${triple.h * triple.h} → h = ${triple.h} ${unit}.` },
          { title: 'Volume', text: `V = (3.14 × ${triple.r}² × ${triple.h}) / 3 ≈ ${ans} ${unit}³.` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.COMPOSITE.3D': {
      // Directly from 3D notes #5a/#5b & Measurement Checklist (dimension scaling!)
      if (difficulty <= 2) {
        const k = pick(rng, [2, 3, 4]);
        const target = pick(rng, ['perimeter', 'area', 'volume'] as const);
        const factor = target === 'perimeter' ? k : target === 'area' ? k * k : k * k * k;
        const verb = k === 2 ? 'doubled' : k === 3 ? 'tripled' : 'multiplied by 4';
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Every dimension (length, width, height) of a solid is ${verb}. By what factor is its ${target} multiplied?`,
          answerContract: skill.answerContract,
          expectedAnswer: `${factor}`,
          expectedLatex: `${factor}`,
          inputPlaceholder: 'Enter scale factor',
          hints: [`Linear measure scales by k, area scales by k², and volume scales by k³.`],
          workedSteps: [
            { title: 'Dimension Rule', text: `${target} is ${target === 'perimeter' ? '1D (×k)' : target === 'area' ? '2D (×k²)' : '3D (×k³)'}.` },
            { title: 'Calculate', text: `k = ${k} → factor = ${factor}.` },
          ],
          misconceptions:
            target !== 'perimeter'
              ? [
                  {
                    code: 'SCALE_LINEAR_ERR',
                    label: 'Used linear scale factor k',
                    triggerValue: `${k}`,
                    feedback: `${target === 'area' ? 'Area scales by k²' : 'Volume scales by k³'}, not k.`,
                  },
                ]
              : [],
        };
      }
      // Cone on top of cylinder composite volume (#5a from teacher notes!)
      const triple = pick(rng, [
        { r: 3, h: 4, s: 5 },
        { r: 5, h: 12, s: 13 },
      ]);
      const hCyl = randInt(rng, 2, 6);
      const unit = 'cm';
      const vCone = (3.14 * triple.r * triple.r * triple.h) / 3;
      const vCyl = 3.14 * triple.r * triple.r * hCyl;
      const total = Math.round((vCone + vCyl) * 10) / 10;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `A composite solid consists of a cone (height ${triple.h} cm) sitting directly on top of a cylinder (height ${hCyl} cm) with shared radius ${triple.r} cm. Using π ≈ 3.14, find the total volume (nearest tenth).`,
        answerContract: skill.answerContract,
        expectedAnswer: `${total}`,
        expectedLatex: `${total}`,
        inputPlaceholder: 'Total volume (cm³)',
        visualSpec: {
          type: 'cylinder_cone_3d',
          caption: 'V_total = V_cone + V_cylinder',
          data: { solid: 'composite_cone_cyl', r: triple.r, h: triple.h, hCyl, unit },
        },
        stepCheck: {
          label: 'Step 1: Cylinder volume',
          prompt: `Compute V_cylinder = 3.14 × ${triple.r}² × ${hCyl} (nearest tenth).`,
          expectedAnswer: `${Math.round(vCyl * 10) / 10}`,
          answerContract: 'NUMERIC_EXACT_V1',
          placeholder: 'V_cylinder',
        },
        hints: ['Calculate V_cone = πr²h_cone / 3 and V_cylinder = πr²h_cyl separately, then add them.'],
        workedSteps: [
          { title: 'Cone', text: `V_cone = (3.14 × ${triple.r}² × ${triple.h}) / 3 ≈ ${vCone.toFixed(1)} cm³.` },
          { title: 'Cylinder', text: `V_cylinder = 3.14 × ${triple.r}² × ${hCyl} ≈ ${vCyl.toFixed(1)} cm³.` },
          { title: 'Total', text: `${vCone.toFixed(1)} + ${vCyl.toFixed(1)} ≈ ${total} cm³.` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.DATA.BOXPLOT': {
      // Directly from 3.4C Introduction to Box Plots, Box & Whisker Basics & Comparing Box Plots PDFs
      const min = randInt(rng, 10, 30);
      const q1 = min + randInt(rng, 6, 12);
      const med = q1 + randInt(rng, 6, 14);
      const q3 = med + randInt(rng, 6, 14);
      const max = q3 + randInt(rng, 6, 15);
      const iqr = q3 - q1;
      const axisMin = Math.floor(min / 10) * 10;
      const axisMax = Math.ceil(max / 10) * 10;
      const metric = difficulty === 1 ? 'iqr' : difficulty === 2 ? 'upper_fence' : difficulty === 3 ? 'lower_fence' : 'range';
      const upperFence = q3 + 1.5 * iqr;
      const lowerFence = q1 - 1.5 * iqr;
      const ans =
        metric === 'iqr'
          ? iqr
          : metric === 'upper_fence'
            ? upperFence
            : metric === 'lower_fence'
              ? lowerFence
              : max - min;
      const label =
        metric === 'iqr'
          ? 'the interquartile range (IQR)'
          : metric === 'upper_fence'
            ? 'the upper outlier fence (Q3 + 1.5 × IQR)'
            : metric === 'lower_fence'
              ? 'the lower outlier fence (Q1 − 1.5 × IQR)'
              : 'the total range (Max − Min)';
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Use the box-and-whisker plot to determine ${label}.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter exact value',
        visualSpec: {
          type: 'box_plot',
          caption: `5-number summary: Min=${min}, Q1=${q1}, Q2=${med}, Q3=${q3}, Max=${max}`,
          data: {
            axisMin,
            axisMax,
            tickStep: 10,
            series: [{ label: 'Data', min, q1, median: med, q3, max }],
          },
        },
        stepCheck:
          metric === 'upper_fence' || metric === 'lower_fence'
            ? {
                label: 'Step 1: Find IQR',
                prompt: `Calculate IQR = Q3 − Q1 = ${q3} − ${q1}.`,
                expectedAnswer: `${iqr}`,
                answerContract: 'NUMERIC_EXACT_V1',
                placeholder: 'Enter IQR',
              }
            : undefined,
        hints: [
          metric === 'iqr'
            ? 'IQR measures the middle 50% of the data: Q3 − Q1.'
            : metric === 'upper_fence'
              ? 'First find IQR = Q3 − Q1, then compute Q3 + 1.5 × IQR.'
              : metric === 'lower_fence'
                ? 'First find IQR = Q3 − Q1, then compute Q1 − 1.5 × IQR.'
                : 'Range = Maximum − Minimum.',
        ],
        workedSteps:
          metric === 'iqr'
            ? [{ title: 'IQR', text: `${q3} − ${q1} = ${iqr}.` }]
            : metric === 'upper_fence'
              ? [
                  { title: 'IQR', text: `${q3} − ${q1} = ${iqr}.` },
                  { title: '1.5 × IQR', text: `1.5 × ${iqr} = ${1.5 * iqr}.` },
                  { title: 'Upper Fence', text: `${q3} + ${1.5 * iqr} = ${upperFence}.` },
                ]
              : metric === 'lower_fence'
                ? [
                    { title: 'IQR', text: `${q3} − ${q1} = ${iqr}.` },
                    { title: '1.5 × IQR', text: `1.5 × ${iqr} = ${1.5 * iqr}.` },
                    { title: 'Lower Fence', text: `${q1} − ${1.5 * iqr} = ${lowerFence}.` },
                  ]
                : [{ title: 'Range', text: `${max} − ${min} = ${max - min}.` }],
        misconceptions:
          metric === 'iqr'
            ? [
                {
                  code: 'BOX_RANGE_INSTEAD',
                  label: 'Computed full range instead of IQR',
                  triggerValue: `${max - min}`,
                  feedback: `IQR is Q3 − Q1 (the box width), not Max − Min.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.SP.CENTER.SUMMARY':
    default: {
      const metric = pick(rng, ['mean', 'median', 'range'] as const);
      const count = difficulty === 1 ? 5 : 5;
      const baseNums = Array.from({ length: count }, () => randInt(rng, 2, difficulty >= 3 ? 25 : 14));
      if (metric === 'mean') {
        const sum = baseNums.reduce((acc, v) => acc + v, 0);
        const rem = sum % count;
        if (rem !== 0) baseNums[0] += count - rem;
      }
      const sorted = [...baseNums].sort((x, y) => x - y);
      const sum = baseNums.reduce((acc, v) => acc + v, 0);
      const ans =
        metric === 'mean'
          ? sum / count
          : metric === 'median'
            ? sorted[Math.floor(count / 2)]
            : sorted[sorted.length - 1] - sorted[0];
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Find the ${metric} of the data set: ${baseNums.join(', ')}.`,
        answerContract: skill.answerContract,
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: `Enter the ${metric}`,
        hints: [
          metric === 'mean'
            ? 'Add all the values together, then divide by how many values there are.'
            : metric === 'median'
              ? 'Order the numbers from least to greatest and select the middle value.'
              : 'Subtract the smallest value from the largest value.',
        ],
        workedSteps: [
          { title: 'Review', text: `Sorted data set: ${sorted.join(', ')}.` },
          {
            title: 'Remember',
            text:
              metric === 'mean'
                ? `Sum = ${sum}; count = ${count}.`
                : metric === 'median'
                  ? `With ${count} ordered values, the middle position is value #${Math.floor(count / 2) + 1}.`
                  : `Maximum = ${sorted[sorted.length - 1]}, minimum = ${sorted[0]}.`,
          },
          {
            title: 'Solve',
            text:
              metric === 'mean'
                ? `${sum} ÷ ${count} = ${ans}.`
                : metric === 'median'
                  ? `The median is ${ans}.`
                  : `${sorted[sorted.length - 1]} - ${sorted[0]} = ${ans}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions: [],
      };
    }
  }
}

export function generateProblem(
  skillCode: string,
  seed: number,
  difficulty: 1 | 2 | 3 | 4,
  mode: LearningMode = 'INDEPENDENT'
): GeneratedProblem {
  const skill = SKILL_MAP.get(skillCode);
  if (!skill) {
    throw new Error(`Unknown skill code: ${skillCode}`);
  }
  return buildProblem(skill, seed, difficulty, mode);
}

export function customQuestionToProblem(q: CustomQuestion): GeneratedProblem {
  const skill = SKILL_MAP.get(q.skillCode);
  return {
    id: q.id,
    skillCode: q.skillCode,
    familyCode: skill?.familyCode ?? 'CUSTOM_ITEM',
    seed: 0,
    difficulty: q.difficulty,
    mode: 'INDEPENDENT',
    prompt: q.prompt,
    promptLatex: q.promptLatex || undefined,
    contextNote: 'Custom question added in Authoring Studio',
    answerContract: q.answerContract,
    variable: q.variable || skill?.variable || 'x',
    expectedAnswer: q.expectedAnswer,
    expectedLatex: q.expectedAnswer,
    inputPlaceholder: 'Enter your answer',
    hints: q.hint ? [q.hint] : ['Work carefully one step at a time.'],
    workedSteps: [
      { title: 'Review', text: q.step1 || 'Read the given equation or values carefully.' },
      { title: 'Remember', text: q.step2 || 'Apply the matching mathematical rule.' },
      { title: 'Solve', text: q.step3 || `Exact answer: ${q.expectedAnswer}` },
    ],
    misconceptions:
      q.misconceptionTrigger && q.misconceptionFeedback
        ? [
            {
              code: q.misconceptionCode || 'CUSTOM_MISC_001',
              label: 'Targeted misconception',
              triggerValue: q.misconceptionTrigger,
              feedback: q.misconceptionFeedback,
            },
          ]
        : [],
    isCustom: true,
  };
}

/**
 * Pick the next non-repeating problem (blending custom items for this skill when present).
 */
export function selectNextProblem(
  skill: SkillDefinition,
  difficulty: 1 | 2 | 3 | 4,
  mode: LearningMode,
  recentIds: string[],
  customQuestions: CustomQuestion[]
): GeneratedProblem {
  const matchingCustom = customQuestions.filter((q) => q.skillCode === skill.code);
  const unseenCustom = matchingCustom.filter((q) => !recentIds.includes(q.id));
  if (unseenCustom.length > 0 && Math.random() < 0.35) {
    return customQuestionToProblem(unseenCustom[0]);
  }

  let candidate: GeneratedProblem | null = null;
  for (let i = 0; i < 8; i++) {
    const seed = Math.floor(Math.random() * 90000) + 1000;
    const p = buildProblem(skill, seed, difficulty, mode);
    if (!recentIds.includes(p.id)) {
      candidate = p;
      break;
    }
  }
  return candidate ?? buildProblem(skill, Date.now() % 100000, difficulty, mode);
}
