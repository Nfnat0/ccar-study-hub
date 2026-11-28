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

export interface Flashcard {
  id: string;
  exam: ExamId;
  domain: string;
  taskStatement: string;
  front: string;
  back: string;
  keyPoint: string;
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

export interface FlashcardProgress {
  cardId: string;
  reviews: number;
  known: boolean;
  lastReviewedAt: number;
}

export type ActivityType = 'question' | 'flashcard' | 'mock' | 'lecture';

export interface ActivityLogEntry {
  id: string;
  type: ActivityType;
  exam: ExamId;
  timestamp: number;
  domain?: string;
  taskStatement?: string;
  itemId?: string;
  title: string;
  result?: 'correct' | 'wrong' | 'known' | 'again' | 'passed' | 'failed' | 'read';
  detail?: string;
}

export interface StudyStoreData {
  version: 1;
  progress: Record<string, QuestionProgress>;
  readLectureIds: Record<string, boolean>;
  flashcardProgress: Record<string, FlashcardProgress>;
  activityLog: ActivityLogEntry[];
  dailyGoal?: number;
}

export type JumpTarget =
  | { type: 'question'; questionId: string; nonce: number }
  | { type: 'task'; domain: string; taskStatement: string; nonce: number }
  | { type: 'flashcard'; cardId: string; nonce: number };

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
