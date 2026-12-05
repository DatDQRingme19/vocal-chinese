import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Delete,
  Loader2,
  Trash2,
  Undo2,
  WifiOff,
} from 'lucide-react';
import {
  HandwritingStroke,
  recognizeChineseHandwriting,
} from '../utils/handwriting';

interface HandwritingModalProps {
  isOpen: boolean;
  value: string;
  onChange: (nextValue: string) => void;
  onClose: () => void;
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const STROKE_COLORS = ['#b91c1c', '#1e3a5f']; // Đỏ & Xanh đậm xen kẽ giống ảnh mẫu
const STROKE_WIDTH = 5;

function drawStrokesOnCanvas(
  canvas: HTMLCanvasElement,
  strokes: HandwritingStroke[],
  activeStroke: HandwritingStroke | null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.width / dpr;
  const height = canvas.height / dpr;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  // Vẽ lưới chữ thập mờ hỗ trợ căn chữ Hán
  ctx.save();
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(width / 2, 12);
  ctx.lineTo(width / 2, height - 12);
  ctx.moveTo(12, height / 2);
  ctx.lineTo(width - 12, height / 2);
  ctx.stroke();
  ctx.restore();

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = STROKE_WIDTH;

  allStrokes.forEach((stroke, index) => {
    const { xs, ys } = stroke;
    if (xs.length === 0) return;

    const color = STROKE_COLORS[index % STROKE_COLORS.length];
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    if (xs.length === 1) {
      ctx.beginPath();
      ctx.arc(xs[0], ys[0], STROKE_WIDTH / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(xs[0], ys[0]);

    for (let i = 1; i < xs.length - 1; i++) {
      const midX = (xs[i] + xs[i + 1]) / 2;
      const midY = (ys[i] + ys[i + 1]) / 2;
      ctx.quadraticCurveTo(xs[i], ys[i], midX, midY);
    }

    const last = xs.length - 1;
    ctx.lineTo(xs[last], ys[last]);
    ctx.stroke();
  });

  ctx.restore();
}

export function HandwritingModal({
  isOpen,
  value,
  onChange,
  onClose,
  title = 'Nhận dạng nét vẽ',
  actionLabel = 'Xong',
  onAction,
}: HandwritingModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [strokes, setStrokes] = useState<HandwritingStroke[]>([]);
  const activeStrokeRef = useRef<HandwritingStroke | null>(null);
  const strokeStartTimeRef = useRef<number>(0);
  const isDrawingRef = useRef<boolean>(false);
  const activePointerIdRef = useRef<number | null>(null);

  const [candidates, setCandidates] = useState<string[]>([]);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const redraw = useCallback(
    (nextStrokes: HandwritingStroke[], currentStroke: HandwritingStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      drawStrokesOnCanvas(canvas, nextStrokes, currentStroke);
    },
    []
  );

  // Đồng bộ kích thước canvas theo container và DPR
  useEffect(() => {
    if (!isOpen) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      drawStrokesOnCanvas(canvas, strokes, activeStrokeRef.current);
    };

    resizeCanvas();

    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [isOpen, strokes]);

  // Vẽ lại khi danh sách nét thay đổi
  useEffect(() => {
    if (!isOpen) return;
    redraw(strokes, activeStrokeRef.current);
  }, [isOpen, strokes, redraw]);

  // Reset trạng thái khi đóng modal
  useEffect(() => {
    if (!isOpen) {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      abortControllerRef.current?.abort();
      setStrokes([]);
      activeStrokeRef.current = null;
      isDrawingRef.current = false;
      activePointerIdRef.current = null;
      setCandidates([]);
      setIsRecognizing(false);
      setErrorMsg(null);
    }
  }, [isOpen]);

  // Đóng khi nhấn Escape & khóa scroll nền
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Gọi API nhận dạng mỗi khi strokes thay đổi
  const triggerRecognize = useCallback(
    (nextStrokes: HandwritingStroke[]) => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      abortControllerRef.current?.abort();

      if (nextStrokes.length === 0) {
        setCandidates([]);
        setIsRecognizing(false);
        setErrorMsg(null);
        return;
      }

      debounceTimerRef.current = window.setTimeout(async () => {
        const container = containerRef.current;
        const width = container?.clientWidth || 320;
        const height = container?.clientHeight || 280;

        const controller = new AbortController();
        abortControllerRef.current = controller;

        setIsRecognizing(true);
        setErrorMsg(null);

        try {
          const results = await recognizeChineseHandwriting(nextStrokes, {
            width,
            height,
            preContext: value.slice(-5),
            maxResults: 10,
            signal: controller.signal,
          });
          setCandidates(results);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
          setErrorMsg('Không thể kết nối nhận dạng. Hãy kiểm tra kết nối mạng.');
        } finally {
          if (abortControllerRef.current === controller) {
            setIsRecognizing(false);
          }
        }
      }, 180);
    },
    [value]
  );

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }

    const { x, y } = getCanvasPoint(e);
    const now = Date.now();
    if (strokes.length === 0) {
      strokeStartTimeRef.current = now;
    }

    const newStroke: HandwritingStroke = {
      xs: [x],
      ys: [y],
      ts: [now - strokeStartTimeRef.current],
    };

    isDrawingRef.current = true;
    activePointerIdRef.current = e.pointerId;
    activeStrokeRef.current = newStroke;

    // Hủy timer nhận dạng cũ nếu người dùng đang viết nét tiếp theo
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    redraw(strokes, newStroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    const active = activeStrokeRef.current;
    if (!active) return;

    e.preventDefault();
    const { x, y } = getCanvasPoint(e);
    const lastX = active.xs[active.xs.length - 1];
    const lastY = active.ys[active.ys.length - 1];

    // Bỏ qua điểm trùng quá sát để dữ liệu gọn hơn
    if (Math.hypot(x - lastX, y - lastY) < 2) return;

    active.xs.push(x);
    active.ys.push(y);
    active.ts.push(Date.now() - strokeStartTimeRef.current);

    redraw(strokes, active);
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;

    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    const finished = activeStrokeRef.current;
    isDrawingRef.current = false;
    activePointerIdRef.current = null;
    activeStrokeRef.current = null;

    if (finished && finished.xs.length > 0) {
      const nextStrokes = [...strokes, finished];
      setStrokes(nextStrokes);
      triggerRecognize(nextStrokes);
    }
  };

  const handleClearCanvas = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    abortControllerRef.current?.abort();
    activeStrokeRef.current = null;
    isDrawingRef.current = false;
    setStrokes([]);
    setCandidates([]);
    setIsRecognizing(false);
    setErrorMsg(null);
  };

