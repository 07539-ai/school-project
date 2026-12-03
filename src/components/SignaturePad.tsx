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
  const [penColor, setPenColor] = useState('#1e3a8a'); // Default royal blue ink
  const [lineWidth, setLineWidth] = useState(2.5);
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

    // Save history for undo safely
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

    historyRef.current.pop(); // remove current state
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
    <div className="w-full">
      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600 flex items-center gap-1">
            <PenTool className="w-3.5 h-3.5 text-blue-700" />
            สีหมึก:
          </span>
          <button
            type="button"
            id="pen-blue"
            onClick={() => setPenColor('#1e3a8a')}
            className={`w-6 h-6 rounded-full border-2 transition ${
              penColor === '#1e3a8a'
                ? 'border-blue-600 scale-110 shadow-xs'
                : 'border-transparent'
            } bg-[#1e3a8a]`}
            title="หมึกน้ำเงิน (ทางการ)"
          />
          <button
            type="button"
            id="pen-black"
            onClick={() => setPenColor('#0f172a')}
            className={`w-6 h-6 rounded-full border-2 transition ${
              penColor === '#0f172a'
                ? 'border-slate-800 scale-110 shadow-xs'
                : 'border-transparent'
            } bg-[#0f172a]`}
            title="หมึกดำ"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            id="undo-signature"
            onClick={handleUndo}
            disabled={isEmpty}
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded disabled:opacity-40 transition"
            title="ย้อนกลับ 1 เส้น"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ย้อนกลับ</span>
          </button>
          <button
            type="button"
            id="clear-signature"
            onClick={clearCanvas}
            disabled={isEmpty}
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-rose-600 bg-rose-50 hover:bg-rose-100 rounded disabled:opacity-40 transition"
            title="ล้างลายเซ็น"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ล้างลายเซ็น</span>
          </button>
        </div>
      </div>

      {/* Signature Canvas Area */}
      <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-white hover:border-blue-400 transition-colors overflow-hidden">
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

        {/* Guideline line */}
        <div className="absolute left-8 right-8 bottom-10 border-b border-slate-200 pointer-events-none flex items-center justify-between text-[11px] text-slate-300">
          <span>(ลงลายมือชื่อผู้ปกครอง)</span>
          <span>✕</span>
        </div>

        {/* Empty state hint */}
        {isEmpty && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-slate-400">
            <PenTool className="w-6 h-6 mb-1 opacity-50" />
            <span className="text-sm font-medium">ใช้เมาส์หรือนิ้วมือเซ็นชื่อที่นี่</span>
            <span className="text-xs text-slate-400">ลายเซ็นจะถูกบันทึกอย่างปลอดภัย</span>
          </div>
        )}

        {!isEmpty && (
          <div className="absolute top-2 right-2 pointer-events-none flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full text-[11px] font-medium border border-emerald-200">
            <Check className="w-3 h-3" />
            <span>บันทึกลายเซ็นแล้ว</span>
          </div>
        )}
      </div>
    </div>
  );
};
