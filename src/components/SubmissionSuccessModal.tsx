import React, { useState } from 'react';
import {
  CheckCircle,
  Printer,
  Mail,
  Calendar,
  X,
  Share2,
  Download,
  Building,
  Check,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { Submission, ConsentForm } from '../types';
import {
  formatThaiDateTime,
  generateSubmissionReceiptEmailHtml,
} from '../utils/dateUtils';
import {
  sendGmailEmail,
  createCalendarReminderEvent,
  getAccessToken,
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
      const endDate = new Date(actDate.getTime() + 4 * 60 * 60 * 1000); // 4 hours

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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Success Badge */}
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <CheckCircle className="w-9 h-9" />
          </div>
          <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200 mb-2">
            บันทึกสำเร็จเรียบร้อย
          </span>
          <h2 className="text-xl font-bold text-slate-900">
            ใบตอบรับออนไลน์ได้รับการบันทึกแล้ว
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            โรงเรียนได้รับข้อมูลการยินยอมและลายมือชื่อดิจิทัลแล้ว
          </p>
        </div>

        {/* Receipt Box - Printable */}
        <div
          id="printable-receipt"
          className="my-5 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-3 print:border-none print:p-0"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <span className="text-slate-500">รหัสยืนยันเอกสาร:</span>
            <span className="font-mono font-bold text-blue-900 bg-blue-100/70 px-2 py-0.5 rounded text-sm">
              {submission.confirmationCode}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500">ชื่อนักเรียน:</span>
            <span className="font-semibold text-slate-900">
              {submission.studentName} ({submission.studentClass} เลขที่ {submission.studentNumber})
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500">ผู้ปกครองผู้ลงชื่อ:</span>
            <span className="font-semibold text-slate-900">
              {submission.parentName} ({submission.parentRelationship})
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500">ผลการตัดสินใจ:</span>
            <span
              className={`font-bold px-2 py-0.5 rounded ${
                submission.decision === 'agree'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {submission.decision === 'agree' ? '✓ ยินยอมให้เข้าร่วม' : '✕ ไม่ยินยอม'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500">เวลาที่บันทึกข้อมูล:</span>
            <span className="text-slate-700">
              {formatThaiDateTime(submission.signedAt)}
            </span>
          </div>

          {/* Digital Signature graphic preview */}
          <div className="border-t border-slate-200 pt-3">
            <span className="text-slate-500 block mb-1 text-xs">ลายมือชื่อดิจิทัล:</span>
            <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-center">
              <img
                src={submission.signatureDataUrl}
                alt="ลายมือชื่อผู้ปกครอง"
                className="max-h-16 object-contain"
              />
            </div>
            <span className="text-[10px] text-slate-400 block text-center mt-1">
              ✓ ลงลายมือชื่ออิเล็กทรอนิกส์แล้วโดย {submission.parentName}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          {/* Send copy to Gmail */}
          {submission.parentEmail ? (
            <button
              onClick={handleSendEmailCopy}
              disabled={emailSending || emailSent}
              className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 border transition ${
                emailSent
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {emailSent ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>ส่งสำเนาเข้า Gmail แล้ว</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 text-rose-600" />
                  <span>{emailSending ? 'กำลังส่งอีเมล...' : 'ส่งสำเนาเข้า Gmail ของท่าน'}</span>
                </>
              )}
            </button>
          ) : null}

          {/* Add Activity to Calendar */}
          <button
            onClick={handleAddCalendarActivity}
            disabled={calendarSaved}
            className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 border transition ${
              calendarSaved
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {calendarSaved ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span>บันทึกกิจกรรมลงปฏิทินแล้ว</span>
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>บันทึกวันจัดกิจกรรมลง Google Calendar</span>
              </>
            )}
          </button>

          {/* Print button */}
          <button
            onClick={handlePrint}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์หรือบันทึกเป็น PDF</span>
          </button>
        </div>

        {calendarMsg && (
          <p className="mt-3 text-center text-xs text-blue-700 bg-blue-50 p-2.5 rounded-xl border border-blue-200">
            {calendarMsg}
          </p>
        )}

        {emailMsg && (
          <p className="mt-3 text-center text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200">
            {emailMsg}
          </p>
        )}

        <div className="mt-5 text-center">
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-600 underline"
          >
            ปิดหน้าต่างนี้
          </button>
        </div>
      </div>
    </div>
  );
};
