import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Moon,
  RotateCw,
  Sun,
} from 'lucide-react';
import type { ExamId, JumpTarget, TabId } from './types';
import {
  getFlashcardsByExam,
  getLecturesByExam,
  getQuestionsByExam,
} from './data/contentLoader';
import { useStudyStore } from './hooks/useStudyStore';
import { useTheme } from './hooks/useTheme';
import { PracticeTab } from './components/PracticeTab';
import { ReviewTab } from './components/ReviewTab';
import { LecturesTab } from './components/LecturesTab';
import { StatsTab } from './components/StatsTab';

function BrandEmblem() {
  return (
    <img
      src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
      alt=""
      aria-hidden="true"
      className="w-7 h-7 md:w-8 md:h-8 rounded-lg shrink-0 shadow-xs border border-[var(--border-subtle)]"
    />
  );
}

export default function App() {
  const [exam, setExam] = useState<ExamId>('CCAR-F');
  const [activeTab, setActiveTab] = useState<TabId>('practice');
  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(null);
  const [lectureReturnTab, setLectureReturnTab] = useState<TabId | null>(null);
  const [jumpTarget, setJumpTarget] = useState<JumpTarget | null>(null);

  const { theme, toggleTheme } = useTheme();

  const {
    progress,
    readLectureIds,
    flashcardProgress,
    activityLog,
    dailyGoal,
    recordAnswer,
    recordFlashcardReview,
    recordMockResult,
    toggleFlag,
    toggleLectureRead,
    setDailyGoal,
    exportStudyLog,
    importStudyLog,
    resetAll,
  } = useStudyStore();

  const questions = useMemo(() => getQuestionsByExam(exam), [exam]);
  const flashcards = useMemo(() => getFlashcardsByExam(exam), [exam]);
  const lectures = useMemo(() => getLecturesByExam(exam), [exam]);

  const dueReviewCount = useMemo(() => {
    const now = Date.now();
    return questions.filter((q) => {
      const p = progress[q.id];
      if (!p) return false;
      return (
        p.flagged ||
        (!p.lastCorrect && p.attempts > 0) ||
        (p.reviewStage < 4 && p.nextReviewAt <= now)
      );
    }).length;
  }, [questions, progress]);

  const scrollToTop = () => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  const handleOpenLectureFromQuestion = (lectureId: string) => {
    setLectureReturnTab(activeTab);
    setSelectedLectureId(lectureId);
    setActiveTab('lectures');
    scrollToTop();
  };

  const handleExamChange = (nextExam: ExamId) => {
    setExam(nextExam);
    setSelectedLectureId(null);
    setLectureReturnTab(null);
    setJumpTarget(null);
    scrollToTop();
  };

  const handleJumpToTask = (domain: string, taskStatement: string) => {
    setJumpTarget({ type: 'task', domain, taskStatement, nonce: Date.now() });
    setActiveTab('practice');
    scrollToTop();
  };

  const handleJumpToQuestion = (questionId: string) => {
    setJumpTarget({ type: 'question', questionId, nonce: Date.now() });
    setActiveTab('practice');
    scrollToTop();
  };

  const handleJumpToFlashcard = (cardId: string) => {
    setJumpTarget({ type: 'flashcard', cardId, nonce: Date.now() });
    setActiveTab('practice');
    scrollToTop();
  };

  const tabs: Array<{
    id: TabId;
    label: string;
    icon: typeof ClipboardCheck;
    badge?: number;
  }> = [
    { id: 'practice', label: '演習', icon: ClipboardCheck },
    { id: 'review', label: '復習', icon: RotateCw, badge: dueReviewCount },
    { id: 'lectures', label: '講義', icon: BookOpen },
    { id: 'stats', label: '進捗', icon: BarChart3 },
  ];

  return (
    <div className="min-h-dvh bg-[var(--bg-ground)] text-[var(--ink-primary)] flex flex-col">
      {/* Slim Editorial Header (includes centered tab nav on md+ desktop screens) */}
      <header className="sticky top-0 z-20 bg-[var(--bg-ground)]/85 backdrop-blur-md border-b border-[var(--border-subtle)]/70">
        <div className="max-w-lg md:max-w-3xl lg:max-w-5xl mx-auto px-3.5 md:px-6 h-15 md:h-16 flex items-center justify-between gap-2 md:gap-4">
          <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
            <BrandEmblem />
            <h1 className="font-editorial text-[15.5px] sm:text-[17px] md:text-[19px] font-semibold tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
              CCAR Study Hub
            </h1>
          </div>

          {/* Desktop Top Navigation */}
          <nav
            aria-label="メインナビゲーション（PC）"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id !== 'lectures') {
                      setLectureReturnTab(null);
                    }
                    scrollToTop();
                  }}
                  className={`pressable relative min-h-[38px] px-4 rounded-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-[var(--shadow-accent)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.25 : 1.8} />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span
                      className={`font-num min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        active
                          ? 'bg-white text-[var(--accent)]'
                          : 'bg-[var(--wrong)] text-white'
                      }`}
                    >
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            <div
              role="tablist"
              aria-label="試験切替"
              className="flex p-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
            >
              {(['CCAR-F', 'CCAR-P'] as ExamId[]).map((id) => {
                const active = exam === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleExamChange(id)}
                    className={`pressable font-num min-h-[36px] px-2.5 md:px-3 rounded-full text-[11px] md:text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-ink)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {id}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'ライトモードに切替' : 'ダークモードに切替'}
              title={theme === 'dark' ? 'ライトモードに切替' : 'ダークモードに切替'}
              className="pressable w-10 h-10 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-primary)] flex items-center justify-center hover:border-[var(--border-strong)] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--flag)]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--ink-primary)]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content — keep Practice & Review mounted so returning from a lecture preserves active state */}
      <main className="flex-1 max-w-lg md:max-w-3xl lg:max-w-4xl w-full mx-auto px-4 md:px-6 pt-3 md:pt-6 pb-32 md:pb-16">
        <div className={activeTab === 'practice' ? '' : 'hidden'}>
          <PracticeTab
            isActive={activeTab === 'practice'}
            exam={exam}
            questions={questions}
            flashcards={flashcards}
            progress={progress}
            flashcardProgress={flashcardProgress}
            activityLog={activityLog}
            dailyGoal={dailyGoal}
            jumpTarget={jumpTarget}
            onClearJumpTarget={() => setJumpTarget(null)}
            onSetDailyGoal={setDailyGoal}
            onRecordAnswer={recordAnswer}
            onRecordFlashcardReview={recordFlashcardReview}
            onRecordMockResult={recordMockResult}
            onToggleFlag={toggleFlag}
            onOpenLecture={handleOpenLectureFromQuestion}
          />
        </div>

        <div className={activeTab === 'review' ? '' : 'hidden'}>
          <ReviewTab
            isActive={activeTab === 'review'}
            exam={exam}
            questions={questions}
            progress={progress}
            onRecordAnswer={recordAnswer}
            onToggleFlag={toggleFlag}
            onOpenLecture={handleOpenLectureFromQuestion}
          />
        </div>

        {activeTab === 'lectures' && (
          <LecturesTab
            lectures={lectures}
            selectedLectureId={selectedLectureId}
            readLectureIds={readLectureIds}
            returnLabel={
              lectureReturnTab === 'practice'
                ? '演習に戻る'
                : lectureReturnTab === 'review'
                ? '復習に戻る'
                : null
            }
            onSelectLecture={(id) => {
              setSelectedLectureId(id);
              if (id === null) setLectureReturnTab(null);
              scrollToTop();
            }}
            onReturnToCaller={() => {
              if (lectureReturnTab) {
                setActiveTab(lectureReturnTab);
                setLectureReturnTab(null);
                setSelectedLectureId(null);
                scrollToTop();
              }
            }}
            onToggleRead={(id) => {
              const lec = lectures.find((l) => l.id === id);
              toggleLectureRead(id, lec);
            }}
          />
        )}

        {activeTab === 'stats' && (
          <StatsTab
            exam={exam}
            questions={questions}
            flashcards={flashcards}
            lectures={lectures}
            progress={progress}
            flashcardProgress={flashcardProgress}
            readLectureIds={readLectureIds}
            activityLog={activityLog}
            onExportJson={() => exportStudyLog(exam, questions)}
            onImportJson={importStudyLog}
            onReset={resetAll}
            onJumpToTask={handleJumpToTask}
            onJumpToQuestion={handleJumpToQuestion}
            onJumpToFlashcard={handleJumpToFlashcard}
            onOpenLecture={handleOpenLectureFromQuestion}
          />
        )}
      </main>

      {/* Floating Glass Pill 4-Tab Bottom Navigation (Mobile only; desktop uses header nav) */}
      <nav
        aria-label="メインナビゲーション"
        className="md:hidden fixed bottom-safe inset-x-0 z-30 px-4 pointer-events-none"
      >
        <div className="pointer-events-auto max-w-md mx-auto studio-glass-nav rounded-full p-1.5 grid grid-cols-4 gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'lectures') {
                    setLectureReturnTab(null);
                  }
                  scrollToTop();
                }}
                className={`pressable relative min-h-[50px] rounded-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-[var(--shadow-accent)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.25 : 1.8} />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span
                      className={`font-num absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        active
                          ? 'bg-white text-[var(--accent)]'
                          : 'bg-[var(--wrong)] text-white'
                      }`}
                    >
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                </div>
                <span className="leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
