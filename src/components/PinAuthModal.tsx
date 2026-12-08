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
    <div className="fixed inset-0 z-50 bg-zinc-950/50 dark:bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[var(--bg-surface)] rounded-xl max-w-sm w-full p-6 border border-[var(--border-default)] shadow-lg relative my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 p-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>

        {/* Left-Aligned Header */}
        <div className="flex items-start gap-3 mb-5 pr-8">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0">
            {mode === 'elevate-admin' ? (
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <Lock className="w-5 h-5" strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {mode === 'elevate-admin'
                ? 'ยืนยันรหัสผ่าน Admin'
                : 'เข้าสู่โหมด Admin / ครูผู้ดูแล'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
              {mode === 'elevate-admin'
                ? 'กรอกรหัสผ่านตัวเลข 6 หลักของแอดมินเพื่อเข้าตั้งค่ารหัสผ่าน'
                : 'กรอกรหัสผ่านตัวเลข 6 หลักทุกครั้งก่อนเข้าใช้งาน'}
            </p>
          </div>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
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
                      className={`h-11 rounded-lg border flex items-center justify-center text-base font-mono font-semibold tabular-nums ${
                        error
                          ? 'border-rose-400 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200'
                          : isActive
                          ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                          : char
                          ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-tertiary)]'
                      }`}
                    >
                      {char ? (showPin ? char : '•') : ''}
                    </div>
                  );
                })}
              </div>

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
                className="w-full mt-2.5 px-3.5 py-2.5 pr-10 rounded-lg border border-[var(--border-strong)] text-center text-base sm:text-sm font-mono tracking-[0.4em] font-semibold text-[var(--text-primary)] bg-[var(--bg-surface)] focus:border-[var(--accent-ink)]"
                placeholder="••••••"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-2.5 bottom-2 p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-md cursor-pointer"
                title={showPin ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPin ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0 mt-0.5" strokeWidth={1.75} />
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
                className="h-11 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] active:bg-[var(--accent-soft)] border border-[var(--border-default)] text-[var(--text-primary)] font-mono font-semibold text-base tabular-nums cursor-pointer"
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
              className="h-11 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-default)] text-[var(--text-secondary)] font-medium text-xs cursor-pointer"
            >
              ล้างค่า
            </button>
            <button
              type="button"
              onClick={() => handleDigitClick('0')}
              className="h-11 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] active:bg-[var(--accent-soft)] border border-[var(--border-default)] text-[var(--text-primary)] font-mono font-semibold text-base tabular-nums cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="ลบตัวเลข"
              className="h-11 rounded-lg bg-[var(--bg-surface)] hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-700 dark:hover:text-rose-300 border border-[var(--border-default)] hover:border-rose-200 dark:hover:border-rose-800/60 text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
            >
              <Delete className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2.5 pt-2 border-t border-[var(--border-default)]">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-lg border border-[var(--border-strong)] text-[var(--text-primary)] text-xs sm:text-sm font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              id="pin-auth-submit"
              type="submit"
              disabled={pin.length !== 6}
              className="flex-2 py-2.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              ยืนยันรหัสผ่าน
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
