import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ChineseWord, SupabaseConfig } from '../types';

const WORDS_STORAGE_KEY = 'hanzi_daily_words_v1';
const SUPABASE_CONFIG_KEY = 'hanzi_daily_supabase_config_v1';

interface SupabaseRow {
  id: string;
  date: string;
  hanzi: string;
  pinyin: string;
  vietnamese: string;
  note: string | null;
  created_at: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }

  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseConfig;
    if (parsed.url?.trim() && parsed.anonKey?.trim()) {
      return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
    }
  } catch {
    return null;
  }
  return null;
}

export function isEnvSupabaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL?.trim() &&
      import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
  );
}

export function saveSupabaseConfig(config: SupabaseConfig | null): void {
  if (!config || !config.url.trim() || !config.anonKey.trim()) {
    localStorage.removeItem(SUPABASE_CONFIG_KEY);
    return;
  }
  localStorage.setItem(
    SUPABASE_CONFIG_KEY,
    JSON.stringify({
      url: config.url.trim(),
      anonKey: config.anonKey.trim(),
    })
  );
}

function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.anonKey);
}

export function loadLocalWords(): ChineseWord[] {
  try {
    const raw = localStorage.getItem(WORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as ChineseWord[];
  } catch {
    return [];
  }
}

export function saveLocalWords(words: ChineseWord[]): void {
  localStorage.setItem(WORDS_STORAGE_KEY, JSON.stringify(words));
}

function rowToWord(row: SupabaseRow): ChineseWord {
  return {
    id: row.id,
    date: row.date,
    hanzi: row.hanzi ?? '',
    pinyin: row.pinyin ?? '',
    vietnamese: row.vietnamese ?? '',
    note: row.note ?? '',
    createdAt: row.created_at,
  };
}

function wordToRow(word: ChineseWord): SupabaseRow {
  return {
    id: word.id,
    date: word.date,
    hanzi: word.hanzi,
    pinyin: word.pinyin,
    vietnamese: word.vietnamese,
    note: word.note,
    created_at: word.createdAt,
  };
}

export async function fetchWordsFromCloud(): Promise<{
  words: ChineseWord[] | null;
  error: string | null;
}> {
  const client = getSupabaseClient();
  if (!client) return { words: null, error: null };

  const { data, error } = await client
    .from('chinese_words')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { words: null, error: error.message };
  }

  const words = (data as SupabaseRow[]).map(rowToWord);
  saveLocalWords(words);
  return { words, error: null };
}

export async function upsertWordToCloud(word: ChineseWord): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { error } = await client
    .from('chinese_words')
    .upsert(wordToRow(word), { onConflict: 'id' });

  return error ? error.message : null;
}

export async function deleteWordFromCloud(id: string): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { error } = await client.from('chinese_words').delete().eq('id', id);
  return error ? error.message : null;
}

export async function pushAllWordsToCloud(words: ChineseWord[]): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return 'Chưa cấu hình Supabase.';
  if (words.length === 0) return null;

  const { error } = await client
    .from('chinese_words')
    .upsert(words.map(wordToRow), { onConflict: 'id' });

  return error ? error.message : null;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
