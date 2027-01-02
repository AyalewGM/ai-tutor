import {
  formatRational,
  formatRationalLatex,
  gcd,
  makeRational,
  pick,
  randInt,
} from '../lib/math';
import type {
  ChoiceOption,
  GeneratedProblem,
  LearningMode,
  SkillDefinition,
} from '../types/bank';

export interface GeneratorContext {
  skill: SkillDefinition;
  seed: number;
  difficulty: 1 | 2 | 3 | 4;
  mode: LearningMode;
  rng: () => number;
  id: string;
}

export function buildShuffledChoices(
  rng: () => number,
  correctLabel: string,
  distractors: string[],
  correctLatex?: string,
  distractorLatex?: (string | undefined)[]
): { choices: ChoiceOption[]; expectedId: string; expectedLatex: string } {
  const letters = ['A', 'B', 'C', 'D'] as const;
  const seen = new Set<string>([correctLabel]);
  const cleanDistractors: { label: string; latex?: string; isCorrect: boolean }[] = [];
  distractors.forEach((d, idx) => {
    if (!seen.has(d) && cleanDistractors.length < 3) {
      seen.add(d);
      cleanDistractors.push({ label: d, latex: distractorLatex?.[idx], isCorrect: false });
    }
  });
  // Guarantee 3 distinct distractors if any numeric collision occurred
  const parsedNum = Number(correctLabel);
  let bump = 1;
  while (cleanDistractors.length < 3) {
    const candidate = Number.isFinite(parsedNum)
      ? `${parsedNum + (bump % 2 === 0 ? -Math.ceil(bump / 2) : Math.ceil(bump / 2))}`
      : `None of the above (${bump})`;
    bump++;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      cleanDistractors.push({ label: candidate, isCorrect: false });
    }
  }
  const raw = [
    { label: correctLabel, latex: correctLatex, isCorrect: true },
    ...cleanDistractors,
  ];
  // Deterministic Fisher-Yates shuffle
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  const choices: ChoiceOption[] = raw.map((item, idx) => ({
    id: letters[idx],
    label: item.label,
    ...(item.latex ? { latex: item.latex } : {}),
  }));
  const winnerIdx = raw.findIndex((item) => item.isCorrect);
  return {
    choices,
    expectedId: letters[winnerIdx >= 0 ? winnerIdx : 0],
    expectedLatex: correctLatex ?? correctLabel,
  };
}

