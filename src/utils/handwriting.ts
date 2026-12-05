export interface HandwritingStroke {
  xs: number[];
  ys: number[];
  ts: number[];
}

export interface RecognizeOptions {
  width: number;
  height: number;
  preContext?: string;
  maxResults?: number;
  language?: 'zh_CN' | 'zh_TW';
  signal?: AbortSignal;
}

const GOOGLE_HANDWRITING_ENDPOINT =
  'https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8';

/**
 * Nhận dạng nét vẽ chữ Hán thông qua Google Input Tools Handwriting API.
 */
export async function recognizeChineseHandwriting(
  strokes: HandwritingStroke[],
  options: RecognizeOptions
): Promise<string[]> {
  if (strokes.length === 0) return [];

  const {
    width,
    height,
    preContext = '',
    maxResults = 10,
    language = 'zh_CN',
    signal,
  } = options;

  const ink = strokes.map((s) => [s.xs, s.ys, s.ts]);

  const payload = {
    options: 'enable_pre_space',
    requests: [
      {
        writing_guide: {
          writing_area_width: Math.round(width),
          writing_area_height: Math.round(height),
        },
        ink,
        pre_context: preContext,
        max_num_results: maxResults,
        language,
      },
    ],
  };

  const response = await fetch(GOOGLE_HANDWRITING_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data: unknown = await response.json();

  if (
    Array.isArray(data) &&
    data[0] === 'SUCCESS' &&
    Array.isArray(data[1]) &&
    Array.isArray(data[1][0]) &&
    Array.isArray(data[1][0][1])
  ) {
    const rawCandidates = data[1][0][1] as unknown[];
    const seen = new Set<string>();
    const results: string[] = [];

    for (const item of rawCandidates) {
      if (typeof item === 'string') {
        const trimmed = item.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          results.push(trimmed);
        }
      }
    }

    return results;
  }

  return [];
}