  const handleUndoStroke = () => {
    if (strokes.length === 0) return;
    const nextStrokes = strokes.slice(0, -1);
    setStrokes(nextStrokes);
    triggerRecognize(nextStrokes);
  };

  const handleSelectCandidate = (char: string) => {
    onChange(value + char);
    handleClearCanvas();
  };

  const handleBackspace = () => {
    if (!value) return;
    // Xóa đúng 1 ký tự Unicode (hỗ trợ cả chữ Hán mở rộng surrogate pairs)
    const chars = Array.from(value);
    chars.pop();
    onChange(chars.join(''));
  };

  const handlePrimaryAction = () => {
    if (onAction) {
      onAction();
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Thanh kéo nhỏ trên cùng */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header: Tiêu đề + Xong */}
        <div className="flex items-center justify-between px-5 pt-1 pb-2.5">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {value && (
              <p className="mt-0.5 truncate text-xs text-slate-500">
                Đã nhập:{' '}
                <span className="font-hanzi text-sm font-semibold text-pink-600">
                  {value}
                </span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            Xong
          </button>
        </div>

        {/* Thanh gợi ý chữ Hán */}
        <div className="min-h-[54px] border-y border-slate-100 bg-slate-50/70 px-3 py-1.5">
          {errorMsg ? (
            <div className="flex h-10 items-center justify-center gap-2 text-xs text-red-500">
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : candidates.length > 0 ? (
            <div className="flex items-center overflow-x-auto py-0.5">
              {candidates.map((cand, idx) => (
                <button
                  key={`${cand}-${idx}`}
                  type="button"
                  onClick={() => handleSelectCandidate(cand)}
                  className={`font-hanzi relative shrink-0 rounded-xl px-3.5 py-1.5 text-2xl transition active:scale-95 ${
                    idx === 0
                      ? 'bg-pink-50 font-bold text-pink-700 hover:bg-pink-100'
                      : 'text-slate-800 hover:bg-slate-200/70'
                  }`}
                  title={`Chèn "${cand}"`}
                >
                  {cand}
                  {idx < candidates.length - 1 && (
                    <span className="pointer-events-none absolute top-2 right-0 bottom-2 w-px bg-slate-200" />
                  )}
                </button>
              ))}
              {isRecognizing && (
                <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin text-pink-400" />
              )}
            </div>
          ) : (
            <div className="flex h-10 items-center justify-center gap-2 text-xs text-slate-400">
              {isRecognizing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-pink-400" />
                  <span>Đang nhận dạng nét vẽ...</span>
                </>
              ) : (
                <span>Vẽ chữ Hán vào khung bên dưới, sau đó chọn chữ gợi ý</span>
              )}
            </div>
          )}
        </div>

        {/* Khung vẽ Canvas */}
        <div
          ref={containerRef}
          className="relative h-64 w-full bg-white select-none sm:h-72"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="h-full w-full cursor-crosshair touch-none"
          />
          {strokes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="font-hanzi text-6xl font-light text-slate-100 select-none">
                写
              </span>
            </div>
          )}
        </div>

        {/* Thanh công cụ dưới cùng (giống ảnh mẫu) */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-4">
          {/* Hoàn tác 1 nét */}
          <button
            type="button"
            onClick={handleUndoStroke}
            disabled={strokes.length === 0}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
            title="Hoàn tác nét vừa vẽ"
          >
            <Undo2 className="h-5 w-5" />
          </button>

          {/* Nút chính + Backspace */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-pink-500 px-6 text-sm font-semibold text-white shadow-sm shadow-pink-200 transition hover:bg-pink-600 active:scale-[0.98]"
            >
              <Check className="h-4 w-4" />
              {actionLabel}
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              disabled={!value}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-100 text-pink-700 transition hover:bg-pink-200 disabled:cursor-not-allowed disabled:opacity-40"
              title="Xóa 1 ký tự đã nhập"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          {/* Xóa bảng vẽ */}
          <button
            type="button"
            onClick={handleClearCanvas}
            disabled={strokes.length === 0}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
            title="Xóa toàn bộ nét vẽ"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
