export type ExamId = 'CCAR-F' | 'CCAR-P';

export type TabId = 'practice' | 'review' | 'lectures' | 'stats';

export interface Choice {
  id: string;
  text: string;
  isCorrect: boolean;
  failureMechanism: string;
}

export interface Question {
  id: string;
  exam: ExamId;
  domain: string;
  taskStatement: string;
  scenario: string;
  source: 'official-sample' | 'generated';
  multiSelect: boolean;
  difficulty: 'foundation' | 'standard' | 'advanced';
  question: string;
  choices: Choice[];
  explanation: string;
  relatedLectureId: string;
  tags: string[];
}

export interface Lecture {
  id: string;
  exam: ExamId;
  title: string;
  summary: string;
  domainCode?: string;
  content: string;
}

export interface QuestionProgress {
  questionId: string;
  attempts: number;
  correctCount: number;
  lastCorrect: boolean;
  lastSelectedIds: string[];
  lastAnsweredAt: number;
  flagged: boolean;
  reviewStage: number; // 0: immediate, 1: +1d, 2: +3d, 3: +7d, 4: mastered
  nextReviewAt: number;
}

export interface StudyStoreData {
  version: 1;
  progress: Record<string, QuestionProgress>;
  readLectureIds: Record<string, boolean>;
}

export interface DomainMeta {
  code: string;
  name: string;
  weight: number;
  tasksRange?: string;
}

export interface ExamMeta {
  id: ExamId;
  title: string;
  subtitle: string;
  officialQuestionCount: number;
  officialDurationMinutes: number;
  passingScore: number;
  domains: DomainMeta[];
  scenarios: string[];
}
