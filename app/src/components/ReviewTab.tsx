import { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Flag, Play, RotateCcw } from 'lucide-react';
import type { Question, QuestionProgress } from '../types';
import { getReviewIntervalLabel } from '../hooks/useStudyStore';
import { QuestionCard } from './QuestionCard';

interface ReviewTabProps {
  questions: Question[];
  progress: Record<string, QuestionProgress>;
  onRecordAnswer: (questionId: string, selectedIds: string[], isCorrect: boolean) => void;
  onToggleFlag: (questionId: string) => void;
  onOpenLecture: (lectureId: string) => void;
}

export function ReviewTab({
  questions,
  progress,
  onRecordAnswer,
  onToggleFlag,
  onOpenLecture,
}: ReviewTabProps) {
  const [activeQueue, setActiveQueue] = useState<Question[] | null>(null);
  const [queueIndex, setQueueIndex] = useState(0);

  const now = Date.now();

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

    // Prioritize wrong answers first, then flagged, then oldest due date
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
            className="text-xs font-semibold text-[#0D5C63] flex items-center gap-1 min-h-[36px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>復習リストに戻る</span>
          </button>
          <span className="font-num text-xs font-semibold text-[#475569]">
            復習 {queueIndex + 1} / {activeQueue.length}
          </span>
        </div>

        <QuestionCard
          question={current}
          progress={progress[current.id]}
          indexLabel={`復習 ${queueIndex + 1} / ${activeQueue.length}`}
          onAnswer={(selectedIds, isCorrect) =>
            onRecordAnswer(current.id, selectedIds, isCorrect)
          }
          onToggleFlag={() => onToggleFlag(current.id)}
          onOpenLecture={onOpenLecture}
          onNext={() => {
            if (queueIndex < activeQueue.length - 1) {
              setQueueIndex(queueIndex + 1);
            } else {
              setActiveQueue(null);
            }
          }}
          nextLabel={queueIndex < activeQueue.length - 1 ? '次の復習問題へ' : '復習を完了する'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div className="bg-white border border-[#E2E6ED] rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA]">
            <p className="text-[11px] font-semibold text-[#B91C1C]">今日復習すべき問題</p>
            <p className="font-num text-2xl font-bold text-[#991B1B] mt-0.5">
              {dueToday.length}
              <span className="text-xs font-medium ml-1">問</span>
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A]">
            <p className="text-[11px] font-semibold text-[#B45309]">要復習フラグ</p>
            <p className="font-num text-2xl font-bold text-[#92400E] mt-0.5">
              {flaggedCount}
              <span className="text-xs font-medium ml-1">問</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-[#475569] leading-relaxed">
          間隔反復スケジュール（誤答直後 → 1日後 → 3日後 → 7日後）に基づき、忘却前に優先抽出します。
        </p>

        {dueToday.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setActiveQueue(dueToday.map((item) => item.question));
              setQueueIndex(0);
            }}
            className="w-full min-h-[48px] rounded-lg bg-[#0D5C63] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#09454B] cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>今日の復習をまとめて解く（{dueToday.length}問）</span>
          </button>
        )}
      </div>

      {/* Due Today List */}
      {dueToday.length === 0 && scheduledLater.length === 0 ? (
        <div className="bg-white border border-[#E2E6ED] rounded-xl p-6 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto" />
          <p className="text-sm font-bold text-[#0F172A]">現在、復習対象の問題はありません</p>
          <p className="text-xs text-[#475569]">
            「演習」タブで間違えた問題や「自信なし／要復習」フラグを立てた問題がここに自動抽出されます。
          </p>
        </div>
      ) : (
        <>
          {dueToday.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-[#475569] px-1">今日復習すべき問題</h3>
              {dueToday.map(({ question, p }) => (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => {
                    setActiveQueue([question]);
                    setQueueIndex(0);
                  }}
                  className="w-full text-left bg-white border border-[#E2E6ED] rounded-xl p-3.5 hover:border-[#0D5C63]/50 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-num font-semibold text-[#0D5C63]">
                      {question.domain} / タスク {question.taskStatement}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {!p.lastCorrect && p.attempts > 0 && (
                        <span className="text-[11px] font-semibold text-[#B91C1C] bg-[#FEF2F2] px-2 py-0.5 rounded">
                          前回誤答
                        </span>
                      )}
                      {p.flagged && (
                        <span className="text-[11px] font-semibold text-[#B45309] bg-[#FFFBEB] px-2 py-0.5 rounded inline-flex items-center gap-0.5">
                          <Flag className="w-3 h-3" fill="currentColor" />
                          要復習
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#0F172A] line-clamp-2 leading-relaxed">
                    {question.question}
                  </p>
                </button>
              ))}
            </section>
          )}

          {scheduledLater.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-[#475569] px-1">今後の復習予定</h3>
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
                    className="w-full text-left bg-white border border-[#E2E6ED] rounded-xl p-3.5 hover:border-[#0D5C63]/50 transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-num font-semibold text-[#475569]">
                        {question.domain} / タスク {question.taskStatement}
                      </span>
                      <span className="font-num text-[11px] text-[#0D5C63] inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5" />
                        あと{daysLeft}日（{getReviewIntervalLabel(p.reviewStage)}）
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                      {question.question}
                    </p>
                  </button>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
