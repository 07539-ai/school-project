import React, { useState, useEffect, useRef } from 'react';
import { Lock, ShieldCheck, X, Eye, EyeOff, Delete, AlertCircle } from 'lucide-react';
import { AdminAccessRole, verifyPin, getPinConfig } from '../utils/pinAuth';

interface PinAuthModalProps {
  mode: 'enter-dashboard' | 'elevate-admin';
  onSuccess: (role: AdminAccessRole) => void;
  onClose: () => void;
}

export const PinAuthModal: React.FC<PinAuthModalProps> = ({
  mode,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  const submitPinValue = (valueToVerify: string) => {
    if (valueToVerify.length !== 6) {
      setError('กรุณากรอกรหัสผ่านตัวเลขให้ครบ 6 หลัก');
      return;
    }

    if (mode === 'elevate-admin') {
      const { adminPin } = getPinConfig();
      if (valueToVerify === adminPin) {
        onSuccess('admin');
      } else {
        setError('รหัสผ่านแอดมินไม่ถูกต้อง (ต้องใช้รหัสผ่านของแอดมินเท่านั้น)');
        setPin('');
      }
      return;
    }

    const matchedRole = verifyPin(valueToVerify);
    if (matchedRole) {
      onSuccess(matchedRole);
    } else {
      setError('รหัสผ่าน 6 หลักไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      setPin('');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPin(digitsOnly);
    if (error) setError(null);
  };

  const handleDigitClick = (digit: string) => {
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    if (error) setError(null);
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    if (error) setError(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPinValue(pin);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative my-auto animate-in fade-in zoom-in-95">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-2 mb-5">
          <div className="w-14 h-14 rounded-2xl bg-[#0B1E3F] text-amber-300 flex items-center justify-center mx-auto shadow-lg shadow-blue-950/20">
            {mode === 'elevate-admin' ? (
              <ShieldCheck className="w-7 h-7" />
            ) : (
              <Lock className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {mode === 'elevate-admin'
              ? 'ยืนยันรหัสผ่านแอดมิน (Admin)'
              : 'เข้าสู่โหมด Admin / ครูผู้ดูแล'}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {mode === 'elevate-admin'
              ? 'กรุณากรอกรหัสผ่านตัวเลข 6 หลักของแอดมินเพื่อแก้ไขสิทธิ์และการตั้งค่ารหัสผ่าน'
              : 'กรุณากรอกรหัสผ่านตัวเลข 6 หลัก (แอดมิน หรือ ครู) ทุกครั้งก่อนเข้าใช้งาน'}
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          {/* 6-Digit Display Boxes + Hidden/Interactive Input */}
          <div>
            <div className="relative">
              <div
                onClick={() => inputRef.current?.focus()}
                className="grid grid-cols-6 gap-2 cursor-text"
              >
                {Array.from({ length: 6 }).map((_, idx) => {
                  const char = pin[idx];
                  const isActive = idx === pin.length;
                  return (
                    <div
                      key={idx}
                      className={`h-12 rounded-xl border-2 flex items-center justify-center text-lg font-bold transition-all ${
                        error
                          ? 'border-rose-400 bg-rose-50 text-rose-700'
                          : isActive
                          ? 'border-blue-900 bg-blue-50/50 text-blue-950 ring-2 ring-blue-900/15'
                          : char
                          ? 'border-blue-800 bg-slate-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      {char ? (showPin ? char : '•') : ''}
                    </div>
                  );
                })}
              </div>

              {/* Actual numeric input for typing & mobile keyboard */}
              <input
                ref={inputRef}
                id="pin-auth-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="\d*"
                maxLength={6}
                autoComplete="one-time-code"
                value={pin}
                onChange={handleInputChange}
                aria-label="รหัสผ่านตัวเลข 6 หลัก"
                className="w-full mt-2.5 px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-center text-base sm:text-sm tracking-[0.4em] font-bold text-slate-900 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-900"
                placeholder="••••••"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-3 bottom-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                title={showPin ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Touch-Friendly 0-9 Keypad */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigitClick(digit)}
                className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-blue-100 text-slate-900 font-bold text-base transition cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError(null);
              }}
              className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs transition cursor-pointer"
            >
              ล้างค่า
            </button>
            <button
              type="button"
              onClick={() => handleDigitClick('0')}
              className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-blue-100 text-slate-900 font-bold text-base transition cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="ลบตัวเลข"
              className="h-11 rounded-xl bg-slate-100 hover:bg-rose-100 hover:text-rose-700 text-slate-700 flex items-center justify-center transition cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              id="pin-auth-submit"
              type="submit"
              disabled={pin.length !== 6}
              className="flex-2 py-2.5 px-4 rounded-xl bg-[#0B1E3F] hover:bg-blue-900 text-white text-xs font-bold transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              ยืนยันรหัสผ่าน
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
