import { useCallback, useEffect, useState } from 'react';
import type {
  ActivityLogEntry,
  ExamId,
  Flashcard,
  FlashcardProgress,
  Lecture,
  Question,
  QuestionProgress,
  StudyStoreData,
} from '../types';

const STORAGE_KEY = 'ccar-study-hub-v1';
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ACTIVITY_LOG = 500;

const REVIEW_INTERVAL_DAYS: Record<number, number> = {
  0: 0,
  1: 1,
  2: 3,
  3: 7,
  4: 14,
};

const EMPTY_STORE: StudyStoreData = {
  version: 1,
  progress: {},
  readLectureIds: {},
  flashcardProgress: {},
  activityLog: [],
  dailyGoal: 10,
};

function makeLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadStore(): StudyStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<StudyStoreData>;
    return {
      version: 1,
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      readLectureIds:
        parsed.readLectureIds && typeof parsed.readLectureIds === 'object'
          ? parsed.readLectureIds
          : {},
      flashcardProgress:
        parsed.flashcardProgress && typeof parsed.flashcardProgress === 'object'
          ? parsed.flashcardProgress
          : {},
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      dailyGoal:
        typeof parsed.dailyGoal === 'number' && parsed.dailyGoal >= 1 ? parsed.dailyGoal : 10,
    };
  } catch {
    return EMPTY_STORE;
  }
}

