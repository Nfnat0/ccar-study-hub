import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Play,
  RotateCcw,
  Timer,
  XCircle,
} from 'lucide-react';
import type { ExamId, Question, QuestionProgress } from '../types';
import { EXAM_META } from '../data/examMeta';
import { QuestionCard } from './QuestionCard';

interface PracticeTabProps {
  exam: ExamId;
  questions: Question[];
  progress: Record<string, QuestionProgress>;
  onRecordAnswer: (questionId: string, selectedIds: string[], isCorrect: boolean) => void;
  onToggleFlag: (questionId: string) => void;
  onOpenLecture: (lectureId: string) => void;
}

type PracticeMode = 'drill' | 'mock';
type MockState = 'setup' | 'running' | 'finished';

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PracticeTab({
  exam,
  questions,
  progress,
  onRecordAnswer,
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
  const [mockCount, setMockCount] = useState<number>(Math.min(questions.length, meta.officialQuestionCount));
  const [mockMinutes, setMockMinutes] = useState<number>(
    Math.max(5, Math.round((Math.min(questions.length, meta.officialQuestionCount) / meta.officialQuestionCount) * meta.officialDurationMinutes))
  );
  const [mockQuestions, setMockQuestions] = useState<Question[]>([]);
  const [mockIndex, setMockIndex] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<Record<string, string[]>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);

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
        ? Math.max(5, Math.round((count / meta.officialQuestionCount) * meta.officialDurationMinutes))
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
    for (const q of mockQuestions) {
      const picked = mockAnswers[q.id] ?? [];
      if (picked.length > 0) {
        onRecordAnswer(q.id, picked, evaluateQuestion(q, picked));
      }
    }
    setMockState('finished');
  };

  if (questions.length === 0) {
    return (
      <div className="bg-white border border-[#E2E6ED] rounded-xl p-6 text-center space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">
          {exam} の問題は現在準備中です
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {meta.subtitle} 向けの7ドメイン雛形（`p1.json`〜`p7.json`）が配置されています。Antigravity チャットで
          <code className="mx-1 px-1.5 py-0.5 bg-[#EEF1F6] rounded text-xs">/generate-questions</code>
          を実行すると、スキーマ検証済みの問題を即座に追加できます。
        </p>
        <button
          type="button"
          onClick={() => onOpenLecture('ccap-lec-00-overview')}
          className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-lg bg-[#0D5C63] text-white text-sm font-semibold cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>CCAR-P 12/7改定版 概要講義を読む</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#EEF1F6] rounded-lg border border-[#E2E6ED]">
        <button
          type="button"
          onClick={() => setMode('drill')}
          className={`min-h-[42px] rounded-md text-xs font-bold transition-colors cursor-pointer ${
            mode === 'drill'
              ? 'bg-white text-[#0D5C63] border border-[#E2E6ED]'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          一問一答
        </button>
        <button
          type="button"
          onClick={() => setMode('mock')}
          className={`min-h-[42px] rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            mode === 'mock'
              ? 'bg-white text-[#0D5C63] border border-[#E2E6ED]'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          <span>タイムアタック模試</span>
        </button>
      </div>

      {/* DRILL MODE */}
      {mode === 'drill' && (
        <div className="space-y-3">
          {/* Filter Bar */}
          <div className="bg-white border border-[#E2E6ED] rounded-xl p-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] min-h-[36px] cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5 text-[#0D5C63]" />
                <span>絞り込みフィルタ</span>
                {(domainFilter !== 'ALL' ||
                  scenarioFilter !== 'ALL' ||
                  sourceFilter !== 'ALL' ||
                  unansweredOnly) && (
                  <span className="bg-[#0D5C63] text-white text-[10px] px-1.5 py-0.5 rounded font-num">
                    適用中
                  </span>
                )}
              </button>
              <span className="font-num text-xs text-[#475569]">
                該当 <strong className="text-[#0F172A]">{filteredQuestions.length}</strong> /{' '}
                {questions.length} 問
              </span>
            </div>

            {showFilters && (
              <div className="mt-3 pt-3 border-t border-[#E2E6ED] space-y-2.5 text-xs">
                <div>
                  <label className="block text-[#475569] font-medium mb-1">ドメイン</label>
                  <select
                    value={domainFilter}
                    onChange={(e) => {
                      setDomainFilter(e.target.value);
                      setDrillIndex(0);
                    }}
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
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
                    <label className="block text-[#475569] font-medium mb-1">公式シナリオ</label>
                    <select
                      value={scenarioFilter}
                      onChange={(e) => {
                        setScenarioFilter(e.target.value);
                        setDrillIndex(0);
                      }}
                      className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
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

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[#475569] font-medium mb-1">出典</label>
                    <select
                      value={sourceFilter}
                      onChange={(e) => {
                        setSourceFilter(e.target.value);
                        setDrillIndex(0);
                      }}
                      className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                    >
                      <option value="ALL">すべて</option>
                      <option value="official-sample">公式サンプル</option>
                      <option value="generated">生成問題</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <label className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] bg-[#F7F8FA] flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={unansweredOnly}
                        onChange={(e) => {
                          setUnansweredOnly(e.target.checked);
                          setDrillIndex(0);
                        }}
                        className="accent-[#0D5C63] w-4 h-4"
                      />
                      <span className="font-medium text-[#0F172A]">未回答のみ</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Active Question */}
          {currentDrillQuestion ? (
            <>
              <QuestionCard
                question={currentDrillQuestion}
                progress={progress[currentDrillQuestion.id]}
                indexLabel={`${safeDrillIndex + 1} / ${filteredQuestions.length}`}
                onAnswer={(selectedIds, isCorrect) =>
                  onRecordAnswer(currentDrillQuestion.id, selectedIds, isCorrect)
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
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={safeDrillIndex === 0}
                  onClick={() => setDrillIndex((i) => Math.max(0, i - 1))}
                  className="min-h-[44px] px-3.5 rounded-lg bg-white border border-[#E2E6ED] text-xs font-semibold text-[#475569] flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>前の問題</span>
                </button>
                <span className="font-num text-xs text-[#475569]">
                  {safeDrillIndex + 1} / {filteredQuestions.length}
                </span>
                <button
                  type="button"
                  disabled={safeDrillIndex >= filteredQuestions.length - 1}
                  onClick={() =>
                    setDrillIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
                  }
                  className="min-h-[44px] px-3.5 rounded-lg bg-white border border-[#E2E6ED] text-xs font-semibold text-[#475569] flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span>次の問題</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="bg-white border border-[#E2E6ED] rounded-xl p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">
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
                className="text-xs font-semibold text-[#0D5C63] underline cursor-pointer"
              >
                フィルタをリセットする
              </button>
            </div>
          )}
        </div>
      )}

      {/* MOCK EXAM MODE */}
      {mode === 'mock' && mockState === 'setup' && (
        <div className="bg-white border border-[#E2E6ED] rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {exam} タイムアタック模試
            </h2>
            <p className="text-xs text-[#475569] mt-1">
              本番仕様：{meta.officialQuestionCount}問 / {meta.officialDurationMinutes}分 / 合格スコア {meta.passingScore}。問題数が上限未満のため、出題数に合わせて制限時間を自動按分します。
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-[#0F172A] mb-1.5">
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
                        className={`min-h-[48px] rounded-lg border font-num font-bold cursor-pointer ${
                          active
                            ? 'bg-[#0D5C63] text-white border-[#0D5C63]'
                            : 'bg-white text-[#0F172A] border-[#E2E6ED]'
                        }`}
                      >
                        {count === questions.length ? `全${count}問` : `${count}問`}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#0F172A] mb-1">
                制限時間（分）
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={mockMinutes}
                onChange={(e) => setMockMinutes(Math.max(5, Number(e.target.value) || 5))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#CBD5E1] font-num font-semibold text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={startMockExam}
            className="w-full min-h-[50px] rounded-lg bg-[#0D5C63] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#09454B] cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>模試を開始する（{mockCount}問 / {mockMinutes}分）</span>
          </button>
        </div>
      )}

      {mode === 'mock' && mockState === 'running' && mockQuestions[mockIndex] && (
        <div className="space-y-3">
          {/* Timer bar */}
          <div className="bg-white border border-[#E2E6ED] rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div
              className={`font-num font-bold text-sm flex items-center gap-1.5 ${
                secondsLeft < 300 ? 'text-[#B91C1C]' : 'text-[#0D5C63]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>残り {formatSeconds(secondsLeft)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-num text-xs text-[#475569]">
                回答済 {Object.keys(mockAnswers).filter((k) => (mockAnswers[k]?.length ?? 0) > 0).length} /{' '}
                {mockQuestions.length}
              </span>
              <button
                type="button"
                onClick={finishMockExam}
                className="px-3 py-1.5 rounded-md bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                採点する
              </button>
            </div>
          </div>

          <QuestionCard
            question={mockQuestions[mockIndex]}
            indexLabel={`Q${mockIndex + 1} / ${mockQuestions.length}`}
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
              className="min-h-[46px] px-4 rounded-lg bg-white border border-[#E2E6ED] text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              前の問題
            </button>
            {mockIndex < mockQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setMockIndex((i) => i + 1)}
                className="min-h-[46px] px-5 rounded-lg bg-[#0D5C63] text-white text-xs font-semibold cursor-pointer"
              >
                次の問題へ
              </button>
            ) : (
              <button
                type="button"
                onClick={finishMockExam}
                className="min-h-[46px] px-5 rounded-lg bg-[#15803D] text-white text-xs font-bold cursor-pointer"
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
                <div className="bg-white border border-[#E2E6ED] rounded-xl p-5 text-center space-y-2">
                  <p className="text-xs font-semibold text-[#475569]">模試結果（換算スコア）</p>
                  <div
                    className={`font-num text-4xl font-bold ${
                      passed ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {scaledScore} <span className="text-base font-medium text-[#475569]">/ 1000</span>
                  </div>
                  <p className="font-num text-sm font-semibold text-[#0F172A]">
                    正答 {correctNum} / {mockQuestions.length} 問（{Math.round(rate * 100)}%）—{' '}
                    {passed ? '合格基準（720）達成' : '合格基準（720）まであと一歩'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMockState('setup')}
                    className="mt-2 inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#0D5C63] text-white text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>もう一度模試を設定する</span>
                  </button>
                </div>

                {/* Review list of mock answers */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-[#475569] px-1">問題別の振り返り</h3>
                  {mockQuestions.map((q, idx) => {
                    const picked = mockAnswers[q.id] ?? [];
                    const ok = evaluateQuestion(q, picked);
                    return (
                      <div
                        key={q.id}
                        className="bg-white border border-[#E2E6ED] rounded-xl p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-num font-semibold text-[#475569]">
                            Q{idx + 1} · {q.domain} / {q.taskStatement}
                          </span>
                          <span
                            className={`font-bold flex items-center gap-1 ${
                              ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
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
                        <p className="text-xs text-[#0F172A] leading-relaxed">{q.question}</p>
                        <p className="text-xs text-[#475569] bg-[#EEF1F6] p-2.5 rounded-lg leading-relaxed">
                          {q.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenLecture(q.relatedLectureId)}
                          className="text-xs font-semibold text-[#0D5C63] inline-flex items-center gap-1 cursor-pointer"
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
