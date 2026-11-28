import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  XCircle,
} from 'lucide-react';
import type {
  ExamId,
  Flashcard,
  FlashcardProgress,
  Question,
  QuestionProgress,
} from '../types';
import { EXAM_META } from '../data/examMeta';
import { QuestionCard } from './QuestionCard';
import { FlashcardDeck } from './FlashcardDeck';
import { InlineCodeText } from './InlineCodeText';

interface PracticeTabProps {
  exam: ExamId;
  questions: Question[];
  flashcards: Flashcard[];
  progress: Record<string, QuestionProgress>;
  flashcardProgress: Record<string, FlashcardProgress>;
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

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PracticeTab({
  exam,
  questions,
  flashcards,
  progress,
  flashcardProgress,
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
  const [scenarioFilter, setScenarioFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [unansweredOnly, setUnansweredOnly] = useState(false);
  const [drillIndex, setDrillIndex] = useState(0);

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
  const [secondsLeft, setSecondsLeft] = useState(0);

  const domainMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of meta.domains) {
      map[d.code] = d.name;
    }
    return map;
  }, [meta.domains]);

  // Reset when exam switches
  useEffect(() => {
    setDomainFilter('ALL');
    setScenarioFilter('ALL');
    setSourceFilter('ALL');
    setUnansweredOnly(false);
    setDrillIndex(0);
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

  // Countdown timer for mock exam
  useEffect(() => {
    if (mockState !== 'running') return;
    if (secondsLeft <= 0) {
      finishMockExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockState, secondsLeft]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (domainFilter !== 'ALL' && q.domain !== domainFilter) return false;
      if (scenarioFilter !== 'ALL' && q.scenario !== scenarioFilter) return false;
      if (sourceFilter !== 'ALL' && q.source !== sourceFilter) return false;
      if (unansweredOnly && (progress[q.id]?.attempts ?? 0) > 0) return false;
      return true;
    });
  }, [questions, domainFilter, scenarioFilter, sourceFilter, unansweredOnly, progress]);

  const safeDrillIndex =
    filteredQuestions.length === 0 ? 0 : Math.min(drillIndex, filteredQuestions.length - 1);
  const currentDrillQuestion = filteredQuestions[safeDrillIndex];

  const activeFilterCount =
    (domainFilter !== 'ALL' ? 1 : 0) +
    (scenarioFilter !== 'ALL' ? 1 : 0) +
    (sourceFilter !== 'ALL' ? 1 : 0) +
    (unansweredOnly ? 1 : 0);

