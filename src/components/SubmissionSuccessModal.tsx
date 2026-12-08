import React, { useState } from 'react';
import {
  CheckCircle2,
  Printer,
  Mail,
  Calendar,
  X,
  Check,
  XCircle,
} from 'lucide-react';
import { Submission, ConsentForm } from '../types';
import {
  formatThaiDateTime,
  generateSubmissionReceiptEmailHtml,
} from '../utils/dateUtils';
import {
  sendGmailEmail,
  createCalendarReminderEvent,
} from '../services/googleAuth';

interface SubmissionSuccessModalProps {
  submission: Submission | null;
  form: ConsentForm | null;
  onClose: () => void;
}

export const SubmissionSuccessModal: React.FC<SubmissionSuccessModalProps> = ({
  submission,
  form,
  onClose,
}) => {
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(submission?.gmailConfirmationSent || false);
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [calendarSaved, setCalendarSaved] = useState(false);
  const [calendarMsg, setCalendarMsg] = useState<string | null>(null);

  if (!submission || !form) return null;

  const handlePrint = () => {
    try {
      window.print();
    } catch (e) {
      console.warn('Print not supported in iframe environment:', e);
    }
  };

  const handleSendEmailCopy = async () => {
    if (!submission.parentEmail) {
      setEmailMsg('กรุณาระบุอีเมลในแบบฟอร์มเพื่อส่งหลักฐาน');
      return;
    }

    try {
      setEmailSending(true);
      setEmailMsg(null);

      const html = generateSubmissionReceiptEmailHtml({
        parentName: submission.parentName,
        studentName: submission.studentName,
        studentClass: submission.studentClass,
        studentNumber: submission.studentNumber,
        formTitle: form.title,
        formCode: form.code,
        decisionText:
          submission.decision === 'agree'
            ? 'ยินยอม / อนุญาตให้เข้าร่วมกิจกรรม'
            : `ไม่ยินยอม (${submission.disagreeReason || 'ไม่ระบุ'})`,
        confirmationCode: submission.confirmationCode,
        signedAtText: formatThaiDateTime(submission.signedAt),
        schoolName: form.schoolName,
      });

      const res = await sendGmailEmail({
        to: submission.parentEmail,
        subject: `[หลักฐานการตอบรับ] ${form.title} - ${submission.studentName}`,
        htmlBody: html,
        senderName: form.schoolName,
      });

      if (res.success) {
        setEmailSent(true);
        setEmailMsg(`ส่งสำเนาเข้าอีเมล ${submission.parentEmail} เรียบร้อยแล้ว`);
      } else {
        setEmailMsg(res.error || 'ส่งอีเมลไม่สำเร็จ กรุณาตรวจสอบการลงชื่อเข้าใช้ Google');
      }
    } catch (err: any) {
      setEmailMsg(err.message || 'ส่งอีเมลไม่สำเร็จ');
    } finally {
      setEmailSending(false);
    }
  };

  const handleAddCalendarActivity = async () => {
    try {
      setCalendarMsg(null);
      const actDate = new Date(form.activityDate);
      const endDate = new Date(actDate.getTime() + 4 * 60 * 60 * 1000);

      const res = await createCalendarReminderEvent({
        title: `[กิจกรรมโรงเรียน] ${form.title}`,
        description: `กิจกรรม: ${form.title}\nนักเรียน: ${submission.studentName} (${submission.studentClass})\nรหัสยืนยัน: ${submission.confirmationCode}`,
        startIso: actDate.toISOString(),
        endIso: endDate.toISOString(),
        location: form.location,
      });

      if (res.success) {
        setCalendarSaved(true);
        setCalendarMsg('บันทึกวันจัดกิจกรรมลงใน Google Calendar เรียบร้อยแล้ว');
      } else {
        setCalendarMsg(res.error || 'กรุณาเข้าสู่ระบบ Google เพื่อบันทึกปฏิทิน');
      }
    } catch (err: any) {
      setCalendarMsg(err.message || 'บันทึกปฏิทินไม่สำเร็จ');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/50 dark:bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[var(--bg-surface)] rounded-xl max-w-lg w-full p-6 border border-[var(--border-default)] shadow-lg relative my-auto max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute top-4 right-4 p-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer print:hidden"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>

        {/* Left-aligned clean receipt header */}
        <div className="flex items-start gap-3 pr-8 pb-4 border-b border-[var(--border-default)]">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              บันทึกสำเร็จเรียบร้อย
            </span>
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mt-0.5">
              หลักฐานการส่งใบตอบรับออนไลน์
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {form.schoolName} ได้รับข้อมูลการยินยอมและลายมือชื่อดิจิทัลแล้ว
            </p>
          </div>
        </div>

        {/* Receipt Body - Printable */}
        <div
          id="printable-receipt"
          className="my-5 divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg bg-[var(--bg-canvas)] text-xs sm:text-sm print:border-none print:bg-white"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--bg-surface)] rounded-t-lg">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/CD-Logo-TH_Color-3D_9f79d3c7.png"
                alt="ตราโรงเรียนจิตรลดา"
                className="h-9 w-auto object-contain shrink-0"
              />
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {form.schoolName}
                </div>
                <div className="text-[11px] text-[var(--text-tertiary)]">
                  {form.code} · {form.title}
                </div>
              </div>
            </div>
            <span className="font-mono font-semibold text-[var(--accent-ink)] tabular-nums shrink-0">
              {submission.confirmationCode}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[var(--text-secondary)] shrink-0">ชื่อนักเรียน</span>
            <span className="font-medium text-[var(--text-primary)] text-right">
              {submission.studentName} ({submission.studentClass} เลขที่ {submission.studentNumber})
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[var(--text-secondary)] shrink-0">ผู้ปกครองผู้ลงชื่อ</span>
            <span className="font-medium text-[var(--text-primary)] text-right">
              {submission.parentName} ({submission.parentRelationship})
            </span>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[var(--text-secondary)]">ผลการตัดสินใจ</span>
            <span
              className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md text-xs border ${
                submission.decision === 'agree'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800/60'
              }`}
            >
              {submission.decision === 'agree' ? (
                <>
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>ยินยอมให้เข้าร่วม</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>ไม่ยินยอม</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[var(--text-secondary)] shrink-0">เวลาที่บันทึกข้อมูล</span>
            <span className="text-[var(--text-primary)] text-right tabular-nums">
              {formatThaiDateTime(submission.signedAt)}
            </span>
          </div>

          {/* Digital Signature graphic preview (white background preserved for ink clarity) */}
          <div className="px-4 py-3.5">
            <span className="text-[var(--text-secondary)] block mb-2 text-xs">
              ลายมือชื่อดิจิทัล
            </span>
            <div className="bg-white p-2.5 rounded-lg border border-[var(--border-default)] flex items-center justify-center">
              <img
                src={submission.signatureDataUrl}
                alt="ลายมือชื่อผู้ปกครอง"
                className="max-h-16 object-contain"
              />
            </div>
            <span className="text-[11px] text-[var(--text-tertiary)] block text-center mt-1.5">
              ลงลายมือชื่ออิเล็กทรอนิกส์โดย {submission.parentName}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 print:hidden">
          {submission.parentEmail ? (
            <button
              type="button"
              onClick={handleSendEmailCopy}
              disabled={emailSending || emailSent}
              className={`w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 border cursor-pointer ${
                emailSent
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                  : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {emailSent ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                  <span>ส่งสำเนาเข้า Gmail แล้ว</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 text-rose-700 dark:text-rose-300" strokeWidth={1.75} />
                  <span>{emailSending ? 'กำลังส่งอีเมล...' : 'ส่งสำเนาเข้า Gmail ของท่าน'}</span>
                </>
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleAddCalendarActivity}
            disabled={calendarSaved}
            className={`w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 border cursor-pointer ${
              calendarSaved
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {calendarSaved ? (
              <>
                <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                <span>บันทึกกิจกรรมลงปฏิทินแล้ว</span>
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4 text-[var(--accent-ink)]" strokeWidth={1.75} />
                <span>บันทึกวันจัดกิจกรรมลง Google Calendar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
          >
            <Printer className="w-4 h-4" strokeWidth={1.75} />
            <span>พิมพ์หรือบันทึกเป็น PDF</span>
          </button>
        </div>

        {calendarMsg && (
          <p className="mt-3 text-xs text-[var(--accent-ink)] bg-[var(--accent-soft)] p-2.5 rounded-lg border border-[var(--accent-border)] print:hidden">
            {calendarMsg}
          </p>
        )}

        {emailMsg && (
          <p className="mt-3 text-xs text-[var(--text-secondary)] bg-[var(--bg-subtle)] p-2.5 rounded-lg border border-[var(--border-default)] print:hidden">
            {emailMsg}
          </p>
        )}

        <div className="mt-4 pt-3 border-t border-[var(--border-default)] text-right print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ปิดหน้าต่างนี้
          </button>
        </div>
      </div>
    </div>
  );
};
