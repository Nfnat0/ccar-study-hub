import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, BookOpen, CheckCircle2, Circle } from 'lucide-react';
import type { Lecture } from '../types';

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
      <div className="space-y-3">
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
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D5C63] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{returnLabel ?? '講義一覧に戻る'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleRead(activeLecture.id)}
            className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isRead
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                : 'bg-white border-[#E2E6ED] text-[#475569]'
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

        <article className="bg-white border border-[#E2E6ED] rounded-xl p-5">
          <div className="lecture-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeLecture.content}</ReactMarkdown>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E2E6ED]">
            <button
              type="button"
              onClick={() => onToggleRead(activeLecture.id)}
              className={`w-full min-h-[48px] rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isRead
                  ? 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]'
                  : 'bg-[#0D5C63] text-white hover:bg-[#09454B]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRead ? '読了済み（タップして解除）' : 'この講義を読了にする'}</span>
            </button>
          </div>
        </article>
      </div>
    );
  }

  const readCount = lectures.filter((l) => readLectureIds[l.id]).length;

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#E2E6ED] rounded-xl p-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-[#0F172A]">3分ミニ講義</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            公式ガイドの設計原則・比較表・コード例を要点整理
          </p>
        </div>
        <span className="font-num text-xs font-bold text-[#0D5C63] bg-[#0D5C63]/8 px-2.5 py-1 rounded-md">
          読了 {readCount} / {lectures.length}
        </span>
      </div>

      <div className="space-y-2.5">
        {lectures.map((lecture) => {
          const isRead = !!readLectureIds[lecture.id];
          return (
            <button
              key={lecture.id}
              type="button"
              onClick={() => onSelectLecture(lecture.id)}
              className="w-full text-left bg-white border border-[#E2E6ED] rounded-xl p-4 hover:border-[#0D5C63]/50 transition-colors cursor-pointer flex items-start gap-3"
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  isRead ? 'bg-[#F0FDF4] text-[#15803D]' : 'bg-[#EEF1F6] text-[#0D5C63]'
                }`}
              >
                {isRead ? <CheckCircle2 className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{lecture.title}</h3>
                {lecture.summary && (
                  <p className="text-xs text-[#475569] mt-1 line-clamp-2 leading-relaxed">
                    {lecture.summary}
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
