import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

interface Choice {
  id: string;
  text: string;
  isCorrect: boolean;
  failureMechanism: string;
}

interface Question {
  id: string;
  exam: 'CCAR-F' | 'CCAR-P';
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

interface Flashcard {
  id: string;
  exam: 'CCAR-F' | 'CCAR-P';
  domain: string;
  taskStatement: string;
  front: string;
  back: string;
  keyPoint: string;
  relatedLectureId: string;
  tags: string[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const QUESTION_SCHEMA_PATH = path.join(ROOT_DIR, 'schemas', 'question.schema.json');
const FLASHCARD_SCHEMA_PATH = path.join(ROOT_DIR, 'schemas', 'flashcard.schema.json');
const CONTENT_DIR = path.join(ROOT_DIR, 'content');

const EXAM_CONFIG: Record<string, { exam: 'CCAR-F' | 'CCAR-P'; domains: Set<string> }> = {
  ccaf: { exam: 'CCAR-F', domains: new Set(['D1', 'D2', 'D3', 'D4', 'D5']) },
  ccap: { exam: 'CCAR-P', domains: new Set(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']) },
};

function main(): void {
  const questionSchema = JSON.parse(fs.readFileSync(QUESTION_SCHEMA_PATH, 'utf-8'));
  const flashcardSchema = JSON.parse(fs.readFileSync(FLASHCARD_SCHEMA_PATH, 'utf-8'));

  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validateQuestions = ajv.compile<Question[]>(questionSchema);
  const validateFlashcards = ajv.compile<Flashcard[]>(flashcardSchema);

  const errors: string[] = [];
  const seenQuestionIds = new Map<string, string>();
  const seenFlashcardIds = new Map<string, string>();
  const stats = {
    filesChecked: 0,
    questionsByExam: { 'CCAR-F': 0, 'CCAR-P': 0 } as Record<string, number>,
    flashcardsByExam: { 'CCAR-F': 0, 'CCAR-P': 0 } as Record<string, number>,
    lecturesByExam: { 'CCAR-F': 0, 'CCAR-P': 0 } as Record<string, number>,
  };

  for (const [examDirName, cfg] of Object.entries(EXAM_CONFIG)) {
    const questionsDir = path.join(CONTENT_DIR, examDirName, 'questions');
    const flashcardsDir = path.join(CONTENT_DIR, examDirName, 'flashcards');
    const lecturesDir = path.join(CONTENT_DIR, examDirName, 'lectures');

    const availableLectures = new Set<string>();
    if (fs.existsSync(lecturesDir)) {
      for (const file of fs.readdirSync(lecturesDir)) {
        if (file.endsWith('.md')) {
          availableLectures.add(file.replace(/\.md$/, ''));
        }
      }
    }
    stats.lecturesByExam[cfg.exam] = availableLectures.size;

    // Validate Questions
    if (!fs.existsSync(questionsDir)) {
      errors.push(`Missing questions directory: ${path.relative(ROOT_DIR, questionsDir)}`);
    } else {
      const files = fs
        .readdirSync(questionsDir)
        .filter((f) => f.endsWith('.json'))
        .sort();

      for (const file of files) {
        const fullPath = path.join(questionsDir, file);
        const relPath = path.relative(ROOT_DIR, fullPath);
        stats.filesChecked += 1;

        let parsed: unknown;
        try {
          parsed = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
        } catch (err) {
          errors.push(`[${relPath}] Invalid JSON: ${(err as Error).message}`);
          continue;
        }

        const valid = validateQuestions(parsed);
        if (!valid) {
          for (const err of validateQuestions.errors ?? []) {
            errors.push(`[${relPath}] Schema error at ${err.instancePath || '/'}: ${err.message}`);
          }
          continue;
        }

        const questions = parsed as Question[];
        for (const q of questions) {
          stats.questionsByExam[cfg.exam] += 1;

          if (seenQuestionIds.has(q.id)) {
            errors.push(
              `[${relPath}] Duplicate question ID "${q.id}" (already defined in ${seenQuestionIds.get(q.id)})`
            );
          } else {
            seenQuestionIds.set(q.id, relPath);
          }

          if (q.exam !== cfg.exam) {
            errors.push(
              `[${relPath}] Question "${q.id}" has exam="${q.exam}" inside "${examDirName}/" (expected "${cfg.exam}")`
            );
          }
          if (!cfg.domains.has(q.domain)) {
            errors.push(
              `[${relPath}] Question "${q.id}" has invalid domain "${q.domain}" for ${cfg.exam}`
            );
          }

          const correctCount = q.choices.filter((c) => c.isCorrect).length;
          if (!q.multiSelect && correctCount !== 1) {
            errors.push(
              `[${relPath}] Question "${q.id}" has multiSelect=false but ${correctCount} correct choices (expected exactly 1)`
            );
          }
          if (q.multiSelect && correctCount < 2) {
            errors.push(
              `[${relPath}] Question "${q.id}" has multiSelect=true but only ${correctCount} correct choice(s) (expected >= 2)`
            );
          }

          const choiceIds = new Set<string>();
          for (const choice of q.choices) {
            if (choiceIds.has(choice.id)) {
              errors.push(`[${relPath}] Question "${q.id}" has duplicate choice ID "${choice.id}"`);
            }
            choiceIds.add(choice.id);
            if (!choice.failureMechanism.trim()) {
              errors.push(
                `[${relPath}] Question "${q.id}" choice "${choice.id}" has empty failureMechanism`
              );
            }
          }

          if (!availableLectures.has(q.relatedLectureId)) {
            errors.push(
              `[${relPath}] Question "${q.id}" references missing lecture "${q.relatedLectureId}" (expected ${path.relative(
                ROOT_DIR,
                path.join(lecturesDir, `${q.relatedLectureId}.md`)
              )})`
            );
          }
        }
      }
    }

    // Validate Flashcards (optional dir, validated strictly when present)
    if (fs.existsSync(flashcardsDir)) {
      const fcFiles = fs
        .readdirSync(flashcardsDir)
        .filter((f) => f.endsWith('.json'))
        .sort();

      for (const file of fcFiles) {
        const fullPath = path.join(flashcardsDir, file);
        const relPath = path.relative(ROOT_DIR, fullPath);
        stats.filesChecked += 1;

        let parsed: unknown;
        try {
          parsed = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
        } catch (err) {
          errors.push(`[${relPath}] Invalid JSON: ${(err as Error).message}`);
          continue;
        }

        const valid = validateFlashcards(parsed);
        if (!valid) {
          for (const err of validateFlashcards.errors ?? []) {
            errors.push(`[${relPath}] Schema error at ${err.instancePath || '/'}: ${err.message}`);
          }
          continue;
        }

        const cards = parsed as Flashcard[];
        for (const card of cards) {
          stats.flashcardsByExam[cfg.exam] += 1;

          if (seenFlashcardIds.has(card.id)) {
            errors.push(
              `[${relPath}] Duplicate flashcard ID "${card.id}" (already defined in ${seenFlashcardIds.get(card.id)})`
            );
          } else {
            seenFlashcardIds.set(card.id, relPath);
          }

          if (card.exam !== cfg.exam) {
            errors.push(
              `[${relPath}] Flashcard "${card.id}" has exam="${card.exam}" inside "${examDirName}/" (expected "${cfg.exam}")`
            );
          }
          if (!cfg.domains.has(card.domain)) {
            errors.push(
              `[${relPath}] Flashcard "${card.id}" has invalid domain "${card.domain}" for ${cfg.exam}`
            );
          }
          if (!availableLectures.has(card.relatedLectureId)) {
            errors.push(
              `[${relPath}] Flashcard "${card.id}" references missing lecture "${card.relatedLectureId}"`
            );
          }
        }
      }
    }
  }

  console.log('=== ccar-study-hub Content Validation ===');
  console.log(`Files checked: ${stats.filesChecked}`);
  console.log(
    `CCAR-F: ${stats.questionsByExam['CCAR-F']} questions, ${stats.flashcardsByExam['CCAR-F']} flashcards, ${stats.lecturesByExam['CCAR-F']} lectures`
  );
  console.log(
    `CCAR-P: ${stats.questionsByExam['CCAR-P']} questions, ${stats.flashcardsByExam['CCAR-P']} flashcards, ${stats.lecturesByExam['CCAR-P']} lectures`
  );

  if (errors.length > 0) {
    console.error(`\nValidation FAILED with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('\nValidation PASSED (0 errors).');
}

main();
