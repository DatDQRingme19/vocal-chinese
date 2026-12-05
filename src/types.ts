export interface ChineseWord {
  id: string;
  date: string; // YYYY-MM-DD
  hanzi: string; // Tiếng Trung (Chữ Hán), VD: 你好
  pinyin: string; // Pinyin, VD: nǐ hǎo
  vietnamese: string; // Nghĩa Tiếng Việt, VD: xin chào
  note: string; // Ghi chú, ví dụ câu, Hán-Việt...
  createdAt: string; // ISO string
}

export type StudyMode = 'flashcard' | 'typing';

export type StudyDirection = 'zh-to-vi' | 'vi-to-zh';

export type DateFilterMode = 'single' | 'multiple' | 'range';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export type AppTab = 'add' | 'study';