  const startMockExam = () => {
    if (questions.length === 0) return;
    const shuffled = [...questions].sort(() => Math.random() - 0.5).slice(0, mockCount);
    setMockQuestions(shuffled);
    setMockAnswers({});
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
    setMockState('finished');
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

  return (
    <div className="space-y-4">
      {/* 3-Way Mode Switcher + Filter Trigger Row */}
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setMode('drill')}
            className={`pressable min-h-[40px] rounded-full text-xs font-bold cursor-pointer ${
              mode === 'drill'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            4択演習
          </button>
          <button
            type="button"
            onClick={() => setMode('flashcards')}
            className={`pressable min-h-[40px] rounded-full text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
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
            onClick={() => setMode('mock')}
            className={`pressable min-h-[40px] rounded-full text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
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
            className={`pressable min-h-[48px] px-3 rounded-full border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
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

      {/* FLASHCARD MODE (一問一答) */}
      {mode === 'flashcards' && (
        <FlashcardDeck
          exam={exam}
          flashcards={flashcards}
          flashcardProgress={flashcardProgress}
          onRecordReview={onRecordFlashcardReview}
          onOpenLecture={onOpenLecture}
        />
      )}

      {/* DRILL MODE (4択演習) */}
      {mode === 'drill' && (
        <div className="space-y-4">
          {showFilters && (
            <div className="studio-card rounded-2xl p-4 space-y-3 text-xs animate-reveal">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--ink-primary)]">出題条件の絞り込み</span>
                <span className="font-num text-[var(--ink-secondary)]">
                  該当 <strong className="text-[var(--ink-primary)]">{filteredQuestions.length}</strong> /{' '}
                  {questions.length} 問
                </span>
              </div>

              <div>
                <label className="block text-[var(--ink-secondary)] font-medium mb-1">ドメイン</label>
                <select
                  value={domainFilter}
                  onChange={(e) => {
                    setDomainFilter(e.target.value);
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
                    ? () => setDrillIndex(safeDrillIndex + 1)
                    : () => setDrillIndex(0)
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
                  onClick={() => setDrillIndex((i) => Math.max(0, i - 1))}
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
                  onClick={() =>
                    setDrillIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
                  }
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
        <div className="studio-card rounded-2xl p-5 space-y-5">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--ink-primary)]">
              {exam} タイムアタック模試
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-1.5 leading-relaxed">
              本番仕様：{meta.officialQuestionCount}問 / {meta.officialDurationMinutes}分 / 合格スコア{' '}
              {meta.passingScore}。収録問題数に合わせて制限時間を自動按分します。
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--ink-primary)] mb-2">
                出題数（現在 {questions.length} 問収録）
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[10, 20, questions.length]
                  .filter((v, idx, arr) => v <= questions.length && arr.indexOf(v) === idx)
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
                        {count === questions.length ? `全${count}問` : `${count}問`}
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
          {/* Timer bar */}
          <div className="studio-card rounded-2xl px-4 py-3 flex items-center justify-between">
            <div
              className={`font-num font-bold text-sm flex items-center gap-1.5 ${
                secondsLeft < 300 ? 'text-[var(--wrong)]' : 'text-[var(--accent-ink)]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>残り {formatSeconds(secondsLeft)}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-num text-xs text-[var(--ink-secondary)]">
                回答済{' '}
                {Object.keys(mockAnswers).filter((k) => (mockAnswers[k]?.length ?? 0) > 0).length} /{' '}
                {mockQuestions.length}
              </span>
              <button
                type="button"
                onClick={finishMockExam}
                className="pressable px-3.5 py-1.5 rounded-full bg-[var(--ink-primary)] text-[var(--bg-surface)] text-xs font-bold cursor-pointer"
              >
                採点する
              </button>
            </div>
          </div>

          <QuestionCard
            question={mockQuestions[mockIndex]}
            domainName={domainMap[mockQuestions[mockIndex].domain]}
            indexLabel={`Q${mockIndex + 1} / ${mockQuestions.length}`}
            progressRatio={(mockIndex + 1) / mockQuestions.length}
            examMode
            externalSelectedIds={mockAnswers[mockQuestions[mockIndex].id] ?? []}
            onExamSelectChange={(picked) =>
              setMockAnswers((prev) => ({ ...prev, [mockQuestions[mockIndex].id]: picked }))
            }
            onAnswer={() => {}}
            onToggleFlag={() => onToggleFlag(mockQuestions[mockIndex].id)}
            onOpenLecture={onOpenLecture}
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={mockIndex === 0}
              onClick={() => setMockIndex((i) => Math.max(0, i - 1))}
              className="pressable min-h-[48px] px-5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
            >
              前の問題
            </button>
            {mockIndex < mockQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setMockIndex((i) => i + 1)}
                className="pressable min-h-[48px] px-6 rounded-full bg-[var(--accent)] text-white text-xs font-bold shadow-[var(--shadow-accent)] cursor-pointer"
              >
                次の問題へ
              </button>
            ) : (
              <button
                type="button"
                onClick={finishMockExam}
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
            const scaledScore = Math.round(100 + rate * 900);
            const passed = scaledScore >= meta.passingScore;

            return (
              <>
                <div className="studio-card mastery-halo rounded-2xl p-6 text-center space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                    模試結果（換算スコア）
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
