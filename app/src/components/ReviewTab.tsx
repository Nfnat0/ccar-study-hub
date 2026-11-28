import { useMemo, useState } from 'react';
import { Bookmark, CalendarClock, CheckCircle2, Play, RotateCcw } from 'lucide-react';
import type { ExamId, Question, QuestionProgress } from '../types';
import { EXAM_META } from '../data/examMeta';
import { getReviewIntervalLabel } from '../hooks/useStudyStore';
import { QuestionCard } from './QuestionCard';

interface ReviewTabProps {
  isActive?: boolean;
  exam: ExamId;
  questions: Question[];
  progress: Record<string, QuestionProgress>;
  onRecordAnswer: (
    questionId: string,
    selectedIds: string[],
    isCorrect: boolean,
    meta?: { exam: ExamId; domain: string; taskStatement: string; title: string; skipLog?: boolean }
  ) => void;
  onToggleFlag: (questionId: string) => void;
  onOpenLecture: (lectureId: string) => void;
}

export function ReviewTab({
  isActive = true,
  exam,
  questions,
  progress,
  onRecordAnswer,
  onToggleFlag,
  onOpenLecture,
}: ReviewTabProps) {
  const [activeQueue, setActiveQueue] = useState<Question[] | null>(null);
  const [queueIndex, setQueueIndex] = useState(0);

  const now = Date.now();
  const domainMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of EXAM_META[exam].domains) {
      map[d.code] = d.name;
    }
    return map;
  }, [exam]);

  const { dueToday, scheduledLater, flaggedCount } = useMemo(() => {
    const due: Array<{ question: Question; p: QuestionProgress }> = [];
    const later: Array<{ question: Question; p: QuestionProgress }> = [];
    let flags = 0;

    for (const q of questions) {
      const p = progress[q.id];
      if (!p) continue;
      if (p.flagged) flags += 1;

      const needsReview = p.flagged || !p.lastCorrect || (p.attempts > 0 && p.reviewStage < 4);
      if (!needsReview) continue;

      if (!p.lastCorrect || p.flagged || p.nextReviewAt <= now) {
        due.push({ question: q, p });
      } else {
        later.push({ question: q, p });
      }
    }

    due.sort((a, b) => {
      if (a.p.lastCorrect !== b.p.lastCorrect) return a.p.lastCorrect ? 1 : -1;
      if (a.p.flagged !== b.p.flagged) return a.p.flagged ? -1 : 1;
      return a.p.nextReviewAt - b.p.nextReviewAt;
    });

    later.sort((a, b) => a.p.nextReviewAt - b.p.nextReviewAt);

    return { dueToday: due, scheduledLater: later, flaggedCount: flags };
  }, [questions, progress, now]);

  if (activeQueue && activeQueue[queueIndex]) {
    const current = activeQueue[queueIndex];
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveQueue(null)}
            className="pressable text-xs font-bold text-[var(--accent-ink)] flex items-center gap-1.5 min-h-[38px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>復習リストに戻る</span>
          </button>
          <span className="font-num text-xs font-semibold text-[var(--ink-secondary)]">
            復習 {queueIndex + 1} / {activeQueue.length}
          </span>
        </div>

        <QuestionCard
          isActive={isActive}
          question={current}
          domainName={domainMap[current.domain]}
          progress={progress[current.id]}
          indexLabel={`復習 ${queueIndex + 1} / ${activeQueue.length}`}
          progressRatio={(queueIndex + 1) / activeQueue.length}
          onAnswer={(selectedIds, isCorrect) =>
            onRecordAnswer(current.id, selectedIds, isCorrect, {
              exam: current.exam,
              domain: current.domain,
              taskStatement: current.taskStatement,
              title: current.question,
            })
          }
          onToggleFlag={() => onToggleFlag(current.id)}
          onOpenLecture={onOpenLecture}
          onNext={() => {
            if (queueIndex < activeQueue.length - 1) {
              setQueueIndex(queueIndex + 1);
            } else {
              setActiveQueue(null);
            }
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
          }}
          nextLabel={queueIndex < activeQueue.length - 1 ? '次の復習問題へ' : '復習を完了する'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Editorial Review Summary Card */}
      <div className="studio-card rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-[var(--wrong-bg)] border border-[var(--wrong-border)]">
            <p className="text-[11px] font-semibold text-[var(--wrong-ink)]">今日復習すべき問題</p>
            <p className="font-editorial font-num text-3xl font-bold text-[var(--wrong)] mt-1">
              {dueToday.length}
              <span className="font-sans text-xs font-semibold ml-1 text-[var(--wrong-ink)]">問</span>
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--flag-bg)] border border-[var(--flag-border)]">
            <p className="text-[11px] font-semibold text-[var(--flag-ink)]">要復習フラグ</p>
            <p className="font-editorial font-num text-3xl font-bold text-[var(--flag)] mt-1">
              {flaggedCount}
              <span className="font-sans text-xs font-semibold ml-1 text-[var(--flag-ink)]">問</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          間隔反復スケジュール（誤答直後 → 1日後 → 3日後 → 7日後）に基づき、記憶が薄れる前に自動抽出します。
        </p>

        {dueToday.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setActiveQueue(dueToday.map((item) => item.question));
              setQueueIndex(0);
            }}
            className="pressable w-full min-h-[50px] rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] cursor-pointer"
          >
            <Play className="w-4 h-4" fill="currentColor" />
            <span>今日の復習をまとめて解く（{dueToday.length}問）</span>
          </button>
        )}
      </div>

      {/* Due Today List */}
      {dueToday.length === 0 && scheduledLater.length === 0 ? (
        <div className="studio-card rounded-2xl p-7 text-center space-y-2.5">
          <CheckCircle2 className="w-9 h-9 text-[var(--correct)] mx-auto" />
          <p className="text-sm font-bold text-[var(--ink-primary)]">
            現在、復習対象の問題はありません
          </p>
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
            「演習」タブで間違えた問題や「要復習」フラグを立てた問題がここに自動で集まります。
          </p>
        </div>
      ) : (
        <>
          {dueToday.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--ink-secondary)] px-1">
                今日復習すべき問題
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dueToday.map(({ question, p }) => (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => {
                    setActiveQueue([question]);
                    setQueueIndex(0);
                  }}
                  className="pressable studio-card w-full text-left rounded-2xl p-4 hover:border-[var(--border-strong)] cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-num font-bold text-[var(--accent-ink)]">
                      {question.domain} · Task {question.taskStatement}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {!p.lastCorrect && p.attempts > 0 && (
                        <span className="text-[11px] font-semibold text-[var(--wrong-ink)] bg-[var(--wrong-bg)] border border-[var(--wrong-border)] px-2 py-0.5 rounded-full">
                          前回誤答
                        </span>
                      )}
                      {p.flagged && (
                        <span className="text-[11px] font-semibold text-[var(--flag-ink)] bg-[var(--flag-bg)] border border-[var(--flag-border)] px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                          <Bookmark className="w-3 h-3" fill="currentColor" />
                          要復習
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[13px] font-medium text-[var(--ink-primary)] line-clamp-2 leading-relaxed">
                    {question.question}
                  </p>
                </button>
              ))}
              </div>
            </section>
          )}

          {scheduledLater.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--ink-secondary)] px-1">今後の復習予定</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scheduledLater.map(({ question, p }) => {
                const daysLeft = Math.max(
                  1,
                  Math.ceil((p.nextReviewAt - now) / (24 * 60 * 60 * 1000))
                );
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => {
                      setActiveQueue([question]);
                      setQueueIndex(0);
                    }}
                    className="pressable studio-card w-full text-left rounded-2xl p-4 hover:border-[var(--border-strong)] cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-num font-semibold text-[var(--ink-secondary)]">
                        {question.domain} · Task {question.taskStatement}
                      </span>
                      <span className="font-num text-[11px] font-semibold text-[var(--accent-ink)] inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5" />
                        あと{daysLeft}日（{getReviewIntervalLabel(p.reviewStage)}）
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                      {question.question}
                    </p>
                  </button>
                );
              })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
