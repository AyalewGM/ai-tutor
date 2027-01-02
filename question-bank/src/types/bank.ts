export type JurisdictionId =
  | 'ALL'
  | 'ONTARIO'
  | 'MARYLAND'
  | 'VIRGINIA'
  | 'DC'
  | 'TEXAS'
  | 'CALIFORNIA'
  | 'WASHINGTON'
  | 'NEW_YORK';

export type CurriculumId = JurisdictionId;

export type GradeLevel =
  | 'K'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | '11'
  | '12';

export type StrandId =
  | 'Early Number & Shapes'
  | 'Number & Operations'
  | 'Expressions & Equations'
  | 'Linear & Quadratic Functions'
  | 'Ratios & Percent'
  | 'Geometry & Measurement'
  | 'Data & Probability';

export type LearningMode =
  | 'DIAGNOSTIC'
  | 'GUIDED'
  | 'INDEPENDENT'
  | 'MASTERY'
  | 'REVIEW'
  | 'EXTENSION';

export type AnswerContract =
  | 'EXACT_VARIABLE_RATIONAL_V1'
  | 'LINEAR_EXPRESSION_V1'
  | 'NUMERIC_EXACT_V1'
  | 'ORDERED_PAIR_V1'
  | 'INEQUALITY_V1'
  | 'EXACT_RADICAL_V1'
  | 'MULTIPLE_CHOICE_V1';

export type CoverageStatus = 'Accepted' | 'Partial' | 'Staging';

export interface MisconceptionRule {
  code: string;
  label: string;
  triggerValue: string;
  feedback: string;
}

export interface WorkedStep {
  title: string;
  text: string;
  latex?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  latex?: string;
}

export interface TableData {
  headers: string[];
  rows: (string | number)[][];
}

export type VisualSpecType =
  | 'area_model'
  | 'triangle'
  | 'bar_model'
  | 'ten_frame'
  | 'polygon_id'
  | 'rect_grid'
  | 'triangle_area'
  | 'circle_diagram'
  | 'angle_pair'
  | 'transversal'
  | 'right_triangle'
  | 'prism_3d'
  | 'coordinate_grid'
  | 'similar_triangles'
  | 'exterior_angle'
  | 'fraction_bars'
  | 'number_line'
  | 'analog_clock'
  | 'bar_chart'
  | 'balance_scale'
  | 'composite_2d'
  | 'cylinder_cone_3d'
  | 'box_plot'
  | 'pseudocode'
  | 'object_array'
  | 'compare_groups'
  | 'part_whole_bonds'
  | 'shape_set'
  | 'base_ten_blocks'
  | 'pictograph'
  | 'coin_set'
  | 'angle_single'
  | 'line_plot'
  | 'ratio_table'
  | 'prob_tree'
  | 'scatter_plot'
  | 'function_graph'
  | 'unit_circle'
  | 'normal_curve'
  | 'vector_grid';

export interface VisualSpec {
  type: VisualSpecType;
  caption?: string;
  data: Record<string, unknown>;
}

export interface GeneratedProblem {
  id: string;
  skillCode: string;
  familyCode: string;
  seed: number;
  difficulty: 1 | 2 | 3 | 4;
  mode: LearningMode;
  prompt: string;
  promptLatex?: string;
  contextNote?: string;
  answerContract: AnswerContract;
  variable?: string;
  expectedAnswer: string;
  expectedLatex: string;
  inputPlaceholder: string;
  choices?: ChoiceOption[];
  table?: TableData;
  visualSpec?: VisualSpec;
  hints: string[];
  workedSteps: WorkedStep[];
  misconceptions: MisconceptionRule[];
  isCustom?: boolean;
  stepCheck?: {
    label: string;
    prompt: string;
    expectedAnswer: string;
    answerContract: AnswerContract;
    placeholder?: string;
    hint?: string;
  };
  example?: {
    promptLatex?: string;
    prompt: string;
    steps: WorkedStep[];
    answerLatex: string;
  };
}

export interface SkillDefinition {
  code: string;
  familyCode: string;
  canonicalSkillCode: string;
  localSkillCode: string;
  name: string;
  shortDescription: string;
  strand: StrandId;
  grades: GradeLevel[];
  curricula: Exclude<JurisdictionId, 'ALL'>[];
  jurisdictionStandards: Record<Exclude<JurisdictionId, 'ALL'>, string>;
  standardRefs: string[];
  coverageStatus: CoverageStatus;
  answerContract: AnswerContract;
  minDifficulty: 1 | 2 | 3 | 4;
  maxDifficulty: 1 | 2 | 3 | 4;
  modes: LearningMode[];
  evidenceDimensions: string[];
  variable?: string;
  usesVariablesOnKeypad: boolean;
  isParametrizedGeometry?: boolean;
}

export interface CustomQuestion {
  id: string;
  skillCode: string;
  difficulty: 1 | 2 | 3 | 4;
  prompt: string;
  promptLatex?: string;
  answerContract: AnswerContract;
  expectedAnswer: string;
  variable?: string;
  misconceptionCode?: string;
  misconceptionTrigger?: string;
  misconceptionFeedback?: string;
  hint: string;
  step1: string;
  step2: string;
  step3: string;
  createdAt: string;
}

export interface AttemptRecord {
  id: string;
  skillCode: string;
  problemId: string;
  prompt: string;
  submitted: string;
  expected: string;
  correct: boolean;
  assisted: boolean;
  difficulty: 1 | 2 | 3 | 4;
  misconceptionCode?: string;
  scoreBefore: number;
  scoreAfter: number;
  timestamp: string;
}

export interface SkillProgress {
  skillCode: string;
  smartScore: number;
  attempts: number;
  correct: number;
  streak: number;
  bestStreak: number;
  currentDifficulty: 1 | 2 | 3 | 4;
  status: 'NOT_STARTED' | 'PRACTICING' | 'PROFICIENT' | 'MASTERED';
  lastPracticed?: string;
  recentProblemIds: string[];
}

export interface PracticeMeta {
  daysStreak: number;
  lastPracticeDate?: string;
  totalTimeSeconds: number;
}

export interface GradeResult {
  valid: boolean;
  correct: boolean;
  normalizedSubmitted: string;
  message: string;
  misconception?: {
    code: string;
    label: string;
    feedback: string;
  };
}

export type MappingVerification = 'VERIFIED' | 'PARTIAL' | 'DRAFT';

export interface JurisdictionSource {
  id: Exclude<JurisdictionId, 'ALL'>;
  label: string;
  short: string;
  authority: string;
  framework: string;
  version: string;
  sourceUrl: string;
  grade9Note: string;
  description: string;
}

export interface MihurContentPackage {
  schema: 'MIHUR_CONTENT_PACKAGE_V1';
  package_id: string;
  family_id: string;
  canonical_skill: string;
  curricula: string[];
  local_skill: string;
  grades: GradeLevel[];
  jurisdiction_standards: Record<string, string>;
  modes: string[];
  scorer: string;
  activation: 'staging' | 'active';
  seed_count: number;
  evidence_dimensions: string[];
  standards_refs: string[];
  sample_items: {
    id: string;
    seed: number;
    difficulty: number;
    prompt: string;
    prompt_latex?: string;
    expected_answer: string;
    hints: string[];
    misconception_codes: string[];
    visual_type?: VisualSpecType;
  }[];
  custom_items?: CustomQuestion[];
}
