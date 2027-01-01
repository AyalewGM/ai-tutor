import type { JurisdictionId, JurisdictionSource, MappingVerification } from '../types/bank';

/**
 * Authoritative source registry grounded in AyalewGM/ai-tutor and official
 * state/provincial department of education documentation.
 * Note: Registering an official source does NOT claim full K-12 completion;
 * individual skill mappings carry their own verification status below.
 */
export const JURISDICTION_SOURCES: Record<Exclude<JurisdictionId, 'ALL'>, JurisdictionSource> = {
  ONTARIO: {
    id: 'ONTARIO',
    label: 'Ontario',
    short: 'ON',
    authority: 'Ontario Ministry of Education',
    framework: 'Ontario Math (2020) & MTH1W (2021)',
    version: 'ON-G1-8-2020 / MTH1W-2021',
    sourceUrl: 'https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics/courses/mth1w',
    grade9Note: 'De-streamed Grade 9 course (MTH1W); Grades 10–12 split by pathway (MPM2D / MCR3U / MHF4U / MCV4U).',
    description: 'KG–Grade 8, Grade 9 De-streamed (MTH1W), and Grades 10–12 pathways.',
  },
  MARYLAND: {
    id: 'MARYLAND',
    label: 'Maryland',
    short: 'MD',
    authority: 'Maryland State Department of Education',
    framework: 'MD College & Career Ready Standards',
    version: 'MD-CCRS-2025',
    sourceUrl: 'https://marylandpublicschools.org/about/Pages/DCAA/Math/index.aspx',
    grade9Note: 'Grade-specific through Grade 8; high school uses course-organized Algebra I, Geometry, and Algebra II.',
    description: 'Maryland College & Career Ready Standards (KG–12).',
  },
  VIRGINIA: {
    id: 'VIRGINIA',
    label: 'Virginia',
    short: 'VA',
    authority: 'Virginia Department of Education',
    framework: 'VA Mathematics SOL (2023)',
    version: 'VA-SOL-2023',
    sourceUrl: 'https://www.doe.virginia.gov/teaching-learning-assessment/instruction/mathematics/standards-of-learning-for-mathematics',
    grade9Note: '2023 SOL uses NS, CE, MG, PS, PFA strands in K–8; high school uses A.EI, G.RLT, G.TR, and A2 courses.',
    description: 'Virginia 2023 Standards of Learning (KG–12).',
  },
  DC: {
    id: 'DC',
    label: 'Washington, D.C.',
    short: 'DC',
    authority: 'DC Office of the State Superintendent of Education',
    framework: 'DC CCSS-Mathematics',
    version: 'DC-CCSSM',
    sourceUrl: 'https://osse.dc.gov/publication/common-core-state-standards-mathematics',
    grade9Note: 'Follows Common Core K–8 grade domains and conceptual high school categories.',
    description: 'District of Columbia Common Core State Standards (KG–12).',
  },
  TEXAS: {
    id: 'TEXAS',
    label: 'Texas',
    short: 'TX',
    authority: 'Texas Education Agency (TEA)',
    framework: 'TX TEKS (19 TAC Ch. 111)',
    version: 'TEKS-MATH-2012',
    sourceUrl: 'https://tea.texas.gov/laws-and-rules/texas-administrative-code/19-tac-chapter-111',
    grade9Note: 'Regular K–8 TEKS sequence; high school uses course-specific Algebra I, Geometry, and Algebra II TEKS.',
    description: 'Texas Essential Knowledge and Skills (KG–12).',
  },
  CALIFORNIA: {
    id: 'CALIFORNIA',
    label: 'California',
    short: 'CA',
    authority: 'California Department of Education (CDE)',
    framework: 'CA CCSS-M (2013)',
    version: 'CA-CCSSM-2013',
    sourceUrl: 'https://www.cde.ca.gov/be/st/ss/documents/ccssmathstandardaug2013.pdf',
    grade9Note: 'Grade-specific through Grade 8; Grade 9 selects Algebra I or Integrated Mathematics I pathway.',
    description: 'California Common Core State Standards (KG–12).',
  },
  WASHINGTON: {
    id: 'WASHINGTON',
    label: 'Washington',
    short: 'WA',
    authority: 'WA Office of Superintendent of Public Instruction',
    framework: 'WA Math Learning Standards',
    version: 'WA-CCSSM-2026',
    sourceUrl: 'https://ospi.k12.wa.us/student-success/resources-subject-area/mathematics',
    grade9Note: 'Aligned with Common Core K–8 and conceptual high school courses; 2026 transition crosswalk tracked.',
    description: 'Washington State Mathematics Learning Standards (KG–12).',
  },
  NEW_YORK: {
    id: 'NEW_YORK',
    label: 'New York',
    short: 'NY',
    authority: 'New York State Education Department (NYSED)',
    framework: 'NY Next Generation Math Standards',
    version: 'NGMLS-2017',
    sourceUrl: 'https://www.nysed.gov/standards-instruction/mathematics',
    grade9Note: 'Uses NY-prefix in K–8 and course prefixes AI-, GEO-, AII- for high school Regents courses.',
    description: 'NY Next Generation Mathematics Learning Standards (KG–12).',
  },
};

