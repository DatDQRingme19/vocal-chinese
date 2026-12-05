import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CalendarDays,
  CalendarRange,
  Eye,
  Keyboard,
  Layers,
  Play,
  Shuffle,
} from 'lucide-react';
import {
  ChineseWord,
  DateFilterMode,
  StudyDirection,
  StudyMode,
} from '../types';
import {
  formatDateVN,
  getDaysAgoDateString,
  getTodayDateString,
  shuffleArray,
} from '../utils/dates';

export interface StudyConfig {
  mode: StudyMode;
  direction: StudyDirection;
  showPinyinOnFront: boolean;
}

interface StudySetupProps {
  words: ChineseWord[];
  onStartStudy: (selectedWords: ChineseWord[], config: StudyConfig) => void;
}

export function StudySetup({ words, onStartStudy }: StudySetupProps) {
  const [filterMode, setFilterMode] = useState<DateFilterMode>('single');
  const [singleDate, setSingleDate] = useState<string>(getTodayDateString());
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [rangeStart, setRangeStart] = useState<string>(getDaysAgoDateString(7));
  const [rangeEnd, setRangeEnd] = useState<string>(getTodayDateString());
  const [mode, setMode] = useState<StudyMode>('flashcard');
  const [direction, setDirection] = useState<StudyDirection>('zh-to-vi');
  const [showPinyinOnFront, setShowPinyinOnFront] = useState<boolean>(true);
  const [shuffle, setShuffle] = useState<boolean>(true);

  const availableDates = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of words) {
      map.set(w.date, (map.get(w.date) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [words]);

  const matchingWords = useMemo(() => {
    if (filterMode === 'single') {
      return words.filter((w) => w.date === singleDate);
    }
    if (filterMode === 'multiple') {
      const set = new Set(selectedDates);
      return words.filter((w) => set.has(w.date));
    }
    return words.filter((w) => {
      if (rangeStart && w.date < rangeStart) return false;
      if (rangeEnd && w.date > rangeEnd) return false;
      return true;
    });
  }, [words, filterMode, singleDate, selectedDates, rangeStart, rangeEnd]);

  const toggleDate = (date: string) => {
    setSelectedDates((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
  };

  const handleStart = () => {
    if (matchingWords.length === 0) return;
    const list = shuffle ? shuffleArray(matchingWords) : [...matchingWords];
    onStartStudy(list, { mode, direction, showPinyinOnFront });
  };

  return (
    <div className="space-y-6">
      {/* 1. Chọn phạm vi ngày */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-1 text-lg font-bold text-slate-900">
          1. Chọn phạm vi từ cần học
        </h2>
        <p className="mb-4 text-sm text-slate-500">
          Ôn tập theo 1 ngày cụ thể, chọn nhiều ngày tùy ý, hoặc theo một khoảng thời gian.
        </p>

        <div className="mb-5 grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setFilterMode('single')}
            className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition ${
              filterMode === 'single'
                ? 'border-rose-600 bg-rose-50/70 text-rose-900 ring-1 ring-rose-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Calendar className="h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-semibold">Theo 1 ngày</div>
              <div className="text-xs text-slate-500">Ôn từ của một ngày</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('multiple')}
            className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition ${
              filterMode === 'multiple'
                ? 'border-rose-600 bg-rose-50/70 text-rose-900 ring-1 ring-rose-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarDays className="h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-semibold">Các ngày được chọn</div>
              <div className="text-xs text-slate-500">Tích chọn nhiều ngày</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('range')}
            className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition ${
              filterMode === 'range'
                ? 'border-rose-600 bg-rose-50/70 text-rose-900 ring-1 ring-rose-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarRange className="h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-semibold">Khoảng thời gian</div>
              <div className="text-xs text-slate-500">Từ ngày ... đến ngày ...</div>
            </div>
          </button>
        </div>

        {/* Chi tiết từng chế độ chọn ngày */}
        {filterMode === 'single' && (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-medium text-slate-700">
                Chọn ngày:
              </label>
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-rose-500"
              />
            </div>

            {availableDates.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-slate-500">Chọn nhanh:</span>
                {availableDates.slice(0, 10).map(([date, count]) => (
                  <button
                    key={date}
                    type="button"
                    onClick={() => setSingleDate(date)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      singleDate === date
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-rose-300'
                    }`}
                  >
                    {formatDateVN(date)} ({count})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {filterMode === 'multiple' && (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Chọn các ngày muốn học ({selectedDates.length} ngày):
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedDates(availableDates.map(([date]) => date))
                  }
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Chọn tất cả
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedDates([])}
                  className="text-xs font-medium text-slate-500 hover:underline"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {availableDates.length === 0 ? (
              <p className="text-sm text-slate-500">
                Bạn chưa thêm từ nào. Hãy qua tab "Thêm từ mới" để tạo dữ liệu trước.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availableDates.map(([date, count]) => {
                  const checked = selectedDates.includes(date);
                  return (
                    <button
                      key={date}
                      type="button"
                      onClick={() => toggleDate(date)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        checked
                          ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-rose-300'
                      }`}
                    >
                      {formatDateVN(date)}{' '}
                      <span className={checked ? 'text-rose-200' : 'text-slate-400'}>
                        • {count} từ
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {filterMode === 'range' && (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700">Từ ngày:</label>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-rose-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700">Đến ngày:</label>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Nhanh:</span>
              <button
                type="button"
                onClick={() => {
                  setRangeStart(getDaysAgoDateString(6));
                  setRangeEnd(getTodayDateString());
                }}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-300"
              >
                7 ngày qua
              </button>
              <button
                type="button"
                onClick={() => {
                  setRangeStart(getDaysAgoDateString(29));
                  setRangeEnd(getTodayDateString());
                }}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-300"
              >
                30 ngày qua
              </button>
              <button
                type="button"
                onClick={() => {
                  setRangeStart('');
                  setRangeEnd('');
                }}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-300"
              >
                Tất cả các ngày
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Chọn hình thức & chiều học */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          2. Chọn chế độ học
        </h2>

        {/* Hình thức học: Flashcard lật thẻ vs Luyện gõ */}
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode('flashcard')}
            className={`rounded-xl border p-4 text-left transition ${
              mode === 'flashcard'
                ? 'border-rose-600 bg-rose-50/70 ring-1 ring-rose-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Layers className="h-4 w-4 text-rose-600" />
              Lật thẻ Flashcard (3D)
            </div>
            <p className="text-xs text-slate-600">
              Xem mặt trước → Bấm thẻ (hoặc phím Space) để lật xem Pinyin & nghĩa → Đánh dấu Đã nhớ / Chưa nhớ.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode('typing')}
            className={`rounded-xl border p-4 text-left transition ${
              mode === 'typing'
                ? 'border-rose-600 bg-rose-50/70 ring-1 ring-rose-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Keyboard className="h-4 w-4 text-rose-600" />
              Luyện gõ (Kiểm tra Đúng/Sai)
            </div>
            <p className="text-xs text-slate-600">
              Nhập câu trả lời → Kiểm tra Đúng/Sai → Chỉ hiện đáp án khi bấm nút xem (hỗ trợ gõ cả Chữ Hán hoặc Pinyin không dấu).
            </p>
          </button>
        </div>

        {/* Chiều học */}
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setDirection('zh-to-vi')}
            className={`rounded-xl border p-3.5 text-left transition ${
              direction === 'zh-to-vi'
                ? 'border-rose-600 bg-rose-50/50 ring-1 ring-rose-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="mb-0.5 flex items-center gap-2 text-sm font-bold text-slate-900">
              <ArrowLeftRight className="h-4 w-4 text-rose-600" />
              Tiếng Trung → Tiếng Việt
            </div>
            <p className="text-xs text-slate-600">
              Mặt trước hiện Chữ Hán (+ Pinyin tùy chọn) → Nhớ / nhập nghĩa Tiếng Việt.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setDirection('vi-to-zh')}
            className={`rounded-xl border p-3.5 text-left transition ${
              direction === 'vi-to-zh'
                ? 'border-rose-600 bg-rose-50/50 ring-1 ring-rose-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="mb-0.5 flex items-center gap-2 text-sm font-bold text-slate-900">
              <ArrowLeftRight className="h-4 w-4 text-rose-600" />
              Tiếng Việt → Tiếng Trung
            </div>
            <p className="text-xs text-slate-600">
              Mặt trước hiện nghĩa Tiếng Việt → Nhớ / nhập Chữ Hán hoặc Pinyin.
            </p>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={shuffle}
                onChange={(e) => setShuffle(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-rose-600"
              />
              <Shuffle className="h-4 w-4 text-slate-400" />
              <span>Trộn ngẫu nhiên</span>
            </label>

            {direction === 'zh-to-vi' && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={showPinyinOnFront}
                  onChange={(e) => setShowPinyinOnFront(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-rose-600"
                />
                <Eye className="h-4 w-4 text-slate-400" />
                <span>Hiện Pinyin ở mặt trước</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">
              Tìm thấy{' '}
              <strong className="text-rose-700">{matchingWords.length}</strong> từ
            </span>
            <button
              type="button"
              disabled={matchingWords.length === 0}
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Play className="h-4 w-4 fill-current" />
              Bắt đầu học
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
