import React from 'react';
import {
  AlertTriangle,
  Clock,
  Calendar,
  Send,
  BellRing,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { ConsentForm, Submission, Student } from '../types';
import { getDeadlineStatus, formatThaiDateTime } from '../utils/dateUtils';
import { createCalendarReminderEvent } from '../services/googleAuth';

interface DeadlineBannerProps {
  forms: ConsentForm[];
  submissions?: Submission[];
  students?: Student[];
  onSelectForm: (formId: string) => void;
  onOpenReminderModal?: (form: ConsentForm) => void;
  isTeacher?: boolean;
}

export const DeadlineBanner: React.FC<DeadlineBannerProps> = ({
  forms,
  submissions,
  students,
  onSelectForm,
  onOpenReminderModal,
  isTeacher = false,
}) => {
  const [calendarAddingId, setCalendarAddingId] = React.useState<string | null>(null);
  const [calendarSuccessId, setCalendarSuccessId] = React.useState<string | null>(null);
  const [noticeError, setNoticeError] = React.useState<string | null>(null);

  // Find forms with deadlines that are urgent or approaching
  const urgentForms = forms.filter((f) => {
    if (f.status !== 'active') return false;
    const { isClose, status } = getDeadlineStatus(f.deadline);
    return isClose && status !== 'expired';
  });

  if (urgentForms.length === 0) return null;

  const primaryUrgent = urgentForms[0];
  const deadlineInfo = getDeadlineStatus(primaryUrgent.deadline);

  // Calculate submission counts for the urgent form if available
  const submittedCount = submissions
    ? submissions.filter((s) => s.formId === primaryUrgent.id).length
    : null;
  const totalCount = students?.length || primaryUrgent.totalExpectedStudents || 20;
  const pendingCount = submittedCount !== null ? Math.max(0, totalCount - submittedCount) : null;
  const submissionRate =
    submittedCount !== null && totalCount > 0
      ? Math.round((submittedCount / totalCount) * 100)
      : null;

  const handleAddToCalendar = async (form: ConsentForm) => {
    try {
      setCalendarAddingId(form.id);
      setNoticeError(null);

      const deadlineDate = new Date(form.deadline);
      const startDate = new Date(deadlineDate.getTime() - 60 * 60 * 1000); // 1 hr duration

      const result = await createCalendarReminderEvent({
        title: `ครบกำหนดส่ง: ${form.title}`,
        description: `แจ้งเตือนกำหนดเวลาส่งใบตอบรับออนไลน์ (${form.code}) โรงเรียน ${form.schoolName}\nกรุณาลงชื่อใบตอบรับให้เรียบร้อย`,
        startIso: startDate.toISOString(),
        endIso: deadlineDate.toISOString(),
        location: form.location,
      });

      if (result.success) {
        setCalendarSuccessId(form.id);
        setTimeout(() => setCalendarSuccessId(null), 4000);
      } else {
        setNoticeError(result.error || 'กรุณาเข้าสู่ระบบด้วย Google ก่อนบันทึกลงปฏิทิน');
      }
    } catch (err: any) {
      setNoticeError(err.message || 'บันทึกลงปฏิทินไม่สำเร็จ');
    } finally {
      setCalendarAddingId(null);
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-rose-200 bg-linear-to-r from-rose-50 via-amber-50 to-orange-50 p-4 sm:p-5 shadow-xs transition">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Alert Icon & Text */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-500/20">
            <BellRing className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white shadow-xs">
                <AlertTriangle className="w-3 h-3" />
                {deadlineInfo.label}
              </span>
              <span className="text-xs font-semibold text-rose-800 bg-rose-100/80 px-2 py-0.5 rounded-md">
                {deadlineInfo.timeRemainingText}
              </span>
              <span className="text-xs text-slate-500 hidden sm:inline">
                (กำหนดส่ง: {formatThaiDateTime(primaryUrgent.deadline)})
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-slate-900 mt-1">
              {primaryUrgent.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-600">
              <span>
                กลุ่มเป้าหมาย: <span className="font-medium text-slate-800">{primaryUrgent.targetClass}</span>
              </span>
              <span>•</span>
              <span>รหัส: {primaryUrgent.code}</span>
              {submittedCount !== null && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded">
                    ✓ ส่งแล้ว {submittedCount} คน ({submissionRate}%)
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded">
                    ⏳ ยังไม่ส่ง {pendingCount} คน
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-end md:self-center shrink-0">
          {/* Add to Google Calendar reminder */}
          <button
            id={`banner-add-calendar-${primaryUrgent.id}`}
            onClick={() => handleAddToCalendar(primaryUrgent)}
            disabled={calendarAddingId === primaryUrgent.id || calendarSuccessId === primaryUrgent.id}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition shadow-xs ${
              calendarSuccessId === primaryUrgent.id
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
            title="ตั้งแจ้งเตือนลงใน Google Calendar ของคุณ"
          >
            {calendarSuccessId === primaryUrgent.id ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>บันทึกลงปฏิทินแล้ว</span>
              </>
            ) : (
              <>
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>
                  {calendarAddingId === primaryUrgent.id
                    ? 'กำลังบันทึก...'
                    : 'ตั้งเตือนใน Calendar'}
                </span>
              </>
            )}
          </button>

          {isTeacher && onOpenReminderModal && (
            <button
              id={`banner-send-reminders-${primaryUrgent.id}`}
              onClick={() => onOpenReminderModal(primaryUrgent)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ส่งแจ้งเตือนผ่าน Gmail</span>
            </button>
          )}

          <button
            id={`banner-open-form-${primaryUrgent.id}`}
            onClick={() => onSelectForm(primaryUrgent.id)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-blue-900 text-white hover:bg-blue-800 transition shadow-xs"
          >
            <span>{isTeacher ? 'ดูรายงาน' : 'เปิดเซ็นใบตอบรับ'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {noticeError && (
        <div className="mt-2 text-xs text-rose-700 bg-white/80 p-2 rounded-lg border border-rose-200">
          {noticeError}
        </div>
      )}
    </div>
  );
};
