import React, { useState } from 'react';
import {
  X,
  Mail,
  Send,
  AlertTriangle,
  CheckCircle2,
  Users,
  Clock,
} from 'lucide-react';
import { ConsentForm, Student, Submission, ReminderLog } from '../types';
import {
  getDeadlineStatus,
  formatThaiDateTime,
  generateDeadlineReminderEmailHtml,
} from '../utils/dateUtils';
import { sendGmailEmail, getAccessToken } from '../services/googleAuth';

interface SendReminderModalProps {
  form: ConsentForm;
  students: Student[];
  submissions: Submission[];
  initialSelectedStudentId?: string;
  onClose: () => void;
  onLogReminder: (log: ReminderLog) => void;
}

export const SendReminderModal: React.FC<SendReminderModalProps> = ({
  form,
  students,
  submissions,
  initialSelectedStudentId,
  onClose,
  onLogReminder,
}) => {
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [sendResults, setSendResults] = useState<{
    total: number;
    success: number;
    failed: number;
    messages: string[];
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const submittedStudentNames = new Set(
    submissions
      .filter((s) => s.formId === form.id)
      .map((s) => s.studentName.trim().toLowerCase())
  );

  const pendingStudents = students.filter(
    (std) => !submittedStudentNames.has(std.name.trim().toLowerCase())
  );

  React.useEffect(() => {
    if (initialSelectedStudentId && pendingStudents.some((s) => s.id === initialSelectedStudentId)) {
      setSelectedStudentIds([initialSelectedStudentId]);
    } else {
      setSelectedStudentIds(pendingStudents.map((s) => s.id));
    }
  }, [form.id, initialSelectedStudentId]);

  const deadlineInfo = getDeadlineStatus(form.deadline);

  const toggleSelectAll = () => {
    if (selectedStudentIds.length === pendingStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(pendingStudents.map((s) => s.id));
    }
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSendReminders = async () => {
    setFormNotice(null);
    const token = getAccessToken();
    if (!token) {
      setFormNotice('กรุณาเข้าสู่ระบบด้วย Google บัญชีก่อนส่งอีเมลผ่าน Gmail (คลิกที่ปุ่ม เข้าสู่ระบบ Google ที่แถบด้านบน)');
      return;
    }

    const recipients = pendingStudents.filter((s) => selectedStudentIds.includes(s.id));
    if (recipients.length === 0) {
      setFormNotice('กรุณาเลือกผู้ปกครองอย่างน้อย 1 รายการก่อนส่งแจ้งเตือน');
      return;
    }

    setSending(true);
    let successCount = 0;
    let failedCount = 0;
    const messages: string[] = [];

    for (const recipient of recipients) {
      const emailHtml = generateDeadlineReminderEmailHtml({
        parentName: recipient.parentName,
        studentName: recipient.name,
        formTitle: form.title,
        formCode: form.code,
        deadlineText: formatThaiDateTime(form.deadline),
        schoolName: form.schoolName,
        timeRemainingText: deadlineInfo.timeRemainingText,
        teacherName: form.teacherContact.name,
        teacherPhone: form.teacherContact.phone,
      });

      const res = await sendGmailEmail({
        to: recipient.parentEmail,
        subject: `[ด่วน - ใกล้ถึงกำหนดส่ง] แจ้งเตือนส่งแบบตอบรับ: ${form.title} (${recipient.name})`,
        htmlBody: emailHtml,
        senderName: form.schoolName,
      });

      if (res.success) {
        successCount++;
        messages.push(`ส่งถึง ${recipient.parentName} (${recipient.parentEmail}) สำเร็จ`);
        onLogReminder({
          id: `log-${Date.now()}-${recipient.id}`,
          formId: form.id,
          formTitle: form.title,
          studentName: recipient.name,
          recipientEmail: recipient.parentEmail,
          sentAt: new Date().toISOString(),
          status: 'success',
          channel: 'gmail',
          messagePreview: `แจ้งเตือนกำหนดส่ง: ${formatThaiDateTime(form.deadline)}`,
        });
      } else {
        failedCount++;
        messages.push(`ส่งถึง ${recipient.parentName} ไม่สำเร็จ: ${res.error}`);
        onLogReminder({
          id: `log-${Date.now()}-${recipient.id}`,
          formId: form.id,
          formTitle: form.title,
          studentName: recipient.name,
          recipientEmail: recipient.parentEmail,
          sentAt: new Date().toISOString(),
          status: 'failed',
          channel: 'gmail',
          messagePreview: res.error || 'Failed',
        });
      }
    }

    setSending(false);
    setSendResults({
      total: recipients.length,
      success: successCount,
      failed: failedCount,
      messages,
    });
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

        {/* Modal Header */}
        <div className="flex items-start gap-3 mb-4 pr-8 pb-4 border-b border-[var(--border-default)]">
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-rose-700 dark:text-rose-300">แจ้งเตือนผ่าน Gmail</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{form.code}</span>
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] mt-0.5">
              ส่งอีเมลแจ้งเตือนผู้ปกครอง
            </h2>
            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
              {form.title}
            </p>
          </div>
        </div>

        {/* Deadline Metadata Strip */}
        <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-amber-800 dark:text-amber-300 shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <span className="font-semibold text-[var(--text-primary)] block">
                กำหนดส่ง: {formatThaiDateTime(form.deadline)}
              </span>
              <span className="text-amber-900 dark:text-amber-200">
                {deadlineInfo.timeRemainingText} · {deadlineInfo.label}
              </span>
            </div>
          </div>
          <span className="self-start sm:self-center font-semibold text-amber-900 dark:text-amber-200 bg-[var(--bg-surface)] px-2.5 py-1 rounded-md border border-amber-200 dark:border-amber-800/60 tabular-nums shrink-0">
            ยังไม่ส่ง {pendingStudents.length} คน
          </span>
        </div>

        {/* Send Results feedback */}
        {sendResults ? (
          <div className="space-y-4 my-2">
            <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div>
                <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                  ส่งการแจ้งเตือนทาง Gmail เรียบร้อยแล้ว
                </h3>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5 tabular-nums">
                  สำเร็จ {sendResults.success} ฉบับ · ไม่สำเร็จ {sendResults.failed} ฉบับ
                </p>
              </div>
            </div>

            <div className="max-h-40 overflow-y-auto bg-[var(--bg-subtle)] p-3 rounded-lg border border-[var(--border-default)] text-xs text-[var(--text-secondary)] space-y-1.5">
              {sendResults.messages.map((m, idx) => (
                <div key={idx}>{m}</div>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        ) : (
          <>
            {/* Student Selection List */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
                  <span>รายชื่อผู้ปกครองที่ยังไม่ได้ส่ง ({pendingStudents.length} คน)</span>
                </label>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs text-[var(--accent-ink)] hover:underline font-medium cursor-pointer"
                >
                  {selectedStudentIds.length === pendingStudents.length
                    ? 'ยกเลิกการเลือกทั้งหมด'
                    : 'เลือกทั้งหมด'}
                </button>
              </div>

              {pendingStudents.length === 0 ? (
                <div className="p-4 bg-[var(--bg-subtle)] rounded-lg text-center text-xs text-[var(--text-secondary)] border border-[var(--border-default)]">
                  นักเรียนทุกคนส่งใบตอบรับครบถ้วนแล้ว
                </div>
              ) : (
                <div className="max-h-52 overflow-y-auto border border-[var(--border-default)] rounded-lg divide-y divide-[var(--border-default)]">
                  {pendingStudents.map((std) => (
                    <label
                      key={std.id}
                      className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--bg-canvas)] cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(std.id)}
                          onChange={() => toggleStudent(std.id)}
                          className="w-4 h-4 rounded text-[var(--accent-primary)] border-[var(--border-strong)] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--text-primary)] truncate">
                            {std.name} ({std.classroom} เลขที่ {std.number})
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            ผู้ปกครอง: {std.parentName} · {std.parentPhone}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)] shrink-0 hidden sm:inline">
                        {std.parentEmail}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Email Preview Toggle */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setPreviewOpen(!previewOpen)}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer"
              >
                {previewOpen ? 'ซ่อนตัวอย่างเนื้อหาอีเมล' : 'ดูตัวอย่างเนื้อหาอีเมลที่จะส่ง'}
              </button>

              {previewOpen && (
                <div className="mt-2.5 p-3.5 bg-[var(--bg-subtle)] rounded-lg border border-[var(--border-default)] text-xs text-[var(--text-secondary)] space-y-1.5 leading-[1.65]">
                  <div>
                    <strong className="text-[var(--text-primary)]">หัวเรื่อง:</strong> [ด่วน - ใกล้ถึงกำหนดส่ง] แจ้งเตือนส่งแบบตอบรับ: {form.title}
                  </div>
                  <div>
                    <strong className="text-[var(--text-primary)]">เนื้อหา:</strong> เรียน ผู้ปกครอง ทางโรงเรียนขอเรียนแจ้งเตือนว่าขณะนี้ใกล้ถึงกำหนดเวลาปิดรับใบตอบรับ ({deadlineInfo.timeRemainingText}) กำหนดส่งภายใน {formatThaiDateTime(form.deadline)} กรุณาดำเนินการกรอกข้อมูลและลงลายมือชื่อออนไลน์
                  </div>
                </div>
              )}
            </div>

            {formNotice && (
              <div className="mb-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>{formNotice}</span>
              </div>
            )}

            {/* Submit Action */}
            <div className="pt-2 border-t border-[var(--border-default)]">
              <button
                type="button"
                id="btn-confirm-send-gmail"
                onClick={handleSendReminders}
                disabled={sending || selectedStudentIds.length === 0}
                className="w-full py-2.5 px-4 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <Send className="w-4 h-4" strokeWidth={1.75} />
                <span>
                  {sending
                    ? 'กำลังส่งอีเมลผ่าน Gmail...'
                    : `ส่งอีเมลแจ้งเตือน (${selectedStudentIds.length} รายการ)`}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
