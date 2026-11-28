import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Flame,
  Layers,
  Timer,
  XCircle,
} from 'lucide-react';
import type { ActivityLogEntry, ActivityType, ExamId, Flashcard, FlashcardProgress } from '../types';
import { InlineCodeText } from './InlineCodeText';

interface StudyHistoryViewProps {
  exam: ExamId;
  activityLog: ActivityLogEntry[];
  flashcards: Flashcard[];
  flashcardProgress: Record<string, FlashcardProgress>;
  onJumpToQuestion: (questionId: string) => void;
  onJumpToFlashcard: (cardId: string) => void;
  onOpenLecture: (lectureId: string) => void;
}

function toDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayHeading(dateKey: string, todayKey: string, yesterdayKey: string): string {
  if (dateKey === todayKey) return '今日';
  if (dateKey === yesterdayKey) return '昨日';
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  return `${m}月${d}日（${weekdays[date.getDay()]}）`;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function StudyHistoryView({
  exam,
  activityLog,
  flashcards,
  flashcardProgress,
  onJumpToQuestion,
  onJumpToFlashcard,
  onOpenLecture,
}: StudyHistoryViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ActivityType>('all');
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const examLog = useMemo(
    () => activityLog.filter((entry) => entry.exam === exam),
    [activityLog, exam]
  );

  const filteredLog = useMemo(
    () => (typeFilter === 'all' ? examLog : examLog.filter((e) => e.type === typeFilter)),
    [examLog, typeFilter]
  );

  const { streakDays, todayCount, last14Days, maxDailyCount, masteredCards } = useMemo(() => {
    const countsByDay: Record<string, number> = {};
    for (const entry of activityLog) {
      const key = toDateKey(entry.timestamp);
      countsByDay[key] = (countsByDay[key] ?? 0) + 1;
    }

    const now = new Date();
    const todayKey = toDateKey(now.getTime());

    // Build last 14 days array (oldest -> newest)
    const days: Array<{ key: string; label: string; count: number; isToday: boolean }> = [];
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = toDateKey(d.getTime());
      days.push({
        key,
        label: `${d.getDate()}`,
        count: countsByDay[key] ?? 0,
        isToday: key === todayKey,
      });
    }

    // Calculate current study streak (counting consecutive days with >=1 activity ending today or yesterday)
    let streak = 0;
    const startOffset = (countsByDay[todayKey] ?? 0) > 0 ? 0 : 1;
    for (let offset = startOffset; offset < 365; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = toDateKey(d.getTime());
      if ((countsByDay[key] ?? 0) > 0) {
        streak += 1;
      } else {
        break;
      }
    }

    const maxCount = Math.max(1, ...days.map((d) => d.count));
    const mastered = flashcards.filter((c) => flashcardProgress[c.id]?.known).length;

    return {
      streakDays: streak,
      todayCount: countsByDay[todayKey] ?? 0,
      last14Days: days,
      maxDailyCount: maxCount,
      masteredCards: mastered,
    };
  }, [activityLog, flashcards, flashcardProgress]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{ dateKey: string; items: ActivityLogEntry[] }> = [];
    const map = new Map<string, ActivityLogEntry[]>();
    for (const entry of filteredLog) {
      const key = toDateKey(entry.timestamp);
      const list = map.get(key);
      if (list) {
        list.push(entry);
      } else {
        const next = [entry];
        map.set(key, next);
        groups.push({ dateKey: key, items: next });
      }
    }
    return groups;
  }, [filteredLog]);

  const now = new Date();
  const todayKey = toDateKey(now.getTime());
  const yesterdayKey = toDateKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime()
  );

  const filterOptions: Array<{ id: 'all' | ActivityType; label: string }> = [
    { id: 'all', label: 'すべて' },
    { id: 'question', label: '4択' },
    { id: 'flashcard', label: '一問一答' },
    { id: 'mock', label: '模試' },
    { id: 'lecture', label: '講義' },
  ];

  const renderBadge = (entry: ActivityLogEntry) => {
    switch (entry.result) {
      case 'correct':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct-ink)] border border-[var(--correct-border)] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            正解
          </span>
        );
      case 'wrong':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--wrong-bg)] text-[var(--wrong-ink)] border border-[var(--wrong-border)] inline-flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            不正解
          </span>
        );
      case 'known':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct-ink)] border border-[var(--correct-border)]">
            覚えた
          </span>
        );
      case 'again':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--flag-bg)] text-[var(--flag-ink)] border border-[var(--flag-border)]">
            もう一回
          </span>
        );
      case 'passed':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct-ink)] border border-[var(--correct-border)]">
            合格圏
          </span>
        );
      case 'failed':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--wrong-bg)] text-[var(--wrong-ink)] border border-[var(--wrong-border)]">
            要強化
          </span>
        );
      case 'read':
        return (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] border border-[var(--accent-border)]">
            読了
          </span>
        );
      default:
        return null;
    }
  };

  const renderTypeIcon = (type: ActivityType) => {
    switch (type) {
      case 'question':
        return <ClipboardCheck className="w-3.5 h-3.5 text-[var(--accent)]" />;
      case 'flashcard':
        return <Layers className="w-3.5 h-3.5 text-[var(--flag)]" />;
      case 'mock':
        return <Timer className="w-3.5 h-3.5 text-[var(--correct)]" />;
      case 'lecture':
        return <BookOpen className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />;
    }
  };

  return (
    <div className="space-y-4 animate-reveal">
      {/* Hero Streak & 14-Day Activity Side-by-Side on Desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Hero Streak & Activity Summary */}
      <section className="studio-card mastery-halo rounded-2xl p-5 md:p-6 space-y-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--ink-secondary)]">連続学習ストリーク</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-editorial font-num text-[42px] leading-none font-bold text-[var(--ink-primary)]">
                {streakDays}
              </span>
              <span className="text-sm font-semibold text-[var(--ink-secondary)]">日連続</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent)]">
            <Flame className="w-6 h-6" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
            <p className="text-[10px] font-medium text-[var(--ink-secondary)]">今日の学習</p>
            <p className="font-num text-sm font-bold text-[var(--ink-primary)] mt-0.5">
              {todayCount}
              <span className="text-[11px] font-normal text-[var(--ink-muted)] ml-0.5">件</span>
            </p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
            <p className="text-[10px] font-medium text-[var(--ink-secondary)]">累計記録</p>
            <p className="font-num text-sm font-bold text-[var(--ink-primary)] mt-0.5">
              {examLog.length}
              <span className="text-[11px] font-normal text-[var(--ink-muted)] ml-0.5">件</span>
            </p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
            <p className="text-[10px] font-medium text-[var(--ink-secondary)]">一問一答習得</p>
            <p className="font-num text-sm font-bold text-[var(--ink-primary)] mt-0.5">
              {masteredCards}
              <span className="text-[11px] font-normal text-[var(--ink-muted)]">
                /{flashcards.length}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* 14-Day Activity Rhythm Bar Chart (tappable bars for mobile inspection) */}
      <section className="studio-card rounded-2xl p-5 md:p-6 space-y-3.5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[var(--accent)]" />
            <span>直近14日間の学習リズム</span>
          </h2>
          <span className="font-num text-[11px] font-semibold text-[var(--ink-secondary)]">
            {(() => {
              const picked = last14Days.find((d) => d.key === selectedDayKey);
              return picked
                ? `${picked.key.slice(5).replace('-', '/')}：${picked.count} 件`
                : `最大 ${maxDailyCount} 件/日`;
            })()}
          </span>
        </div>

        <div className="grid grid-cols-14 gap-1 items-end h-22 pt-2">
          {last14Days.map((day) => {
            const pct =
              day.count === 0 ? 10 : Math.max(20, Math.round((day.count / maxDailyCount) * 100));
            const selected = selectedDayKey === day.key;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedDayKey((prev) => (prev === day.key ? null : day.key))}
                aria-label={`${day.key} の学習件数 ${day.count}件`}
                aria-pressed={selected}
                className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer"
              >
                <div className="w-full flex-1 flex items-end px-0.5">
                  <div
                    className={`w-full rounded-full transition-all duration-200 ${
                      day.count === 0
                        ? 'bg-[var(--bg-subtle)]'
                        : selected || day.isToday
                        ? 'bg-[var(--accent)]'
                        : 'bg-[var(--accent)]/60'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={`font-num text-[10px] leading-none ${
                    selected || day.isToday
                      ? 'font-bold text-[var(--accent-ink)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {day.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
      </div>

      {/* Chronological Timeline with Type Filter */}
      <section className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {filterOptions.map((opt) => {
            const active = typeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`pressable shrink-0 min-h-[40px] px-3.5 rounded-full text-xs font-bold border cursor-pointer ${
                  active
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-ink)] border-transparent'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {groupedByDate.length === 0 ? (
          <div className="studio-card rounded-2xl p-7 text-center space-y-2">
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              まだ学習記録がありません
            </p>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              「演習」タブで4択問題・一問一答・模試を解いたり、「講義」を読了にすると、日付ごとの学習ログがここに自動記録されます。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByDate.map((group) => (
              <div key={group.dateKey} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold text-[var(--ink-secondary)]">
                    {formatDayHeading(group.dateKey, todayKey, yesterdayKey)}
                  </h3>
                  <span className="font-num text-[11px] text-[var(--ink-muted)]">
                    {group.items.length} 件
                  </span>
                </div>

                <div className="studio-card rounded-2xl divide-y divide-[var(--border-subtle)] overflow-hidden">
                  {group.items.map((entry) => {
                    const canJump =
                      !!entry.itemId &&
                      (entry.type === 'question' ||
                        entry.type === 'flashcard' ||
                        entry.type === 'lecture');
                    const handleClick = () => {
                      if (!entry.itemId) return;
                      if (entry.type === 'question') onJumpToQuestion(entry.itemId);
                      else if (entry.type === 'flashcard') onJumpToFlashcard(entry.itemId);
                      else if (entry.type === 'lecture') onOpenLecture(entry.itemId);
                    };

                    const content = (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-secondary)] min-w-0">
                            {renderTypeIcon(entry.type)}
                            <span className="font-num font-semibold">
                              {formatTime(entry.timestamp)}
                            </span>
                            {entry.domain && (
                              <span className="font-num font-bold text-[var(--ink-primary)]">
                                · {entry.domain}
                                {entry.taskStatement ? ` / ${entry.taskStatement}` : ''}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {renderBadge(entry)}
                            {canJump && (
                              <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                            )}
                          </div>
                        </div>

                        <p className="text-[13px] font-medium text-[var(--ink-primary)] line-clamp-2 leading-relaxed">
                          <InlineCodeText text={entry.title} />
                        </p>

                        {entry.detail && (
                          <p className="font-num text-[11px] text-[var(--ink-secondary)]">
                            {entry.detail}
                          </p>
                        )}
                      </>
                    );

                    if (!canJump) {
                      return (
                        <div key={entry.id} className="p-3.5 space-y-1.5">
                          {content}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={handleClick}
                        className="pressable w-full text-left p-3.5 space-y-1.5 hover:bg-[var(--bg-subtle)]/50 cursor-pointer"
                      >
                        {content}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
