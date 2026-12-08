import React, { useState } from 'react';
import { KeyRound, X, Eye, EyeOff, CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';
import { getPinConfig, updatePinConfig, isValidSixDigitPin } from '../utils/pinAuth';

interface PinSettingsModalProps {
  onClose: () => void;
}

export const PinSettingsModal: React.FC<PinSettingsModalProps> = ({ onClose }) => {
  const initialPins = getPinConfig();

  const [currentAdminPin, setCurrentAdminPin] = useState('');
  const [newAdminPin, setNewAdminPin] = useState(initialPins.adminPin);
  const [newTeacherPin, setNewTeacherPin] = useState(initialPins.teacherPin);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const sanitizeSixDigits = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedSuccess(false);

    if (!isValidSixDigitPin(currentAdminPin)) {
      setError('กรุณากรอกรหัสผ่านแอดมินปัจจุบันให้ครบ 6 หลักเพื่อยืนยันสิทธิ์');
      return;
    }

    const res = updatePinConfig({
      currentAdminPin,
      newAdminPin,
      newTeacherPin,
    });

    if (!res.ok) {
      setError(res.error || 'ไม่สามารถบันทึกรหัสผ่านได้');
      return;
    }

    setSavedSuccess(true);
    setCurrentAdminPin('');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/50 dark:bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[var(--bg-surface)] rounded-xl max-w-md w-full p-6 border border-[var(--border-default)] shadow-lg relative my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 p-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3 mb-5 pr-8">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              ตั้งค่ารหัสผ่าน 6 หลัก (เฉพาะ Admin)
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              รหัสผ่านของ Admin และ Teacher ต้องเป็นตัวเลข 6 หลักที่แตกต่างกัน
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Admin PIN */}
          <div>
            <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
              1. ยืนยันรหัสผ่าน Admin ปัจจุบัน (6 หลัก) *
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                inputMode="numeric"
                pattern="\d*"
                maxLength={6}
                required
                value={currentAdminPin}
                onChange={(e) => {
                  setCurrentAdminPin(sanitizeSixDigits(e.target.value));
                  setError(null);
                }}
                placeholder="กรอกรหัส Admin ปัจจุบัน"
                className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[var(--border-strong)] text-base sm:text-sm font-mono tracking-widest bg-[var(--bg-surface)] text-[var(--text-primary)] focus:border-[var(--accent-ink)]"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-2.5 top-2 p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
              </button>
            </div>
          </div>

          <div className="border-t border-[var(--border-default)] pt-4 space-y-3.5">
            {/* New Admin PIN */}
            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                2. รหัสผ่าน Admin ใหม่ (ตัวเลข 6 หลัก) *
              </label>
              <div className="relative">
                <input
                  type={showAdmin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="\d*"
                  maxLength={6}
                  required
                  value={newAdminPin}
                  onChange={(e) => {
                    setNewAdminPin(sanitizeSixDigits(e.target.value));
                    setError(null);
                  }}
                  placeholder="ตัวเลข 6 หลัก"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[var(--border-strong)] text-base sm:text-sm font-mono tracking-widest bg-[var(--bg-surface)] text-[var(--text-primary)] focus:border-[var(--accent-ink)]"
                />
                <button
                  type="button"
                  onClick={() => setShowAdmin((v) => !v)}
                  className="absolute right-2.5 top-2 p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showAdmin ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                </button>
              </div>
            </div>

            {/* New Teacher PIN */}
            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                3. รหัสผ่าน Teacher / ครู ใหม่ (ตัวเลข 6 หลัก) *
              </label>
              <div className="relative">
                <input
                  type={showTeacher ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="\d*"
                  maxLength={6}
                  required
                  value={newTeacherPin}
                  onChange={(e) => {
                    setNewTeacherPin(sanitizeSixDigits(e.target.value));
                    setError(null);
                  }}
                  placeholder="ตัวเลข 6 หลัก (ห้ามซ้ำกับ Admin)"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[var(--border-strong)] text-base sm:text-sm font-mono tracking-widest bg-[var(--bg-surface)] text-[var(--text-primary)] focus:border-[var(--accent-ink)]"
                />
                <button
                  type="button"
                  onClick={() => setShowTeacher((v) => !v)}
                  className="absolute right-2.5 top-2 p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showTeacher ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[var(--bg-subtle)] border border-[var(--border-default)] rounded-lg p-3 text-xs text-[var(--text-secondary)] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" strokeWidth={1.75} />
            <span>
              สิทธิ์การเปลี่ยนรหัสผ่านสงวนไว้สำหรับ <strong className="text-[var(--text-primary)]">Admin เท่านั้น</strong> และรหัสผ่านของ Admin กับครูต้องไม่ซ้ำกัน
            </span>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          )}

          {savedSuccess && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" strokeWidth={1.75} />
              <span>บันทึกรหัสผ่าน 6 หลักใหม่เรียบร้อยแล้ว</span>
            </div>
          )}

          <div className="flex gap-2.5 pt-2 border-t border-[var(--border-default)]">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-lg border border-[var(--border-strong)] text-[var(--text-primary)] text-xs sm:text-sm font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              ปิด
            </button>
            <button
              type="submit"
              disabled={savedSuccess}
              className="flex-2 py-2.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              บันทึกรหัสผ่านใหม่
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
