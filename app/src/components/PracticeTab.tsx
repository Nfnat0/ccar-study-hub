import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid2x2,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  ExamId,
  Flashcard,
  FlashcardProgress,
  JumpTarget,
  Question,
  QuestionProgress,
} from '../types';
import { EXAM_META } from '../data/examMeta';
import { QuestionCard } from './QuestionCard';
import { FlashcardDeck } from './FlashcardDeck';
import { InlineCodeText } from './InlineCodeText';

interface PracticeTabProps {
  isActive?: boolean;
  exam: ExamId;
  questions: Question[];
  flashcards: Flashcard[];
  progress: Record<string, QuestionProgress>;
  flashcardProgress: Record<string, FlashcardProgress>;
  activityLog: ActivityLogEntry[];
  dailyGoal: number;
  jumpTarget: JumpTarget | null;
  onClearJumpTarget: () => void;
  onSetDailyGoal: (goal: number) => void;
  onRecordAnswer: (
    questionId: string,
    selectedIds: string[],
    isCorrect: boolean,
    meta?: { exam: ExamId; domain: string; taskStatement: string; title: string; skipLog?: boolean }
  ) => void;
  onRecordFlashcardReview: (card: Flashcard, known: boolean) => void;
  onRecordMockResult: (
    exam: ExamId,
    scaledScore: number,
    correctCount: number,
    totalCount: number,
    passed: boolean
  ) => void;
  onToggleFlag: (questionId: string) => void;
  onOpenLecture: (lectureId: string) => void;
}

type PracticeMode = 'drill' | 'flashcards' | 'mock';
type MockState = 'setup' | 'running' | 'finished';

