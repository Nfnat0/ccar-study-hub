import { useMemo, useState } from 'react';
import { BarChart3, BookOpen, ClipboardCheck, RotateCw } from 'lucide-react';
import type { ExamId, TabId } from './types';
import { getLecturesByExam, getQuestionsByExam } from './data/contentLoader';
import { EXAM_META } from './data/examMeta';
import { useStudyStore } from './hooks/useStudyStore';
import { PracticeTab } from './components/PracticeTab';
import { ReviewTab } from './components/ReviewTab';
import { LecturesTab } from './components/LecturesTab';
import { StatsTab } from './components/StatsTab';

export default function App() {
  const [exam, setExam] = useState<ExamId>('CCAR-F');
  const [activeTab, setActiveTab] = useState<TabId>('practice');
  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(null);
  const [lectureReturnTab, setLectureReturnTab] = useState<TabId | null>(null);

  const {
    progress,
    readLectureIds,
    recordAnswer,
    toggleFlag,
    toggleLectureRead,
    exportStudyLog,
    importStudyLog,
    resetAll,
  } = useStudyStore();

  const questions = useMemo(() => getQuestionsByExam(exam), [exam]);
  const lectures = useMemo(() => getLecturesByExam(exam), [exam]);

  const dueReviewCount = useMemo(() => {
    const now = Date.now();
    return questions.filter((q) => {
      const p = progress[q.id];
      if (!p) return false;
      return p.flagged || (!p.lastCorrect && p.attempts > 0) || (p.reviewStage < 4 && p.nextReviewAt <= now);
    }).length;
  }, [questions, progress]);

  const handleOpenLectureFromQuestion = (lectureId: string) => {
    setLectureReturnTab(activeTab);
    setSelectedLectureId(lectureId);
    setActiveTab('lectures');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExamChange = (nextExam: ExamId) => {
    setExam(nextExam);
    setSelectedLectureId(null);
    setLectureReturnTab(null);
  };

  const tabs: Array<{ id: TabId; label: string; icon: typeof ClipboardCheck; badge?: number }> = [
    { id: 'practice', label: '演習', icon: ClipboardCheck },
    { id: 'review', label: '復習', icon: RotateCw, badge: dueReviewCount },
    { id: 'lectures', label: '講義', icon: BookOpen },
    { id: 'stats', label: '進捗', icon: BarChart3 },
  ];

  return (
    <div className="min-h-dvh bg-[#F7F8FA] text-[#0F172A] flex flex-col">
      {/* Sticky Top Header with Exam Switcher */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-[#E2E6ED]">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-num text-[15px] font-bold tracking-tight text-[#0F172A] truncate">
              CCAR Study Hub
            </h1>
            <p className="text-[11px] text-[#475569] truncate">
              {EXAM_META[exam].subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="試験切替"
            className="shrink-0 flex p-0.5 bg-[#EEF1F6] border border-[#E2E6ED] rounded-lg"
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
                  className={`font-num px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0D5C63] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {id}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-24">
        {activeTab === 'practice' && (
          <PracticeTab
            exam={exam}
            questions={questions}
            progress={progress}
            onRecordAnswer={recordAnswer}
            onToggleFlag={toggleFlag}
            onOpenLecture={handleOpenLectureFromQuestion}
          />
        )}

        {activeTab === 'review' && (
          <ReviewTab
            questions={questions}
            progress={progress}
            onRecordAnswer={recordAnswer}
            onToggleFlag={toggleFlag}
            onOpenLecture={handleOpenLectureFromQuestion}
          />
        )}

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
            }}
            onReturnToCaller={() => {
              if (lectureReturnTab) {
                setActiveTab(lectureReturnTab);
                setLectureReturnTab(null);
                setSelectedLectureId(null);
              }
            }}
            onToggleRead={toggleLectureRead}
          />
        )}

        {activeTab === 'stats' && (
          <StatsTab
            exam={exam}
            questions={questions}
            lectures={lectures}
            progress={progress}
            readLectureIds={readLectureIds}
            onExportJson={() => exportStudyLog(exam, questions)}
            onImportJson={importStudyLog}
            onReset={resetAll}
          />
        )}
      </main>

      {/* Fixed Bottom 4-Tab Navigation */}
      <nav
        aria-label="メインナビゲーション"
        className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-[#E2E6ED] pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'lectures') {
                    setLectureReturnTab(null);
                  }
                }}
                className={`relative min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#0D5C63]' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-4 h-[2.5px] bg-[#0D5C63] rounded-b" />
                )}
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="font-num absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center">
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                </div>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
