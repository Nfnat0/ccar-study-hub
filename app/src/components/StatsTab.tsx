import { useMemo, useRef, useState } from 'react';
import { BarChart3, Copy, FileJson, History, Trash2, Upload } from 'lucide-react';
import type {
  ActivityLogEntry,
  ExamId,
  Flashcard,
  FlashcardProgress,
  Lecture,
  Question,
  QuestionProgress,
} from '../types';
import { EXAM_META } from '../data/examMeta';
import { StudyHistoryView } from './StudyHistoryView';

interface StatsTabProps {
  exam: ExamId;
  questions: Question[];
  flashcards: Flashcard[];
  lectures: Lecture[];
  progress: Record<string, QuestionProgress>;
  flashcardProgress: Record<string, FlashcardProgress>;
  readLectureIds: Record<string, boolean>;
  activityLog: ActivityLogEntry[];
  onExportJson: () => string;
  onImportJson: (text: string) => { ok: boolean; error?: string };
  onReset: () => void;
  onJumpToTask: (domain: string, taskStatement: string) => void;
  onJumpToQuestion: (questionId: string) => void;
  onJumpToFlashcard: (cardId: string) => void;
  onOpenLecture: (lectureId: string) => void;
}

type StatsView = 'mastery' | 'history';

export function StatsTab({
  exam,
  questions,
  flashcards,
  lectures,
  progress,
  flashcardProgress,
  readLectureIds,
  activityLog,
  onExportJson,
  onImportJson,
  onReset,
  onJumpToTask,
  onJumpToQuestion,
  onJumpToFlashcard,
  onOpenLecture,
}: StatsTabProps) {
  const meta = EXAM_META[exam];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<StatsView>('mastery');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const examLogCount = useMemo(
    () => activityLog.filter((e) => e.exam === exam).length,
    [activityLog, exam]
  );

  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;

    const byDomain: Record<string, { total: number; answered: number; correct: number }> = {};
    for (const d of meta.domains) {
      byDomain[d.code] = { total: 0, answered: 0, correct: 0 };
    }

    const byTask: Record<
      string,
      { domain: string; task: string; total: number; answered: number; correct: number }
    > = {};

    const tagWeakness: Record<string, number> = {};

    for (const q of questions) {
      if (!byDomain[q.domain]) byDomain[q.domain] = { total: 0, answered: 0, correct: 0 };
      byDomain[q.domain].total += 1;

      const taskKey = `${q.domain}-${q.taskStatement}`;
      if (!byTask[taskKey]) {
        byTask[taskKey] = {
          domain: q.domain,
          task: q.taskStatement,
          total: 0,
          answered: 0,
          correct: 0,
        };
      }
      byTask[taskKey].total += 1;

      const p = progress[q.id];
      if (p && p.attempts > 0) {
        answered += 1;
        byDomain[q.domain].answered += 1;
        byTask[taskKey].answered += 1;
        if (p.lastCorrect) {
          correct += 1;
          byDomain[q.domain].correct += 1;
          byTask[taskKey].correct += 1;
        }
        if (!p.lastCorrect || p.flagged) {
          for (const tag of q.tags) {
            tagWeakness[tag] = (tagWeakness[tag] ?? 0) + 1;
          }
        }
      }
    }

    const taskList = Object.values(byTask)
      .filter((t) => t.answered > 0)
      .sort((a, b) => a.correct / a.answered - b.correct / b.answered);

    const topWeakTags = Object.entries(tagWeakness)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const readLectures = lectures.filter((l) => readLectureIds[l.id]).length;

    return {
      total: questions.length,
      answered,
      correct,
      completionRate: questions.length > 0 ? Math.round((answered / questions.length) * 100) : 0,
      accuracyRate: answered > 0 ? Math.round((correct / answered) * 100) : 0,
      readLectures,
      byDomain,
      taskList,
      topWeakTags,
    };
  }, [meta.domains, questions, lectures, progress, readLectureIds]);

  const handleDownloadJson = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ccar-study-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('学習ログ JSON をダウンロードしました。');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(onExportJson());
      setStatusMessage('学習ログ JSON をクリップボードにコピーしました。');
    } catch {
      setStatusMessage('コピーに失敗しました。ダウンロードをご利用ください。');
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportJson(String(reader.result ?? ''));
      setStatusMessage(
        result.ok ? '学習ログをインポートしました。' : result.error ?? 'インポートに失敗しました。'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Circular SVG mastery ring metrics
  const ringRadius = 44;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = stats.answered > 0 ? stats.accuracyRate / 100 : 0;
  const ringDashOffset = ringCircumference * (1 - ringProgress);

  return (
    <div className="space-y-4">
      {/* Sub-View Switcher: Mastery vs Study History */}
      <div
        role="tablist"
        aria-label="進捗表示切替"
        className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'mastery'}
          onClick={() => {
            setView('mastery');
            setConfirmReset(false);
          }}
          className={`pressable min-h-[42px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
            view === 'mastery'
              ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>マスタリー</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'history'}
          onClick={() => {
            setView('history');
            setConfirmReset(false);
          }}
          className={`pressable min-h-[42px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
            view === 'history'
              ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>学習記録</span>
          {examLogCount > 0 && (
            <span className="font-num text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              {examLogCount}
            </span>
          )}
        </button>
      </div>

      {view === 'history' ? (
        <StudyHistoryView
          exam={exam}
          activityLog={activityLog}
          flashcards={flashcards}
          flashcardProgress={flashcardProgress}
          onJumpToQuestion={onJumpToQuestion}
          onJumpToFlashcard={onJumpToFlashcard}
          onOpenLecture={onOpenLecture}
        />
      ) : (
        <>
          {/* Hero Mastery Summary Card */}
          <section className="studio-card mastery-halo rounded-2xl p-5 md:p-7 flex items-center justify-between gap-4">
            <div className="space-y-3 min-w-0">
              <div>
                <p className="text-xs md:text-sm font-medium text-[var(--ink-secondary)]">総合正答率</p>
                <p className="font-editorial font-num text-[44px] md:text-[54px] leading-none font-bold text-[var(--ink-primary)] mt-1">
                  {stats.answered > 0 ? `${stats.accuracyRate}%` : '—'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
                  <p className="text-[10px] font-medium text-[var(--ink-secondary)]">解答済</p>
                  <p className="font-num text-xs font-bold text-[var(--ink-primary)]">
                    {stats.answered}
                    <span className="text-[var(--ink-muted)] font-normal">/{stats.total}</span>
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
                  <p className="text-[10px] font-medium text-[var(--ink-secondary)]">合格ライン</p>
                  <p className="font-num text-xs font-bold text-[var(--ink-primary)]">72%</p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
                  <p className="text-[10px] font-medium text-[var(--ink-secondary)]">講義読了</p>
                  <p className="font-num text-xs font-bold text-[var(--ink-primary)]">
                    {stats.readLectures}
                    <span className="text-[var(--ink-muted)] font-normal">/{lectures.length}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Circular Progress Ring */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 108 108" aria-hidden="true">
                <circle
                  cx="54"
                  cy="54"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="8"
                />
                <circle
                  cx="54"
                  cy="54"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <span className="font-editorial font-num absolute text-xl font-bold text-[var(--ink-primary)]">
                {stats.answered > 0 ? `${stats.accuracyRate}%` : '0%'}
              </span>
            </div>
          </section>

          {/* Two-column layout on desktop for Domain Mastery & Weak Tasks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-start">
          {/* Domain Mastery Bars */}
          <section className="lg:col-span-7 studio-card rounded-2xl p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">ドメイン別マスタリー</h2>
            <div className="space-y-3.5">
              {meta.domains.map((d) => {
                const entry = stats.byDomain[d.code] ?? { total: 0, answered: 0, correct: 0 };
                const acc =
                  entry.answered > 0 ? Math.round((entry.correct / entry.answered) * 100) : null;

                return (
                  <div key={d.code} className="space-y-1.5">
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
                        {acc !== null ? `${acc}%` : '未回答'}
                      </span>
                    </div>
                    <div className="h-2 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300 ease-out"
                        style={{
                          width: `${acc ?? 0}%`,
                          backgroundColor:
                            acc === null
                              ? 'transparent'
                              : acc >= 75
                              ? 'var(--correct)'
                              : acc >= 50
                              ? 'var(--flag)'
                              : 'var(--wrong)',
                        }}
                      />
                    </div>
                    <p className="font-num text-[11px] text-[var(--ink-muted)]">
                      解答 {entry.answered} / {entry.total} 問（正解 {entry.correct} 問）
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Weak Tasks, Weak Tags & JSON Actions */}
          <section className="lg:col-span-5 studio-card rounded-2xl p-5 md:p-6 space-y-4">
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">弱点タスク & アクション</h2>

              {stats.taskList.length === 0 ? (
                <p className="text-xs text-[var(--ink-secondary)]">
                  演習で回答すると、正答率の低いタスクステートメント（1.1〜5.6）がここに抽出されます。
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {stats.taskList.slice(0, 6).map((t) => {
                    const rate = Math.round((t.correct / t.answered) * 100);
                    const isWeak = rate < 75;
                    return (
                      <button
                        key={`${t.domain}-${t.task}`}
                        type="button"
                        onClick={() => onJumpToTask(t.domain, t.task)}
                        title="タップしてこのタスクの問題だけを演習"
                        className={`pressable font-num text-xs font-semibold px-3 py-1.5 rounded-full border cursor-pointer ${
                          isWeak
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-ink)]'
                            : 'bg-[var(--correct-bg)] border-[var(--correct-border)] text-[var(--correct-ink)]'
                        }`}
                      >
                        Task {t.task} · {rate}% →
                      </button>
                    );
                  })}
                </div>
              )}

              {stats.topWeakTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {stats.topWeakTags.map(([tag, count]) => (
                    <span
                      key={tag}
                      className="text-[11px] font-medium bg-[var(--wrong-bg)] text-[var(--wrong-ink)] border border-[var(--wrong-border)] px-2.5 py-0.5 rounded-full"
                    >
                      #{tag} <span className="font-num font-bold">({count})</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="pressable w-full min-h-[50px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] cursor-pointer"
              >
                <FileJson className="w-4 h-4" />
                <span>学習ログをJSON出力</span>
              </button>

              <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
                出力した JSON を Antigravity の
                <code className="mx-1 px-1.5 py-0.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded">
                  /generate-questions
                </code>
                に渡すと、弱点領域に特化した補強問題を生成できます。
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="pressable min-h-[44px] px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[var(--ink-primary)] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>コピー</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="pressable min-h-[44px] px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[var(--ink-primary)] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>読込</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => setConfirmReset((v) => !v)}
                  className="pressable min-h-[44px] px-2.5 rounded-xl border border-[var(--wrong-border)] bg-[var(--wrong-bg)] text-[var(--wrong-ink)] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>リセット</span>
                </button>
              </div>

              {confirmReset && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[var(--wrong-bg)] border border-[var(--wrong-border)] space-y-2.5 animate-reveal"
                >
                  <p className="text-xs font-bold text-[var(--wrong-ink)]">
                    すべての解答履歴・一問一答習得・学習記録を削除しますか？この操作は取り消せません。
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="pressable min-h-[44px] rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                    >
                      キャンセル
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onReset();
                        setConfirmReset(false);
                        setStatusMessage('学習履歴をすべてリセットしました。');
                      }}
                      className="pressable min-h-[44px] rounded-full bg-[var(--wrong)] text-white text-xs font-bold cursor-pointer"
                    >
                      すべて削除する
                    </button>
                  </div>
                </div>
              )}

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3.5 py-2.5 rounded-xl animate-reveal"
                >
                  {statusMessage}
                </p>
              )}
            </div>
          </section>
          </div>
        </>
      )}
    </div>
  );
}
