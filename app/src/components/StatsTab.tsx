import { useMemo, useRef, useState } from 'react';
import { Copy, Download, Trash2, Upload } from 'lucide-react';
import type { ExamId, Lecture, Question, QuestionProgress } from '../types';
import { EXAM_META } from '../data/examMeta';

interface StatsTabProps {
  exam: ExamId;
  questions: Question[];
  lectures: Lecture[];
  progress: Record<string, QuestionProgress>;
  readLectureIds: Record<string, boolean>;
  onExportJson: () => string;
  onImportJson: (text: string) => { ok: boolean; error?: string };
  onReset: () => void;
}

export function StatsTab({
  exam,
  questions,
  lectures,
  progress,
  readLectureIds,
  onExportJson,
  onImportJson,
  onReset,
}: StatsTabProps) {
  const meta = EXAM_META[exam];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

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

  return (
    <div className="space-y-4">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white border border-[#E2E6ED] rounded-xl p-3.5">
          <p className="text-[11px] font-medium text-[#475569]">解答率</p>
          <p className="font-num text-xl font-bold text-[#0F172A] mt-0.5">
            {stats.completionRate}%
          </p>
          <p className="font-num text-[11px] text-[#475569]">
            {stats.answered} / {stats.total}問
          </p>
        </div>
        <div className="bg-white border border-[#E2E6ED] rounded-xl p-3.5">
          <p className="text-[11px] font-medium text-[#475569]">正答率</p>
          <p className="font-num text-xl font-bold text-[#0D5C63] mt-0.5">
            {stats.answered > 0 ? `${stats.accuracyRate}%` : '—'}
          </p>
          <p className="font-num text-[11px] text-[#475569]">
            {stats.correct} / {stats.answered}問
          </p>
        </div>
        <div className="bg-white border border-[#E2E6ED] rounded-xl p-3.5">
          <p className="text-[11px] font-medium text-[#475569]">講義読了</p>
          <p className="font-num text-xl font-bold text-[#0F172A] mt-0.5">
            {stats.readLectures}
            <span className="text-xs font-medium text-[#475569]">/{lectures.length}</span>
          </p>
          <p className="text-[11px] text-[#475569]">ミニ講義</p>
        </div>
      </div>

      {/* Domain Accuracy Bars with Exam Weights */}
      <section className="bg-white border border-[#E2E6ED] rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#0F172A]">ドメイン別正答率（配点ウェイト併記）</h2>
        <div className="space-y-3">
          {meta.domains.map((d) => {
            const entry = stats.byDomain[d.code] ?? { total: 0, answered: 0, correct: 0 };
            const acc =
              entry.answered > 0 ? Math.round((entry.correct / entry.answered) * 100) : null;

            return (
              <div key={d.code} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-num font-bold text-[#0D5C63] mr-1.5">{d.code}</span>
                    <span className="font-medium text-[#0F172A]">{d.name}</span>
                    <span className="font-num text-[11px] text-[#475569] ml-1.5 whitespace-nowrap">
                      配点 {d.weight}%
                    </span>
                  </div>
                  <span className="font-num font-bold text-[#0F172A] shrink-0">
                    {acc !== null ? `${acc}%` : '未回答'}
                  </span>
                </div>
                <div className="h-2 bg-[#EEF1F6] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      acc === null
                        ? 'bg-transparent'
                        : acc >= 75
                        ? 'bg-[#15803D]'
                        : acc >= 50
                        ? 'bg-[#0D5C63]'
                        : 'bg-[#B91C1C]'
                    }`}
                    style={{ width: `${acc ?? 0}%` }}
                  />
                </div>
                <p className="font-num text-[11px] text-[#475569]">
                  解答 {entry.answered} / {entry.total} 問（正解 {entry.correct} 問）
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Task Statement Breakdown */}
      <section className="bg-white border border-[#E2E6ED] rounded-xl p-4 space-y-2.5">
        <h2 className="text-sm font-bold text-[#0F172A]">タスクステートメント別 弱点一覧</h2>
        {stats.taskList.length === 0 ? (
          <p className="text-xs text-[#475569]">
            演習で回答すると、タスク単位（1.1〜5.6）の正答率が低い順に表示されます。
          </p>
        ) : (
          <div className="divide-y divide-[#E2E6ED]">
            {stats.taskList.map((t) => {
              const rate = Math.round((t.correct / t.answered) * 100);
              return (
                <div
                  key={`${t.domain}-${t.task}`}
                  className="py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-num font-semibold text-[#0F172A]">
                    {t.domain} / タスク {t.task}
                  </span>
                  <div className="flex items-center gap-2 font-num">
                    <span className="text-[#475569]">
                      {t.correct}/{t.answered}問
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded ${
                        rate < 70
                          ? 'bg-[#FEF2F2] text-[#B91C1C]'
                          : 'bg-[#F0FDF4] text-[#15803D]'
                      }`}
                    >
                      {rate}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Top 5 Weak Tags */}
      <section className="bg-white border border-[#E2E6ED] rounded-xl p-4 space-y-2.5">
        <h2 className="text-sm font-bold text-[#0F172A]">弱点タグ TOP5</h2>
        {stats.topWeakTags.length === 0 ? (
          <p className="text-xs text-[#475569]">誤答または要復習フラグのついたタグがまだありません。</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {stats.topWeakTags.map(([tag, count]) => (
              <span
                key={tag}
                className="text-xs font-medium bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] px-2.5 py-1 rounded-md"
              >
                #{tag} <span className="font-num font-bold ml-1">({count})</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Export / Import / Reset */}
      <section className="bg-white border border-[#E2E6ED] rounded-xl p-4 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#0F172A]">学習ログ管理（JSON）</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            エクスポートした JSON を Antigravity の <code className="px-1 bg-[#EEF1F6] rounded">/generate-questions</code> に渡すと、弱点領域に特化した補強問題を生成できます。
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="min-h-[46px] px-3 rounded-lg bg-[#0D5C63] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>JSONエクスポート</span>
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="min-h-[46px] px-3 rounded-lg border border-[#0D5C63]/30 bg-[#0D5C63]/5 text-[#0D5C63] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            <span>JSONをコピー</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-3 rounded-lg border border-[#E2E6ED] bg-white text-[#0F172A] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>JSONインポート</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[46px] px-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>履歴をリセット</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onReset();
                setConfirmReset(false);
                setStatusMessage('学習履歴をすべてリセットしました。');
              }}
              className="min-h-[46px] px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>本当に削除する</span>
            </button>
          )}
        </div>

        {statusMessage && (
          <p className="text-xs font-medium text-[#0D5C63] bg-[#0D5C63]/8 px-3 py-2 rounded-lg">
            {statusMessage}
          </p>
        )}
      </section>
    </div>
  );
}
