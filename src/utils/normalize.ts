/**
 * Chuẩn hóa chuỗi để so sánh đáp án thân thiện hơn:
 * - Bỏ khoảng trắng thừa đầu/cuối và gom nhiều khoảng trắng thành 1
 * - Chuyển về chữ thường
 * - Bỏ dấu câu ở cuối (., !, ?, 。, ！, ？)
 */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?。！？]+$/g, '')
    .trim();
}

/**
 * Bỏ dấu thanh điệu trong Pinyin (VD: "nǐ hǎo" -> "ni hao", "lǜ" -> "lu")
 * Giúp người học có thể tìm kiếm hoặc gõ Pinyin không cần bộ gõ dấu thanh.
 */
export function stripPinyinTones(input: string): string {
  return normalizeAnswer(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ü/g, 'u')
    .replace(/v/g, 'u')
    .replace(/\s+/g, '');
}

/**
 * Kiểm tra câu trả lời nghĩa Tiếng Việt có khớp với đáp án chuẩn không.
 * Hỗ trợ nhiều nghĩa ngăn cách bởi dấu phẩy (,), chấm phẩy (;), hoặc dấu gạch chéo (/).
 */
export function isVietnameseAnswerCorrect(userInput: string, expected: string): boolean {
  const normalizedUser = normalizeAnswer(userInput);
  if (!normalizedUser) return false;

  const normalizedExpected = normalizeAnswer(expected);
  if (normalizedUser === normalizedExpected) return true;

  const acceptedParts = expected
    .split(/[,;/]/)
    .map((part) => normalizeAnswer(part))
    .filter(Boolean);

  return acceptedParts.some((part) => part === normalizedUser);
}

/**
 * Kiểm tra câu trả lời Tiếng Trung (chiều Việt -> Trung):
 * Chấp nhận người dùng nhập Chữ Hán (VD: 你好) HOẶC nhập Pinyin (có dấu hoặc không dấu thanh, VD: nǐ hǎo / ni hao / nihao).
 */
export function isChineseAnswerCorrect(
  userInput: string,
  expectedHanzi: string,
  expectedPinyin: string
): boolean {
  const normalizedUser = normalizeAnswer(userInput);
  if (!normalizedUser) return false;

  const hanziParts = expectedHanzi
    .split(/[,;/、]/)
    .map((part) => normalizeAnswer(part).replace(/\s+/g, ''))
    .filter(Boolean);

  const compactUser = normalizedUser.replace(/\s+/g, '');
  if (
    compactUser === normalizeAnswer(expectedHanzi).replace(/\s+/g, '') ||
    hanziParts.some((part) => part === compactUser)
  ) {
    return true;
  }

  if (expectedPinyin.trim()) {
    const userPinyinStripped = stripPinyinTones(userInput);
    const expectedPinyinParts = expectedPinyin
      .split(/[,;/]/)
      .map((part) => stripPinyinTones(part))
      .filter(Boolean);

    if (
      userPinyinStripped === stripPinyinTones(expectedPinyin) ||
      expectedPinyinParts.some((part) => part === userPinyinStripped)
    ) {
      return true;
    }
  }

  return false;
}
