import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flag,
  XCircle,
} from 'lucide-react';
import type { Question, QuestionProgress } from '../types';

interface QuestionCardProps {
  question: Question;
  progress?: QuestionProgress;
  indexLabel?: string;
  onAnswer: (selectedIds: string[], isCorrect: boolean) => void;
  onToggleFlag: () => void;
  onOpenLecture: (lectureId: string) => void;
  onNext?: () => void;
  nextLabel?: string;
  /** In timed mock mode, suppress immediate grading feedback until exam finishes */
  examMode?: boolean;
  externalSelectedIds?: string[];
  onExamSelectChange?: (selectedIds: string[]) => void;
}

export function QuestionCard({
  question,
  progress,
  indexLabel,
  onAnswer,
  onToggleFlag,
  onOpenLecture,
  onNext,
  nextLabel = '次の問題へ',
  examMode = false,
  externalSelectedIds,
  onExamSelectChange,
}: QuestionCardProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(externalSelectedIds ?? []);
  const [submitted, setSubmitted] = useState(false);

  const requiredCount = question.choices.filter((c) => c.isCorrect).length;

  useEffect(() => {
    setSelectedIds(externalSelectedIds ?? []);
    setSubmitted(false);
  }, [question.id, externalSelectedIds]);

  const checkIsCorrect = (picked: string[]): boolean => {
    const correctIds = question.choices
      .filter((c) => c.isCorrect)
      .map((c) => c.id)
      .sort();
    const sortedPicked = [...picked].sort();
    return (
      correctIds.length === sortedPicked.length &&
      correctIds.every((id, idx) => id === sortedPicked[idx])
    );
  };

  const handleChoiceTap = (choiceId: string) => {
    if (!examMode && submitted) return;

    if (!question.multiSelect) {
      const next = [choiceId];
      setSelectedIds(next);
      if (examMode) {
        onExamSelectChange?.(next);
      } else {
        setSubmitted(true);
        onAnswer(next, checkIsCorrect(next));
      }
      return;
    }

    const next = selectedIds.includes(choiceId)
      ? selectedIds.filter((id) => id !== choiceId)
      : [...selectedIds, choiceId];

    setSelectedIds(next);
    if (examMode) {
      onExamSelectChange?.(next);
    }
  };

  const handleMultiSubmit = () => {
    if (selectedIds.length === 0 || submitted) return;
    setSubmitted(true);
    onAnswer(selectedIds, checkIsCorrect(selectedIds));
  };

  const isCorrect = submitted ? checkIsCorrect(selectedIds) : false;
  const isFlagged = progress?.flagged ?? false;

  return (
    <article className="bg-white border border-[#E2E6ED] rounded-xl overflow-hidden">
      {/* Meta header */}
      <div className="px-4 py-3 bg-[#EEF1F6]/70 border-b border-[#E2E6ED] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center flex-wrap gap-1.5">
          <span className="font-num font-semibold text-[#0D5C63] bg-white border border-[#0D5C63]/25 px-2 py-0.5 rounded">
            {question.domain} / タスク {question.taskStatement}
          </span>
          <span className="text-[#475569] bg-white border border-[#E2E6ED] px-2 py-0.5 rounded">
            {question.source === 'official-sample' ? '公式サンプル' : '生成問題'}
          </span>
          {question.multiSelect && (
            <span className="font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded">
              複数選択（{requiredCount}つ選択）
            </span>
          )}
        </div>
        {indexLabel && (
          <span className="font-num font-semibold text-[#475569]">{indexLabel}</span>
        )}
      </div>

      {/* Scenario + Question Body */}
      <div className="p-4">
        <p className="text-xs font-medium text-[#475569] mb-2">
          シナリオ：{question.scenario}
        </p>
        <p className="text-[15px] leading-[1.75] text-[#0F172A] font-medium mb-4">
          {question.question}
        </p>

        {question.multiSelect && !submitted && (
          <p className="text-xs font-medium text-[#0D5C63] bg-[#0D5C63]/8 px-3 py-2 rounded-lg mb-3">
            正しい選択肢を <span className="font-num font-bold">{requiredCount}つ</span> すべて選択して「回答する」を押してください（完全一致で正解）。
          </p>
        )}

        {/* Choices */}
        <div className="space-y-2.5">
          {question.choices.map((choice) => {
            const isPicked = selectedIds.includes(choice.id);

            let containerStyle =
              'border-[#E2E6ED] bg-white hover:border-[#0D5C63]/50 active:bg-[#F7F8FA]';
            let badgeStyle = 'bg-[#EEF1F6] text-[#475569] border-[#CBD5E1]';

            if (!submitted && isPicked) {
              containerStyle = 'border-[#0D5C63] bg-[#0D5C63]/5 ring-1 ring-[#0D5C63]';
              badgeStyle = 'bg-[#0D5C63] text-white border-[#0D5C63]';
            } else if (submitted) {
              if (choice.isCorrect) {
                containerStyle = 'border-[#15803D] bg-[#F0FDF4]';
                badgeStyle = 'bg-[#15803D] text-white border-[#15803D]';
              } else if (isPicked && !choice.isCorrect) {
                containerStyle = 'border-[#B91C1C] bg-[#FEF2F2]';
                badgeStyle = 'bg-[#B91C1C] text-white border-[#B91C1C]';
              } else {
                containerStyle = 'border-[#E2E6ED] bg-[#F8FAFC]';
                badgeStyle = 'bg-[#E2E6ED] text-[#475569] border-[#CBD5E1]';
              }
            }

            return (
              <div
                key={choice.id}
                className={`border rounded-xl transition-colors ${containerStyle}`}
              >
                <button
                  type="button"
                  onClick={() => handleChoiceTap(choice.id)}
                  disabled={!examMode && submitted}
                  className="w-full text-left p-3.5 min-h-[52px] flex items-start gap-3 cursor-pointer disabled:cursor-default"
                >
                  <span
                    className={`font-num shrink-0 w-7 h-7 rounded-md border text-xs font-bold flex items-center justify-center mt-0.5 ${badgeStyle}`}
                  >
                    {choice.id}
                  </span>
                  <span className="text-[14px] leading-[1.65] text-[#0F172A] flex-1">
                    {choice.text}
                  </span>
                  {submitted && choice.isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                  )}
                  {submitted && isPicked && !choice.isCorrect && (
                    <XCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                  )}
                </button>

                {/* Failure Mechanism / Architectural Rationale (shown for EVERY choice after answering) */}
                {submitted && !examMode && (
                  <div
                    className={`mx-3.5 mb-3.5 pl-3 py-2 pr-2.5 rounded-r-md border-l-[3px] text-[13px] leading-[1.6] ${
                      choice.isCorrect
                        ? 'border-[#15803D] bg-white/85 text-[#14532D]'
                        : isPicked
                        ? 'border-[#B91C1C] bg-white/90 text-[#7F1D1D]'
                        : 'border-[#94A3B8] bg-white/80 text-[#334155]'
                    }`}
                  >
                    <div className="font-semibold text-[11px] mb-0.5 flex items-center gap-1">
                      {choice.isCorrect ? (
                        <span className="text-[#15803D]">正解の設計根拠</span>
                      ) : (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C]" />
                          <span className="text-[#B91C1C]">
                            {isPicked ? 'あなたの選択が本番で破綻する理由' : '本番で破綻する理由'}
                          </span>
                        </>
                      )}
                    </div>
                    <p>{choice.failureMechanism}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Multi-select submit button */}
        {question.multiSelect && !submitted && !examMode && (
          <button
            type="button"
            onClick={handleMultiSubmit}
            disabled={selectedIds.length === 0}
            className="mt-4 w-full min-h-[48px] rounded-lg bg-[#0D5C63] text-white font-semibold text-sm hover:bg-[#09454B] disabled:opacity-40 transition-colors cursor-pointer"
          >
            回答する（{selectedIds.length} / {requiredCount} つ選択中）
          </button>
        )}

        {/* Result Banner + Summary Explanation */}
        {submitted && !examMode && (
          <div className="mt-4 space-y-3">
            <div
              className={`p-3.5 rounded-lg border flex items-center justify-between ${
                isCorrect
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>正解</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5" />
                    <span>
                      不正解（正解：
                      {question.choices
                        .filter((c) => c.isCorrect)
                        .map((c) => c.id)
                        .join(', ')}
                      ）
                    </span>
                  </>
                )}
              </div>
              <span className="text-xs font-medium opacity-80">
                {isCorrect ? '次の復習間隔へ進行' : '復習タブへ追加済み'}
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-[#EEF1F6] border border-[#E2E6ED]">
              <h3 className="text-xs font-bold text-[#0D5C63] mb-1.5">設計ポイントまとめ</h3>
              <p className="text-[13.5px] leading-[1.7] text-[#0F172A]">
                {question.explanation}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {question.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] text-[#475569] bg-white border border-[#E2E6ED] px-2 py-0.5 rounded"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Action buttons: Flag + Related Lecture + Next */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onToggleFlag}
                className={`min-h-[48px] px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isFlagged
                    ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#B45309]'
                    : 'bg-white border-[#E2E6ED] text-[#475569] hover:bg-[#F7F8FA]'
                }`}
              >
                <Flag className="w-4 h-4" fill={isFlagged ? 'currentColor' : 'none'} />
                <span>{isFlagged ? '要復習フラグ済' : '自信なし／要復習'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenLecture(question.relatedLectureId)}
                className="min-h-[48px] px-3 rounded-lg border border-[#0D5C63]/30 bg-[#0D5C63]/5 text-[#0D5C63] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#0D5C63]/10 transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>関連ミニ講義を読む</span>
              </button>
            </div>

            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="w-full min-h-[48px] rounded-lg bg-[#0D5C63] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-[#09454B] transition-colors cursor-pointer"
              >
                <span>{nextLabel}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
