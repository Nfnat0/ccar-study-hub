import { useCallback, useEffect, useState } from 'react';
import type { ExamId, Question, QuestionProgress, StudyStoreData } from '../types';

const STORAGE_KEY = 'ccar-study-hub-v1';
const DAY_MS = 24 * 60 * 60 * 1000;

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
};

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

  const recordAnswer = useCallback(
    (questionId: string, selectedIds: string[], isCorrect: boolean) => {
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

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [questionId]: nextEntry,
          },
        };
      });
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

  const toggleLectureRead = useCallback((lectureId: string) => {
    setStore((prev) => ({
      ...prev,
      readLectureIds: {
        ...prev.readLectureIds,
        [lectureId]: !prev.readLectureIds[lectureId],
      },
    }));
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
      if (!parsed || typeof parsed !== 'object' || !parsed.progress || typeof parsed.progress !== 'object') {
        return { ok: false, error: '有効な学習ログ JSON ではありません（progress が見つかりません）。' };
      }
      setStore({
        version: 1,
        progress: parsed.progress,
        readLectureIds:
          parsed.readLectureIds && typeof parsed.readLectureIds === 'object'
            ? parsed.readLectureIds
            : {},
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: `JSON の解析に失敗しました: ${(err as Error).message}` };
    }
  }, []);

  const resetAll = useCallback(() => {
    setStore(EMPTY_STORE);
  }, []);

  return {
    progress: store.progress,
    readLectureIds: store.readLectureIds,
    recordAnswer,
    toggleFlag,
    toggleLectureRead,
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
