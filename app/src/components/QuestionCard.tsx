import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Question, QuestionProgress } from '../types';
import { InlineCodeText } from './InlineCodeText';

interface QuestionCardProps {
  question: Question;
  domainName?: string;
  progress?: QuestionProgress;
  indexLabel?: string;
  progressRatio?: number;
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
  domainName,
  progress,
  indexLabel,
  progressRatio,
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
    <div className="space-y-3">
      {/* Editorial Progress Ribbon */}
      <div className="space-y-2 px-0.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="font-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--ink-primary)] text-[var(--bg-surface)]">
              {question.domain}
            </span>
            <span className="text-xs font-medium text-[var(--ink-secondary)] truncate">
              {domainName ? `${domainName} · ` : ''}Task {question.taskStatement}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {indexLabel && (
              <span className="font-num text-xs font-semibold text-[var(--ink-secondary)]">
                {indexLabel}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleFlag}
              aria-pressed={isFlagged}
              className={`pressable min-h-[34px] px-2.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                isFlagged
                  ? 'bg-[var(--flag-bg)] border-[var(--flag-border)] text-[var(--flag-ink)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={isFlagged ? 'currentColor' : 'none'}
              />
              <span>{isFlagged ? '要復習済' : '要復習'}</span>
            </button>
          </div>
        </div>

        {progressRatio !== undefined && (
          <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300 ease-out"
              style={{ width: `${Math.max(4, Math.min(100, Math.round(progressRatio * 100)))}%` }}
            />
          </div>
        )}
      </div>

      {/* Main Warm Editorial Question Card */}
      <article className="studio-card rounded-2xl overflow-hidden">
        {/* Subtle Scenario & Source Strip */}
        <div className="px-5 pt-4 pb-3 border-b border-[var(--border-subtle)]/70 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
            {question.scenario}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              {question.source === 'official-sample' ? '公式サンプル' : '生成問題'}
            </span>
            {question.multiSelect && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--flag-bg)] text-[var(--flag-ink)] border border-[var(--flag-border)]">
                {requiredCount}つ選択
              </span>
            )}
          </div>
        </div>

        {/* Question Stem & Choices */}
        <div className="p-5">
          <h2 className="text-[16px] leading-[1.7] font-semibold text-[var(--ink-primary)] mb-5">
            <InlineCodeText text={question.question} />
          </h2>

          {question.multiSelect && !submitted && (
            <p className="text-xs font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3.5 py-2.5 rounded-xl mb-4">
              正しい選択肢を <span className="font-num font-bold">{requiredCount}つ</span>{' '}
              選んで「回答する」を押してください（完全一致で正解）。
            </p>
          )}

          {/* Choices */}
          <div className="space-y-3">
            {question.choices.map((choice) => {
              const isPicked = selectedIds.includes(choice.id);

              let containerClass =
                'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]';
              let badgeClass =
                'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border-subtle)]';

              if (!submitted && isPicked) {
                containerClass =
                  'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]';
                badgeClass = 'bg-[var(--accent)] text-white border-[var(--accent)]';
              } else if (submitted) {
                if (choice.isCorrect) {
                  containerClass = 'border-[var(--correct)] bg-[var(--correct-bg)]';
                  badgeClass = 'bg-[var(--correct)] text-white border-[var(--correct)]';
                } else if (isPicked && !choice.isCorrect) {
                  containerClass = 'border-[var(--wrong)] bg-[var(--wrong-bg)]';
                  badgeClass = 'bg-[var(--wrong)] text-white border-[var(--wrong)]';
                } else {
                  containerClass = 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80';
                  badgeClass =
                    'bg-[var(--bg-subtle)] text-[var(--ink-muted)] border-[var(--border-subtle)]';
                }
              }

              return (
                <div
                  key={choice.id}
                  className={`relative border rounded-2xl transition-colors ${containerClass}`}
                >
                  {/* Floating Correct Pill Badge matching Approved Concept */}
                  {submitted && !examMode && choice.isCorrect && (
                    <span className="absolute -top-2.5 right-3.5 px-2.5 py-0.5 rounded-full bg-[var(--correct)] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs">
                      <span>正解</span>
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleChoiceTap(choice.id)}
                    disabled={!examMode && submitted}
                    className="pressable w-full text-left px-4 py-3.5 min-h-[54px] flex items-start gap-3 cursor-pointer disabled:cursor-default"
                  >
                    <span
                      className={`font-num shrink-0 w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center mt-0.5 ${badgeClass}`}
                    >
                      {choice.id}
                    </span>
                    <span className="text-[14px] leading-[1.68] text-[var(--ink-primary)] flex-1">
                      <InlineCodeText text={choice.text} />
                    </span>
                    {submitted && isPicked && !choice.isCorrect && (
                      <XCircle className="w-5 h-5 text-[var(--wrong)] shrink-0 mt-0.5" />
                    )}
                  </button>

                  {/* Failure Mechanism / Architectural Rationale (Editorial Red-Pen Callout) */}
                  {submitted && !examMode && (
                    <div className="px-4 pb-4 animate-reveal">
                      <div
                        className={`rounded-xl px-3.5 py-2.5 text-[13px] leading-[1.65] flex gap-2.5 ${
                          choice.isCorrect
                            ? 'bg-[var(--bg-surface)]/90 border border-[var(--correct-border)] text-[var(--correct-ink)]'
                            : 'bg-[var(--wrong-bg)] border border-[var(--wrong-border)] text-[var(--wrong-ink)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1 shrink-0 rounded-full my-0.5 ${
                            choice.isCorrect ? 'bg-[var(--correct)]' : 'bg-[var(--wrong)]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[11px] tracking-wide mb-0.5">
                            {choice.isCorrect
                              ? '正解の設計根拠'
                              : isPicked
                              ? '破綻理由（あなたの選択）'
                              : '破綻理由'}
                          </div>
                          <p className="text-[var(--ink-primary)]/90">
                            <InlineCodeText text={choice.failureMechanism} />
                          </p>
                        </div>
                      </div>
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
              className="pressable mt-5 w-full min-h-[50px] rounded-full bg-[var(--accent)] text-white font-bold text-sm hover:bg-[var(--accent-hover)] disabled:opacity-40 shadow-[var(--shadow-accent)] cursor-pointer"
            >
              回答する（{selectedIds.length} / {requiredCount} つ選択中）
            </button>
          )}

          {/* Editorial Result + Core Design Callout */}
          {submitted && !examMode && (
            <div className="mt-5 space-y-3.5 animate-reveal">
              {/* Verdict Strip */}
              <div
                className={`px-4 py-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isCorrect
                    ? 'bg-[var(--correct-bg)] border-[var(--correct-border)] text-[var(--correct-ink)]'
                    : 'bg-[var(--wrong-bg)] border-[var(--wrong-border)] text-[var(--wrong-ink)]'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>正解</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 shrink-0" />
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
                <span className="text-[11px] font-semibold opacity-85">
                  {isCorrect ? '次の復習間隔へ' : '復習リストに追加'}
                </span>
              </div>

              {/* 設計の核心 Card */}
              <div className="p-4 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)] space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-[var(--ink-primary)] mb-1.5">
                    設計の核心
                  </h3>
                  <p className="text-[13.5px] leading-[1.72] text-[var(--ink-secondary)]">
                    <InlineCodeText text={question.explanation} />
                  </p>
                </div>

                {question.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {question.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-medium text-[var(--ink-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-0.5 rounded-full"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => onOpenLecture(question.relatedLectureId)}
                    className="pressable w-full min-h-[48px] px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>関連ミニ講義を読む（3分）</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {onNext && (
                    <button
                      type="button"
                      onClick={onNext}
                      className="pressable w-full min-h-[48px] px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--ink-primary)] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{nextLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