/**
 * Per-skill, per-region verification level for standards mapping.
 * VERIFIED: Confirmed directly against official source docs or AyalewGM/ai-tutor verified files.
 * PARTIAL: Core strand/code verified, covers a subset of the official expectation.
 * DRAFT: Crosswalk proposal awaiting line-by-line official PDF citation review.
 */
export const SKILL_MAPPING_STATUS: Record<
  string,
  Partial<Record<Exclude<JurisdictionId, 'ALL'>, MappingVerification>>
> = {
  'K.1': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'K.2': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'K.3': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'K.4': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'K.5': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'A.1': { ONTARIO: 'PARTIAL', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'A.2': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'N.1': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'N.2': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'N.3': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'N.4': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'F.1': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'F.2': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'F.3': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'VERIFIED' },
  'B.1': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'B.2': { ONTARIO: 'PARTIAL', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'B.3': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.4': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.5': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.6': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.7': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.8': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.9': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.10': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.11': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.12': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.13': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.14': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'B.15': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'B.16': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'C.1': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'C.2': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'PARTIAL' },
  'C.3': { ONTARIO: 'PARTIAL', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'C.4': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'C.5': { ONTARIO: 'PARTIAL', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'D.1': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'PARTIAL', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'D.2': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'D.3': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'D.4': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.1': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.2': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.3': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.4': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.5': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.6': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.7': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.8': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.9': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.10': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.11': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.12': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.13': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'G.14': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'G.15': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.16': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.17': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'G.18': { ONTARIO: 'PARTIAL', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'G.19': { ONTARIO: 'PARTIAL', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'VERIFIED' },
  'G.20': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'VERIFIED' },
  'G.21': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'G.22': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'E.1': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'PARTIAL', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
  'E.2': { ONTARIO: 'PARTIAL', MARYLAND: 'PARTIAL', VIRGINIA: 'PARTIAL', DC: 'PARTIAL', TEXAS: 'VERIFIED', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'PARTIAL' },
  'E.3': { ONTARIO: 'VERIFIED', MARYLAND: 'PARTIAL', VIRGINIA: 'VERIFIED', DC: 'PARTIAL', TEXAS: 'PARTIAL', CALIFORNIA: 'PARTIAL', WASHINGTON: 'PARTIAL', NEW_YORK: 'VERIFIED' },
  'E.4': { ONTARIO: 'VERIFIED', MARYLAND: 'VERIFIED', VIRGINIA: 'VERIFIED', DC: 'VERIFIED', TEXAS: 'VERIFIED', CALIFORNIA: 'VERIFIED', WASHINGTON: 'VERIFIED', NEW_YORK: 'VERIFIED' },
};

export function getMappingVerification(
  skillCode: string,
  region: Exclude<JurisdictionId, 'ALL'>
): MappingVerification {
  return SKILL_MAPPING_STATUS[skillCode]?.[region] ?? 'DRAFT';
}

export interface CoursePathway {
  id: string;
  region: Exclude<JurisdictionId, 'ALL'>;
  title: string;
  code: string;
  gradeBand: string;
  description: string;
  skills: string[];
}

export const COURSE_PATHWAYS: CoursePathway[] = [
  {
    id: 'on-mth1w-notes',
    region: 'ONTARIO',
    title: 'Ontario MTH1W Teacher Pack',
    code: 'MTH1W HW',
    gradeBand: 'G9',
    description: 'Direct match to your uploaded teacher notes, Smart Notebook lessons, Nelson 2.3, and EQAO pseudocode.',
    skills: ['N.3', 'N.4', 'B.6', 'B.7', 'B.8', 'B.14', 'B.15', 'B.16', 'D.4', 'G.20', 'G.21', 'G.22', 'E.2', 'E.4'],
  },
  {
    id: 'on-mth1w',
    region: 'ONTARIO',
    title: 'Ontario Grade 9 De-streamed',
    code: 'MTH1W',
    gradeBand: 'G9',
    description: 'Core algebra, coding, linear relations, proportionality, measurement, geometry, and single-variable data.',
    skills: ['A.1', 'A.2', 'N.3', 'N.4', 'B.1', 'B.2', 'B.3', 'B.6', 'B.7', 'B.8', 'B.11', 'B.13', 'B.14', 'B.15', 'B.16', 'C.1', 'C.2', 'D.1', 'D.2', 'D.4', 'G.5', 'G.6', 'G.7', 'G.12', 'G.20', 'G.21', 'G.22', 'E.1', 'E.2', 'E.4'],
  },
  {
    id: 'on-mpm2d',
    region: 'ONTARIO',
    title: 'Ontario Grade 10 Academic',
    code: 'MPM2D',
    gradeBand: 'G10',
    description: 'Linear systems, analytic geometry, quadratic relations, and right-triangle trigonometry.',
    skills: ['B.10', 'B.12', 'C.3', 'C.5', 'G.9', 'G.10', 'G.11', 'G.14', 'G.17', 'G.18'],
  },
  {
    id: 'on-mcr3u',
    region: 'ONTARIO',
    title: 'Ontario Grade 11 Functions',
    code: 'MCR3U',
    gradeBand: 'G11',
    description: 'Quadratic function properties, vertex form, special triangles, and trigonometric ratios.',
    skills: ['B.10', 'B.12', 'C.1', 'C.3', 'C.5', 'G.11', 'G.18', 'G.19'],
  },
  {
    id: 'on-mcv4u',
    region: 'ONTARIO',
    title: 'Ontario Grade 12 Calculus',
    code: 'MHF4U / MCV4U',
    gradeBand: 'G12',
    description: 'Rate of change, polynomial differentiation, and analytic function modeling.',
    skills: ['C.2', 'C.3', 'C.4', 'C.5', 'G.19'],
  },
  {
    id: 'ca-im1',
    region: 'CALIFORNIA',
    title: 'CA Integrated Math I',
    code: 'IM1',
    gradeBand: 'G9',
    description: 'Linear equations, inequalities, systems (HSA-REI.6), functions, and rigid transformations.',
    skills: ['B.6', 'B.7', 'B.8', 'B.11', 'B.12', 'B.13', 'C.1', 'C.2', 'G.15', 'E.2'],
  },
  {
    id: 'ca-im2',
    region: 'CALIFORNIA',
    title: 'CA Integrated Math II',
    code: 'IM2',
    gradeBand: 'G10',
    description: 'Quadratics (HSF-IF.8a, HSA-REI.4b), similarity, coordinate geometry, and right-triangle trig (HSG-SRT.6).',
    skills: ['B.10', 'C.3', 'C.5', 'G.6', 'G.9', 'G.10', 'G.11', 'G.14', 'G.17', 'G.18', 'G.19'],
  },
  {
    id: 'ca-im3',
    region: 'CALIFORNIA',
    title: 'CA Integrated Math III',
    code: 'IM3',
    gradeBand: 'G11–12',
    description: 'Advanced function structure, probability modeling, and calculus readiness.',
    skills: ['B.10', 'C.3', 'C.4', 'C.5', 'G.19', 'E.2', 'E.3'],
  },
  {
    id: 'tx-alg1',
    region: 'TEXAS',
    title: 'TX Algebra I',
    code: 'A1 TEKS',
    gradeBand: 'G9',
    description: 'Multi-step equations, inequalities, systems (A.5C), linear functions, and quadratics.',
    skills: ['B.1', 'B.6', 'B.7', 'B.8', 'B.10', 'B.11', 'B.12', 'B.13', 'C.1', 'C.2', 'C.3', 'C.5'],
  },
  {
    id: 'tx-geo',
    region: 'TEXAS',
    title: 'TX Geometry',
    code: 'G TEKS',
    gradeBand: 'G10',
    description: 'Coordinate distance/midpoint (G.2B), polygons, similarity, special right triangles (G.9B), and trig.',
    skills: ['G.6', 'G.7', 'G.9', 'G.10', 'G.11', 'G.12', 'G.13', 'G.14', 'G.15', 'G.17', 'G.18', 'G.19'],
  },
  {
    id: 'ny-regents',
    region: 'NEW_YORK',
    title: 'NY Regents HS Track',
    code: 'AI / GEO / AII',
    gradeBand: 'G9–12',
    description: 'Next Gen sequence aligned to Algebra I, Geometry, and Algebra II Regents exams.',
    skills: ['B.1', 'B.7', 'B.10', 'B.11', 'B.12', 'C.1', 'C.2', 'C.3', 'C.4', 'C.5', 'G.6', 'G.9', 'G.10', 'G.11', 'G.14', 'G.17', 'G.18', 'G.19', 'E.2'],
  },
];
