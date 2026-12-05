import { ChangeEvent, useRef, useState } from 'react';
import {
  Cloud,
  Copy,
  Download,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import {
  getSupabaseConfig,
  isEnvSupabaseConfigured,
  saveSupabaseConfig,
} from '../services/storage';
import { ChineseWord } from '../types';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  words: ChineseWord[];
  onImportWords: (imported: ChineseWord[]) => void;
  onSyncNow: () => Promise<void>;
  syncError: string | null;
}

const SUPABASE_SQL = `create table if not exists chinese_words (
  id text primary key,
  date text not null,
  hanzi text not null,
  pinyin text not null default '',
  vietnamese text not null,
  note text default '',
  created_at timestamptz default now()
);

alter table chinese_words enable row level security;

create policy "Allow public access"
  on chinese_words
  for all
  using (true)
  with check (true);`;

export function SyncModal({
  isOpen,
  onClose,
  words,
  onImportWords,
  onSyncNow,
  syncError,
}: SyncModalProps) {
  const existing = getSupabaseConfig();
  const envConfigured = isEnvSupabaseConfigured();

  const [url, setUrl] = useState(existing?.url ?? '');
  const [anonKey, setAnonKey] = useState(existing?.anonKey ?? '');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSaveCloud = async () => {
    saveSupabaseConfig({ url, anonKey });
    setStatusMsg('Đã lưu cấu hình! Đang đồng bộ...');
    await onSyncNow();
    setStatusMsg('Đã đồng bộ xong với Supabase.');
  };

  const handleDisconnect = () => {
    saveSupabaseConfig(null);
    setUrl('');
    setAnonKey('');
    setStatusMsg('Đã ngắt kết nối Cloud. Ứng dụng sẽ lưu trên trình duyệt này.');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(words, null, 2)], {
      type: 'application/json',
    });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `hanzi-daily-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(downloadUrl);
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setStatusMsg('File JSON không hợp lệ.');
          return;
        }
        onImportWords(parsed as ChineseWord[]);
        setStatusMsg(`Đã nhập thành công ${parsed.length} từ!`);
      } catch {
        setStatusMsg('Không thể đọc file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const copySql = async () => {
    await navigator.clipboard.writeText(SUPABASE_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Đồng bộ đa thiết bị & Sao lưu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Supabase Cloud Sync */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-bold text-slate-900">
            Đồng bộ tự động qua Supabase (Miễn phí)
          </h3>
          <p className="text-xs text-slate-600">
            Bạn có thể dùng chung luôn Project Supabase của web tiếng Anh (chỉ cần chạy thêm câu lệnh SQL tạo bảng <code>chinese_words</code> bên dưới) để đồng bộ giữa điện thoại và máy tính.
          </p>

          {envConfigured ? (
            <div className="rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              Đang sử dụng cấu hình Supabase từ biến môi trường (<code>VITE_SUPABASE_URL</code>).
            </div>
          ) : (
            <div className="space-y-2.5">
              <input
                type="url"
                placeholder="Project URL (https://xxxxx.supabase.co)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
              />
              <input
                type="password"
                placeholder="Anon Public Key"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveCloud}
                  disabled={!url.trim() || !anonKey.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:bg-slate-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Lưu & Đồng bộ ngay
                </button>
                {existing && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Ngắt kết nối
                  </button>
                )}
              </div>
            </div>
          )}

          {envConfigured && (
            <button
              type="button"
              onClick={onSyncNow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Đồng bộ lại ngay
            </button>
          )}

          <details className="pt-1 text-xs">
            <summary className="cursor-pointer font-semibold text-rose-700">
              Xem câu lệnh SQL tạo bảng trên Supabase
            </summary>
            <div className="relative mt-2">
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">
                {SUPABASE_SQL}
              </pre>
              <button
                type="button"
                onClick={copySql}
                className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-slate-700 px-2 py-1 text-[11px] text-white hover:bg-slate-600"
              >
                <Copy className="h-3 w-3" />
                {copiedSql ? 'Đã copy' : 'Copy'}
              </button>
            </div>
          </details>
        </div>

        {/* Backup JSON */}
        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-bold text-slate-900">
            Sao lưu & Khôi phục thủ công (File JSON)
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất file JSON ({words.length} từ)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Nhập file JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </div>

        {(statusMsg || syncError) && (
          <div
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
              syncError
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {syncError ?? statusMsg}
          </div>
        )}
      </div>
    </div>
  );
}