export function useStudyStore() {
  const [store, setStore] = useState<StudyStoreData>(() => loadStore());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [store]);

  const appendLog = (prev: StudyStoreData, entry: Omit<ActivityLogEntry, 'id'>): ActivityLogEntry[] => {
    const nextEntry: ActivityLogEntry = { id: makeLogId(), ...entry };
    return [nextEntry, ...prev.activityLog].slice(0, MAX_ACTIVITY_LOG);
  };

  const recordAnswer = useCallback(
    (
      questionId: string,
      selectedIds: string[],
      isCorrect: boolean,
      meta?: { exam: ExamId; domain: string; taskStatement: string; title: string; skipLog?: boolean }
    ) => {
      const now = Date.now();
      setStore((prev) => {
        const existing = prev.progress[questionId];
        let nextStage: number;
        if (!isCorrect) {
          nextStage = 0;
        } else if (!existing) {
          nextStage = 4;
        } else {
          nextStage = Math.min(4, existing.reviewStage + 1);
        }

        const intervalDays = REVIEW_INTERVAL_DAYS[nextStage] ?? 14;
        const nextEntry: QuestionProgress = {
          questionId,
          attempts: (existing?.attempts ?? 0) + 1,
          correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
          lastCorrect: isCorrect,
          lastSelectedIds: selectedIds,
          lastAnsweredAt: now,
          flagged: existing?.flagged ?? false,
          reviewStage: nextStage,
          nextReviewAt: now + intervalDays * DAY_MS,
        };

        const activityLog =
          meta && !meta.skipLog
            ? appendLog(prev, {
                type: 'question',
                exam: meta.exam,
                timestamp: now,
                domain: meta.domain,
                taskStatement: meta.taskStatement,
                itemId: questionId,
                title: meta.title,
                result: isCorrect ? 'correct' : 'wrong',
              })
            : prev.activityLog;

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [questionId]: nextEntry,
          },
          activityLog,
        };
      });
    },
    []
  );

  const recordFlashcardReview = useCallback((card: Flashcard, known: boolean) => {
    const now = Date.now();
    setStore((prev) => {
      const existing = prev.flashcardProgress[card.id];
      const nextCard: FlashcardProgress = {
        cardId: card.id,
        reviews: (existing?.reviews ?? 0) + 1,
        known,
        lastReviewedAt: now,
      };
      return {
        ...prev,
        flashcardProgress: {
          ...prev.flashcardProgress,
          [card.id]: nextCard,
        },
        activityLog: appendLog(prev, {
          type: 'flashcard',
          exam: card.exam,
          timestamp: now,
          domain: card.domain,
          taskStatement: card.taskStatement,
          itemId: card.id,
          title: card.front,
          result: known ? 'known' : 'again',
        }),
      };
    });
  }, []);

  const recordMockResult = useCallback(
    (exam: ExamId, scaledScore: number, correctCount: number, totalCount: number, passed: boolean) => {
      const now = Date.now();
      setStore((prev) => ({
        ...prev,
        activityLog: appendLog(prev, {
          type: 'mock',
          exam,
          timestamp: now,
          title: `${exam} タイムアタック模試（${totalCount}問）`,
          result: passed ? 'passed' : 'failed',
          detail: `換算 ${scaledScore} / 1000（正答 ${correctCount}/${totalCount}問）`,
        }),
      }));
    },
    []
  );

  const toggleFlag = useCallback((questionId: string) => {
    const now = Date.now();
    setStore((prev) => {
      const existing = prev.progress[questionId];
      const nextFlagged = !(existing?.flagged ?? false);
      const nextEntry: QuestionProgress = existing
        ? { ...existing, flagged: nextFlagged }
        : {
            questionId,
            attempts: 0,
            correctCount: 0,
            lastCorrect: false,
            lastSelectedIds: [],
            lastAnsweredAt: 0,
            flagged: nextFlagged,
            reviewStage: 0,
            nextReviewAt: now,
          };

      return {
        ...prev,
        progress: {
          ...prev.progress,
          [questionId]: nextEntry,
        },
      };
    });
  }, []);

  const toggleLectureRead = useCallback((lectureId: string, lecture?: Lecture) => {
    const now = Date.now();
    setStore((prev) => {
      const nextRead = !prev.readLectureIds[lectureId];
      const activityLog =
        nextRead && lecture
          ? appendLog(prev, {
              type: 'lecture',
              exam: lecture.exam,
              timestamp: now,
              domain: lecture.domainCode,
              itemId: lectureId,
              title: lecture.title,
              result: 'read',
            })
          : prev.activityLog;

      return {
        ...prev,
        readLectureIds: {
          ...prev.readLectureIds,
          [lectureId]: nextRead,
        },
        activityLog,
      };
    });
  }, []);

  const exportStudyLog = useCallback(
    (exam: ExamId, questions: Question[]) => {
      const domainStats: Record<string, { answered: number; correct: number; total: number }> = {};
      const taskStats: Record<string, { answered: number; correct: number }> = {};
      const tagMisses: Record<string, number> = {};

      for (const q of questions) {
        if (!domainStats[q.domain]) {
          domainStats[q.domain] = { answered: 0, correct: 0, total: 0 };
        }
        domainStats[q.domain].total += 1;

        const p = store.progress[q.id];
        if (p && p.attempts > 0) {
          domainStats[q.domain].answered += 1;
          if (p.lastCorrect) domainStats[q.domain].correct += 1;

          if (!taskStats[q.taskStatement]) {
            taskStats[q.taskStatement] = { answered: 0, correct: 0 };
          }
          taskStats[q.taskStatement].answered += 1;
          if (p.lastCorrect) taskStats[q.taskStatement].correct += 1;

          if (!p.lastCorrect || p.flagged) {
            for (const tag of q.tags) {
              tagMisses[tag] = (tagMisses[tag] ?? 0) + 1;
            }
          }
        }
      }

      const topWeakTags = Object.entries(tagMisses)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([tag, count]) => ({ tag, count }));

      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          exam,
          version: store.version,
          weaknessSummary: {
            domainStats,
            taskStats,
            topWeakTags,
          },
          progress: store.progress,
          readLectureIds: store.readLectureIds,
          flashcardProgress: store.flashcardProgress,
          activityLog: store.activityLog,
        },
        null,
        2
      );
    },
    [store]
  );

  const importStudyLog = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<StudyStoreData>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.progress ||
        typeof parsed.progress !== 'object'
      ) {
        return { ok: false, error: '有効な学習ログ JSON ではありません（progress が見つかりません）。' };
      }
      setStore({
        version: 1,
        progress: parsed.progress,
        readLectureIds:
          parsed.readLectureIds && typeof parsed.readLectureIds === 'object'
            ? parsed.readLectureIds
            : {},
        flashcardProgress:
          parsed.flashcardProgress && typeof parsed.flashcardProgress === 'object'
            ? parsed.flashcardProgress
            : {},
        activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: `JSON の解析に失敗しました: ${(err as Error).message}` };
    }
  }, []);

  const setDailyGoal = useCallback((goal: number) => {
    setStore((prev) => ({
      ...prev,
      dailyGoal: Math.max(1, Math.min(100, Math.round(goal))),
    }));
  }, []);

  const resetAll = useCallback(() => {
    setStore(EMPTY_STORE);
  }, []);

  return {
    progress: store.progress,
    readLectureIds: store.readLectureIds,
    flashcardProgress: store.flashcardProgress,
    activityLog: store.activityLog,
    dailyGoal: store.dailyGoal ?? 10,
    recordAnswer,
    recordFlashcardReview,
    recordMockResult,
    toggleFlag,
    toggleLectureRead,
    setDailyGoal,
    exportStudyLog,
    importStudyLog,
    resetAll,
  };
}

export function getReviewIntervalLabel(stage: number): string {
  switch (stage) {
    case 0:
      return '今すぐ復習';
    case 1:
      return '1日後復習';
    case 2:
      return '3日後復習';
    case 3:
      return '7日後復習';
    default:
      return '定着済み';
  }
}
