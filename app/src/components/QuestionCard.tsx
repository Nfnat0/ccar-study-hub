import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Strikethrough,
  XCircle,
} from 'lucide-react';
import type { Question, QuestionProgress } from '../types';
import { InlineCodeText } from './InlineCodeText';
import { getDiagramIdForQuestion, LectureDiagram } from './LectureDiagram';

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
  /** Optional override for flag state (e.g., per-session mock review flag) */
  flagOverride?: boolean;
  flagLabel?: string;
  /** Disable global keyboard shortcuts when parent tab is hidden */
  isActive?: boolean;
}

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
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
  flagOverride,
  flagLabel,
  isActive = true,
}: QuestionCardProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(externalSelectedIds ?? []);
  const [submitted, setSubmitted] = useState(false);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [showDiagram, setShowDiagram] = useState(false);

  const requiredCount = question.choices.filter((c) => c.isCorrect).length;
  const diagramId = getDiagramIdForQuestion(question.domain, question.taskStatement);

  useEffect(() => {
    setSelectedIds(externalSelectedIds ?? []);
    setSubmitted(false);
    setEliminatedIds([]);
    setShowDiagram(false);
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

    // Selecting an eliminated choice un-eliminates it automatically
    if (eliminatedIds.includes(choiceId)) {
      setEliminatedIds((prev) => prev.filter((id) => id !== choiceId));
    }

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

  const toggleEliminate = (choiceId: string) => {
    if (!examMode && submitted) return;
    setEliminatedIds((prev) =>
      prev.includes(choiceId) ? prev.filter((id) => id !== choiceId) : [...prev, choiceId]
    );
  };

  const handleMultiSubmit = () => {
    if (selectedIds.length === 0 || submitted) return;
    setSubmitted(true);
    onAnswer(selectedIds, checkIsCorrect(selectedIds));
  };

  // PC Keyboard shortcuts: 1-4 / A-D select choice, Enter submits/advances, F toggles flag
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingElement(e.target)) return;
      const key = e.key.toLowerCase();

      if (key === 'f') {
        e.preventDefault();
        onToggleFlag();
        return;
      }

      if (key === 'enter') {
        if (!examMode && question.multiSelect && !submitted && selectedIds.length > 0) {
          e.preventDefault();
          handleMultiSubmit();
        } else if (!examMode && submitted && onNext) {
          e.preventDefault();
          onNext();
        }
        return;
      }

      const numIdx = ['1', '2', '3', '4', '5'].indexOf(key);
      const letterIdx = ['a', 'b', 'c', 'd', 'e'].indexOf(key);
      const idx = numIdx >= 0 ? numIdx : letterIdx;
      if (idx >= 0 && idx < question.choices.length && (examMode || !submitted)) {
        e.preventDefault();
        handleChoiceTap(question.choices[idx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, question, submitted, examMode, selectedIds, eliminatedIds, onNext, onToggleFlag]);

  const isCorrect = submitted ? checkIsCorrect(selectedIds) : false;
  const isFlagged = flagOverride !== undefined ? flagOverride : (progress?.flagged ?? false);
  const resolvedFlagLabel = flagLabel ?? (isFlagged ? '要復習済' : '要復習');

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
              className={`pressable min-h-[40px] px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                isFlagged
                  ? 'bg-[var(--flag-bg)] border-[var(--flag-border)] text-[var(--flag-ink)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isFlagged ? 'currentColor' : 'none'} />
              <span>{resolvedFlagLabel}</span>
            </button>
          </div>
        </div>

        {progressRatio !== undefined && (
          <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300 ease-out"
              style={{
                width: `${Math.max(4, Math.min(100, Math.round(progressRatio * 100)))}%`,
              }}
            />
          </div>
        )}
      </div>

      {/* Main Warm Editorial Question Card */}
      <article className="studio-card rounded-2xl overflow-hidden">
        {/* Subtle Scenario & Source Strip */}
        <div className="px-5 md:px-7 pt-4 md:pt-5 pb-3 border-b border-[var(--border-subtle)]/70 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] md:text-xs font-medium text-[var(--ink-secondary)]">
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
        <div className="p-4 sm:p-5 md:p-7">
          <h2 className="text-[15.5px] md:text-[17px] leading-[1.68] md:leading-[1.76] font-semibold text-[var(--ink-primary)] mb-4 md:mb-5">
            <InlineCodeText text={question.question} />
          </h2>

          {/* Instant Verdict Banner directly above choices so grading is visible without scrolling */}
          {submitted && !examMode && (
            <div
              role="status"
              aria-live="polite"
              className={`mb-4 px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 animate-reveal ${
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
              <span className="text-[11px] font-semibold opacity-90 shrink-0">
                {isCorrect ? '次の復習間隔へ' : '復習リストに追加'}
              </span>
            </div>
          )}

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
              const isEliminated = !submitted && eliminatedIds.includes(choice.id);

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
                  className={`relative border rounded-2xl transition-colors ${containerClass} ${
                    isEliminated ? 'opacity-50' : ''
                  }`}
                >
                  {/* Floating Correct Pill Badge */}
                  {submitted && !examMode && choice.isCorrect && (
                    <span className="absolute -top-2.5 right-3.5 px-2.5 py-0.5 rounded-full bg-[var(--correct)] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs">
                      <span>正解</span>
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}

                  <div className="flex items-stretch">
                    <button
                      type="button"
                      onClick={() => handleChoiceTap(choice.id)}
                      disabled={!examMode && submitted}
                      className="pressable flex-1 text-left pl-3.5 md:pl-4 pr-2.5 md:pr-3 py-3 md:py-3.5 min-h-[52px] flex items-start gap-2.5 md:gap-3 cursor-pointer disabled:cursor-default"
                    >
                      <span
                        className={`font-num shrink-0 w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center mt-0.5 ${badgeClass}`}
                      >
                        {choice.id}
                      </span>
                      <span
                        className={`text-[14px] md:text-[15px] leading-[1.65] text-[var(--ink-primary)] flex-1 ${
                          isEliminated ? 'line-through decoration-[var(--ink-muted)]' : ''
                        }`}
                      >
                        <InlineCodeText text={choice.text} />
                      </span>
                      {submitted && isPicked && !choice.isCorrect && (
                        <XCircle className="w-5 h-5 text-[var(--wrong)] shrink-0 mt-0.5" />
                      )}
                    </button>

                    {/* Dedicated 44px+ Strike-through (消去法) hit zone separated by divider */}
                    {(examMode || !submitted) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleEliminate(choice.id);
                        }}
                        aria-label={`選択肢 ${choice.id} を消去法で${isEliminated ? '戻す' : '取り消す'}`}
                        aria-pressed={isEliminated}
                        title={isEliminated ? '取り消し線を解除' : '消去法で取り消し線'}
                        className={`pressable shrink-0 min-w-[44px] border-l border-[var(--border-subtle)] rounded-r-2xl flex items-center justify-center cursor-pointer ${
                          isEliminated
                            ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <Strikethrough className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Failure Mechanism / Architectural Rationale */}
                  {submitted && !examMode && (
                    <div className="px-4 pb-4 animate-reveal">
                      <div
                        className={`rounded-xl px-3.5 md:px-4 py-2.5 md:py-3 text-[13px] md:text-[13.5px] leading-[1.65] flex gap-2.5 ${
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

          {/* Subtle PC keyboard hint */}
          <p className="hidden sm:block mt-3 text-[11px] text-[var(--ink-muted)] text-right">
            ショートカット: 1〜4で選択 · Enterで次へ · Fでフラグ
          </p>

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

          {/* Editorial Core Design Callout */}
          {submitted && !examMode && (
            <div className="mt-4 md:mt-5 space-y-3 animate-reveal">
              <div className="p-4 md:p-5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)] space-y-3">
                <div>
                  <h3 className="text-xs md:text-[13px] font-bold text-[var(--ink-primary)] mb-1.5">設計の核心</h3>
                  <p className="text-[13.5px] md:text-[14.5px] leading-[1.72] md:leading-[1.78] text-[var(--ink-secondary)]">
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

                {diagramId && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setShowDiagram((v) => !v)}
                      aria-expanded={showDiagram}
                      className="pressable w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-bold text-[var(--ink-primary)] flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <LayoutGrid className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span>図解でイメージを確認</span>
                      </span>
                      {showDiagram ? (
                        <ChevronUp className="w-4 h-4 text-[var(--ink-secondary)]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[var(--ink-secondary)]" />
                      )}
                    </button>
                    {showDiagram && (
                      <div className="mt-2 animate-reveal">
                        <LectureDiagram id={diagramId} compact />
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-1 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {onNext && (
                    <button
                      type="button"
                      onClick={onNext}
                      className="pressable w-full min-h-[48px] px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-[var(--shadow-accent)] cursor-pointer"
                    >
                      <span>{nextLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenLecture(question.relatedLectureId)}
                    className={`pressable w-full min-h-[46px] px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--ink-primary)] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      !onNext ? 'md:col-span-2' : ''
                    }`}
                  >
                    <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                    <span>関連ミニ講義を読む（3分）</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
