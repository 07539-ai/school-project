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
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative my-auto animate-in fade-in zoom-in-95">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[#0B1E3F] text-amber-300 flex items-center justify-center shrink-0 shadow-md">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              ตั้งค่ารหัสผ่าน 6 หลัก (เฉพาะ Admin)
            </h2>
            <p className="text-xs text-slate-500">
              รหัสผ่านของ Admin และ Teacher ต้องเป็นตัวเลข 6 หลักที่แตกต่างกัน
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Admin PIN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-base sm:text-sm font-mono tracking-widest focus:outline-hidden focus:ring-2 focus:ring-blue-900"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-3.5">
            {/* New Admin PIN */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-base sm:text-sm font-mono tracking-widest focus:outline-hidden focus:ring-2 focus:ring-blue-900"
                />
                <button
                  type="button"
                  onClick={() => setShowAdmin((v) => !v)}
                  className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showAdmin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Teacher PIN */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-base sm:text-sm font-mono tracking-widest focus:outline-hidden focus:ring-2 focus:ring-blue-900"
                />
                <button
                  type="button"
                  onClick={() => setShowTeacher((v) => !v)}
                  className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showTeacher ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-900 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              สิทธิ์การเปลี่ยนรหัสผ่านสงวนไว้สำหรับ <strong>Admin เท่านั้น</strong> และรหัสผ่านของ Admin กับครูต้องไม่ซ้ำกัน
            </span>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {savedSuccess && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>บันทึกรหัสผ่าน 6 หลักใหม่เรียบร้อยแล้ว</span>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              ปิด
            </button>
            <button
              type="submit"
              disabled={savedSuccess}
              className="flex-2 py-2.5 px-4 rounded-xl bg-[#0B1E3F] hover:bg-blue-900 text-white text-xs font-bold transition shadow-md disabled:opacity-60 cursor-pointer"
            >
              บันทึกรหัสผ่านใหม่
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
