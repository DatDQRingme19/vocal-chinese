import { FormEvent, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  Pencil,
  Plus,
  Search,
  StickyNote,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { ChineseWord } from '../types';
import { formatDateVN, getTodayDateString } from '../utils/dates';
import { stripPinyinTones } from '../utils/normalize';
import { speakChinese } from '../utils/speech';
import { HandwritingModal } from './HandwritingModal';

interface AddWordViewProps {
  words: ChineseWord[];
  onAddWord: (word: Omit<ChineseWord, 'id' | 'createdAt'>) => void;
  onUpdateWord: (word: ChineseWord) => void;
  onDeleteWord: (id: string) => void;
}

export function AddWordView({
  words,
  onAddWord,
  onUpdateWord,
  onDeleteWord,
}: AddWordViewProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [hanzi, setHanzi] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [vietnamese, setVietnamese] = useState('');
  const [note, setNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ChineseWord | null>(null);
  const [handwritingTarget, setHandwritingTarget] = useState<
    'add' | 'search' | 'edit' | null
  >(null);

  const dateCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of words) {
      map.set(w.date, (map.get(w.date) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [words]);

  const wordsForDate = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qStripped = stripPinyinTones(q);
    return words
      .filter((w) => {
        if (q) {
          return (
            w.hanzi.toLowerCase().includes(q) ||
            w.pinyin.toLowerCase().includes(q) ||
            stripPinyinTones(w.pinyin).includes(qStripped) ||
            w.vietnamese.toLowerCase().includes(q) ||
            w.note.toLowerCase().includes(q)
          );
        }
        return w.date === selectedDate;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [words, selectedDate, searchQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!hanzi.trim() && !pinyin.trim() && !vietnamese.trim() && !note.trim()) return;

    onAddWord({
      date: selectedDate,
      hanzi: hanzi.trim(),
      pinyin: pinyin.trim(),
      vietnamese: vietnamese.trim(),
      note: note.trim(),
    });

    setHanzi('');
    setPinyin('');
    setVietnamese('');
    setNote('');
  };

  const startEdit = (word: ChineseWord) => {
    setEditingId(word.id);
    setEditDraft({ ...word });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  const saveEdit = () => {
    if (
      !editDraft ||
      (!editDraft.hanzi.trim() &&
        !editDraft.pinyin.trim() &&
        !editDraft.vietnamese.trim() &&
        !editDraft.note.trim())
    ) {
      return;
    }
    onUpdateWord({
      ...editDraft,
      hanzi: editDraft.hanzi.trim(),
      pinyin: editDraft.pinyin.trim(),
      vietnamese: editDraft.vietnamese.trim(),
      note: editDraft.note.trim(),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  return (
    <div className="space-y-6">
      {/* Form thêm từ mới */}
      <section className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm shadow-pink-100/60 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Thêm từ tiếng Trung theo ngày
            </h2>
            <p className="text-sm text-slate-500">
              Nhập chữ Hán, phiên âm Pinyin và nghĩa Tiếng Việt (nhiều nghĩa cách nhau bằng dấu phẩy).
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50/70 px-3 py-2">
            <Calendar className="h-4 w-4 text-pink-500" />
            <label htmlFor="word-date" className="text-xs font-medium text-pink-700">
              Ngày:
            </label>
            <input
              id="word-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-sm font-semibold text-slate-900 outline-none"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tiếng Trung (Chữ Hán)
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="VD: 你好, 学习"
                  value={hanzi}
                  onChange={(e) => setHanzi(e.target.value)}
                  className="font-hanzi w-full rounded-xl border border-pink-200 py-2.5 pr-11 pl-3.5 text-base outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
                />
                <button
                  type="button"
                  onClick={() => setHandwritingTarget('add')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-pink-500 transition hover:bg-pink-50 hover:text-pink-600"
                  title="Viết tay chữ Hán"
                  aria-label="Mở bảng viết tay chữ Hán"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Pinyin
              </label>
              <input
                type="text"
                placeholder="VD: nǐ hǎo, xué xí"
                value={pinyin}
                onChange={(e) => setPinyin(e.target.value)}
                className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Nghĩa Tiếng Việt
              </label>
              <input
                type="text"
                placeholder="VD: xin chào / học tập, học"
                value={vietnamese}
                onChange={(e) => setVietnamese(e.target.value)}
                className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Ghi chú (tùy chọn)
              </label>
              <input
                type="text"
                placeholder="VD: Hán-Việt, ví dụ câu, bộ thủ..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-pink-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-pink-200 transition hover:bg-pink-600 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Lưu từ mới
            </button>
          </div>
        </form>
      </section>

      {/* Các ngày đã có từ */}
      {dateCounts.length > 0 && (
        <section className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-pink-700/70">
            Ngày đã thêm:
          </span>
          {dateCounts.slice(0, 12).map(([date, count]) => {
            const active = !searchQuery.trim() && date === selectedDate;
            return (
              <button
                key={date}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDate(date);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-pink-500 text-white shadow-sm shadow-pink-200'
                    : 'border border-pink-200 bg-white text-slate-700 hover:border-pink-400 hover:text-pink-600'
                }`}
              >
                {formatDateVN(date)}{' '}
                <span className={active ? 'text-pink-100' : 'text-pink-400'}>
                  ({count})
                </span>
              </button>
            );
          })}
        </section>
      )}

      {/* Danh sách từ */}
      <section className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm shadow-pink-100/60 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">
            {searchQuery.trim()
              ? `Kết quả tìm kiếm (${wordsForDate.length})`
              : `Danh sách từ ngày ${formatDateVN(selectedDate)} (${wordsForDate.length})`}
          </h3>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pink-400" />
            <input
              type="text"
              placeholder="Tìm chữ Hán, Pinyin hoặc nghĩa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-pink-50/50 py-2 pr-10 pl-9 text-sm outline-none transition focus:border-pink-400 focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setHandwritingTarget('search')}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-lg p-1.5 text-pink-500 transition hover:bg-pink-100/80 hover:text-pink-600"
              title="Tìm bằng viết tay chữ Hán"
              aria-label="Mở bảng viết tay để tìm kiếm"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {wordsForDate.length === 0 ? (
          <div className="rounded-xl border border-dashed border-pink-200 bg-pink-50/40 py-10 text-center text-sm text-slate-500">
            {searchQuery.trim()
              ? 'Không tìm thấy từ nào khớp với từ khóa.'
              : 'Chưa có từ nào trong ngày này. Hãy thêm từ đầu tiên ở khung phía trên!'}
          </div>
        ) : (
          <ul className="divide-y divide-pink-100">
            {wordsForDate.map((word) => {
              const isEditing = editingId === word.id && editDraft;
              if (isEditing) {
                return (
                  <li key={word.id} className="space-y-3 py-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="relative">
                        <input
                          type="text"
                          value={editDraft.hanzi}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, hanzi: e.target.value })
                          }
                          placeholder="Tiếng Trung (Chữ Hán)"
                          className="font-hanzi w-full rounded-lg border border-pink-200 py-2 pr-9 pl-3 text-sm outline-none focus:border-pink-400"
                        />
                        <button
                          type="button"
                          onClick={() => setHandwritingTarget('edit')}
                          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1 text-pink-500 transition hover:bg-pink-50 hover:text-pink-600"
                          title="Viết tay chữ Hán"
                          aria-label="Mở bảng viết tay chữ Hán"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={editDraft.pinyin}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, pinyin: e.target.value })
                        }
                        placeholder="Pinyin"
                        className="rounded-lg border border-pink-200 px-3 py-2 text-sm outline-none focus:border-pink-400"
                      />
                      <input
                        type="text"
                        value={editDraft.vietnamese}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, vietnamese: e.target.value })
                        }
                        placeholder="Nghĩa Tiếng Việt"
                        className="rounded-lg border border-pink-200 px-3 py-2 text-sm outline-none focus:border-pink-400"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="date"
                        value={editDraft.date}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, date: e.target.value })
                        }
                        className="rounded-lg border border-pink-200 px-3 py-2 text-sm outline-none focus:border-pink-400"
                      />
                      <input
                        type="text"
                        value={editDraft.note}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, note: e.target.value })
                        }
                        placeholder="Ghi chú"
                        className="flex-1 rounded-lg border border-pink-200 px-3 py-2 text-sm outline-none focus:border-pink-400"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Lưu
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" /> Hủy
                        </button>
                      </div>
                    </div>
                  </li>
                );
              }

              return (
                <li
                  key={word.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {word.hanzi && (
                        <span className="font-hanzi text-xl font-bold text-slate-900">
                          {word.hanzi}
                        </span>
                      )}
                      {word.pinyin && (
                        <span className="rounded-md bg-pink-50 px-2 py-0.5 text-xs font-medium text-pink-600">
                          {word.pinyin}
                        </span>
                      )}
                      {word.hanzi && (
                        <button
                          type="button"
                          onClick={() => speakChinese(word.hanzi)}
                          className="rounded-full p-1 text-pink-400 transition hover:bg-pink-50 hover:text-pink-600"
                          title="Nghe phát âm tiếng Trung"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                      {searchQuery.trim() && (
                        <span className="text-xs text-slate-400">
                          • {formatDateVN(word.date)}
                        </span>
                      )}
                    </div>
                    {word.vietnamese && (
                      <p className="text-sm text-slate-700">{word.vietnamese}</p>
                    )}
                    {word.note && (
                      <p className="flex items-center gap-1.5 text-xs text-amber-700">
                        <StickyNote className="h-3.5 w-3.5 shrink-0" />
                        <span>{word.note}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(word)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-pink-50 hover:text-pink-600"
                      title="Chỉnh sửa"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWord(word.id)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      title="Xóa từ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <HandwritingModal
        isOpen={handwritingTarget !== null}
        value={
          handwritingTarget === 'add'
            ? hanzi
            : handwritingTarget === 'search'
              ? searchQuery
              : handwritingTarget === 'edit' && editDraft
                ? editDraft.hanzi
                : ''
        }
        onChange={(nextVal) => {
          if (handwritingTarget === 'add') {
            setHanzi(nextVal);
          } else if (handwritingTarget === 'search') {
            setSearchQuery(nextVal);
          } else if (handwritingTarget === 'edit' && editDraft) {
            setEditDraft({ ...editDraft, hanzi: nextVal });
          }
        }}
        onClose={() => setHandwritingTarget(null)}
        actionLabel={handwritingTarget === 'search' ? 'Tìm kiếm' : 'Xong'}
      />
    </div>
  );
}