const GOAL_STEPS = [5, 10, 20, 30];

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function PracticeTab({
  isActive = true,
  exam,
  questions,
  flashcards,
  progress,
  flashcardProgress,
  activityLog,
  dailyGoal,
  jumpTarget,
  onClearJumpTarget,
  onSetDailyGoal,
  onRecordAnswer,
  onRecordFlashcardReview,
  onRecordMockResult,
  onToggleFlag,
  onOpenLecture,
}: PracticeTabProps) {
  const meta = EXAM_META[exam];
  const [mode, setMode] = useState<PracticeMode>('drill');

  // Drill filters
  const [showFilters, setShowFilters] = useState(false);
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [taskFilter, setTaskFilter] = useState<string>('ALL');
  const [scenarioFilter, setScenarioFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [unansweredOnly, setUnansweredOnly] = useState(false);
  const [drillIndex, setDrillIndex] = useState(0);

  // Quick 5-Minute Mix queue
  const [quickMixQueue, setQuickMixQueue] = useState<Question[] | null>(null);
  const [quickMixIndex, setQuickMixIndex] = useState(0);

  // Flashcard jump target
  const [focusCardId, setFocusCardId] = useState<string | null>(null);
  const [focusCardNonce, setFocusCardNonce] = useState(0);

  // Mock exam state
  const [mockState, setMockState] = useState<MockState>('setup');
  const [mockCount, setMockCount] = useState<number>(
    Math.min(questions.length, meta.officialQuestionCount)
  );
  const [mockMinutes, setMockMinutes] = useState<number>(
    Math.max(
      5,
      Math.round(
        (Math.min(questions.length, meta.officialQuestionCount) / meta.officialQuestionCount) *
          meta.officialDurationMinutes
      )
    )
  );
  const [mockQuestions, setMockQuestions] = useState<Question[]>([]);
  const [mockIndex, setMockIndex] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<Record<string, string[]>>({});
  const [mockFlaggedIds, setMockFlaggedIds] = useState<Record<string, boolean>>({});
  const [showMockNav, setShowMockNav] = useState(false);
  const [confirmFinishMock, setConfirmFinishMock] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const scrollTop = () => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  const domainMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of meta.domains) {
      map[d.code] = d.name;
    }
    return map;
  }, [meta.domains]);

  const todayCount = useMemo(() => {
    const today = getTodayDateKey();
    return activityLog.filter((entry) => {
      const d = new Date(entry.timestamp);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return key === today;
    }).length;
  }, [activityLog]);

  // Reset when exam switches
  useEffect(() => {
    setDomainFilter('ALL');
    setTaskFilter('ALL');
    setScenarioFilter('ALL');
    setSourceFilter('ALL');
    setUnansweredOnly(false);
    setDrillIndex(0);
    setQuickMixQueue(null);
    setMockState('setup');
    const count = Math.min(questions.length, meta.officialQuestionCount);
    setMockCount(count);
    setMockMinutes(
      count > 0
        ? Math.max(
            5,
            Math.round((count / meta.officialQuestionCount) * meta.officialDurationMinutes)
          )
        : 0
    );
  }, [exam, questions.length, meta.officialQuestionCount, meta.officialDurationMinutes]);

  // Handle incoming 1-tap jump targets from Weak Tasks or Study History
  useEffect(() => {
    if (!jumpTarget) return;
    setQuickMixQueue(null);
    if (jumpTarget.type === 'task') {
      setMode('drill');
      setDomainFilter(jumpTarget.domain);
      setTaskFilter(jumpTarget.taskStatement);
      setScenarioFilter('ALL');
      setSourceFilter('ALL');
      setUnansweredOnly(false);
      setDrillIndex(0);
      setShowFilters(false);
    } else if (jumpTarget.type === 'question') {
      setMode('drill');
      setDomainFilter('ALL');
      setTaskFilter('ALL');
      setScenarioFilter('ALL');
      setSourceFilter('ALL');
      setUnansweredOnly(false);
      const idx = questions.findIndex((q) => q.id === jumpTarget.questionId);
      setDrillIndex(idx >= 0 ? idx : 0);
      setShowFilters(false);
    } else if (jumpTarget.type === 'flashcard') {
      setMode('flashcards');
      setFocusCardId(jumpTarget.cardId);
      setFocusCardNonce(jumpTarget.nonce);
    }
    onClearJumpTarget();
  }, [jumpTarget, questions, onClearJumpTarget]);

  // Countdown timer for mock exam (auto-pauses while user temporarily views another tab)
  useEffect(() => {
    if (mockState !== 'running' || !isActive || mode !== 'mock') return;
    if (secondsLeft <= 0) {
      finishMockExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockState, secondsLeft, isActive, mode]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (domainFilter !== 'ALL' && q.domain !== domainFilter) return false;
      if (taskFilter !== 'ALL' && q.taskStatement !== taskFilter) return false;
      if (scenarioFilter !== 'ALL' && q.scenario !== scenarioFilter) return false;
      if (sourceFilter !== 'ALL' && q.source !== sourceFilter) return false;
      if (unansweredOnly && (progress[q.id]?.attempts ?? 0) > 0) return false;
      return true;
    });
  }, [questions, domainFilter, taskFilter, scenarioFilter, sourceFilter, unansweredOnly, progress]);

  const safeDrillIndex =
    filteredQuestions.length === 0 ? 0 : Math.min(drillIndex, filteredQuestions.length - 1);
  const currentDrillQuestion = filteredQuestions[safeDrillIndex];

  const activeFilterCount =
    (domainFilter !== 'ALL' ? 1 : 0) +
    (taskFilter !== 'ALL' ? 1 : 0) +
    (scenarioFilter !== 'ALL' ? 1 : 0) +
    (sourceFilter !== 'ALL' ? 1 : 0) +
    (unansweredOnly ? 1 : 0);

  const startQuickMix = () => {
    if (questions.length === 0) return;
    const now = Date.now();
    const due = questions.filter((q) => {
      const p = progress[q.id];
      return p && (p.flagged || !p.lastCorrect || (p.reviewStage < 4 && p.nextReviewAt <= now));
    });
    const unanswered = questions.filter((q) => !progress[q.id] || progress[q.id].attempts === 0);
    const others = questions.filter((q) => !due.includes(q) && !unanswered.includes(q));

    const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);
    const picked = [...shuffle(due).slice(0, 2), ...shuffle(unanswered), ...shuffle(others)].slice(
      0,
      Math.min(5, questions.length)
    );
    setMode('drill');
    setQuickMixQueue(picked);
    setQuickMixIndex(0);
  };

  const startMockExam = () => {
    if (questions.length === 0) return;
    const shuffled = [...questions].sort(() => Math.random() - 0.5).slice(0, mockCount);
    setMockQuestions(shuffled);
    setMockAnswers({});
    setMockFlaggedIds({});
    setShowMockNav(false);
    setMockIndex(0);
    setSecondsLeft(mockMinutes * 60);
    setMockState('running');
  };

  const evaluateQuestion = (q: Question, picked: string[] = []) => {
    const correctIds = q.choices
      .filter((c) => c.isCorrect)
      .map((c) => c.id)
      .sort();
    const sortedPicked = [...picked].sort();
    return (
      correctIds.length === sortedPicked.length &&
      correctIds.every((id, idx) => id === sortedPicked[idx])
    );
  };

  const finishMockExam = () => {
    let correctNum = 0;
    for (const q of mockQuestions) {
      const picked = mockAnswers[q.id] ?? [];
      const ok = evaluateQuestion(q, picked);
      if (ok) correctNum += 1;
      if (picked.length > 0) {
        onRecordAnswer(q.id, picked, ok, {
          exam: q.exam,
          domain: q.domain,
          taskStatement: q.taskStatement,
          title: q.question,
          skipLog: true,
        });
      }
    }
    const rate = mockQuestions.length > 0 ? correctNum / mockQuestions.length : 0;
    const scaledScore = Math.round(100 + rate * 900);
    onRecordMockResult(
      exam,
      scaledScore,
      correctNum,
      mockQuestions.length,
      scaledScore >= meta.passingScore
    );
    setShowMockNav(false);
    setConfirmFinishMock(false);
    setMockState('finished');
    scrollTop();
  };

  const requestFinishMock = () => {
    const answeredCount = Object.keys(mockAnswers).filter(
      (k) => (mockAnswers[k]?.length ?? 0) > 0
    ).length;
    if (answeredCount < mockQuestions.length && !confirmFinishMock) {
      setConfirmFinishMock(true);
      return;
    }
    finishMockExam();
  };

  const cycleDailyGoal = () => {
    const idx = GOAL_STEPS.indexOf(dailyGoal);
    const nextGoal = GOAL_STEPS[(idx + 1) % GOAL_STEPS.length];
    onSetDailyGoal(nextGoal);
  };

  if (questions.length === 0 && flashcards.length === 0) {
    return (
      <div className="studio-card rounded-2xl p-6 text-center space-y-4">
        <div className="space-y-1.5">
          <h2 className="font-editorial text-xl font-semibold text-[var(--ink-primary)]">
            {exam} の問題は現在準備中です
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {meta.subtitle} 向けの7ドメイン雛形が配置されています。Antigravity チャットで
            <code className="mx-1 px-1.5 py-0.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded text-xs">
              /generate-questions
            </code>
            を実行すると、スキーマ検証済みの問題を即座に追加できます。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenLecture('ccap-lec-00-overview')}
          className="pressable inline-flex items-center gap-2 min-h-[48px] px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold shadow-[var(--shadow-accent)] cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>CCAR-P 12/7改定版 概要講義を読む</span>
        </button>
      </div>
    );
  }

  const goalPct = Math.min(100, Math.round((todayCount / dailyGoal) * 100));
  const goalReached = todayCount >= dailyGoal;
  const isFocusSession = (mode === 'mock' && mockState === 'running') || quickMixQueue !== null;

  return (
    <div className="space-y-3.5">
      {/* Compact Daily Goal & 5-Minute Mix Strip (hidden in focus mode to maximize viewport) */}
      {!isFocusSession && (
        <div className="studio-card rounded-2xl px-3.5 md:px-5 py-2.5 md:py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={cycleDailyGoal}
              aria-label={`今日の目標 ${todayCount}/${dailyGoal}件（タップして目標数を変更）`}
              className="pressable min-h-[40px] flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              <Target
                className={`w-4 h-4 shrink-0 ${
                  goalReached ? 'text-[var(--correct)]' : 'text-[var(--accent)]'
                }`}
              />
              <span>今日の目標</span>
              <span className="font-num font-bold px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--ink-primary)]">
                {todayCount} / {dailyGoal}件 ▾
              </span>
            </button>

            {questions.length > 0 && (
              <button
                type="button"
                onClick={startQuickMix}
                className="pressable min-h-[40px] px-3.5 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-ink)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>5分ミックス</span>
              </button>
            )}
          </div>

          <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${goalPct}%`,
                backgroundColor: goalReached ? 'var(--correct)' : 'var(--accent)',
              }}
            />
          </div>
        </div>
      )}

      {/* 3-Way Mode Switcher + Filter Trigger Row (hidden in focus mode) */}
      {!isFocusSession && (
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="演習モード切替"
            className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'drill'}
              onClick={() => {
                setMode('drill');
                setQuickMixQueue(null);
              }}
              className={`pressable min-h-[42px] rounded-full text-xs font-bold cursor-pointer ${
                mode === 'drill'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              4択演習
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'flashcards'}
              onClick={() => {
                setMode('flashcards');
                setQuickMixQueue(null);
              }}
              className={`pressable min-h-[42px] rounded-full text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'flashcards'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>一問一答</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'mock'}
              onClick={() => {
                setMode('mock');
                setQuickMixQueue(null);
              }}
              className={`pressable min-h-[42px] rounded-full text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'mock'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>模試</span>
            </button>
          </div>

          {mode === 'drill' && (
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-label="絞り込みフィルタ"
              className={`pressable min-h-[50px] px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-ink)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="font-num w-5 h-5 rounded-full bg-[var(--accent)] text-white text-[10px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      )}

      {/* FLASHCARD MODE */}
      {mode === 'flashcards' && (
        <FlashcardDeck
          isActive={isActive && mode === 'flashcards'}
          exam={exam}
          flashcards={flashcards}
          flashcardProgress={flashcardProgress}
          focusCardId={focusCardId}
          focusNonce={focusCardNonce}
          onRecordReview={onRecordFlashcardReview}
          onOpenLecture={onOpenLecture}
        />
      )}

      {/* QUICK 5-MINUTE MIX SESSION */}
      {mode === 'drill' && quickMixQueue && quickMixQueue[quickMixIndex] && (
        <div className="space-y-3 animate-reveal">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[var(--accent-ink)] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>すき間5分ミックス（復習＋未回答優先）</span>
            </span>
            <button
              type="button"
              onClick={() => setQuickMixQueue(null)}
              className="text-xs font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>終了</span>
            </button>
          </div>

          <QuestionCard
            isActive={isActive && mode === 'drill'}
            question={quickMixQueue[quickMixIndex]}
            domainName={domainMap[quickMixQueue[quickMixIndex].domain]}
            progress={progress[quickMixQueue[quickMixIndex].id]}
            indexLabel={`Mix ${quickMixIndex + 1} / ${quickMixQueue.length}`}
            progressRatio={(quickMixIndex + 1) / quickMixQueue.length}
            onAnswer={(selectedIds, isCorrect) =>
              onRecordAnswer(quickMixQueue[quickMixIndex].id, selectedIds, isCorrect, {
                exam: quickMixQueue[quickMixIndex].exam,
                domain: quickMixQueue[quickMixIndex].domain,
                taskStatement: quickMixQueue[quickMixIndex].taskStatement,
                title: quickMixQueue[quickMixIndex].question,
              })
            }
            onToggleFlag={() => onToggleFlag(quickMixQueue[quickMixIndex].id)}
            onOpenLecture={onOpenLecture}
            onNext={() => {
              if (quickMixIndex < quickMixQueue.length - 1) {
                setQuickMixIndex(quickMixIndex + 1);
              } else {
                setQuickMixQueue(null);
              }
              scrollTop();
            }}
            nextLabel={
              quickMixIndex < quickMixQueue.length - 1 ? '次のミックス問題へ' : '5分ミックスを完了する'
            }
          />
        </div>
      )}

      {/* DRILL MODE */}
      {mode === 'drill' && !quickMixQueue && (
        <div className="space-y-4">
          {/* Active Task Filter Pill (when jumped from Weak Task) */}
          {taskFilter !== 'ALL' && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs animate-reveal">
              <span className="font-bold text-[var(--accent-ink)]">
                弱点集中フィルタ：{domainFilter} · Task {taskFilter}（{filteredQuestions.length}問）
              </span>
              <button
                type="button"
                onClick={() => {
                  setDomainFilter('ALL');
                  setTaskFilter('ALL');
                  setDrillIndex(0);
                }}
                className="font-bold text-[var(--accent-ink)] inline-flex items-center gap-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>解除</span>
              </button>
            </div>
          )}

          {showFilters && (
            <div className="studio-card rounded-2xl p-4 md:p-5 space-y-3 text-xs animate-reveal">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--ink-primary)]">出題条件の絞り込み</span>
                <span className="font-num text-[var(--ink-secondary)]">
                  該当 <strong className="text-[var(--ink-primary)]">{filteredQuestions.length}</strong> /{' '}
                  {questions.length} 問
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--ink-secondary)] font-medium mb-1">ドメイン</label>
                  <select
                    value={domainFilter}
                    onChange={(e) => {
                      setDomainFilter(e.target.value);
                      setTaskFilter('ALL');
                      setDrillIndex(0);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  >
                    <option value="ALL">すべてのドメイン</option>
                    {meta.domains.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code}: {d.name} ({d.weight}%)
                      </option>
                    ))}
                  </select>
                </div>

                {meta.scenarios.length > 0 && (
                  <div>
                    <label className="block text-[var(--ink-secondary)] font-medium mb-1">
                      公式シナリオ
                    </label>
                    <select
                      value={scenarioFilter}
                      onChange={(e) => {
                        setScenarioFilter(e.target.value);
                        setDrillIndex(0);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    >
                      <option value="ALL">すべてのシナリオ</option>
                      {meta.scenarios.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[var(--ink-secondary)] font-medium mb-1">出典</label>
                  <select
                    value={sourceFilter}
                    onChange={(e) => {
                      setSourceFilter(e.target.value);
                      setDrillIndex(0);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  >
                    <option value="ALL">すべて</option>
                    <option value="official-sample">公式サンプル</option>
                    <option value="generated">生成問題</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unansweredOnly}
                      onChange={(e) => {
                        setUnansweredOnly(e.target.checked);
                        setDrillIndex(0);
                      }}
                      className="accent-[var(--accent)] w-4 h-4"
                    />
                    <span className="font-medium text-[var(--ink-primary)]">未回答のみ</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Active Question */}
          {currentDrillQuestion ? (
            <>
              <QuestionCard
                isActive={isActive && mode === 'drill'}
                question={currentDrillQuestion}
                domainName={domainMap[currentDrillQuestion.domain]}
                progress={progress[currentDrillQuestion.id]}
                indexLabel={`${String(safeDrillIndex + 1).padStart(2, '0')} / ${filteredQuestions.length}`}
                progressRatio={(safeDrillIndex + 1) / filteredQuestions.length}
                onAnswer={(selectedIds, isCorrect) =>
                  onRecordAnswer(currentDrillQuestion.id, selectedIds, isCorrect, {
                    exam: currentDrillQuestion.exam,
                    domain: currentDrillQuestion.domain,
                    taskStatement: currentDrillQuestion.taskStatement,
                    title: currentDrillQuestion.question,
                  })
                }
                onToggleFlag={() => onToggleFlag(currentDrillQuestion.id)}
                onOpenLecture={onOpenLecture}
                onNext={
                  safeDrillIndex < filteredQuestions.length - 1
                    ? () => {
                        setDrillIndex(safeDrillIndex + 1);
                        scrollTop();
                      }
                    : () => {
                        setDrillIndex(0);
                        scrollTop();
                      }
                }
                nextLabel={
                  safeDrillIndex < filteredQuestions.length - 1 ? '次の問題へ' : '最初の問題に戻る'
                }
              />

              {/* Prev / Next Quick Bar */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={safeDrillIndex === 0}
                  onClick={() => {
                    setDrillIndex((i) => Math.max(0, i - 1));
                    scrollTop();
                  }}
                  className="pressable min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>前の問題</span>
                </button>
                <span className="font-num text-xs font-medium text-[var(--ink-muted)]">
                  {safeDrillIndex + 1} / {filteredQuestions.length}
                </span>
                <button
                  type="button"
                  disabled={safeDrillIndex >= filteredQuestions.length - 1}
                  onClick={() => {
                    setDrillIndex((i) => Math.min(filteredQuestions.length - 1, i + 1));
                    scrollTop();
                  }}
                  className="pressable min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span>次の問題</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="studio-card rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                条件に一致する問題がありません
              </p>
              <button
                type="button"
                onClick={() => {
                  setDomainFilter('ALL');
                  setTaskFilter('ALL');
                  setScenarioFilter('ALL');
                  setSourceFilter('ALL');
                  setUnansweredOnly(false);
                }}
                className="pressable px-4 py-2 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-bold cursor-pointer"
              >
                フィルタをリセットする
              </button>
            </div>
          )}
        </div>
      )}

      {/* MOCK EXAM MODE */}
      {mode === 'mock' && mockState === 'setup' && (
        <div className="studio-card rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--ink-primary)]">
              {exam} タイムアタック模試
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-1.5 leading-relaxed">
              本番仕様：{meta.officialQuestionCount}問 / {meta.officialDurationMinutes}分 / 合格スコア{' '}
              {meta.passingScore}。問題ナビゲーター・見直しフラグ・ドメイン別配点加重スコアに対応しています。
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--ink-primary)] mb-2">
                出題数（現在 {questions.length} 問収録）
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[10, 20, 30, Math.min(questions.length, meta.officialQuestionCount)]
                  .filter((v, idx, arr) => v <= questions.length && v > 0 && arr.indexOf(v) === idx)
                  .map((count) => {
                    const scaledMin = Math.max(
                      5,
                      Math.round((count / meta.officialQuestionCount) * meta.officialDurationMinutes)
                    );
                    const active = mockCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => {
                          setMockCount(count);
                          setMockMinutes(scaledMin);
                        }}
                        className={`pressable min-h-[48px] rounded-xl border font-num font-bold cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-[var(--shadow-accent)]'
                            : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {count === meta.officialQuestionCount ? `本番${count}問` : `${count}問`}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--ink-primary)] mb-1.5">
                制限時間（分）
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={mockMinutes}
                onChange={(e) => setMockMinutes(Math.max(5, Number(e.target.value) || 5))}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] font-num font-semibold text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={startMockExam}
            className="pressable w-full min-h-[52px] rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] cursor-pointer"
          >
            <Play className="w-4 h-4" fill="currentColor" />
            <span>
              模試を開始する（{mockCount}問 / {mockMinutes}分）
            </span>
          </button>
        </div>
      )}

      {mode === 'mock' && mockState === 'running' && mockQuestions[mockIndex] && (
        <div className="space-y-3.5">
          {/* Timer + Navigator Toggle Bar */}
          <div className="studio-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div
              className={`font-num font-bold text-sm flex items-center gap-1.5 ${
                secondsLeft < 300 ? 'text-[var(--wrong)]' : 'text-[var(--accent-ink)]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatSeconds(secondsLeft)}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowMockNav((v) => !v);
                  setConfirmFinishMock(false);
                }}
                aria-expanded={showMockNav}
                className={`pressable min-h-[40px] px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  showMockNav
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-subtle)]/70 border-[var(--border-subtle)] text-[var(--ink-primary)]'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span className="font-num">
                  {Object.keys(mockAnswers).filter((k) => (mockAnswers[k]?.length ?? 0) > 0).length}/
                  {mockQuestions.length}
                </span>
              </button>
              <button
                type="button"
                onClick={requestFinishMock}
                className="pressable min-h-[40px] px-4 rounded-full bg-[var(--ink-primary)] text-[var(--bg-surface)] text-xs font-bold cursor-pointer"
              >
                採点
              </button>
            </div>
          </div>

          {/* Safe Finish Confirmation when unanswered questions remain */}
          {confirmFinishMock && (
            <div
              role="alert"
              className="studio-card rounded-2xl p-4 border-[var(--flag-border)] bg-[var(--flag-bg)] space-y-3 animate-reveal"
            >
              <p className="text-xs font-bold text-[var(--flag-ink)]">
                未回答の問題が{' '}
                {mockQuestions.length -
                  Object.keys(mockAnswers).filter((k) => (mockAnswers[k]?.length ?? 0) > 0).length}{' '}
                問あります。このまま採点して終了しますか？
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmFinishMock(false)}
                  className="pressable min-h-[44px] rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                >
                  模試に戻る
                </button>
                <button
                  type="button"
                  onClick={finishMockExam}
                  className="pressable min-h-[44px] rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
                >
                  このまま採点する
                </button>
              </div>
            </div>
          )}

          {/* Question Navigator Grid */}
          {showMockNav && (
            <div className="studio-card rounded-2xl p-4 space-y-3 animate-reveal">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--ink-primary)]">問題ナビゲーター</span>
                <div className="flex items-center gap-2.5 text-[10px] text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[var(--ink-primary)]" />
                    回答済
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[var(--flag)]" />
                    見直し
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
                {mockQuestions.map((q, idx) => {
                  const answered = (mockAnswers[q.id]?.length ?? 0) > 0;
                  const flagged = !!mockFlaggedIds[q.id];
                  const isCurrent = idx === mockIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setMockIndex(idx);
                        setShowMockNav(false);
                      }}
                      className={`pressable relative font-num min-h-[38px] rounded-xl text-xs font-bold border cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : answered
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] border-transparent'
                          : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {idx + 1}
                      {flagged && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--flag)] ring-2 ring-[var(--bg-surface)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <QuestionCard
            isActive={isActive && mode === 'mock'}
            question={mockQuestions[mockIndex]}
            domainName={domainMap[mockQuestions[mockIndex].domain]}
            indexLabel={`Q${mockIndex + 1} / ${mockQuestions.length}`}
            progressRatio={(mockIndex + 1) / mockQuestions.length}
            examMode
            externalSelectedIds={mockAnswers[mockQuestions[mockIndex].id] ?? []}
            onExamSelectChange={(picked) =>
              setMockAnswers((prev) => ({ ...prev, [mockQuestions[mockIndex].id]: picked }))
            }
            flagOverride={!!mockFlaggedIds[mockQuestions[mockIndex].id]}
            flagLabel={mockFlaggedIds[mockQuestions[mockIndex].id] ? '見直し済' : '見直し'}
            onAnswer={() => {}}
            onToggleFlag={() =>
              setMockFlaggedIds((prev) => ({
                ...prev,
                [mockQuestions[mockIndex].id]: !prev[mockQuestions[mockIndex].id],
              }))
            }
            onOpenLecture={onOpenLecture}
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={mockIndex === 0}
              onClick={() => {
                setMockIndex((i) => Math.max(0, i - 1));
                scrollTop();
              }}
              className="pressable min-h-[48px] px-5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
            >
              前の問題
            </button>
            {mockIndex < mockQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setMockIndex((i) => i + 1);
                  scrollTop();
                }}
                className="pressable min-h-[48px] px-6 rounded-full bg-[var(--accent)] text-white text-xs font-bold shadow-[var(--shadow-accent)] cursor-pointer"
              >
                次の問題へ
              </button>
            ) : (
              <button
                type="button"
                onClick={requestFinishMock}
                className="pressable min-h-[48px] px-6 rounded-full bg-[var(--correct)] text-white text-xs font-bold cursor-pointer"
              >
                全問完了・採点する
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'mock' && mockState === 'finished' && (
        <div className="space-y-4">
          {(() => {
            const correctNum = mockQuestions.filter((q) =>
              evaluateQuestion(q, mockAnswers[q.id])
            ).length;
            const rate = mockQuestions.length > 0 ? correctNum / mockQuestions.length : 0;

            // Weighted domain breakdown
            const domainBreakdown = meta.domains.map((d) => {
              const items = mockQuestions.filter((q) => q.domain === d.code);
              const okCount = items.filter((q) => evaluateQuestion(q, mockAnswers[q.id])).length;
              return {
                code: d.code,
                name: d.name,
                weight: d.weight,
                total: items.length,
                correct: okCount,
                rate: items.length > 0 ? okCount / items.length : null,
              };
            });

            const activeWeightSum = domainBreakdown.reduce(
              (sum, d) => (d.total > 0 ? sum + d.weight : sum),
              0
            );
            const weightedRate =
              activeWeightSum > 0
                ? domainBreakdown.reduce(
                    (sum, d) => (d.rate !== null ? sum + d.rate * (d.weight / activeWeightSum) : sum),
                    0
                  )
                : rate;

            const scaledScore = Math.round(100 + weightedRate * 900);
            const passed = scaledScore >= meta.passingScore;

            return (
              <>
                <div className="studio-card mastery-halo rounded-2xl p-6 text-center space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                    模試結果（配点加重 換算スコア）
                  </p>
                  <div
                    className={`font-editorial font-num text-5xl font-bold ${
                      passed ? 'text-[var(--correct)]' : 'text-[var(--wrong)]'
                    }`}
                  >
                    {scaledScore}
                    <span className="text-base font-medium text-[var(--ink-muted)] ml-1">
                      / 1000
                    </span>
                  </div>
                  <p className="font-num text-sm font-semibold text-[var(--ink-primary)]">
                    正答 {correctNum} / {mockQuestions.length} 問（{Math.round(rate * 100)}%）—{' '}
                    {passed ? '合格基準（720）達成' : '合格基準（720）まであと一歩'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMockState('setup')}
                    className="pressable mt-2 inline-flex items-center gap-1.5 min-h-[46px] px-5 rounded-full bg-[var(--accent)] text-white text-xs font-bold shadow-[var(--shadow-accent)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>もう一度模試を設定する</span>
                  </button>
                </div>

                {/* Weighted Domain Breakdown Card */}
                <div className="studio-card rounded-2xl p-5 space-y-3.5">
                  <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                    ドメイン別スコア内訳（配点ウェイト）
                  </h3>
                  <div className="space-y-3">
                    {domainBreakdown.map((d) => {
                      const pct = d.rate !== null ? Math.round(d.rate * 100) : null;
                      return (
                        <div key={d.code} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <span className="font-num font-bold text-[var(--ink-primary)] mr-1.5">
                                {d.code}
                              </span>
                              <span className="font-medium text-[var(--ink-primary)]">{d.name}</span>
                              <span className="font-num text-[11px] text-[var(--ink-secondary)] ml-1.5 whitespace-nowrap">
                                (配点{d.weight}%)
                              </span>
                            </div>
                            <span className="font-num font-bold text-[var(--ink-primary)] shrink-0">
                              {pct !== null ? `${pct}% (${d.correct}/${d.total})` : '出題なし'}
                            </span>
                          </div>
                          <div className="h-2 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct ?? 0}%`,
                                backgroundColor:
                                  pct === null
                                    ? 'transparent'
                                    : pct >= 75
                                    ? 'var(--correct)'
                                    : pct >= 50
                                    ? 'var(--flag)'
                                    : 'var(--wrong)',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Review list of mock answers */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-[var(--ink-secondary)] px-1">
                    問題別の振り返り
                  </h3>
                  {mockQuestions.map((q, idx) => {
                    const picked = mockAnswers[q.id] ?? [];
                    const ok = evaluateQuestion(q, picked);
                    return (
                      <div key={q.id} className="studio-card rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-num font-semibold text-[var(--ink-secondary)]">
                            Q{idx + 1} · {q.domain} / Task {q.taskStatement}
                          </span>
                          <span
                            className={`font-bold flex items-center gap-1 ${
                              ok ? 'text-[var(--correct)]' : 'text-[var(--wrong)]'
                            }`}
                          >
                            {ok ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" /> 正解
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4" /> 不正解
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[var(--ink-primary)] leading-relaxed">
                          <InlineCodeText text={q.question} />
                        </p>
                        <p className="text-xs text-[var(--ink-secondary)] bg-[var(--bg-subtle)]/75 p-3 rounded-xl leading-relaxed">
                          <InlineCodeText text={q.explanation} />
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenLecture(q.relatedLectureId)}
                          className="text-xs font-bold text-[var(--accent-ink)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>関連ミニ講義を読む</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
