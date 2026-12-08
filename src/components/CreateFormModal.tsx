import React, { useState } from 'react';
import { X, Plus, Calendar, Clock, MapPin, AlertCircle } from 'lucide-react';
import { ConsentForm } from '../types';

interface CreateFormModalProps {
  onClose: () => void;
  onAddForm: (newForm: ConsentForm) => void;
}

export const CreateFormModal: React.FC<CreateFormModalProps> = ({
  onClose,
  onAddForm,
}) => {
  const [title, setTitle] = useState('');
  const [code, setCode] = useState(`CDS-ACT-2569-${Math.floor(10 + Math.random() * 90)}`);
  const [schoolName] = useState('โรงเรียนจิตรลดา');
  const [academicYear] = useState('2569');
  const [targetClass, setTargetClass] = useState('ชั้นประถมศึกษาปีที่ 4 - 6');
  const [description, setDescription] = useState('');
  const [activityDate, setActivityDate] = useState('2026-09-25T08:30');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('2026-09-12T16:30');
  const [totalExpectedStudents, setTotalExpectedStudents] = useState(35);
  const [teacherName] = useState('ครูประจำชั้น');
  const [teacherPhone] = useState('081-999-8888');
  const [teacherEmail] = useState('teacher@cds.ac.th');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('กรุณาระบุหัวข้อแบบตอบรับ');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('กรุณาระบุรายละเอียดกิจกรรม/วัตถุประสงค์');
      return;
    }
    if (!deadline) {
      setErrorMsg('กรุณาระบุวันและเวลากำหนดส่ง');
      return;
    }

    const newForm: ConsentForm = {
      id: `form-${Date.now()}`,
      code,
      title,
      schoolName,
      academicYear,
      targetClass,
      description,
      detailedPoints: [
        'มีครูผู้ดูแลและเจ้าหน้าที่รักษาความปลอดภัยตลอดระยะเวลากิจกรรม',
        'มีประกันอุบัติเหตุนักเรียนครอบคลุมตามมาตรฐาน',
        'กรุณาตรวจสอบวันและเวลาให้ครบถ้วนก่อนลงชื่อ',
      ],
      activityDate: new Date(activityDate).toISOString(),
      location: location || 'ภายในบริเวณโรงเรียน',
      fee: 0,
      deadline: new Date(deadline).toISOString(),
      createdAt: new Date().toISOString(),
      teacherContact: {
        name: teacherName,
        position: 'ครูผู้ประสานงานกิจกรรม',
        phone: teacherPhone,
        email: teacherEmail,
      },
      totalExpectedStudents: Number(totalExpectedStudents) || 30,
      status: 'active',
    };

    onAddForm(newForm);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/50 dark:bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[var(--bg-surface)] rounded-xl max-w-xl w-full p-6 border border-[var(--border-default)] shadow-lg relative my-auto max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 p-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <div className="flex items-start gap-3 mb-5 pr-8 pb-4 border-b border-[var(--border-default)]">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
              สร้างแบบตอบรับ / ใบขอความยินยอมใหม่
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              กำหนดวันจัดกิจกรรมและเวลากำหนดส่ง พร้อมระบบแจ้งเตือนอัตโนมัติ
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
              ชื่อแบบตอบรับ / หัวข้อกิจกรรม <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              id="new-form-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น ใบตอบรับกิจกรรมทัศนศึกษาท้องฟ้าจำลอง"
              required
              className="w-full px-3 py-2 text-base sm:text-sm bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                รหัสแบบฟอร์ม
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="w-full px-3 py-2 text-base sm:text-sm font-mono bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                กลุ่มเป้าหมาย / ระดับชั้น
              </label>
              <input
                type="text"
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                placeholder="เช่น ป.4/1 - ป.4/3"
                required
                className="w-full px-3 py-2 text-base sm:text-sm bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
              รายละเอียดกิจกรรม / ข้อมูลสำคัญ <span className="text-rose-600">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="ระบุวัตถุประสงค์ กำหนดการ และข้อตกลงในการเข้าร่วม..."
              required
              className="w-full px-3 py-2 text-base sm:text-sm leading-[1.65] bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
                <span>วันและเวลาจัดกิจกรรม</span>
              </label>
              <input
                type="datetime-local"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-amber-900 dark:text-amber-200 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" strokeWidth={1.75} />
                <span>วันและเวลากำหนดส่ง (Deadline) <span className="text-rose-600 dark:text-rose-400">*</span></span>
              </label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
                className="w-full px-3 py-2 text-base sm:text-sm bg-amber-50/40 dark:bg-amber-950/30 text-[var(--text-primary)] border border-amber-300 dark:border-amber-700/60 rounded-lg focus:border-amber-600 dark:focus:border-amber-400"
              />
              <span className="text-[11px] text-[var(--text-secondary)] block mt-1">
                ระบบจะเริ่มแจ้งเตือนเมื่อเหลือเวลาน้อยกว่า 72 ชั่วโมง
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.75} />
                <span>สถานที่จัดกิจกรรม</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น หอประชุมใหญ่"
                className="w-full px-3 py-2 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                จำนวนนักเรียนเป้าหมาย (คน)
              </label>
              <input
                type="number"
                value={totalExpectedStudents}
                onChange={(e) => setTotalExpectedStudents(Number(e.target.value))}
                min={1}
                className="w-full px-3 py-2 text-base sm:text-sm tabular-nums bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 rounded-lg text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0" strokeWidth={1.75} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--border-default)] flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-lg border border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              id="btn-publish-new-form"
              className="flex-2 py-2.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              <span>เผยแพร่แบบตอบรับออนไลน์</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
