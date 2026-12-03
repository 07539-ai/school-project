import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Send,
  FileCheck,
  ShieldCheck,
  Building,
  HeartPulse,
  History,
  Search,
  Eye,
  FileText,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ConsentForm, Submission } from '../types';
import {
  getDeadlineStatus,
  formatThaiDateTime,
  generateSubmissionReceiptEmailHtml,
} from '../utils/dateUtils';
import { SignaturePad } from './SignaturePad';
import {
  createCalendarReminderEvent,
  sendGmailEmail,
  getAccessToken,
} from '../services/googleAuth';

interface ParentFormViewProps {
  form: ConsentForm | null;
  pendingForms: ConsentForm[];
  allForms: ConsentForm[];
  onSelectForm: (formId: string) => void;
  onSubmit: (submission: Submission) => void;
  onViewReceipt: (submission: Submission) => void;
  submissions?: Submission[];
  mySubmissions?: Submission[];
}

export const ParentFormView: React.FC<ParentFormViewProps> = ({
  form,
  pendingForms,
  allForms,
  onSelectForm,
  onSubmit,
  onViewReceipt,
  submissions = [],
  mySubmissions = [],
}) => {
  const [activeView, setActiveView] = useState<'pending' | 'history'>('pending');
  const [historySearch, setHistorySearch] = useState('');

  // Form input states
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState(
    form?.targetClass.includes('ป.4') ? 'ป.4/1' : 'ป.1/1'
  );
  const [studentNumber, setStudentNumber] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentRelationship, setParentRelationship] = useState<'บิดา' | 'มารดา' | 'ผู้ปกครอง' | 'ญาติ'>('บิดา');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [decision, setDecision] = useState<'agree' | 'disagree'>('agree');
  const [disagreeReason, setDisagreeReason] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Status & loading
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [calendarSaved, setCalendarSaved] = useState(false);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Reset form fields cleanly whenever switching to a different pending form
  useEffect(() => {
    setStudentName('');
    setStudentClass(form?.targetClass.includes('ป.4') ? 'ป.4/1' : 'ป.1/1');
    setStudentNumber('');
    setParentName('');
    setParentRelationship('บิดา');
    setParentPhone('');
    setParentEmail('');
    setDecision('agree');
    setDisagreeReason('');
    setEmergencyContactName('');
    setEmergencyContactPhone('');
    setMedicalNotes('');
    setSignatureDataUrl(null);
    setAgreedToTerms(false);
    setErrorMessage(null);
    setCalendarSaved(false);
    setCalendarError(null);
  }, [form?.id]);

  const deadlineInfo = form ? getDeadlineStatus(form.deadline) : null;

  // Add deadline reminder to Google Calendar
  const handleAddToCalendar = async () => {
    if (!form) return;
    try {
      setCalendarLoading(true);
      setCalendarError(null);

      const deadlineDate = new Date(form.deadline);
      const startDate = new Date(deadlineDate.getTime() - 60 * 60 * 1000); // 1 hour span

      const res = await createCalendarReminderEvent({
        title: `[กำหนดส่ง] ${form.title}`,
        description: `กำหนดส่งใบตอบรับออนไลน์ของโรงเรียน ${form.schoolName}\nรหัสแบบฟอร์ม: ${form.code}\nกรุณาลงชื่อส่งภายในเวลาที่กำหนด`,
        startIso: startDate.toISOString(),
        endIso: deadlineDate.toISOString(),
        location: form.location,
      });

      if (res.success) {
        setCalendarSaved(true);
      } else {
        setCalendarError(res.error || 'กรุณาเข้าสู่ระบบ Google เพื่อบันทึกลงปฏิทิน');
      }
    } catch (err: any) {
      setCalendarError(err.message || 'เกิดข้อผิดพลาดในการบันทึกปฏิทิน');
    } finally {
      setCalendarLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setErrorMessage(null);

    // Form Validations
    if (!studentName.trim()) {
      setErrorMessage('กรุณาระบุชื่อ-นามสกุลของนักเรียน');
      return;
    }
    if (!studentNumber.trim()) {
      setErrorMessage('กรุณาระบุเลขที่ของนักเรียน');
      return;
    }
    if (!parentName.trim()) {
      setErrorMessage('กรุณาระบุชื่อ-นามสกุลของผู้ปกครอง');
      return;
    }
    if (!parentPhone.trim() || parentPhone.length < 9) {
      setErrorMessage('กรุณาระบุหมายเลขโทรศัพท์ที่สามารถติดต่อได้');
      return;
    }
    if (decision === 'disagree' && !disagreeReason.trim()) {
      setErrorMessage('กรณีไม่ยินยอม กรุณาระบุเหตุผลประกอบ');
      return;
    }
    if (!signatureDataUrl) {
      setErrorMessage('กรุณาลงลายมือชื่อดิจิทัลในช่องลงชื่อ');
      return;
    }
    if (!agreedToTerms) {
      setErrorMessage('กรุณาทำเครื่องหมายยินยอมรับรองความถูกต้องของข้อมูล');
      return;
    }

    setSubmitting(true);

    try {
      const confirmationCode = `CDS-${Math.floor(100000 + Math.random() * 900000)}`;
      const signedAt = new Date().toISOString();

      const newSubmission: Submission = {
        id: `sub-${Date.now()}`,
        formId: form.id,
        confirmationCode,
        studentName,
        studentClass,
        studentNumber,
        parentName,
        parentRelationship,
        parentPhone,
        parentEmail,
        decision,
        disagreeReason: decision === 'disagree' ? disagreeReason : undefined,
        emergencyContactName: emergencyContactName || undefined,
        emergencyContactPhone: emergencyContactPhone || undefined,
        medicalNotes: medicalNotes || undefined,
        signatureDataUrl,
        signedAt,
      };

      // Try sending confirmation email via Gmail if recipient email is provided and user is logged in
      if (parentEmail.trim() && getAccessToken()) {
        try {
          const emailHtml = generateSubmissionReceiptEmailHtml({
            parentName,
            studentName,
            studentClass,
            studentNumber,
            formTitle: form.title,
            formCode: form.code,
            decisionText: decision === 'agree' ? 'ยินยอม / อนุญาตให้เข้าร่วม' : `ไม่ยินยอม (${disagreeReason})`,
            confirmationCode,
            signedAtText: formatThaiDateTime(signedAt),
            schoolName: form.schoolName,
          });

          await sendGmailEmail({
            to: parentEmail.trim(),
            subject: `[ยืนยันรับเอกสาร] ใบตอบรับ ${form.title} - ${studentName}`,
            htmlBody: emailHtml,
            senderName: form.schoolName,
          });
          newSubmission.gmailConfirmationSent = true;
        } catch (mailErr) {
          console.warn('Could not send confirmation email:', mailErr);
        }
      }

      // Fire confetti effect
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (confettiErr) {
        console.warn('Confetti unavailable in iframe environment:', confettiErr);
      }

      onSubmit(newSubmission);
    } catch (err: any) {
      setErrorMessage(err.message || 'เกิดข้อผิดพลาดในการส่งแบบตอบรับ');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHistory = mySubmissions.filter((sub) => {
    if (!historySearch.trim()) return true;
    const q = historySearch.toLowerCase();
    const matchedForm = allForms.find((f) => f.id === sub.formId);
    return (
      sub.studentName.toLowerCase().includes(q) ||
      sub.parentName.toLowerCase().includes(q) ||
      sub.confirmationCode.toLowerCase().includes(q) ||
      (matchedForm?.title.toLowerCase().includes(q) ?? false) ||
      (matchedForm?.code.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Form Switcher Selector & History Toggle (พื้นหลังสีน้ำเงินเข้ม) */}
      <div className="bg-[#0B1E3F] rounded-2xl border-2 border-blue-800 p-4 sm:p-5 shadow-xl space-y-4 text-white">
        {/* Top Tabs: ใบตอบรับที่รอลงชื่อ vs ประวัติการส่งใบตอบรับ */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-800/80">
          <div className="flex items-center gap-2 bg-blue-950/80 p-1 rounded-xl border border-blue-800">
            <button
              id="parent-tab-pending"
              type="button"
              onClick={() => setActiveView('pending')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeView === 'pending'
                  ? 'bg-amber-400 text-blue-950 shadow-sm'
                  : 'text-blue-200 hover:text-white hover:bg-blue-900/60'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>รอลงชื่อ</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-black ${
                  activeView === 'pending'
                    ? 'bg-blue-950 text-amber-300'
                    : 'bg-blue-800 text-blue-100'
                }`}
              >
                {pendingForms.length}
              </span>
            </button>
            <button
              id="parent-tab-history"
              type="button"
              onClick={() => setActiveView('history')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeView === 'history'
                  ? 'bg-amber-400 text-blue-950 shadow-sm'
                  : 'text-blue-200 hover:text-white hover:bg-blue-900/60'
              }`}
            >
              <History className="w-4 h-4 shrink-0" />
              <span>ประวัติการส่งใบตอบรับ</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-black ${
                  activeView === 'history'
                    ? 'bg-blue-950 text-amber-300'
                    : 'bg-emerald-700/80 text-emerald-100'
                }`}
              >
                {mySubmissions.length}
              </span>
            </button>
          </div>

          {activeView === 'pending' && form && (
            <span className="self-start sm:self-center text-xs sm:text-sm text-amber-300 font-mono font-bold bg-blue-900/90 px-2.5 py-1 rounded-lg border border-blue-700 shadow-inner shrink-0">
              {form.code}
            </span>
          )}
        </div>

        {activeView === 'pending' ? (
          pendingForms.length > 0 && form ? (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-amber-300 bg-amber-400/20 px-2.5 py-0.5 rounded-full border border-amber-300/30">
                  📑 แบบตอบรับ
                </span>
                <label className="block text-sm font-bold text-blue-100 tracking-wide">
                  เลือกแบบตอบรับที่ต้องการลงชื่อ:
                </label>
              </div>

              {/* Mobile Quick Select Dropdown */}
              <div className="sm:hidden">
                <select
                  value={form.id}
                  onChange={(e) => onSelectForm(e.target.value)}
                  className="w-full bg-slate-900/90 text-white text-sm font-bold p-3 rounded-xl border-2 border-amber-400/70 focus:outline-hidden focus:ring-2 focus:ring-amber-400 shadow-inner"
                >
                  {pendingForms.map((f) => {
                    const status = getDeadlineStatus(f.deadline);
                    return (
                      <option key={f.id} value={f.id} className="bg-slate-900 text-white">
                        {f.code}: {f.title} ({status.label})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Responsive Grid of Pending Form Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {pendingForms.map((f) => {
                  const status = getDeadlineStatus(f.deadline);
                  const isSelected = f.id === form.id;
                  const fSubs = submissions.filter((s) => s.formId === f.id).length;
                  const fExpected = f.totalExpectedStudents || 20;
                  const fPending = Math.max(0, fExpected - fSubs);

                  return (
                    <button
                      key={f.id}
                      type="button"
                      id={`select-form-${f.id}`}
                      onClick={() => onSelectForm(f.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-2 border-amber-400 bg-white text-slate-900 shadow-xl ring-2 ring-amber-400/40'
                          : 'border-blue-800/80 bg-blue-900/40 text-white hover:bg-blue-900/70 hover:border-blue-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <span
                            className={`text-xs font-mono font-bold ${
                              isSelected ? 'text-blue-950 font-black' : 'text-blue-300'
                            }`}
                          >
                            {f.code}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                              isSelected
                                ? status.badgeClass
                                : 'bg-white/10 text-white border-white/20'
                            }`}
                          >
                            {status.label}
                          </span>
                        </div>
                        <div
                          className={`text-sm font-bold leading-snug line-clamp-2 ${
                            isSelected ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {f.title}
                        </div>
                      </div>
                      <div
                        className={`mt-2.5 pt-2 border-t space-y-1.5 ${
                          isSelected ? 'border-slate-100' : 'border-blue-800/60'
                        }`}
                      >
                        <div
                          className={`text-xs flex items-center gap-1 ${
                            isSelected ? 'text-slate-500' : 'text-blue-200'
                          }`}
                        >
                          <Clock
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isSelected ? 'text-slate-400' : 'text-blue-300'
                            }`}
                          />
                          <span>{status.timeRemainingText}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs">
                          <span
                            className={`font-bold px-2 py-0.5 rounded ${
                              isSelected
                                ? 'text-emerald-800 bg-emerald-100/70'
                                : 'text-emerald-300 bg-emerald-950/80 border border-emerald-700/50'
                            }`}
                          >
                            ✓ ส่งแล้ว {fSubs}
                          </span>
                          <span
                            className={`font-bold px-2 py-0.5 rounded ${
                              isSelected
                                ? 'text-amber-900 bg-amber-100/80'
                                : 'text-amber-300 bg-amber-950/80 border border-amber-700/50'
                            }`}
                          >
                            ⏳ ค้าง {fPending}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="bg-blue-900/50 border border-blue-700/80 rounded-xl p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  ส่งใบตอบรับครบทุกฉบับแล้ว!
                </h3>
                <p className="text-xs sm:text-sm text-blue-200 mt-1">
                  ใบตอบรับที่ท่านส่งแล้วถูกย้ายไปเก็บไว้ในเมนู &ldquo;ประวัติการส่งใบตอบรับ&rdquo; เรียบร้อยแล้ว
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('history')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-blue-950 text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
              >
                <History className="w-4 h-4" />
                <span>ดูประวัติการส่งใบตอบรับ ({mySubmissions.length} ฉบับ)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-blue-100">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-amber-300" />
                <span>ประวัติการส่งใบตอบรับของท่าน</span>
              </h2>
              <p className="text-xs text-blue-200 mt-0.5">
                รายการใบตอบรับที่ลงชื่อส่งเรียบร้อยแล้ว สามารถเปิดดูหลักฐานและพิมพ์ใบยืนยันได้ตลอดเวลา
              </p>
            </div>
          </div>
        )}
      </div>

      {/* SUBMISSION HISTORY VIEW */}
      {activeView === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          {mySubmissions.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="ค้นหาในประวัติ (ชื่อแบบฟอร์ม, ชื่อนักเรียน, รหัสยืนยัน)..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-900"
              />
            </div>
          )}

          {mySubmissions.length === 0 ? (
            <div className="text-center py-12 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center mx-auto">
                <History className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-800">
                  ยังไม่มีประวัติการส่งใบตอบรับ
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  เมื่อท่านลงชื่อส่งใบตอบรับฉบับใดแล้ว ใบตอบรับนั้นจะมาแสดงในประวัตินี้ทันที
                </p>
              </div>
              {pendingForms.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveView('pending')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1E3F] hover:bg-blue-900 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>ไปหน้าเลือกใบตอบรับที่รอลงชื่อ</span>
                </button>
              )}
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              ไม่พบรายการประวัติที่ตรงกับคำค้นหา
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((sub) => {
                const subForm = allForms.find((f) => f.id === sub.formId);
                return (
                  <div
                    key={sub.id}
                    className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-slate-50/60 hover:bg-white hover:border-blue-200 transition shadow-2xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {subForm && (
                            <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {subForm.code}
                            </span>
                          )}
                          <span className="font-mono text-xs font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                            รหัสยืนยัน: {sub.confirmationCode}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                              sub.decision === 'agree'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {sub.decision === 'agree' ? '✓ ยินยอมเข้าร่วม' : '✕ ไม่ยินยอม'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          {subForm?.title || 'แบบตอบรับออนไลน์'}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onViewReceipt(sub)}
                        className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1E3F] hover:bg-blue-900 text-white text-xs font-bold transition shadow-xs shrink-0 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>ดูหลักฐาน / พิมพ์</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-slate-200/80 text-xs text-slate-600">
                      <div>
                        <span className="text-slate-400 block">นักเรียน:</span>
                        <span className="font-semibold text-slate-900">
                          {sub.studentName} ({sub.studentClass} เลขที่ {sub.studentNumber})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">ผู้ปกครองที่ลงชื่อ:</span>
                        <span className="font-semibold text-slate-900">
                          {sub.parentName} ({sub.parentRelationship})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">วันเวลาที่ส่ง:</span>
                        <span className="font-semibold text-slate-900">
                          {formatThaiDateTime(sub.signedAt)}
                        </span>
                      </div>
                    </div>

                    {sub.disagreeReason && (
                      <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                        <strong>เหตุผลที่ไม่ยินยอม:</strong> {sub.disagreeReason}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="text-[11px] text-slate-500">
                        โทร: <span className="font-mono text-slate-700">{sub.parentPhone}</span>
                        {sub.parentEmail && (
                          <>
                            {' • '}
                            อีเมล: <span className="font-mono text-slate-700">{sub.parentEmail}</span>
                          </>
                        )}
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 flex items-center justify-center">
                        <img
                          src={sub.signatureDataUrl}
                          alt="ลายเซ็น"
                          className="h-7 object-contain"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Document Container (Only visible on pending tab when a pending form exists) */}
      {activeView === 'pending' && form && deadlineInfo && (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Document Header - Official School Format */}
        <div className="border-b border-slate-200 bg-slate-50/80 p-6 sm:p-8 text-center relative">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-900 text-white shadow-md shadow-blue-900/10 mb-3">
            <Building className="w-7 h-7 text-blue-100" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {form.schoolName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            หนังสือขอความยินยอมและแบบตอบรับจากผู้ปกครองออนไลน์
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-3 text-xs text-slate-500 font-medium">
            <span className="bg-white px-2.5 py-1 rounded-md border border-slate-200">
              รหัสเอกสาร: <strong className="text-slate-800">{form.code}</strong>
            </span>
            <span className="bg-white px-2.5 py-1 rounded-md border border-slate-200">
              ปีการศึกษา: <strong className="text-slate-800">{form.academicYear}</strong>
            </span>
            <span className="bg-white px-2.5 py-1 rounded-md border border-slate-200">
              ระดับชั้น: <strong className="text-slate-800">{form.targetClass}</strong>
            </span>
          </div>

          {/* Prominent Submission Deadline Card with Countdown */}
          <div className="mt-6 max-w-xl mx-auto rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500 text-white shrink-0 mt-0.5">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                      กำหนดส่งแบบตอบรับ (Deadline)
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${deadlineInfo.badgeClass}`}
                    >
                      {deadlineInfo.label}
                    </span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                    {formatThaiDateTime(form.deadline)}
                  </div>
                  <div className="text-xs font-semibold text-rose-600 mt-0.5">
                    ⏳ {deadlineInfo.timeRemainingText}
                  </div>
                  {submissions.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded">
                        ✓ ส่งแล้ว {submissions.filter((s) => s.formId === form.id).length} คน
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded">
                        ⏳ ยังไม่ส่ง {Math.max(0, (form.totalExpectedStudents || 20) - submissions.filter((s) => s.formId === form.id).length)} คน
                      </span>
                      <span className="text-slate-500 text-[11px]">
                        (จากนักเรียน {form.targetClass} ทั้งหมด {form.totalExpectedStudents || 20} คน)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Google Calendar Action */}
              <div className="shrink-0">
                <button
                  type="button"
                  id="btn-calendar-reminder-form"
                  onClick={handleAddToCalendar}
                  disabled={calendarLoading || calendarSaved}
                  className={`w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition shadow-xs ${
                    calendarSaved
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                  title="บันทึกเข้า Google Calendar เพื่อให้แจ้งเตือนอัตโนมัติ"
                >
                  {calendarSaved ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>บันทึกลง Calendar แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span>{calendarLoading ? 'กำลังบันทึก...' : 'ตั้งเตือนใน Calendar'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {calendarError && (
              <p className="mt-2 text-xs text-rose-600 bg-white/90 p-2 rounded border border-rose-200">
                {calendarError}
              </p>
            )}
          </div>
        </div>

        {/* Form Body & Content Details */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Activity Description */}
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-2">
              {form.title}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed indent-8 text-justify font-sans">
              {form.description}
            </p>
          </div>

          {/* Activity Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-500 block text-xs">วันและเวลาจัดกิจกรรม:</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDateTime(form.activityDate)}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-500 block text-xs">สถานที่จัดกิจกรรม:</span>
                <span className="font-semibold text-slate-900">{form.location}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-500 block text-xs">ครูผู้รับผิดชอบ:</span>
                <span className="font-semibold text-slate-900">
                  {form.teacherContact.name} ({form.teacherContact.phone})
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-500 block text-xs">อีเมลติดต่อ:</span>
                <span className="font-semibold text-slate-900">
                  {form.teacherContact.email}
                </span>
              </div>
            </div>
          </div>

          {/* Important Points Checklist */}
          {form.detailedPoints && form.detailedPoints.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                รายละเอียดและการดูแลความปลอดภัย
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                {form.detailedPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0"></span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Parent Interactive Input Form */}
          <form onSubmit={handleSubmit} className="pt-4 border-t border-slate-200 space-y-6">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-blue-800" />
              ส่วนที่ผู้ปกครองต้องกรอกและลงลายมือชื่อ
            </h3>

            {/* Student Information */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 space-y-4">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                1. ข้อมูลนักเรียน
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อ-นามสกุล นักเรียน <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="student-name-input"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="เช่น เด็กชายรักเรียน ขยันยิ่ง"
                    required
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชั้น/ห้อง <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="student-class-input"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    placeholder="เช่น ป.4/1"
                    required
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เลขที่ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="student-number-input"
                    value={studentNumber}
                    onChange={(e) => setStudentNumber(e.target.value)}
                    placeholder="เช่น 15"
                    required
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                    โรคประจำตัว / ข้อควรระวัง / ประวัติแพ้อาหารหรือยา (ถ้ามี)
                  </label>
                  <input
                    type="text"
                    id="medical-notes-input"
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    placeholder="เช่น แพ้อาหารทะเล, มีโรคหอบหืด (ถ้าไม่มีให้เว้นว่าง)"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Parent Information */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 space-y-4">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                2. ข้อมูลผู้ปกครอง
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อ-นามสกุล ผู้ปกครอง <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="parent-name-input"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="เช่น นายมานพ ขยันยิ่ง"
                    required
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ความสัมพันธ์กับนักเรียน
                  </label>
                  <select
                    id="parent-rel-select"
                    value={parentRelationship}
                    onChange={(e) => setParentRelationship(e.target.value as any)}
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="บิดา">บิดา</option>
                    <option value="มารดา">มารดา</option>
                    <option value="ผู้ปกครอง">ผู้ปกครอง</option>
                    <option value="ญาติ">ญาติ / ผู้ดูแล</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เบอร์โทรศัพท์ติดต่อ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    id="parent-phone-input"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="เช่น 081-234-5678"
                    required
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center justify-between">
                    <span>อีเมลสำหรับรับสำเนาใบตอบรับ (Gmail)</span>
                    <span className="text-[10px] text-blue-600">รับหลักฐานทันที</span>
                  </label>
                  <input
                    type="email"
                    id="parent-email-input"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Parent Decision Option */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                3. การตัดสินใจของผู้ปกครอง <span className="text-rose-500">*</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  htmlFor="decision-agree"
                  className={`cursor-pointer p-4 rounded-xl border transition-all flex items-start gap-3 ${
                    decision === 'agree'
                      ? 'border-emerald-500 bg-emerald-50/60 shadow-xs ring-1 ring-emerald-500'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    id="decision-agree"
                    name="decision"
                    value="agree"
                    checked={decision === 'agree'}
                    onChange={() => setDecision('agree')}
                    className="mt-1 w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ยินยอม / อนุญาตให้เข้าร่วม
                    </span>
                    <p className="text-xs text-slate-500 mt-1">
                      อนุญาตให้นักเรียนเข้าร่วมกิจกรรมตามวัน เวลา และสถานที่ที่โรงเรียนกำหนด
                    </p>
                  </div>
                </label>

                <label
                  htmlFor="decision-disagree"
                  className={`cursor-pointer p-4 rounded-xl border transition-all flex items-start gap-3 ${
                    decision === 'disagree'
                      ? 'border-rose-500 bg-rose-50/60 shadow-xs ring-1 ring-rose-500'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    id="decision-disagree"
                    name="decision"
                    value="disagree"
                    checked={decision === 'disagree'}
                    onChange={() => setDecision('disagree')}
                    className="mt-1 w-4 h-4 text-rose-600 focus:ring-rose-500"
                  />
                  <div>
                    <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      ไม่ยินยอม / ไม่อนุญาต
                    </span>
                    <p className="text-xs text-slate-500 mt-1">
                      ไม่สามารถเข้าร่วมกิจกรรมได้เนื่องจากติดภารกิจหรือเหตุจำเป็น
                    </p>
                  </div>
                </label>
              </div>

              {decision === 'disagree' && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-rose-800 mb-1">
                    กรุณาระบุเหตุผลที่ไม่สามารถเข้าร่วมได้ <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="disagree-reason-input"
                    value={disagreeReason}
                    onChange={(e) => setDisagreeReason(e.target.value)}
                    placeholder="เช่น ติดภารกิจครอบครัวต่างจังหวัด, มีปัญหาสุขภาพกำลังพักฟื้น"
                    rows={2}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-rose-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                  />
                </div>
              )}
            </div>

            {/* Digital Signature Canvas Section */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  4. ลงลายมือชื่อดิจิทัลของผู้ปกครอง <span className="text-rose-500">*</span>
                </h4>
                <span className="text-xs text-slate-500">
                  มีผลทางกฎหมายตาม พ.ร.บ. ว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์
                </span>
              </div>

              <SignaturePad key={form.id} onSignatureChange={setSignatureDataUrl} />
            </div>

            {/* Terms Certification Checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  id="agree-terms-checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  ข้าพเจ้าขอรับรองว่าข้อมูลทั้งหมดข้างต้นเป็นความจริงทุกประการ
                  และข้าพเจ้าในฐานะผู้ปกครองได้ลงลายมือชื่อดิจิทัลเพื่อส่งแบบตอบรับนี้ด้วยความสมัครใจ
                </span>
              </label>
            </div>

            {/* Error banner */}
            {errorMessage && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-3">
              <button
                type="submit"
                id="submit-consent-form-button"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-medium text-sm sm:text-base flex items-center justify-center gap-2 transition shadow-md shadow-blue-900/20 disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting ? 'กำลังบันทึกและส่งข้อมูล...' : 'ยืนยันและส่งใบตอบรับออนไลน์'}
                </span>
              </button>
              <p className="text-center text-[11px] text-slate-400 mt-2">
                เมื่อกดส่งแล้ว ท่านจะได้รับรหัสยืนยันการตอบรับ และสามารถพิมพ์หรือดาวน์โหลดหลักฐานได้ทันที
              </p>
            </div>
          </form>
        </div>
      </div>
      )}
    </div>
  );
};
