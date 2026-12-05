import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  RotateCcw,
  Save,
  StickyNote,
  Trophy,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { ChineseWord } from '../types';
import { formatDateVN, shuffleArray } from '../utils/dates';
import {
  isChineseAnswerCorrect,
  isVietnameseAnswerCorrect,
} from '../utils/normalize';
import { speakChinese } from '../utils/speech';
import { HandwritingModal } from './HandwritingModal';
import { StudyConfig } from './StudySetup';

interface StudySessionProps {
  initialWords: ChineseWord[];
  config: StudyConfig;
  onUpdateNote: (wordId: string, newNote: string) => void;
  onExit: () => void;
}

export function StudySession({
  initialWords,
  config,
  onUpdateNote,
  onExit,
}: StudySessionProps) {
  const { mode, direction, showPinyinOnFront } = config;

  const [queue, setQueue] = useState<ChineseWord[]>(initialWords);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [checkResult, setCheckResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showAnswer, setShowAnswer] = useState(false);
  const [noteDraft, setNoteDraft] = useState(initialWords[0]?.note ?? '');
  const [noteSaved, setNoteSaved] = useState(false);
  const [correctIds, setCorrectIds] = useState<Set<string>>(new Set());
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set());
  const [isFinished, setIsFinished] = useState(false);
  const [isHandwritingOpen, setIsHandwritingOpen] = useState(false);

  const currentWord = queue[currentIndex];
  const isZhToVi = direction === 'zh-to-vi';

  useEffect(() => {
    if (!currentWord) return;
    setNoteDraft(currentWord.note);
    setNoteSaved(false);
  }, [currentIndex, currentWord]);

  const handleSaveNote = useCallback(() => {
    if (!currentWord) return;
    const trimmed = noteDraft.trim();
    onUpdateNote(currentWord.id, trimmed);
    setQueue((prev) =>
      prev.map((w) => (w.id === currentWord.id ? { ...w, note: trimmed } : w))
    );
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1800);
  }, [currentWord, noteDraft, onUpdateNote]);

  const goNextCard = useCallback(() => {
    if (!currentWord) return;
    if (noteDraft.trim() !== currentWord.note) {
      handleSaveNote();
    }

    if (currentIndex + 1 >= queue.length) {
      setIsFinished(true);
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setIsFlipped(false);
    setUserInput('');
    setCheckResult('idle');
    setShowAnswer(false);
  }, [currentWord, noteDraft, handleSaveNote, currentIndex, queue.length]);

  const handleFlashcardRate = useCallback(
    (remembered: boolean) => {
      if (!currentWord) return;
      if (remembered) {
        setCorrectIds((prev) => {
          const next = new Set(prev);
          next.add(currentWord.id);
          return next;
        });
        setWrongIds((prev) => {
          const next = new Set(prev);
          next.delete(currentWord.id);
          return next;
        });
      } else {
        setWrongIds((prev) => {
          const next = new Set(prev);
          next.add(currentWord.id);
          return next;
        });
        setCorrectIds((prev) => {
          const next = new Set(prev);
          next.delete(currentWord.id);
          return next;
        });
      }
      goNextCard();
    },
    [currentWord, goNextCard]
  );

  // Phím tắt tiện lợi cho chế độ Flashcard: Space (lật thẻ), 1 (Chưa nhớ), 2 (Đã nhớ)
  useEffect(() => {
    if (mode !== 'flashcard' || isFinished || !currentWord) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === '1') {
        e.preventDefault();
        handleFlashcardRate(false);
      } else if (e.key === '2') {
        e.preventDefault();
        handleFlashcardRate(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, isFinished, currentWord, handleFlashcardRate]);

  const handleCheck = (e: FormEvent) => {
    e.preventDefault();
    if (!currentWord || !userInput.trim()) return;

    const correct = isZhToVi
      ? isVietnameseAnswerCorrect(userInput, currentWord.vietnamese)
      : isChineseAnswerCorrect(userInput, currentWord.hanzi, currentWord.pinyin);

    setCheckResult(correct ? 'correct' : 'wrong');

    if (!correctIds.has(currentWord.id) && !wrongIds.has(currentWord.id)) {
      if (correct) {
        setCorrectIds((prev) => new Set(prev).add(currentWord.id));
      } else {
        setWrongIds((prev) => new Set(prev).add(currentWord.id));
      }
    }
  };

  const restartWithWords = (nextWords: ChineseWord[]) => {
    const shuffled = shuffleArray(nextWords);
    setQueue(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    setUserInput('');
    setCheckResult('idle');
    setShowAnswer(false);
    setCorrectIds(new Set());
    setWrongIds(new Set());
    setIsFinished(false);
    setNoteDraft(shuffled[0]?.note ?? '');
  };

  if (isFinished) {
    const missedWords = queue.filter((w) => wrongIds.has(w.id));
    const total = queue.length;
    const correctCount = correctIds.size;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-pink-100 bg-white p-6 text-center shadow-sm shadow-pink-100/60 sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
          <Trophy className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          Hoàn thành buổi học!
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Bạn đã hoàn thành {total} từ (
          {mode === 'flashcard' ? 'Flashcard' : 'Luyện gõ'} •{' '}
          {isZhToVi ? 'Trung → Việt' : 'Việt → Trung'}).
        </p>

        <div className="my-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-emerald-50 p-4">
            <div className="text-2xl font-bold text-emerald-700">{correctCount}</div>
            <div className="text-xs font-medium text-emerald-600">
              {mode === 'flashcard' ? 'Đã nhớ' : 'Trả lời đúng'}
            </div>
          </div>
          <div className="rounded-xl bg-red-50 p-4">
            <div className="text-2xl font-bold text-red-700">{missedWords.length}</div>
            <div className="text-xs font-medium text-red-600">Cần ôn lại</div>
          </div>
          <div className="rounded-xl bg-pink-50 p-4">
            <div className="text-2xl font-bold text-pink-700">{accuracy}%</div>
            <div className="text-xs font-medium text-pink-600">Độ chính xác</div>
          </div>
        </div>

        {missedWords.length > 0 && (
          <div className="mb-6 rounded-xl border border-pink-100 bg-pink-50/50 p-4 text-left">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-pink-700/70">
              Các từ cần ôn lại:
            </h3>
            <ul className="divide-y divide-pink-100 text-sm">
              {missedWords.map((w) => (
                <li
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-hanzi text-base font-bold text-slate-900">
                      {w.hanzi}
                    </span>
                    {w.pinyin && (
                      <span className="text-xs font-medium text-pink-600">
                        {w.pinyin}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => speakChinese(w.hanzi)}
                      className="rounded-full p-1 text-pink-400 hover:bg-pink-100 hover:text-pink-600"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-slate-600">{w.vietnamese}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {missedWords.length > 0 && (
            <button
              type="button"
              onClick={() => restartWithWords(missedWords)}
              className="inline-flex items-center gap-2 rounded-xl bg-pink-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-pink-200 hover:bg-pink-600"
            >
              <RotateCcw className="h-4 w-4" />
              Ôn lại {missedWords.length} từ chưa nhớ
            </button>
          )}
          <button
            type="button"
            onClick={() => restartWithWords(queue)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Học lại tất cả
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-white px-5 py-2.5 text-sm font-semibold text-pink-700 hover:bg-pink-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Chọn ngày khác
          </button>
        </div>
      </section>
    );
  }

  if (!currentWord) return null;

  const progressPercent = Math.round(((currentIndex + 1) / queue.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Header tiến độ */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-pink-700 transition hover:bg-pink-100/80 hover:text-pink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Thoát
        </button>

        <div className="flex items-center gap-2.5 text-xs font-semibold">
          <span className="rounded-full bg-pink-100 px-3 py-1 text-pink-700">
            {mode === 'flashcard' ? 'Flashcard' : 'Luyện gõ'} •{' '}
            {isZhToVi ? 'Trung → Việt' : 'Việt → Trung'}
          </span>
          <span className="text-slate-600">
            Thẻ {currentIndex + 1} / {queue.length}
          </span>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-pink-100">
        <div
          className="h-full rounded-full bg-pink-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* CHẾ ĐỘ 1: LẬT THẺ FLASHCARD 3D */}
      {mode === 'flashcard' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1 text-xs text-slate-500">
            <span>Ngày thêm: {formatDateVN(currentWord.date)}</span>
            <span>
              Đã nhớ: <strong className="text-emerald-600">{correctIds.size}</strong> • Chưa nhớ:{' '}
              <strong className="text-red-500">{wrongIds.size}</strong>
            </span>
          </div>

          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setIsFlipped((prev) => !prev);
            }}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`transform-style-3d relative min-h-[280px] w-full transition-transform duration-500 ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Mặt trước */}
              <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-pink-100 bg-white p-6 text-center shadow-sm shadow-pink-100/60 sm:p-8">
                <span className="mb-3 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-pink-500">
                  Mặt trước • Bấm để lật (Space)
                </span>

                {isZhToVi ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center gap-3">
                      <h2 className="font-hanzi text-5xl font-bold tracking-wide text-slate-900 sm:text-6xl">
                        {currentWord.hanzi}
                      </h2>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakChinese(currentWord.hanzi);
                        }}
                        className="rounded-full bg-pink-100 p-2.5 text-pink-600 transition hover:bg-pink-200"
                        title="Nghe phát âm tiếng Trung"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>
                    </div>
                    {showPinyinOnFront && currentWord.pinyin && (
                      <p className="text-lg font-medium text-pink-600">
                        {currentWord.pinyin}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                      {currentWord.vietnamese}
                    </h2>
                  </div>
                )}
              </div>

              {/* Mặt sau */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-pink-300 bg-pink-50/80 p-6 text-center shadow-sm sm:p-8">
                <span className="mb-3 rounded-full bg-pink-200/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-pink-700">
                  Đáp án
                </span>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-center gap-2.5">
                    <span className="font-hanzi text-4xl font-bold text-slate-900 sm:text-5xl">
                      {currentWord.hanzi}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakChinese(currentWord.hanzi);
                      }}
                      className="rounded-full bg-white p-2 text-pink-600 shadow-sm transition hover:bg-pink-100"
                      title="Nghe phát âm tiếng Trung"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                  </div>

                  {currentWord.pinyin && (
                    <p className="text-lg font-semibold text-pink-600">
                      {currentWord.pinyin}
                    </p>
                  )}

                  <p className="pt-1 text-xl font-bold text-slate-800">
                    {currentWord.vietnamese}
                  </p>

                  {currentWord.note && (
                    <p className="mx-auto max-w-md rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
                      {currentWord.note}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Nút đánh giá Flashcard */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleFlashcardRate(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-pink-200 bg-white px-4 py-3.5 text-sm font-bold text-pink-600 transition hover:bg-pink-100/70"
            >
              <X className="h-5 w-5" />
              Chưa nhớ (Phím 1)
            </button>
            <button
              type="button"
              onClick={() => handleFlashcardRate(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Check className="h-5 w-5" />
              Đã nhớ (Phím 2)
            </button>
          </div>
        </section>
      ) : (
        /* CHẾ ĐỘ 2: LUYỆN GÕ KIỂM TRA ĐÚNG/SAI (GIỐNG ENGLISH-VOCAL-APP) */
        <section className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm shadow-pink-100/60 sm:p-8">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span>Ngày thêm: {formatDateVN(currentWord.date)}</span>
            <span>
              Đúng: <strong className="text-emerald-600">{correctIds.size}</strong> • Sai:{' '}
              <strong className="text-red-500">{wrongIds.size}</strong>
            </span>
          </div>

          {/* Nội dung đề bài */}
          <div className="my-5 rounded-2xl border border-pink-100 bg-pink-50/60 px-5 py-7 text-center">
            {isZhToVi ? (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2.5">
                  <h2 className="font-hanzi text-4xl font-bold tracking-wide text-slate-900 sm:text-5xl">
                    {currentWord.hanzi}
                  </h2>
                  <button
                    type="button"
                    onClick={() => speakChinese(currentWord.hanzi)}
                    className="rounded-full bg-pink-100 p-2 text-pink-600 transition hover:bg-pink-200"
                    title="Nghe phát âm tiếng Trung"
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>
                {showPinyinOnFront && currentWord.pinyin && (
                  <p className="text-base font-medium text-pink-600">
                    {currentWord.pinyin}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-pink-400">
                  Nghĩa Tiếng Việt
                </span>
                <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {currentWord.vietnamese}
                </h2>
              </div>
            )}
          </div>

          {/* Form nhập câu trả lời */}
          <form onSubmit={handleCheck} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">
              {isZhToVi
                ? 'Nhập nghĩa Tiếng Việt:'
                : 'Nhập Chữ Hán hoặc Pinyin (có dấu hay không dấu đều được):'}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  autoFocus
                  value={userInput}
                  onChange={(e) => {
                    setUserInput(e.target.value);
                    if (checkResult !== 'idle') setCheckResult('idle');
                  }}
                  placeholder={
                    isZhToVi
                      ? 'Gõ nghĩa tiếng Việt...'
                      : 'VD: 你好 hoặc ni hao...'
                  }
                  className={`w-full rounded-xl border border-pink-200 py-3 pl-4 text-base outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100 ${
                    isZhToVi ? 'pr-4' : 'font-hanzi pr-11'
                  }`}
                />
                {!isZhToVi && (
                  <button
                    type="button"
                    onClick={() => setIsHandwritingOpen(true)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-pink-500 transition hover:bg-pink-50 hover:text-pink-600"
                    title="Viết tay chữ Hán"
                    aria-label="Mở bảng viết tay chữ Hán"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-pink-500 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-pink-200 transition hover:bg-pink-600"
              >
                Kiểm tra
              </button>
            </div>
          </form>

          {/* Kết quả Đúng / Sai (không tự lộ đáp án) */}
          {checkResult !== 'idle' && (
            <div
              className={`mt-4 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold ${
                checkResult === 'correct'
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {checkResult === 'correct' ? (
                <>
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>Chính xác! Bạn đã trả lời đúng.</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                  <span>
                    Chưa đúng rồi. Bạn có thể thử lại hoặc bấm nút bên dưới để xem đáp án.
                  </span>
                </>
              )}
            </div>
          )}

          {/* Nút bấm mới xem được đáp án */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowAnswer((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-sm font-semibold text-pink-700 transition hover:bg-pink-100"
            >
              {showAnswer ? (
                <>
                  <EyeOff className="h-4 w-4" />
                  Ẩn đáp án
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  {isZhToVi ? 'Xem nghĩa & Pinyin' : 'Xem Chữ Hán & Pinyin'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={goNextCard}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              {currentIndex + 1 >= queue.length ? 'Xem kết quả' : 'Từ tiếp theo'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Khung hiển thị đáp án khi người dùng bấm nút */}
          {showAnswer && (
            <div className="mt-4 rounded-xl border border-pink-200 bg-pink-50/70 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-pink-600">
                {isZhToVi ? 'Đáp án Tiếng Việt & Pinyin' : 'Đáp án Tiếng Trung'}
              </div>
              {isZhToVi ? (
                <div className="mt-1 space-y-1">
                  <p className="text-lg font-bold text-slate-900">
                    {currentWord.vietnamese}
                  </p>
                  {currentWord.pinyin && (
                    <p className="text-sm font-medium text-pink-700">
                      Pinyin: {currentWord.pinyin}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <span className="font-hanzi text-2xl font-bold text-slate-900">
                    {currentWord.hanzi}
                  </span>
                  {currentWord.pinyin && (
                    <span className="rounded-md bg-white px-2.5 py-0.5 text-sm font-medium text-pink-600">
                      {currentWord.pinyin}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => speakChinese(currentWord.hanzi)}
                    className="rounded-full bg-white p-1.5 text-pink-600 shadow-sm hover:bg-pink-100"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Mục ghi chú cho từng từ (dùng chung cho cả 2 chế độ) */}
      <section className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm shadow-pink-100/60">
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor="study-note"
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"
          >
            <StickyNote className="h-4 w-4 text-amber-500" />
            Ghi chú cho từ này
          </label>
          <button
            type="button"
            onClick={handleSaveNote}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            <Save className="h-3.5 w-3.5" />
            {noteSaved ? 'Đã lưu ✓' : 'Lưu ghi chú'}
          </button>
        </div>
        <textarea
          id="study-note"
          rows={2}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          onBlur={() => {
            if (noteDraft.trim() !== currentWord.note) {
              handleSaveNote();
            }
          }}
          placeholder="Thêm âm Hán-Việt, ví dụ câu, bộ thủ hoặc mẹo ghi nhớ..."
          className="w-full rounded-xl border border-slate-200 bg-amber-50/30 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-amber-400 focus:bg-white"
        />
      </section>

      <HandwritingModal
        isOpen={isHandwritingOpen}
        value={userInput}
        onChange={(nextVal) => {
          setUserInput(nextVal);
          if (checkResult !== 'idle') setCheckResult('idle');
        }}
        onClose={() => setIsHandwritingOpen(false)}
        actionLabel="Xong"
      />
    </div>
  );
}
