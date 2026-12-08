import React from 'react';
import {
  AlertTriangle,
  Calendar,
  Send,
  ChevronRight,
  CheckCircle2,
  Clock,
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
      const startDate = new Date(deadlineDate.getTime() - 60 * 60 * 1000);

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
    <div className="mb-6 rounded-xl border border-[var(--banner-warn-border)] bg-[var(--banner-warn-bg)] p-4 sm:px-5 sm:py-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Crisp Alert Indicator & Unboxed Metadata */}
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-700/50 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                {deadlineInfo.label}
              </span>
              <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
              <span className="font-medium text-amber-900 dark:text-amber-200">
                {deadlineInfo.timeRemainingText}
              </span>
              <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
              <span className="text-[var(--text-secondary)]">
                กำหนดส่ง {formatThaiDateTime(primaryUrgent.deadline)}
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] leading-snug">
              {primaryUrgent.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
              <span className="font-mono text-[var(--text-primary)] font-medium">
                {primaryUrgent.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{primaryUrgent.targetClass}</span>
              {isTeacher && submittedCount !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-emerald-700 dark:text-emerald-300">
                    ส่งแล้ว {submittedCount} คน ({submissionRate}%)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-800 dark:text-amber-300">
                    ยังไม่ส่ง {pendingCount} คน
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Clean Single-Line Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            id={`banner-add-calendar-${primaryUrgent.id}`}
            type="button"
            onClick={() => handleAddToCalendar(primaryUrgent)}
            disabled={calendarAddingId === primaryUrgent.id || calendarSuccessId === primaryUrgent.id}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
              calendarSuccessId === primaryUrgent.id
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
            title="ตั้งแจ้งเตือนลงใน Google Calendar ของคุณ"
          >
            {calendarSuccessId === primaryUrgent.id ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                <span>บันทึกลงปฏิทินแล้ว</span>
              </>
            ) : (
              <>
                <Calendar className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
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
              type="button"
              onClick={() => onOpenReminderModal(primaryUrgent)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-rose-700 text-white hover:bg-rose-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>ส่งแจ้งเตือนผ่าน Gmail</span>
            </button>
          )}

          <button
            id={`banner-open-form-${primaryUrgent.id}`}
            type="button"
            onClick={() => onSelectForm(primaryUrgent.id)}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isTeacher ? 'ดูรายงาน' : 'เปิดเซ็นใบตอบรับ'}</span>
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {noticeError && (
        <div className="mt-3 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-800/60">
          {noticeError}
        </div>
      )}
    </div>
  );
};
