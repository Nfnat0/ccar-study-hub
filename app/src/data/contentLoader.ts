import type { ExamId, Flashcard, Lecture, Question } from '../types';

const questionModules = import.meta.glob<Question[]>(
  '../../../content/*/questions/*.json',
  { eager: true, import: 'default' }
);

const flashcardModules = import.meta.glob<Flashcard[]>(
  '../../../content/*/flashcards/*.json',
  { eager: true, import: 'default' }
);

const lectureModules = import.meta.glob<string>(
  '../../../content/*/lectures/*.md',
  { eager: true, query: '?raw', import: 'default' }
);

function parseLectureMeta(filePath: string, raw: string): Lecture {
  const match = filePath.match(/content\/(ccaf|ccap)\/lectures\/([^/]+)\.md$/);
  const exam: ExamId = match?.[1] === 'ccap' ? 'CCAR-P' : 'CCAR-F';
  const id = match?.[2] ?? filePath;

  const lines = raw.split(/\r?\n/);
  const headingLine = lines.find((line) => line.startsWith('# '));
  const title = headingLine ? headingLine.replace(/^#\s+/, '').trim() : id;

  const quoteLine = lines.find((line) => line.startsWith('> '));
  const summary = quoteLine ? quoteLine.replace(/^>\s+/, '').trim() : '';

  const domainMatch = title.match(/^(D[1-5]|P[1-7])/);
  const domainCode = domainMatch?.[1];

  return {
    id,
    exam,
    title,
    summary,
    domainCode,
    content: raw,
  };
}

export const ALL_QUESTIONS: Question[] = Object.entries(questionModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([, list]) => (Array.isArray(list) ? list : []));

export const ALL_FLASHCARDS: Flashcard[] = Object.entries(flashcardModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([, list]) => (Array.isArray(list) ? list : []));

export const ALL_LECTURES: Lecture[] = Object.entries(lectureModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([filePath, raw]) => parseLectureMeta(filePath, raw));

export function getQuestionsByExam(exam: ExamId): Question[] {
  return ALL_QUESTIONS.filter((q) => q.exam === exam);
}

export function getFlashcardsByExam(exam: ExamId): Flashcard[] {
  return ALL_FLASHCARDS.filter((c) => c.exam === exam);
}

export function getLecturesByExam(exam: ExamId): Lecture[] {
  return ALL_LECTURES.filter((l) => l.exam === exam);
}

export function getLectureById(id: string): Lecture | undefined {
  return ALL_LECTURES.find((l) => l.id === id);
}
