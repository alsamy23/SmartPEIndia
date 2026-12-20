export type RecordFileSectionId =
  | 'practical-1'
  | 'practical-2'
  | 'practical-3'
  | 'theory-extra';

export type YogaDiseaseId =
  | 'obesity'
  | 'diabetes'
  | 'asthma'
  | 'hypertension'
  | 'back-pain'
  | 'arthritis';

export interface SpreadTable {
  title?: string;
  headers: string[];
  rows: string[][];
  footnote?: string;
}

export interface ObservationColumn {
  key: string;
  label: string;
  unit?: string;
  numeric?: boolean;
  validationKind?:
    | 'pushups'
    | 'curlups'
    | 'sprint_50m'
    | 'run_600m'
    | 'sit_reach'
    | 'height'
    | 'weight'
    | 'bmi'
    | 'flamingo'
    | 'plate_tapping'
    | 'age'
    | 'pulse'
    | 'reps_30s'
    | 'seconds'
    | 'distance_m'
    | 'reach_cm'
    | 'marks_10'
    | 'marks_40'
    | 'calories'
    | 'vo2max';
  placeholder?: string;
  readOnlyLabel?: string;
}

export interface ObservationTableConfig {
  title?: string;
  columns: ObservationColumn[];
  /** Number of blank rows (or pre-labeled blank rows like "Trial 1", "Trial 2") */
  rowLabels: string[];
  note?: string;
}

export interface VivaPoint {
  q: string;
  a: string;
}

export interface SpreadDiagramSpec {
  diagramKey: string;
  figNumber: string;
  caption: string;
  alt: string;
  drawInstructions: string[];
  /** Key callout labels included directly on the SVG diagram */
  labels: string[];
}

export interface RecordFileSpread {
  id: string;
  sectionId: RecordFileSectionId;
  shortTitle: string;
  title: string;
  subtitle: string;
  /** True only for Yoga spreads and Practical 3 fundamental skill spreads */
  showBenefits?: boolean;
  /** Optional metadata for Practical 1 age grouping or Practical 2 disease grouping */
  groupTag?: string;
  /** Optional source asana ID for deduplicating shared asanas during print */
  asanaId?: string;
  diseaseId?: YogaDiseaseId;
  diseaseName?: string;
  /** When merged across multiple diseases during print, lists each disease's benefits */
  mergedDiseaseBenefits?: { diseaseName: string; benefits: string[] }[];
  /** Cross-reference note shown on screen when the same asana is selected under another disease */
  sharedWithDiseases?: string[];
  aim: string;
  equipment: string[];
  procedure: string[];
  scoringHeading?: string;
  scoringNotes?: string[];
  formulas?: { label: string; expression: string; note?: string }[];
  normsTables?: SpreadTable[];
  observationTable?: ObservationTableConfig;
  resultLines: string[];
  benefits?: string[];
  safetyAndContraindications?: string[];
  vivaPoints: VivaPoint[];
  diagram: SpreadDiagramSpec;
}

export interface YogaAsanaDefinition {
  id: string;
  name: string;
  englishName: string;
  diagramKey: string;
  aimBase: string;
  equipment: string[];
  procedure: string[];
  safetyAndContraindications: string[];
  drawInstructions: string[];
  diagramLabels: string[];
  vivaPoints: VivaPoint[];
  /** Disease-specific benefits keyed by YogaDiseaseId */
  benefitsByDisease: Partial<Record<YogaDiseaseId, string[]>>;
}

export interface YogaDiseaseDefinition {
  id: YogaDiseaseId;
  name: string;
  shortSummary: string;
  /** Full prescribed asana list from SmartPE India syllabus data; first 2 are selected by default */
  asanaIds: string[];
}

export interface RecordFileSelectionDraft {
  selectedGame: string;
  selectedAsanasByDisease: Record<YogaDiseaseId, string[]>;
  completedIds: string[];
  showExtraPracticals: boolean;
}

export interface StudentCoverDetails {
  studentName: string;
  className: string;
  rollNo: string;
  schoolName: string;
}
