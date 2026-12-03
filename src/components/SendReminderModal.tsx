import React, { useState } from 'react';
import {
  X,
  Mail,
  Send,
  AlertTriangle,
  CheckCircle2,
  Users,
  Clock,
  ExternalLink,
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

  // Find students who haven't submitted yet
  const submittedStudentNames = new Set(
    submissions
      .filter((s) => s.formId === form.id)
      .map((s) => s.studentName.trim().toLowerCase())
  );

  const pendingStudents = students.filter(
    (std) => !submittedStudentNames.has(std.name.trim().toLowerCase())
  );

  // Initialize pending selected based on initialSelectedStudentId if provided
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative my-auto max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
              ระบบส่งแจ้งเตือนผ่าน Gmail
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              ส่งอีเมลแจ้งเตือนผู้ปกครองเมื่อใกล้ถึงกำหนดส่ง
            </h2>
            <p className="text-xs text-slate-500">
              {form.title} ({form.code})
            </p>
          </div>
        </div>

        {/* Deadline Status Alert */}
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 mb-4 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-700 shrink-0" />
            <div>
              <span className="font-semibold text-amber-900 block">
                กำหนดส่ง: {formatThaiDateTime(form.deadline)}
              </span>
              <span className="text-amber-700">
                สถานะ: {deadlineInfo.timeRemainingText} ({deadlineInfo.label})
              </span>
            </div>
          </div>
          <span className="font-bold text-slate-700 bg-white px-2 py-1 rounded border border-amber-200">
            ยังไม่ส่ง {pendingStudents.length} คน
          </span>
        </div>

        {/* Send Results feedback */}
        {sendResults ? (
          <div className="space-y-4 my-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-emerald-900">
                ส่งการแจ้งเตือนทาง Gmail เรียบร้อยแล้ว
              </h3>
              <p className="text-xs text-emerald-700 mt-1">
                สำเร็จ: {sendResults.success} ฉบับ • ไม่สำเร็จ: {sendResults.failed} ฉบับ
              </p>
            </div>

            <div className="max-h-40 overflow-y-auto bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1">
              {sendResults.messages.map((m, idx) => (
                <div key={idx}>{m}</div>
              ))}
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        ) : (
          <>
            {/* Student Selection List */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-700" />
                  รายชื่อผู้ปกครองที่ยังไม่ได้ส่งแบบตอบรับ ({pendingStudents.length} คน)
                </label>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  {selectedStudentIds.length === pendingStudents.length
                    ? 'ยกเลิกการเลือกทั้งหมด'
                    : 'เลือกทั้งหมด'}
                </button>
              </div>

              {pendingStudents.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-500 border border-slate-200">
                  นักเรียนทุกคนส่งใบตอบรับครบถ้วนแล้ว!
                </div>
              ) : (
                <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {pendingStudents.map((std) => (
                    <label
                      key={std.id}
                      className="flex items-center justify-between p-2.5 hover:bg-slate-50 cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(std.id)}
                          onChange={() => toggleStudent(std.id)}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                        />
                        <div>
                          <div className="font-medium text-slate-900">
                            {std.name} ({std.classroom} เลขที่ {std.number})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            ผู้ปกครอง: {std.parentName} ({std.parentPhone})
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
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
                className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1"
              >
                <span>{previewOpen ? 'ซ่อนตัวอย่างอีเมล' : 'ดูตัวอย่างเนื้อหาอีเมลที่จะส่ง'}</span>
              </button>

              {previewOpen && (
                <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1.5 font-sans">
                  <div>
                    <strong>หัวเรื่อง:</strong> [ด่วน - ใกล้ถึงกำหนดส่ง] แจ้งเตือนส่งแบบตอบรับ: {form.title}
                  </div>
                  <div>
                    <strong>เนื้อหา:</strong> เรียน ผู้ปกครอง ทางโรงเรียนขอเรียนแจ้งเตือนว่าขณะนี้ใกล้ถึงกำหนดเวลาปิดรับใบตอบรับ ({deadlineInfo.timeRemainingText}) กำหนดส่งภายใน {formatThaiDateTime(form.deadline)} กรุณาดำเนินการกรอกข้อมูลและลงลายมือชื่อออนไลน์
                  </div>
                </div>
              )}
            </div>

            {formNotice && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{formNotice}</span>
              </div>
            )}

            {/* Submit Action */}
            <div className="space-y-2">
              <button
                type="button"
                id="btn-confirm-send-gmail"
                onClick={handleSendReminders}
                disabled={sending || selectedStudentIds.length === 0}
                className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-md shadow-rose-600/20 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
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
