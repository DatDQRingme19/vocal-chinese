import { Cloud, CloudOff, Layers, PlusCircle } from 'lucide-react';
import { AppTab } from '../types';

interface NavbarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  totalWords: number;
  isCloudConnected: boolean;
  isSyncing: boolean;
  onOpenSyncModal: () => void;
}

export function Navbar({
  activeTab,
  onChangeTab,
  totalWords,
  isCloudConnected,
  isSyncing,
  onOpenSyncModal,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-pink-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="font-hanzi flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-pink-600 text-lg font-bold text-white shadow-sm shadow-pink-200">
            汉
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-slate-900">
              HanziDaily
            </h1>
            <p className="text-xs text-pink-500">
              {totalWords} từ đã lưu
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl bg-pink-100/70 p-1">
          <button
            type="button"
            onClick={() => onChangeTab('add')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'add'
                ? 'bg-white text-pink-600 shadow-sm'
                : 'text-pink-900/70 hover:text-pink-700'
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            <span>Thêm từ mới</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('study')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'study'
                ? 'bg-white text-pink-600 shadow-sm'
                : 'text-pink-900/70 hover:text-pink-700'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Học Flashcard</span>
          </button>
        </nav>

        <button
          type="button"
          onClick={onOpenSyncModal}
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
            isCloudConnected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'border-pink-200 bg-white text-pink-700 hover:bg-pink-50'
          }`}
          title="Cấu hình đồng bộ đám mây & Sao lưu JSON"
        >
          {isCloudConnected ? (
            <Cloud className={`h-4 w-4 ${isSyncing ? 'animate-pulse' : ''}`} />
          ) : (
            <CloudOff className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">
            {isSyncing
              ? 'Đang đồng bộ...'
              : isCloudConnected
                ? 'Đã bật Cloud'
                : 'Đồng bộ / Sao lưu'}
          </span>
        </button>
      </div>
    </header>
  );
}