export function buildK5Problem(ctx: GeneratorContext): GeneratedProblem | null {
  const { skill, seed, difficulty, mode, rng, id } = ctx;

  switch (skill.familyCode) {
    // ======================== K–2 (10 SKILLS) ========================
    case 'MATH.EARLY.COUNT_OBJECTS': {
      const [lo, hi] =
        difficulty === 1 ? [3, 8] : difficulty === 2 ? [7, 12] : difficulty === 3 ? [11, 16] : [14, 20];
      const count = randInt(rng, lo, hi);
      const shape = pick(rng, ['star', 'circle', 'square', 'triangle'] as const);
      const shapeNames: Record<string, string> = {
        star: 'stars',
        circle: 'dots',
        square: 'squares',
        triangle: 'triangles',
      };
      const color = pick(rng, ['#087ea4', '#059669', '#d97706', '#7c3aed'] as const);
      const layout =
        difficulty === 1
          ? pick(rng, ['rows', 'clusters'] as const)
          : pick(rng, ['scattered', 'clusters', 'rows'] as const);
      const askOneMore = difficulty === 4 && rng() < 0.4;
      const ans = askOneMore ? count + 1 : count;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askOneMore
          ? `Count the ${shapeNames[shape]} shown, then add 1 more. How many will there be in total?`
          : `How many ${shapeNames[shape]} are shown in the picture?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter a whole number',
        visualSpec: {
          type: 'object_array',
          caption: `Count each ${shape} once carefully`,
          data: { count, shape, color, layout },
        },
        hints: [
          'Count from left to right, top to bottom, so you do not skip or double-count any object.',
          'Try grouping the objects into sets of 5 to keep track.',
        ],
        workedSteps: [
          { title: 'Group by 5s', text: `Count groups of 5: ${Math.floor(count / 5)} full group(s) of 5 and ${count % 5} left over.` },
          { title: 'Count total shown', text: `There are ${count} ${shapeNames[shape]} shown.` },
          {
            title: 'Final answer',
            text: askOneMore ? `${count} + 1 = ${ans}.` : `The exact count is ${ans}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions: [
          {
            code: 'COUNT_OFF_BY_ONE',
            label: 'Off by 1',
            triggerValue: `${ans - 1}`,
            feedback: 'You missed one object. Recount slowly row by row.',
          },
          {
            code: 'COUNT_DOUBLE',
            label: 'Double-counted an object',
            triggerValue: `${ans + 1}`,
            feedback: 'You counted one object twice. Touch or track each shape only once.',
          },
        ],
      };
    }

    case 'MATH.EARLY.COMPARE_ORDER': {
      const hi = difficulty === 1 ? 8 : difficulty === 2 ? 12 : difficulty === 3 ? 16 : 20;
      const variant = difficulty >= 3 && rng() < 0.4 ? 'order' : 'compare';
      if (variant === 'order') {
        const a = randInt(rng, 2, hi - 5);
        const b = randInt(rng, a + 1, hi - 2);
        const c = randInt(rng, b + 1, hi);
        const askLeastToGreatest = rng() < 0.5;
        const correctStr = askLeastToGreatest ? `${a}, ${b}, ${c}` : `${c}, ${b}, ${a}`;
        const d1 = askLeastToGreatest ? `${c}, ${b}, ${a}` : `${a}, ${b}, ${c}`;
        const d2 = `${b}, ${a}, ${c}`;
        const d3 = `${a}, ${c}, ${b}`;
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correctStr, [d1, d2, d3]);
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Which list orders the numbers ${b}, ${c}, and ${a} from ${askLeastToGreatest ? 'least to greatest' : 'greatest to least'}?`,
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'number_line',
            caption: `Locate ${a}, ${b}, and ${c} on the number line`,
            data: { min: 0, max: 20, step: 2, highlight: [a, b, c] },
          },
          choices,
          hints: [
            'Numbers farther to the right on a number line are greater.',
            `Compare the smallest number (${a}) and largest number (${c}) first.`,
          ],
          workedSteps: [
            { title: 'Compare values', text: `${a} < ${b} < ${c}.` },
            { title: 'Check order direction', text: `We want ${askLeastToGreatest ? 'least to greatest' : 'greatest to least'}.` },
            { title: 'Order list', text: correctStr, latex: correctStr },
          ],
          misconceptions: [],
        };
      }
      const leftCount = randInt(rng, 2, hi);
      let rightCount = randInt(rng, 2, hi);
      if (difficulty === 1 && leftCount === rightCount) rightCount = Math.min(hi, leftCount + 2);
      const shape = pick(rng, ['circle', 'star', 'square'] as const);
      const rel =
        leftCount > rightCount
          ? `Group A has more (${leftCount} > ${rightCount})`
          : leftCount < rightCount
            ? `Group B has more (${leftCount} < ${rightCount})`
            : `Both groups are equal (${leftCount} = ${rightCount})`;
      const allOpts = [
        `Group A has more (${leftCount} > ${rightCount})`,
        `Group B has more (${leftCount} < ${rightCount})`,
        `Both groups are equal (${leftCount} = ${rightCount})`,
        `Group A has ${leftCount + rightCount} more than Group B`,
      ];
      const distractors = allOpts.filter((o) => o !== rel);
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, rel, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Compare Group A and Group B. Which statement is true?',
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'compare_groups',
          caption: 'Count both groups and compare them',
          data: { leftCount, rightCount, leftLabel: 'Group A', rightLabel: 'Group B', shape },
        },
        choices,
        hints: [
          'Count the items in Group A first, then count Group B.',
          'Remember: the > symbol opens toward the greater number.',
        ],
        workedSteps: [
          { title: 'Count Group A', text: `Group A has ${leftCount} objects.` },
          { title: 'Count Group B', text: `Group B has ${rightCount} objects.` },
          { title: 'Compare', text: rel },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.EARLY.NUMBER_BONDS': {
      const whole = difficulty === 1 ? randInt(rng, 4, 6) : difficulty === 2 ? randInt(rng, 6, 8) : difficulty === 3 ? randInt(rng, 8, 10) : 10;
      const partA = randInt(rng, 1, whole - 1);
      const partB = whole - partA;
      const hideType = difficulty === 1 ? 'whole' : pick(rng, ['partB', 'partA', 'whole'] as const);
      const ans = hideType === 'whole' ? whole : hideType === 'partA' ? partA : partB;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt:
          hideType === 'whole'
            ? `Put the two parts together to complete the number bond. What is the whole?`
            : `Break apart the whole ${whole}. What number completes the missing part in the number bond?`,
        promptLatex:
          hideType === 'whole'
            ? `${partA} + ${partB} = \\square`
            : hideType === 'partA'
              ? `\\square + ${partB} = ${whole}`
              : `${partA} + \\square = ${whole}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the missing number',
        visualSpec: {
          type: 'part_whole_bonds',
          caption: 'The two bottom parts add together to make the top whole',
          data: {
            whole: hideType === 'whole' ? '?' : whole,
            partA: hideType === 'partA' ? '?' : partA,
            partB: hideType === 'partB' ? '?' : partB,
          },
        },
        hints: [
          'In a number bond, Part + Part = Whole.',
          hideType === 'whole'
            ? `Add ${partA} and ${partB}.`
            : `Count up from ${hideType === 'partA' ? partB : partA} to reach ${whole}.`,
        ],
        workedSteps: [
          { title: 'Read the bond', text: 'The top circle is the whole and the two bottom circles are the parts.' },
          {
            title: 'Relate parts & whole',
            text:
              hideType === 'whole'
                ? `${partA} + ${partB} = ${whole}.`
                : `${whole} − ${hideType === 'partA' ? partB : partA} = ${ans}.`,
          },
          { title: 'Check', text: `${partA} + ${partB} = ${whole}. Missing value = ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'BOND_ADD_INSTEAD_SUB',
            label: 'Added whole and part',
            triggerValue: `${whole + (hideType === 'partA' ? partB : partA)}`,
            feedback: 'A part cannot be bigger than the whole! Subtract the known part from the whole.',
          },
        ],
      };
    }

    case 'MATH.EARLY.SHAPES_2D': {
      const bank =
        difficulty <= 2
          ? [
              { id: 'circle', name: 'Circle', desc: 'round with 0 straight sides and 0 corners' },
              { id: 'triangle', name: 'Triangle', desc: '3 straight sides and 3 corners' },
              { id: 'square', name: 'Square', desc: '4 equal sides and 4 square corners' },
              { id: 'rectangle', name: 'Rectangle', desc: '4 sides (2 longer, 2 shorter) and 4 square corners' },
            ]
          : [
              { id: 'triangle', name: 'Triangle', desc: '3 straight sides and 3 vertices' },
              { id: 'square', name: 'Square', desc: '4 equal sides and 4 right corners' },
              { id: 'rectangle', name: 'Rectangle', desc: '4 sides with opposite sides equal and 4 right corners' },
              { id: 'pentagon', name: 'Pentagon', desc: '5 straight sides and 5 vertices' },
              { id: 'hexagon', name: 'Hexagon', desc: '6 straight sides and 6 vertices' },
              { id: 'circle', name: 'Circle', desc: 'curved boundary with 0 straight sides' },
            ];
      const target = pick(rng, bank);
      const distractors = bank
        .filter((s) => s.id !== target.id)
        .map((s) => s.name)
        .slice(0, 3);
      const color = pick(rng, ['#087ea4', '#059669', '#d97706', '#7c3aed'] as const);
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, target.name, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt:
          difficulty === 4
            ? `Look carefully at the number of sides and corners. Which 2D shape is shown?`
            : `What is the name of this 2D shape?`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'shape_set',
          caption: 'Count the straight sides and corners to identify the shape',
          data: {
            shape: target.id,
            color,
            showRightAngles: target.id === 'square' || target.id === 'rectangle',
            showTicks: target.id === 'square',
          },
        },
        choices,
        hints: [
          'Count the straight sides around the outside of the shape.',
          'Check whether it has curved edges, 3 sides, 4 sides, 5 sides, or 6 sides.',
        ],
        workedSteps: [
          { title: 'Inspect attributes', text: `This shape is ${target.desc}.` },
          { title: 'Match name', text: `That matches a ${target.name}.` },
          { title: 'Answer', text: target.name },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.EARLY.PLACE_VALUE_TENS': {
      const hundreds = difficulty === 4 ? randInt(rng, 1, 3) : 0;
      const tens = difficulty === 1 ? randInt(rng, 1, 4) : randInt(rng, 2, 9);
      const ones = difficulty === 1 ? randInt(rng, 1, 5) : randInt(rng, 0, 9);
      const ans = hundreds * 100 + tens * 10 + ones;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt:
          hundreds > 0
            ? 'What three-digit number is represented by the base-ten blocks?'
            : 'What two-digit number is represented by the tens rods and ones cubes?',
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the number',
        visualSpec: {
          type: 'base_ten_blocks',
          caption: hundreds > 0 ? '1 flat = 100 · 1 rod = 10 · 1 cube = 1' : '1 rod = 10 · 1 cube = 1',
          data: { hundreds, tens, ones, unitLabel: 'Place-value blocks' },
        },
        hints: [
          'Count the tens rods by 10s, then add the single ones cubes.',
          hundreds > 0 ? 'Each large 10×10 flat represents 100.' : `Count ${tens} tens (${tens * 10}) plus ${ones} ones.`,
        ],
        workedSteps: [
          {
            title: 'Count place values',
            text: hundreds > 0 ? `${hundreds} hundreds = ${hundreds * 100}, ${tens} tens = ${tens * 10}, ${ones} ones = ${ones}.` : `${tens} tens = ${tens * 10} and ${ones} ones = ${ones}.`,
          },
          {
            title: 'Combine expanded form',
            text: hundreds > 0 ? `${hundreds * 100} + ${tens * 10} + ${ones} = ${ans}.` : `${tens * 10} + ${ones} = ${ans}.`,
          },
          { title: 'Standard form', text: `The number is ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'PV_ADD_DIGITS',
            label: 'Counted rods as ones',
            triggerValue: `${hundreds + tens + ones}`,
            feedback: 'Each rod is worth 10 (not 1)! Multiply the number of rods by 10.',
          },
          {
            code: 'PV_SWAP_TENS_ONES',
            label: 'Swapped tens and ones',
            triggerValue: `${ones * 10 + tens}`,
            feedback: 'Put the tens digit on the left and the ones digit on the right.',
          },
        ],
      };
    }

    case 'MATH.EARLY.MISSING_ADDEND': {
      const maxSum = difficulty === 1 ? 10 : difficulty === 2 ? 15 : difficulty === 3 ? 20 : 30;
      const total = randInt(rng, Math.max(5, Math.floor(maxSum * 0.45)), maxSum);
      const known = randInt(rng, 2, total - 2);
      const missing = total - known;
      const leftUnknown = difficulty >= 2 && rng() < 0.5;
      const promptLatex = leftUnknown ? `\\square + ${known} = ${total}` : `${known} + \\square = ${total}`;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Find the missing number that makes the equation true.',
        promptLatex,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${missing}`,
        expectedLatex: `${missing}`,
        inputPlaceholder: 'Enter the missing addend',
        visualSpec: {
          type: 'bar_model',
          caption: 'Both parts together equal the total bar',
          data: {
            total,
            parts: leftUnknown
              ? [
                  { label: '?', value: missing, unknown: true },
                  { label: `${known}`, value: known },
                ]
              : [
                  { label: `${known}`, value: known },
                  { label: '?', value: missing, unknown: true },
                ],
          },
        },
        hints: [
          `Start at ${known} and count up until you reach ${total}.`,
          `You can also subtract: ${total} − ${known}.`,
        ],
        workedSteps: [
          { title: 'Identify total & part', text: `The total is ${total} and one part is ${known}.` },
          { title: 'Subtract to find missing part', text: `${total} − ${known} = ${missing}.`, latex: `${total} - ${known} = ${missing}` },
          { title: 'Verify', text: `${leftUnknown ? `${missing} + ${known}` : `${known} + ${missing}`} = ${total}.`, latex: `${missing}` },
        ],
        misconceptions: [
          {
            code: 'MISSING_ADDEND_SUM',
            label: 'Added total and known addend',
            triggerValue: `${total + known}`,
            feedback: 'The total is already on the right of the equals sign! Subtract instead of adding.',
          },
        ],
      };
    }

    case 'MATH.EARLY.SKIP_COUNT': {
      const step = difficulty === 1 ? 2 : difficulty === 2 ? 5 : difficulty === 3 ? 10 : pick(rng, [2, 5, 10] as const);
      const start = difficulty <= 2 ? step * randInt(rng, 0, 3) : step * randInt(rng, 1, 5);
      const hops = difficulty === 4 ? 5 : 4;
      const shown = Array.from({ length: hops }, (_, i) => start + i * step);
      const ans = start + hops * step;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Skip count forward by ${step}s. What number comes next after ${shown.join(', ')}?`,
        promptLatex: `${shown.join(',\\; ')},\\; \\square`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the next number',
        visualSpec: {
          type: 'number_line',
          caption: `Each equal hop adds +${step}`,
          data: {
            min: start,
            max: ans + step,
            step,
            highlight: shown,
          },
        },
        hints: [
          `Notice each jump adds ${step}.`,
          `Add ${step} to the last shown number (${shown[shown.length - 1]}).`,
        ],
        workedSteps: [
          { title: 'Find hop size', text: `${shown[1]} − ${shown[0]} = ${step}, so we are skip counting by ${step}s.` },
          { title: 'Make the next hop', text: `${shown[shown.length - 1]} + ${step} = ${ans}.`, latex: `${shown[shown.length - 1]} + ${step} = ${ans}` },
          { title: 'Answer', text: `The next number is ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'SKIP_PLUS_ONE',
            label: 'Added 1 instead of step',
            triggerValue: `${shown[shown.length - 1] + 1}`,
            feedback: `We are skip counting by ${step}s, not by 1s! Add ${step} to ${shown[shown.length - 1]}.`,
          },
        ],
      };
    }

    case 'MATH.EARLY.PICTOGRAPH': {
      const isTally = difficulty === 2 || (difficulty === 4 && rng() < 0.45);
      const keyVal = isTally ? 1 : difficulty === 1 ? 1 : difficulty === 3 ? 2 : pick(rng, [2, 5] as const);
      const theme = pick(rng, [
        { title: 'Favorite Fruits', items: ['Apples', 'Bananas', 'Grapes'], symbol: 'circle' },
        { title: 'Books Read', items: ['Maya', 'Noah', 'Liam'], symbol: 'star' },
        { title: 'Pets in Class', items: ['Dogs', 'Cats', 'Fish'], symbol: 'square' },
      ] as const);
      const counts = theme.items.map(() => (isTally ? randInt(rng, 4, 13) : randInt(rng, 2, 7)));
      const totals = counts.map((c) => c * keyVal);
      const colors = ['#087ea4', '#059669', '#d97706'];
      const rows = theme.items.map((label, i) => ({ label, count: counts[i], color: colors[i] }));
      const qType = difficulty <= 2 ? 'single' : pick(rng, ['sum', 'diff', 'single'] as const);
      let prompt: string;
      let ans: number;
      let calcText: string;
      if (qType === 'sum') {
        ans = totals[0] + totals[1];
        prompt = `How many ${theme.items[0]} and ${theme.items[1]} are there altogether?`;
        calcText = `${totals[0]} + ${totals[1]} = ${ans}`;
      } else if (qType === 'diff') {
        const hiIdx = totals[0] >= totals[1] ? 0 : 1;
        const loIdx = hiIdx === 0 ? 1 : 0;
        ans = totals[hiIdx] - totals[loIdx];
        prompt = `How many more ${theme.items[hiIdx]} than ${theme.items[loIdx]} are shown?`;
        calcText = `${totals[hiIdx]} − ${totals[loIdx]} = ${ans}`;
      } else {
        const idx = randInt(rng, 0, 2);
        ans = totals[idx];
        prompt = `How many does ${theme.items[idx]} have according to the ${isTally ? 'tally chart' : 'pictograph'}?`;
        calcText = isTally ? `${counts[idx]} tally marks = ${ans}` : `${counts[idx]} symbols × ${keyVal} = ${ans}`;
      }
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter a whole number',
        visualSpec: {
          type: 'pictograph',
          caption: isTally ? 'Count each bundle of 5 tallies plus single tallies' : `Each symbol stands for ${keyVal}`,
          data: { title: theme.title, keyVal, symbolName: theme.symbol, isTally, rows },
        },
        hints: [
          isTally ? 'Each crossed group of tally marks equals 5.' : `Remember to check the key: each symbol = ${keyVal}.`,
          'Find the value for each row mentioned in the question before adding or subtracting.',
        ],
        workedSteps: [
          {
            title: 'Read row values',
            text: theme.items.map((n, i) => `${n}: ${totals[i]}`).join(' · '),
          },
          { title: 'Compute', text: calcText },
          { title: 'Answer', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions:
          keyVal > 1 && qType === 'single'
            ? [
                {
                  code: 'PICTO_IGNORE_KEY',
                  label: 'Ignored pictograph key',
                  triggerValue: `${ans / keyVal}`,
                  feedback: `Check the key at the bottom! Each symbol represents ${keyVal}, not 1.`,
                },
              ]
            : [],
      };
    }

    case 'MATH.EARLY.COINS': {
      const q = difficulty >= 3 ? randInt(rng, 1, 2) : 0;
      const d = difficulty >= 2 ? randInt(rng, 1, 3) : randInt(rng, 0, 2);
      const n = randInt(rng, 1, 3);
      const p = difficulty === 1 ? randInt(rng, 1, 4) : randInt(rng, 0, 4);
      const totalCents = q * 25 + d * 10 + n * 5 + p;
      const coins = [
        ...(q > 0 ? [{ type: 'quarter' as const, count: q }] : []),
        ...(d > 0 ? [{ type: 'dime' as const, count: d }] : []),
        ...(n > 0 ? [{ type: 'nickel' as const, count: n }] : []),
        ...(p > 0 ? [{ type: 'penny' as const, count: p }] : []),
      ];
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'What is the total value of the coins shown (in cents)?',
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${totalCents}`,
        expectedLatex: `${totalCents}\\text{¢}`,
        inputPlaceholder: 'Enter total cents (e.g. 42)',
        visualSpec: {
          type: 'coin_set',
          caption: 'Quarter = 25¢ · Dime = 10¢ · Nickel = 5¢ · Penny = 1¢',
          data: { coins },
        },
        hints: [
          'Start counting from the largest coin value first (quarters, then dimes, nickels, pennies).',
          `Add ${q > 0 ? `${q * 25}¢ + ` : ''}${d > 0 ? `${d * 10}¢ + ` : ''}${n * 5}¢${p > 0 ? ` + ${p}¢` : ''}.`,
        ],
        workedSteps: [
          {
            title: 'Group coins by value',
            text: `${q} quarter(s) = ${q * 25}¢, ${d} dime(s) = ${d * 10}¢, ${n} nickel(s) = ${n * 5}¢, ${p} penny/pennies = ${p}¢.`,
          },
          { title: 'Add values', text: `${q * 25} + ${d * 10} + ${n * 5} + ${p} = ${totalCents}¢.` },
          { title: 'Total cents', text: `${totalCents}¢`, latex: `${totalCents}` },
        ],
        misconceptions: [
          {
            code: 'COIN_COUNT_ONLY',
            label: 'Counted number of coins instead of value',
            triggerValue: `${q + d + n + p}`,
            feedback: 'Add the cent value of each coin (25¢, 10¢, 5¢, 1¢), not just how many coins there are.',
          },
        ],
      };
    }

    case 'MATH.EARLY.HALVES_FOURTHS': {
      const configs = [
        { denom: 2, num: 1, label: 'One half (1/2)', latex: '\\frac{1}{2}', name: 'halves' },
        { denom: 4, num: 1, label: 'One fourth (1/4)', latex: '\\frac{1}{4}', name: 'fourths' },
        { denom: 4, num: 3, label: 'Three fourths (3/4)', latex: '\\frac{3}{4}', name: 'fourths' },
        { denom: 3, num: 1, label: 'One third (1/3)', latex: '\\frac{1}{3}', name: 'thirds' },
        { denom: 3, num: 2, label: 'Two thirds (2/3)', latex: '\\frac{2}{3}', name: 'thirds' },
      ];
      const pool = difficulty <= 2 ? configs.slice(0, 3) : configs;
      const target = pick(rng, pool);
      const distractors = configs
        .filter((c) => c.label !== target.label)
        .map((c) => c.label)
        .slice(0, 3);
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, target.label, distractors, target.latex);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'The shape bar is divided into equal shares. What fraction of the whole is shaded?',
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'fraction_bars',
          caption: `Count shaded equal parts out of ${target.denom} total equal parts`,
          data: {
            bars: [{ label: 'Whole', numerator: target.num, denominator: target.denom, color: '#087ea4' }],
          },
        },
        choices,
        hints: [
          'Count how many EQUAL parts make the whole bar (bottom number).',
          'Count how many parts are shaded (top number).',
        ],
        workedSteps: [
          { title: 'Count equal shares', text: `The whole is cut into ${target.denom} equal ${target.name}.` },
          { title: 'Count shaded shares', text: `${target.num} of the ${target.denom} shares are shaded.` },
          { title: 'Name fraction', text: target.label, latex: target.latex },
        ],
        misconceptions: [],
      };
    }

    // ======================== 3–5 (12 SKILLS) ========================
    case 'MATH.NS.MULTIDIGIT_ADD_SUB': {
      const isAdd = rng() < 0.52;
      const [lo, hi] =
        difficulty === 1 ? [120, 390] : difficulty === 2 ? [240, 680] : difficulty === 3 ? [450, 1450] : [1250, 4890];
      let a = randInt(rng, lo, hi);
      let b = randInt(rng, Math.floor(lo * 0.5), hi - 40);
      // Force regrouping in ones place for genuine regrouping practice
      if (isAdd) {
        if ((a % 10) + (b % 10) < 10) b += 10 - (a % 10);
      } else {
        if (b >= a) [a, b] = [b + 75, a];
        if (a % 10 >= b % 10) {
          a = Math.floor(a / 10) * 10 + randInt(rng, 1, 4);
          b = Math.floor(b / 10) * 10 + randInt(rng, 6, 9);
          if (b >= a) a += 100;
        }
      }
      const ans = isAdd ? a + b : a - b;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isAdd ? 'Add the multi-digit numbers (regroup as needed).' : 'Subtract the multi-digit numbers (regroup/borrow as needed).',
        promptLatex: isAdd ? `${a} + ${b}` : `${a} - ${b}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the exact result',
        visualSpec: {
          type: 'bar_model',
          caption: isAdd ? 'Combine both parts to find the total' : 'Find the missing difference',
          data: isAdd
            ? { total: '?', parts: [{ label: `${a}`, value: a }, { label: `${b}`, value: b }] }
            : { total: a, parts: [{ label: `${b}`, value: b }, { label: '?', value: ans, unknown: true }] },
        },
        hints: [
          'Line up the ones, tens, and hundreds digits vertically.',
          isAdd
            ? 'Start in the ones place; if the sum is 10 or more, carry 1 ten to the tens column.'
            : 'Start in the ones place; borrow 1 ten (10 ones) from the tens column when needed.',
        ],
        workedSteps: [
          { title: 'Align place values', text: `Align ${a} and ${b} by ones, tens, hundreds.` },
          {
            title: isAdd ? 'Regroup & add' : 'Regroup & subtract',
            text: isAdd ? `Ones: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)} (carry 1 ten). Continue column by column.` : `Borrow 1 ten so ones become ${(a % 10) + 10} − ${b % 10} = ${(a % 10) + 10 - (b % 10)}. Continue left.`,
          },
          { title: 'Exact result', text: `${a} ${isAdd ? '+' : '−'} ${b} = ${ans}.`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'REGROUP_OFF_TEN',
            label: 'Forgot carried/borrowed ten',
            triggerValue: `${isAdd ? ans - 10 : ans + 10}`,
            feedback: 'Check your tens column! Remember to include the 1 ten you carried or borrowed.',
          },
        ],
      };
    }

    case 'MATH.NS.MULTIDIGIT_MULT_AREA': {
      const factor1 = difficulty === 1 ? randInt(rng, 2, 5) : difficulty === 2 ? randInt(rng, 4, 8) : randInt(rng, 3, 9);
      const big =
        difficulty <= 2
          ? randInt(rng, 14, 48)
          : difficulty === 3
            ? randInt(rng, 52, 96)
            : randInt(rng, 124, 348);
      const tensPart = Math.floor(big / 10) * 10;
      const onesPart = big % 10 || 3;
      const adjustedBig = tensPart + onesPart;
      const ans = factor1 * adjustedBig;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Use the area model to multiply ${factor1} × ${adjustedBig}.`,
        promptLatex: `${factor1} \\times ${adjustedBig}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter the product',
        visualSpec: {
          type: 'area_model',
          caption: `Split ${adjustedBig} into ${tensPart} + ${onesPart}, then add the partial products`,
          data: {
            outer: `${factor1}`,
            term1: `${tensPart}`,
            term2: `${onesPart}`,
            product1: '?',
            product2: '?',
          },
        },
        hints: [
          `Break ${adjustedBig} into ${tensPart} + ${onesPart}.`,
          `Compute ${factor1} × ${tensPart} = ${factor1 * tensPart} and ${factor1} × ${onesPart} = ${factor1 * onesPart}, then add them.`,
        ],
        workedSteps: [
          { title: 'Decompose factor', text: `Write ${adjustedBig} = ${tensPart} + ${onesPart}.` },
          {
            title: 'Find partial products',
            text: `${factor1} × ${tensPart} = ${factor1 * tensPart} and ${factor1} × ${onesPart} = ${factor1 * onesPart}.`,
          },
          {
            title: 'Add partial products',
            text: `${factor1 * tensPart} + ${factor1 * onesPart} = ${ans}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions: [
          {
            code: 'AREA_FORGOT_SECOND_PART',
            label: 'Only multiplied the tens part',
            triggerValue: `${factor1 * tensPart + onesPart}`,
            feedback: `Remember to multiply ${onesPart} by ${factor1} as well, not just add ${onesPart}!`,
          },
        ],
      };
    }

    case 'MATH.NS.LONG_DIV_REMAINDER': {
      const divisor = difficulty === 1 ? randInt(rng, 2, 5) : difficulty === 2 ? randInt(rng, 3, 7) : randInt(rng, 4, 9);
      const quotient = difficulty === 1 ? randInt(rng, 6, 14) : difficulty === 2 ? randInt(rng, 12, 28) : randInt(rng, 24, 65);
      const remainder = randInt(rng, 1, divisor - 1);
      const dividend = divisor * quotient + remainder;
      const askRemainder = difficulty % 2 === 0 || rng() < 0.5;
      const ans = askRemainder ? remainder : quotient;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: askRemainder
          ? `Divide ${dividend} by ${divisor}. What is the REMAINDER?`
          : `Divide ${dividend} by ${divisor}. What is the whole-number QUOTIENT (ignore the remainder)?`,
        promptLatex: `${dividend} \\div ${divisor}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: askRemainder ? 'Enter the remainder' : 'Enter the whole quotient',
        visualSpec: {
          type: 'bar_model',
          caption: `${dividend} split into ${divisor} equal groups with a leftover remainder`,
          data: {
            total: dividend,
            parts: [
              { label: `${divisor} × ${askRemainder ? quotient : '?'}`, value: divisor * quotient, unknown: !askRemainder },
              { label: askRemainder ? 'R = ?' : `R = ${remainder}`, value: remainder, unknown: askRemainder },
            ],
          },
        },
        hints: [
          `Find the largest multiple of ${divisor} that is less than or equal to ${dividend}.`,
          `Check: quotient × ${divisor} + remainder = ${dividend}, with remainder < ${divisor}.`,
        ],
        workedSteps: [
          { title: 'Divide', text: `${divisor} goes into ${dividend} a total of ${quotient} full times (${divisor} × ${quotient} = ${divisor * quotient}).` },
          { title: 'Find remainder', text: `${dividend} − ${divisor * quotient} = ${remainder}.` },
          {
            title: askRemainder ? 'Remainder' : 'Quotient',
            text: `${dividend} ÷ ${divisor} = ${quotient} R ${remainder}. Requested value: ${ans}.`,
            latex: `${ans}`,
          },
        ],
        misconceptions: [
          {
            code: 'DIV_SWAPPED_Q_R',
            label: 'Entered quotient instead of remainder (or vice versa)',
            triggerValue: `${askRemainder ? quotient : remainder}`,
            feedback: askRemainder
              ? `That's the quotient! The question asks for the leftover remainder (${remainder}).`
              : `That's the remainder! The question asks for the whole-number quotient (${quotient}).`,
          },
        ],
      };
    }

    case 'MATH.NS.ROUNDING': {
      const place =
        difficulty === 1 ? 10 : difficulty === 2 ? 100 : difficulty === 3 ? 100 : 1000;
      const placeName = place === 10 ? 'ten' : place === 100 ? 'hundred' : 'thousand';
      const base = place * randInt(rng, 2, difficulty === 1 ? 9 : 8);
      const offset = randInt(rng, 1, place - 1);
      const num = base + offset;
      const ans = Math.round(num / place) * place;
      const lower = Math.floor(num / place) * place;
      const upper = lower + place;
      const midpoint = lower + place / 2;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Round ${num.toLocaleString()} to the nearest ${placeName}.`,
        promptLatex: `\\text{Round } ${num} \\text{ to the nearest } ${place}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: `Nearest ${placeName}`,
        visualSpec: {
          type: 'number_line',
          caption: `Midpoint between ${lower} and ${upper} is ${midpoint}`,
          data: {
            min: lower,
            max: upper,
            step: place / 2,
            highlight: [num],
          },
        },
        hints: [
          `${num} lies between ${lower} and ${upper}, with midpoint ${midpoint}.`,
          '5 or more rounds UP; 4 or less rounds DOWN.',
        ],
        workedSteps: [
          { title: 'Find benchmarks', text: `${num} is between ${lower} and ${upper} (midpoint ${midpoint}).` },
          {
            title: 'Compare to midpoint',
            text: num >= midpoint ? `${num} ≥ ${midpoint}, so round up to ${upper}.` : `${num} < ${midpoint}, so round down to ${lower}.`,
          },
          { title: 'Rounded value', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [
          {
            code: 'ROUND_WRONG_DIR',
            label: 'Rounded in opposite direction',
            triggerValue: `${ans === upper ? lower : upper}`,
            feedback: `Compare ${num} to the midpoint ${midpoint}: ${num >= midpoint ? 'it is at or past the halfway mark, so round up' : 'it is below the halfway mark, so round down'}.`,
          },
        ],
      };
    }

    case 'MATH.FRAC.EQUIV_COMPARE': {
      const modeKind = difficulty <= 2 ? 'equiv' : pick(rng, ['compare', 'equiv'] as const);
      if (modeKind === 'equiv') {
        const baseDen = pick(rng, [2, 3, 4, 5, 6] as const);
        const baseNum = randInt(rng, 1, baseDen - 1);
        const r = makeRational(baseNum, baseDen);
        const mult = randInt(rng, 2, difficulty === 1 ? 3 : 5);
        const target = `${r.n * mult}/${r.d * mult}`;
        const d1 = `${r.n * mult}/${r.d * (mult + 1)}`;
        const d2 = `${r.n + mult}/${r.d + mult}`;
        const d3 = `${r.n * (mult + 1)}/${r.d * mult}`;
        const { choices, expectedId, expectedLatex } = buildShuffledChoices(
          rng,
          target,
          [d1, d2, d3],
          `\\frac{${r.n * mult}}{${r.d * mult}}`
        );
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Which fraction is equivalent to ${formatRational(r)}?`,
          promptLatex: formatRationalLatex(r),
          answerContract: 'MULTIPLE_CHOICE_V1',
          expectedAnswer: expectedId,
          expectedLatex,
          inputPlaceholder: 'Select A, B, C, or D',
          visualSpec: {
            type: 'fraction_bars',
            caption: 'Equivalent fractions cover the exact same length of the whole',
            data: {
              bars: [
                { label: formatRational(r), numerator: r.n, denominator: r.d, color: '#087ea4' },
                { label: 'Equivalent?', numerator: r.n * mult, denominator: r.d * mult, color: '#059669' },
              ],
            },
          },
          choices,
          hints: [
            'Multiply both the numerator AND denominator by the same nonzero whole number.',
            `Try multiplying both top and bottom of ${formatRational(r)} by ${mult}.`,
          ],
          workedSteps: [
            { title: 'Check scale factor', text: `Multiply numerator and denominator by ${mult}.` },
            { title: 'Compute', text: `(${r.n} × ${mult}) / (${r.d} × ${mult}) = ${target}.` },
            { title: 'Equivalent fraction', text: target, latex: expectedLatex },
          ],
          misconceptions: [],
        };
      }
      // Compare two fractions with unlike denominators
      const denA = pick(rng, [3, 4, 5, 6] as const);
      let denB: number = pick(rng, [4, 5, 6, 8] as const);
      if (denB === denA) denB = 8;
      const numA = randInt(rng, 1, denA - 1);
      const numB = randInt(rng, 1, denB - 1);
      const leftVal = numA * denB;
      const rightVal = numB * denA;
      const sym = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
      const correctStr = `${numA}/${denA} ${sym} ${numB}/${denB}`;
      const distractors = [
        `${numA}/${denA} ${sym === '>' ? '<' : '>'} ${numB}/${denB}`,
        `${numA}/${denA} ${sym === '=' ? '>' : '='} ${numB}/${denB}`,
        `Cannot compare unlike denominators`,
      ];
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, correctStr, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Compare the two fractions ${numA}/${denA} and ${numB}/${denB}. Which comparison is true?`,
        promptLatex: `\\frac{${numA}}{${denA}} \\;\\square\\; \\frac{${numB}}{${denB}}`,
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'fraction_bars',
          caption: 'Compare the shaded lengths of both fraction bars',
          data: {
            bars: [
              { label: `${numA}/${denA}`, numerator: numA, denominator: denA, color: '#087ea4' },
              { label: `${numB}/${denB}`, numerator: numB, denominator: denB, color: '#059669' },
            ],
          },
        },
        choices,
        hints: [
          `Find a common denominator (${denA * denB}) or cross-multiply: ${numA} × ${denB} vs. ${numB} × ${denA}.`,
          'You can also compare the shaded lengths on the two bars.',
        ],
        workedSteps: [
          { title: 'Common denominator', text: `${numA}/${denA} = ${leftVal}/${denA * denB} and ${numB}/${denB} = ${rightVal}/${denA * denB}.` },
          { title: 'Compare numerators', text: `${leftVal} ${sym} ${rightVal}.` },
          { title: 'Conclusion', text: correctStr },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.FRAC.UNIT_MULT_WHOLE': {
      const denom = pick(rng, difficulty <= 2 ? ([3, 4, 5, 6] as const) : ([4, 5, 6, 8, 9, 10] as const));
      const num = difficulty <= 2 ? 1 : randInt(rng, 1, Math.min(3, denom - 1));
      const whole = randInt(rng, 2, difficulty === 1 ? 5 : 8);
      const ansRat = makeRational(num * whole, denom);
      const ansStr = formatRational(ansRat);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'Multiply the fraction by the whole number. Write your answer in simplest form (fraction or whole number).',
        promptLatex: `${whole} \\times \\frac{${num}}{${denom}}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: ansStr,
        expectedLatex: formatRationalLatex(ansRat),
        inputPlaceholder: 'e.g. 5/4 or 2',
        visualSpec: {
          type: 'fraction_bars',
          caption: `${whole} copies of ${num}/${denom}`,
          data: {
            bars: Array.from({ length: Math.min(4, whole) }, (_, i) => ({
              label: `Copy ${i + 1}`,
              numerator: num,
              denominator: denom,
              color: '#087ea4',
            })),
          },
        },
        hints: [
          'Multiply the whole number by the numerator; keep the denominator the same.',
          'Simplify your resulting fraction if numerator and denominator share a common factor.',
        ],
        workedSteps: [
          { title: 'Multiply numerator', text: `${whole} × ${num}/${denom} = (${whole} × ${num})/${denom} = ${whole * num}/${denom}.` },
          { title: 'Simplify', text: `Divide top and bottom by gcd(${whole * num}, ${denom}) = ${gcd(whole * num, denom)}.` },
          { title: 'Exact answer', text: ansStr, latex: formatRationalLatex(ansRat) },
        ],
        misconceptions: [
          {
            code: 'FRAC_MULT_BOTH',
            label: 'Multiplied both numerator and denominator',
            triggerValue: formatRational(makeRational(num, denom)),
            feedback: `Only multiply the numerator by ${whole}—multiplying both top and bottom gives an equivalent fraction!`,
          },
        ],
      };
    }

    case 'MATH.DEC.PLACE_ADD_SUB': {
      const isHundredths = difficulty >= 3;
      const scale = isHundredths ? 100 : 10;
      const isAdd = rng() < 0.55;
      let aInt = randInt(rng, isHundredths ? 115 : 14, isHundredths ? 685 : 89);
      let bInt = randInt(rng, isHundredths ? 45 : 7, isHundredths ? 375 : 58);
      if (!isAdd && bInt >= aInt) [aInt, bInt] = [bInt + (isHundredths ? 65 : 12), aInt];
      const ansInt = isAdd ? aInt + bInt : aInt - bInt;
      const aStr = (aInt / scale).toFixed(isHundredths ? 2 : 1);
      const bStr = (bInt / scale).toFixed(isHundredths ? 2 : 1);
      const ansStr = Number((ansInt / scale).toFixed(2)).toString();
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: isAdd ? 'Add the decimals by aligning the decimal points.' : 'Subtract the decimals by aligning the decimal points.',
        promptLatex: isAdd ? `${aStr} + ${bStr}` : `${aStr} - ${bStr}`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: ansStr,
        expectedLatex: ansStr,
        inputPlaceholder: 'Enter decimal (e.g. 4.35)',
        visualSpec: {
          type: 'base_ten_blocks',
          caption: isHundredths
            ? 'Decimal model: 1 flat = 1 whole · 1 rod = 0.1 · 1 cube = 0.01'
            : 'Decimal model: 1 flat = 1 whole · 1 rod = 0.1 (tenth)',
          data: {
            hundreds: Math.min(4, Math.floor(aInt / scale)),
            tens: Math.floor((aInt % scale) / (isHundredths ? 10 : 1)),
            ones: isHundredths ? aInt % 10 : 0,
            unitLabel: `First number: ${aStr}`,
          },
        },
        hints: [
          'Line up the decimal points vertically before adding or subtracting.',
          'Add trailing zeros if needed so both decimals have the same number of decimal places.',
        ],
        workedSteps: [
          { title: 'Align decimal points', text: `Write ${aStr} and ${bStr} with decimal points lined up.` },
          { title: 'Compute place by place', text: `${aStr} ${isAdd ? '+' : '−'} ${bStr} = ${ansStr}.` },
          { title: 'Check reasonableness', text: `Exact answer: ${ansStr}`, latex: ansStr },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.QUADRILATERALS': {
      const quads = [
        { shape: 'square', name: 'Square', prop: '4 equal sides AND 4 right angles', showTicks: true, showRight: true },
        { shape: 'rectangle', name: 'Rectangle', prop: 'opposite sides equal and 4 right angles (sides not all equal)', showTicks: false, showRight: true },
        { shape: 'rhombus', name: 'Rhombus', prop: '4 equal sides with opposite angles equal (no right angles)', showTicks: true, showRight: false },
        { shape: 'parallelogram', name: 'Parallelogram', prop: '2 pairs of parallel opposite sides without right angles', showTicks: false, showRight: false },
        { shape: 'trapezoid', name: 'Trapezoid', prop: 'exactly 1 pair of parallel sides', showTicks: false, showRight: false },
      ];
      const target = pick(rng, quads);
      const distractors = quads
        .filter((q) => q.shape !== target.shape)
        .map((q) => q.name)
        .slice(0, 3);
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, target.name, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: 'What is the MOST SPECIFIC name for the quadrilateral shown?',
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'shape_set',
          caption: 'Tick marks show equal sides; square corners show 90° right angles',
          data: {
            shape: target.shape,
            color: '#087ea4',
            showTicks: target.showTicks,
            showRightAngles: target.showRight,
          },
        },
        choices,
        hints: [
          'Check how many pairs of parallel sides the quadrilateral has.',
          'Check whether all 4 sides are equal (tick marks) and whether corners are 90° right angles.',
        ],
        workedSteps: [
          { title: 'Inspect markings', text: `This quadrilateral has ${target.prop}.` },
          { title: 'Classify', text: `The most specific classification is a ${target.name}.` },
          { title: 'Answer', text: target.name },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.GEO.ANGLE_TYPES': {
      const types = [
        { name: 'Acute angle', degrees: pick(rng, [25, 35, 45, 55, 68, 78] as const), rule: 'measures less than 90°' },
        { name: 'Right angle', degrees: 90, rule: 'measures exactly 90°' },
        { name: 'Obtuse angle', degrees: pick(rng, [105, 118, 130, 145, 160] as const), rule: 'measures greater than 90° and less than 180°' },
        { name: 'Straight angle', degrees: 180, rule: 'measures exactly 180° (forms a straight line)' },
      ];
      const target = pick(rng, types);
      const distractors = types.filter((t) => t.name !== target.name).map((t) => t.name);
      const showLabel = difficulty <= 2 || rng() < 0.5;
      const { choices, expectedId, expectedLatex } = buildShuffledChoices(rng, target.name, distractors);
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: showLabel
          ? `Classify the ${target.degrees}° angle shown in the figure.`
          : 'Look at how wide the angle opens compared to a 90° square corner. Classify this angle.',
        answerContract: 'MULTIPLE_CHOICE_V1',
        expectedAnswer: expectedId,
        expectedLatex,
        inputPlaceholder: 'Select A, B, C, or D',
        visualSpec: {
          type: 'angle_single',
          caption: 'Compare the angle opening against a 90° right-angle corner',
          data: { degrees: target.degrees, showLabel },
        },
        choices,
        hints: [
          'Acute < 90°, Right = 90°, Obtuse is between 90° and 180°, Straight = 180°.',
          'Imagine placing the corner of a sheet of paper at the vertex.',
        ],
        workedSteps: [
          { title: 'Compare to 90°', text: `The angle is ${target.degrees}°, which ${target.rule}.` },
          { title: 'Classify', text: `Therefore it is a ${target.name}.` },
          { title: 'Answer', text: target.name },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.RP.MULTISTEP_WORD': {
      const scenario = pick(rng, ['packs_left', 'earn_spend', 'split_groups', 'buy_change'] as const);
      if (scenario === 'packs_left') {
        const packs = randInt(rng, 3, difficulty === 1 ? 5 : 8);
        const each = randInt(rng, 4, difficulty <= 2 ? 8 : 12);
        const given = randInt(rng, 3, packs * each - 5);
        const ans = packs * each - given;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `Maya buys ${packs} packs of stickers with ${each} stickers in each pack. She gives ${given} stickers to her friends. How many stickers does she have left?`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${ans}`,
          expectedLatex: `${ans}`,
          inputPlaceholder: 'Enter remaining stickers',
          visualSpec: {
            type: 'bar_model',
            caption: `Total stickers (${packs} × ${each}) split into given (${given}) and left (?)`,
            data: {
              total: `${packs} × ${each}`,
              parts: [
                { label: `Given: ${given}`, value: given },
                { label: 'Left: ?', value: ans, unknown: true },
              ],
            },
          },
          hints: [
            `Step 1: Multiply ${packs} × ${each} to find the total stickers bought.`,
            `Step 2: Subtract ${given} from that total.`,
          ],
          workedSteps: [
            { title: 'Find total bought', text: `${packs} × ${each} = ${packs * each} stickers.` },
            { title: 'Subtract stickers given', text: `${packs * each} − ${given} = ${ans}.` },
            { title: 'Answer', text: `${ans} stickers left.`, latex: `${ans}` },
          ],
          misconceptions: [
            {
              code: 'WORD_ADD_INSTEAD_SUB',
              label: 'Added instead of subtracting',
              triggerValue: `${packs * each + given}`,
              feedback: 'Maya gave stickers away, so subtract them from the total.',
            },
          ],
        };
      }
      if (scenario === 'split_groups') {
        const groups = randInt(rng, 3, 7);
        const perGroup = randInt(rng, 4, 11);
        const total = groups * perGroup;
        const extra = randInt(rng, 5, 18);
        const startTotal = total + extra;
        return {
          id,
          skillCode: skill.code,
          familyCode: skill.familyCode,
          seed,
          difficulty,
          mode,
          prompt: `A library has ${startTotal} books. After setting aside ${extra} damaged books, the librarian places the remaining books equally onto ${groups} shelves. How many books are on each shelf?`,
          answerContract: 'NUMERIC_EXACT_V1',
          expectedAnswer: `${perGroup}`,
          expectedLatex: `${perGroup}`,
          inputPlaceholder: 'Books per shelf',
          visualSpec: {
            type: 'bar_model',
            caption: `Remove ${extra} from ${startTotal}, then divide equally into ${groups} shelves`,
            data: {
              total: startTotal,
              parts: [
                { label: `Damaged: ${extra}`, value: extra },
                { label: `${groups} shelves × ?`, value: total, unknown: true },
              ],
            },
          },
          hints: [
            `First subtract the ${extra} damaged books from ${startTotal}.`,
            `Then divide the remaining books by ${groups}.`,
          ],
          workedSteps: [
            { title: 'Remaining books', text: `${startTotal} − ${extra} = ${total}.` },
            { title: 'Divide equally', text: `${total} ÷ ${groups} = ${perGroup}.` },
            { title: 'Answer', text: `${perGroup} books per shelf.`, latex: `${perGroup}` },
          ],
          misconceptions: [],
        };
      }
      const price = randInt(rng, 4, 12);
      const qty = randInt(rng, 3, 7);
      const bonus = randInt(rng, 6, 20);
      const paid = price * qty + bonus;
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Noah buys ${qty} notebooks at $${price} each and a backpack for $${bonus}. What is the total cost in dollars?`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${paid}`,
        expectedLatex: `${paid}`,
        inputPlaceholder: 'Total dollars',
        visualSpec: {
          type: 'bar_model',
          caption: `${qty} notebooks at $${price} each plus $${bonus} backpack`,
          data: {
            total: '?',
            parts: [
              { label: `${qty} × $${price}`, value: price * qty },
              { label: `$${bonus}`, value: bonus },
            ],
          },
        },
        hints: [
          `Step 1: Multiply ${qty} × ${price} for the notebooks.`,
          `Step 2: Add $${bonus} for the backpack.`,
        ],
        workedSteps: [
          { title: 'Cost of notebooks', text: `${qty} × $${price} = $${price * qty}.` },
          { title: 'Add backpack', text: `$${price * qty} + $${bonus} = $${paid}.` },
          { title: 'Total cost', text: `$${paid}`, latex: `${paid}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.ALG.NUMBER_PATTERNS': {
      const ruleKind =
        difficulty === 1 ? 'add' : difficulty === 2 ? 'sub' : difficulty === 3 ? 'mult' : 'two_step';
      let terms: number[];
      let ruleDesc: string;
      let ans: number;
      if (ruleKind === 'add') {
        const start = randInt(rng, 2, 15);
        const step = randInt(rng, 3, 9);
        terms = [0, 1, 2, 3].map((i) => start + i * step);
        ans = start + 4 * step;
        ruleDesc = `Add ${step} each time`;
      } else if (ruleKind === 'sub') {
        const step = randInt(rng, 3, 8);
        const end = randInt(rng, 5, 18);
        terms = [4, 3, 2, 1].map((i) => end + i * step);
        ans = end;
        ruleDesc = `Subtract ${step} each time`;
      } else if (ruleKind === 'mult') {
        const start = randInt(rng, 1, 3);
        const mult = pick(rng, [2, 3] as const);
        terms = [0, 1, 2, 3].map((i) => start * mult ** i);
        ans = start * mult ** 4;
        ruleDesc = `Multiply by ${mult} each time`;
      } else {
        // Increasing differences: +2, +4, +6, +8...
        const start = randInt(rng, 2, 10);
        const baseStep = randInt(rng, 2, 4);
        terms = [start];
        for (let i = 1; i <= 3; i++) terms.push(terms[i - 1] + baseStep * i);
        ans = terms[3] + baseStep * 4;
        ruleDesc = `Add +${baseStep}, +${baseStep * 2}, +${baseStep * 3}, then +${baseStep * 4}`;
      }
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt: `Study the number pattern and find the next term: ${terms.join(', ')}, ___`,
        promptLatex: `${terms.join(',\\; ')},\\; \\square`,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: `${ans}`,
        expectedLatex: `${ans}`,
        inputPlaceholder: 'Enter next term',
        visualSpec: {
          type: 'ratio_table',
          caption: 'Term position vs. pattern value',
          data: {
            headers: ['Position', 'Value'],
            rows: [
              [1, terms[0]],
              [2, terms[1]],
              [3, terms[2]],
              [4, terms[3]],
              [5, '?'],
            ],
          },
        },
        hints: [
          'Check the difference (or ratio) between consecutive terms.',
          `Rule hint: ${ruleDesc}.`,
        ],
        workedSteps: [
          { title: 'Find pattern rule', text: `Between consecutive terms, the rule is: ${ruleDesc}.` },
          { title: 'Apply to 4th term', text: `Starting from ${terms[3]}, the 5th term is ${ans}.` },
          { title: 'Next term', text: `${ans}`, latex: `${ans}` },
        ],
        misconceptions: [],
      };
    }

    case 'MATH.DATA.LINE_PLOT_FRAC': {
      const denom = difficulty <= 2 ? 4 : 8;
      const tickNums = denom === 4 ? [1, 2, 3, 4] : [2, 3, 4, 5, 6];
      const ticks = tickNums.map((n) => ({
        num: n,
        label: n === denom ? '1' : `${n}/${denom}`,
        count: randInt(rng, 1, 4),
      }));
      const qKind = difficulty === 1 ? 'total_count' : difficulty === 2 ? 'specific_count' : 'total_length';
      let prompt: string;
      let ansStr: string;
      let ansLatex: string;
      let step2: string;
      if (qKind === 'total_count') {
        const totalX = ticks.reduce((s, t) => s + t.count, 0);
        prompt = 'How many total measurements (× marks) are recorded on the line plot?';
        ansStr = `${totalX}`;
        ansLatex = `${totalX}`;
        step2 = `Add the × marks above each tick: ${ticks.map((t) => t.count).join(' + ')} = ${totalX}.`;
      } else if (qKind === 'specific_count') {
        const chosen = pick(rng, ticks);
        prompt = `How many ribbons measure ${chosen.label} inch(es) long?`;
        ansStr = `${chosen.count}`;
        ansLatex = `${chosen.count}`;
        step2 = `Count the × marks directly above ${chosen.label}: there are ${chosen.count}.`;
      } else {
        const chosen = pick(rng, ticks);
        const totalRat = makeRational(chosen.num * chosen.count, denom);
        prompt = `What is the combined length of all ribbons that measure ${chosen.label} inch? Write your answer in simplest form.`;
        ansStr = formatRational(totalRat);
        ansLatex = formatRationalLatex(totalRat);
        step2 = `${chosen.count} ribbons × ${chosen.label} = ${chosen.count * chosen.num}/${denom} = ${ansStr}.`;
      }
      return {
        id,
        skillCode: skill.code,
        familyCode: skill.familyCode,
        seed,
        difficulty,
        mode,
        prompt,
        answerContract: 'NUMERIC_EXACT_V1',
        expectedAnswer: ansStr,
        expectedLatex: ansLatex,
        inputPlaceholder: 'Enter exact number or fraction',
        visualSpec: {
          type: 'line_plot',
          caption: 'Each × represents 1 ribbon measurement',
          data: {
            title: 'Ribbon Lengths',
            unit: 'inches',
            ticks: ticks.map((t) => ({ label: t.label, count: t.count })),
          },
        },
        hints: [
          'Each × above a fraction represents one object with that measurement.',
          'Read the fraction tick label carefully before counting or multiplying.',
        ],
        workedSteps: [
          { title: 'Read line plot', text: ticks.map((t) => `${t.label}: ${t.count}`).join(' · ') },
          { title: 'Compute', text: step2 },
          { title: 'Answer', text: ansStr, latex: ansLatex },
        ],
        misconceptions: [],
      };
    }

    default:
      return null;
  }
}
