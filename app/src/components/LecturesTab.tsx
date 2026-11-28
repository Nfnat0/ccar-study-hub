import { isValidElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, BookOpen, CheckCircle2, Circle } from 'lucide-react';
import type { Lecture } from '../types';
import { LectureDiagram } from './LectureDiagram';
import { InlineCodeText } from './InlineCodeText';

interface LecturesTabProps {
  lectures: Lecture[];
  selectedLectureId: string | null;
  readLectureIds: Record<string, boolean>;
  returnLabel?: string | null;
  onSelectLecture: (lectureId: string | null) => void;
  onReturnToCaller?: () => void;
  onToggleRead: (lectureId: string) => void;
}

export function LecturesTab({
  lectures,
  selectedLectureId,
  readLectureIds,
  returnLabel,
  onSelectLecture,
  onReturnToCaller,
  onToggleRead,
}: LecturesTabProps) {
  const activeLecture = selectedLectureId
    ? lectures.find((l) => l.id === selectedLectureId)
    : undefined;

  if (activeLecture) {
    const isRead = !!readLectureIds[activeLecture.id];

    return (
      <div className="space-y-3.5 animate-reveal">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (returnLabel && onReturnToCaller) {
                onReturnToCaller();
              } else {
                onSelectLecture(null);
              }
            }}
            className="pressable min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{returnLabel ?? '講義一覧に戻る'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleRead(activeLecture.id)}
            className={`pressable min-h-[44px] px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isRead
                ? 'bg-[var(--correct-bg)] border-[var(--correct-border)] text-[var(--correct-ink)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            {isRead ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>読了済み</span>
              </>
            ) : (
              <>
                <Circle className="w-4 h-4" />
                <span>未読</span>
              </>
            )}
          </button>
        </div>

        <article className="studio-card rounded-2xl p-5 sm:p-6 md:p-8 lg:p-10">
          <div className="lecture-markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                pre({ children }) {
                  if (isValidElement(children)) {
                    const props = children.props as {
                      className?: string;
                      children?: React.ReactNode;
                    };
                    if (props.className?.includes('language-diagram')) {
                      const diagramId = String(props.children ?? '').trim();
                      return <LectureDiagram id={diagramId} />;
                    }
                  }
                  return <pre>{children}</pre>;
                },
              }}
            >
              {activeLecture.content}
            </ReactMarkdown>
          </div>

          <div className="mt-7 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onToggleRead(activeLecture.id)}
              className={`pressable w-full min-h-[50px] rounded-full font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                isRead
                  ? 'bg-[var(--correct-bg)] text-[var(--correct-ink)] border border-[var(--correct-border)]'
                  : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-[var(--shadow-accent)]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRead ? '読了済み（タップして解除）' : 'この講義を読了にする'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (returnLabel && onReturnToCaller) {
                  onReturnToCaller();
                } else {
                  onSelectLecture(null);
                }
              }}
              className="pressable w-full min-h-[46px] rounded-full bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] text-xs font-bold text-[var(--ink-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{returnLabel ?? '講義一覧に戻る'}</span>
            </button>
          </div>
        </article>
      </div>
    );
  }

  const readCount = lectures.filter((l) => readLectureIds[l.id]).length;

  return (
    <div className="space-y-4">
      <div className="studio-card rounded-2xl p-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial text-lg font-semibold text-[var(--ink-primary)]">
            3分ミニ講義
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            公式ガイドの設計原則・比較表・コード例を要点整理
          </p>
        </div>
        <span className="font-num shrink-0 text-xs font-bold text-[var(--accent-ink)] bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3 py-1.5 rounded-full">
          読了 {readCount} / {lectures.length}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {lectures.map((lecture) => {
          const isRead = !!readLectureIds[lecture.id];
          return (
            <button
              key={lecture.id}
              type="button"
              onClick={() => onSelectLecture(lecture.id)}
              className="pressable studio-card w-full text-left rounded-2xl p-4 hover:border-[var(--border-strong)] cursor-pointer flex items-start gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                  isRead
                    ? 'bg-[var(--correct-bg)] border-[var(--correct-border)] text-[var(--correct)]'
                    : 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                }`}
              >
                {isRead ? <CheckCircle2 className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-[14px] font-bold text-[var(--ink-primary)] leading-snug">
                  {lecture.title}
                </h3>
                {lecture.summary && (
                  <p className="text-xs text-[var(--ink-secondary)] mt-1 line-clamp-2 leading-relaxed">
                    <InlineCodeText text={lecture.summary} />
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
