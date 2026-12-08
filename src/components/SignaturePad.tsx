import React, { useRef, useState, useEffect } from 'react';
import { RotateCcw, Trash2, Check, PenTool } from 'lucide-react';

interface SignaturePadProps {
  onSignatureChange: (dataUrl: string | null) => void;
  required?: boolean;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  onSignatureChange,
  required = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [penColor, setPenColor] = useState('#16325B'); // Default academic navy ink
  const [lineWidth] = useState(2.5);
  const historyRef = useRef<ImageData[]>([]);

  // Setup canvas resolution and context safely
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const setupCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const cssWidth = Math.max(Math.floor(rect.width), 280);
      const cssHeight = Math.max(Math.floor(rect.height), 160);

      const targetWidth = cssWidth * dpr;
      const targetHeight = cssHeight * dpr;

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = penColor;
        ctx.lineWidth = lineWidth;

        try {
          if (canvas.width > 0 && canvas.height > 0) {
            historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
          }
        } catch {
          historyRef.current = [];
        }
      }
    };

    setupCanvas();

    const resizeObserver = new ResizeObserver(() => {
      setupCanvas();
    });

    resizeObserver.observe(canvas);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Update stroke styles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = lineWidth;
  }, [penColor, lineWidth]);

  const getCoordinates = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else if ('clientX' in e) {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
    return { x: 0, y: 0 };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();

    if (isEmpty) {
      setIsEmpty(false);
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      if (canvas.width > 0 && canvas.height > 0) {
        historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
        if (historyRef.current.length > 15) {
          historyRef.current.shift();
        }
      }
    } catch (e) {
      console.warn('Could not save history:', e);
    }

    try {
      const dataUrl = canvas.toDataURL('image/png');
      onSignatureChange(dataUrl);
    } catch (e) {
      console.warn('Could not export signature:', e);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    try {
      if (canvas.width > 0 && canvas.height > 0) {
        historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
      } else {
        historyRef.current = [];
      }
    } catch {
      historyRef.current = [];
    }
    setIsEmpty(true);
    onSignatureChange(null);
  };

  const handleUndo = () => {
    if (historyRef.current.length <= 1) {
      clearCanvas();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    historyRef.current.pop();
    const previousState = historyRef.current[historyRef.current.length - 1];
    if (previousState) {
      try {
        ctx.putImageData(previousState, 0, 0);
      } catch (e) {
        console.warn('Undo putImageData failed:', e);
      }
    }

    if (historyRef.current.length <= 1) {
      setIsEmpty(true);
      onSignatureChange(null);
    } else {
      try {
        onSignatureChange(canvas.toDataURL('image/png'));
      } catch {
        onSignatureChange(null);
      }
    }
  };

  return (
    <div className="w-full" data-required={required}>
      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--border-default)]">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
            <PenTool className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
            <span>สีหมึก:</span>
          </span>
          <button
            type="button"
            id="pen-blue"
            onClick={() => setPenColor('#16325B')}
            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
              penColor === '#16325B'
                ? 'border-[var(--text-primary)] ring-2 ring-[var(--accent-border)]'
                : 'border-transparent opacity-75 hover:opacity-100'
            } bg-[#16325B]`}
            title="หมึกน้ำเงิน (ทางการ)"
            aria-label="เลือกหมึกสีน้ำเงิน"
          />
          <button
            type="button"
            id="pen-black"
            onClick={() => setPenColor('#18181B')}
            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
              penColor === '#18181B'
                ? 'border-[var(--text-primary)] ring-2 ring-zinc-300 dark:ring-zinc-600'
                : 'border-transparent opacity-75 hover:opacity-100'
            } bg-[#18181B]`}
            title="หมึกดำ"
            aria-label="เลือกหมึกสีดำ"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            id="undo-signature"
            onClick={handleUndo}
            disabled={isEmpty}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] border border-[var(--border-default)] rounded-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title="ย้อนกลับ 1 เส้น"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>ย้อนกลับ</span>
          </button>
          <button
            type="button"
            id="clear-signature"
            onClick={clearCanvas}
            disabled={isEmpty}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/60 rounded-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title="ล้างลายเซ็น"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>ล้างลายเซ็น</span>
          </button>
        </div>
      </div>

      {/* Signature Canvas Area (Light paper kept intentionally for dark ink contrast) */}
      <div className="relative border border-dashed border-[var(--border-strong)] rounded-lg bg-white hover:border-[var(--accent-ink)] overflow-hidden">
        <canvas
          ref={canvasRef}
          id="parent-signature-canvas"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full h-44 cursor-crosshair touch-none block"
          style={{ touchAction: 'none' }}
        />

        {/* Signature Baseline */}
        <div className="absolute left-8 right-8 bottom-9 border-b border-zinc-300 pointer-events-none flex items-center justify-between text-[11px] text-zinc-500">
          <span>(ลงลายมือชื่อผู้ปกครอง)</span>
        </div>

        {/* Empty state hint */}
        {isEmpty && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-zinc-500 px-4 text-center">
            <PenTool className="w-5 h-5 mb-1.5 opacity-60" strokeWidth={1.75} />
            <span className="text-sm font-medium text-zinc-700">
              ใช้เมาส์หรือนิ้วมือเซ็นชื่อในกรอบนี้
            </span>
            <span className="text-xs mt-0.5 text-zinc-500">
              ลายเซ็นจะถูกบันทึกเป็นหลักฐานดิจิทัล
            </span>
          </div>
        )}

        {!isEmpty && (
          <div className="absolute top-2.5 right-2.5 pointer-events-none inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-md text-xs font-medium border border-emerald-200">
            <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>ลงลายมือชื่อแล้ว</span>
          </div>
        )}
      </div>
    </div>
  );
};
