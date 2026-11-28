import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import type { ExamId, Flashcard, FlashcardProgress } from '../types';
import { EXAM_META } from '../data/examMeta';
import { InlineCodeText } from './InlineCodeText';

interface FlashcardDeckProps {
  isActive?: boolean;
  exam: ExamId;
  flashcards: Flashcard[];
  flashcardProgress: Record<string, FlashcardProgress>;
  focusCardId?: string | null;
  focusNonce?: number;
  onRecordReview: (card: Flashcard, known: boolean) => void;
  onOpenLecture: (lectureId: string) => void;
}

export function FlashcardDeck({
  isActive = true,
  exam,
  flashcards,
  flashcardProgress,
  focusCardId,
  focusNonce,
  onRecordReview,
  onOpenLecture,
}: FlashcardDeckProps) {
  const meta = EXAM_META[exam];
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionKnown, setSessionKnown] = useState(0);
  const [sessionAgainIds, setSessionAgainIds] = useState<string[]>([]);
  const [sessionDone, setSessionDone] = useState(false);

  const domainMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of meta.domains) {
      map[d.code] = d.name;
    }
    return map;
  }, [meta.domains]);

  useEffect(() => {
    setDomainFilter('ALL');
    setUnmasteredOnly(false);
    setShuffleSeed(0);
    setIndex(0);
    setFlipped(false);
    setSessionKnown(0);
    setSessionAgainIds([]);
    setSessionDone(false);
  }, [exam]);

  // Jump directly to a specific card when triggered from Study History
  useEffect(() => {
    if (!focusCardId) return;
    const foundIdx = flashcards.findIndex((c) => c.id === focusCardId);
    if (foundIdx >= 0) {
      setDomainFilter('ALL');
      setUnmasteredOnly(false);
      setShuffleSeed(0);
      setIndex(foundIdx);
      setFlipped(false);
      setSessionDone(false);
    }
  }, [focusCardId, focusNonce, flashcards]);

  const deck = useMemo(() => {
    const filtered = flashcards.filter((c) => {
      if (domainFilter !== 'ALL' && c.domain !== domainFilter) return false;
      if (unmasteredOnly && flashcardProgress[c.id]?.known) return false;
      return true;
    });
    if (shuffleSeed === 0) return filtered;
    // Deterministic-feel Fisher-Yates shuffle triggered by shuffleSeed
    const copy = [...filtered];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flashcards, domainFilter, unmasteredOnly, shuffleSeed]);

  const scopedCards = useMemo(
    () =>
      domainFilter === 'ALL'
        ? flashcards
        : flashcards.filter((c) => c.domain === domainFilter),
    [flashcards, domainFilter]
  );

  const scopedMastered = useMemo(
    () => scopedCards.filter((c) => flashcardProgress[c.id]?.known).length,
    [scopedCards, flashcardProgress]
  );

  const safeIndex = deck.length === 0 ? 0 : Math.min(index, deck.length - 1);
  const current = deck[safeIndex];

  const resetSession = (nextShuffle = false) => {
    if (nextShuffle) setShuffleSeed((s) => s + 1);
    setIndex(0);
    setFlipped(false);
    setSessionKnown(0);
    setSessionAgainIds([]);
    setSessionDone(false);
  };

  const handleRate = (known: boolean) => {
    if (!current) return;
    onRecordReview(current, known);
    if (known) {
      setSessionKnown((n) => n + 1);
    } else {
      setSessionAgainIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    }

    setFlipped(false);
    if (safeIndex < deck.length - 1) {
      setIndex(safeIndex + 1);
    } else {
      setSessionDone(true);
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  // PC Keyboard shortcuts: Space/Enter to flip, 1/Left for Again, 2/Right for Known
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        e.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      ) {
        return;
      }
      if (sessionDone || !current) return;

      if (!flipped && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped) {
        if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handleRate(false);
        } else if (e.key === '2' || e.key === 'ArrowRight' || e.key === 'Enter') {
          e.preventDefault();
          handleRate(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, flipped, sessionDone, current, safeIndex, deck.length]);

  if (flashcards.length === 0) {
    return (
      <div className="studio-card rounded-2xl p-6 text-center space-y-3">
        <h2 className="font-editorial text-xl font-semibold text-[var(--ink-primary)]">
          {exam} の一問一答カードは準備中です
        </h2>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          CCAR-F に切替えると、全5ドメイン対応の 45 問フラッシュカードですぐに学習できます。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:max-w-2xl md:mx-auto">
      {/* Compact Deck Controls */}
      <div className="space-y-2.5">
        {/* Domain Pill Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setDomainFilter('ALL');
              resetSession(false);
            }}
            className={`pressable shrink-0 min-h-[40px] px-3.5 rounded-full text-xs font-bold border cursor-pointer ${
              domainFilter === 'ALL'
                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-ink)] border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            すべて
          </button>
          {meta.domains.map((d) => {
            const active = domainFilter === d.code;
            return (
              <button
                key={d.code}
                type="button"
                onClick={() => {
                  setDomainFilter(d.code);
                  resetSession(false);
                }}
                className={`pressable font-num shrink-0 min-h-[40px] px-3.5 rounded-full text-xs font-bold border cursor-pointer ${
                  active
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-ink)] border-transparent'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {d.code}
              </button>
            );
          })}
        </div>

        {/* Utility Row: Unmastered Toggle + Shuffle + Scoped Mastery Counter */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUnmasteredOnly((v) => !v);
                resetSession(false);
              }}
              aria-pressed={unmasteredOnly}
              className={`pressable min-h-[40px] px-3 rounded-full border font-semibold cursor-pointer ${
                unmasteredOnly
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-ink)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              未習得のみ
            </button>
            <button
              type="button"
              onClick={() => resetSession(true)}
              className="pressable min-h-[40px] px-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>シャッフル</span>
            </button>
          </div>

          <span className="font-num text-[11px] font-semibold text-[var(--ink-secondary)]">
            {domainFilter === 'ALL' ? '習得' : `${domainFilter} 習得`}{' '}
            <strong className="text-[var(--correct)]">{scopedMastered}</strong> /{' '}
            {scopedCards.length}
          </span>
        </div>
      </div>

      {/* Empty state when all mastered */}
      {deck.length === 0 ? (
        <div className="studio-card rounded-2xl p-7 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-[var(--correct)] mx-auto" />
          <p className="text-sm font-bold text-[var(--ink-primary)]">
            この条件のカードはすべて習得済みです！
          </p>
          <button
            type="button"
            onClick={() => {
              setUnmasteredOnly(false);
              resetSession(false);
            }}
            className="pressable px-5 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
          >
            全カードを表示する
          </button>
        </div>
      ) : sessionDone ? (
        /* Session Complete Summary */
        <div className="studio-card mastery-halo rounded-2xl p-6 text-center space-y-4 animate-reveal">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">一問一答セッション完了</p>
          <div className="font-editorial font-num text-4xl font-bold text-[var(--ink-primary)]">
            {sessionKnown} <span className="text-base text-[var(--ink-muted)]">/ {deck.length}</span>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            覚えた {sessionKnown} 枚 ・ もう一回 {sessionAgainIds.length} 枚
          </p>
          <div className="flex flex-col gap-2 pt-1">
            {sessionAgainIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUnmasteredOnly(true);
                  resetSession(true);
                }}
                className="pressable w-full min-h-[48px] rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold shadow-[var(--shadow-accent)] cursor-pointer"
              >
                未習得カードだけもう一度回す
              </button>
            )}
            <button
              type="button"
              onClick={() => resetSession(true)}
              className="pressable w-full min-h-[48px] rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--ink-primary)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>シャッフルして最初から</span>
            </button>
          </div>
        </div>
      ) : (
        current && (
          <div className="space-y-3.5">
            {/* Progress Ribbon */}
            <div className="space-y-2 px-0.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--ink-primary)] text-[var(--bg-surface)]">
                    {current.domain}
                  </span>
                  <span className="text-[var(--ink-secondary)] font-medium truncate">
                    {domainMap[current.domain] ? `${domainMap[current.domain]} · ` : ''}Task{' '}
                    {current.taskStatement}
                  </span>
                </div>
                <span className="font-num font-semibold text-[var(--ink-secondary)] shrink-0">
                  {String(safeIndex + 1).padStart(2, '0')} / {deck.length}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(4, Math.round(((safeIndex + 1) / deck.length) * 100))}%` }}
                />
              </div>
            </div>

            {/* Interactive Flashcard Surface — compact when flipped so rating buttons stay in thumb reach */}
            <article
              onClick={() => {
                if (!flipped) setFlipped(true);
              }}
              className={`studio-card rounded-2xl p-4 sm:p-5 md:p-7 flex flex-col justify-between gap-3.5 md:gap-5 ${
                !flipped ? 'min-h-[220px] md:min-h-[260px] cursor-pointer pressable' : ''
              }`}
            >
              {/* Front (Question) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--accent-ink)] bg-[var(--accent-soft)] border border-[var(--accent-border)] px-2.5 py-0.5 rounded-full">
                    Q. 一問一答
                  </span>
                  {flashcardProgress[current.id]?.known && (
                    <span className="text-[11px] font-bold text-[var(--correct-ink)] bg-[var(--correct-bg)] border border-[var(--correct-border)] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                      <Check className="w-3 h-3" strokeWidth={3} />
                      習得済
                    </span>
                  )}
                </div>

                <h2 className="text-[16px] md:text-[18px] leading-[1.65] md:leading-[1.72] font-semibold text-[var(--ink-primary)]">
                  <InlineCodeText text={current.front} />
                </h2>
              </div>

              {/* Back (Answer Reveal) */}
              {!flipped ? (
                <div className="pt-3 border-t border-dashed border-[var(--border-subtle)] flex items-center justify-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                  <Eye className="w-4 h-4" />
                  <span>カードをタップして答えを表示</span>
                </div>
              ) : (
                <div className="space-y-2.5 md:space-y-3 pt-3 border-t border-[var(--border-subtle)] animate-reveal">
                  <div className="p-3 md:p-4 rounded-xl bg-[var(--correct-bg)] border border-[var(--correct-border)] space-y-1">
                    <p className="text-[11px] font-bold text-[var(--correct-ink)]">A. 解答</p>
                    <p className="text-[14px] md:text-[15.5px] leading-[1.62] md:leading-[1.7] font-semibold text-[var(--ink-primary)]">
                      <InlineCodeText text={current.back} />
                    </p>
                  </div>

                  <div className="p-3 md:p-4 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)] space-y-1">
                    <p className="text-[11px] font-bold text-[var(--ink-secondary)]">試験の急所</p>
                    <p className="text-[12.5px] md:text-[13.5px] leading-[1.6] md:leading-[1.68] text-[var(--ink-secondary)]">
                      <InlineCodeText text={current.keyPoint} />
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex flex-wrap gap-1">
                      {current.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] text-[var(--ink-secondary)] bg-[var(--bg-subtle)] px-2 py-0.5 rounded-full"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenLecture(current.relatedLectureId);
                      }}
                      className="pressable min-h-[40px] px-3 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-ink)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>関連講義</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </article>

            {/* Thumb-First Action Bar */}
            {!flipped ? (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="pressable w-full min-h-[52px] rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>答えを見る</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 animate-reveal">
                <button
                  type="button"
                  onClick={() => handleRate(false)}
                  className="pressable min-h-[52px] rounded-full bg-[var(--wrong-bg)] border border-[var(--wrong-border)] text-[var(--wrong-ink)] font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>もう一回</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(true)}
                  className="pressable min-h-[52px] rounded-full bg-[var(--correct)] text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" strokeWidth={2.75} />
                  <span>覚えた</span>
                </button>
              </div>
            )}

            <p className="hidden md:block text-[11px] text-[var(--ink-muted)] text-center">
              ショートカット: Space / Enterでめくる · 1 / ← でもう一回 · 2 / → で覚えた
            </p>
          </div>
        )
      )}
    </div>
  );
}
