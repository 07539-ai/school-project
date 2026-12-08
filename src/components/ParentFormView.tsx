import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Send,
  FileCheck,
  ShieldCheck,
  HeartPulse,
  History,
  Search,
  Eye,
  FileText,
  ArrowRight,
  Layers,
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
      const startDate = new Date(deadlineDate.getTime() - 60 * 60 * 1000);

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

      try {
        confetti({
          particleCount: 90,
          spread: 65,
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
      {/* Top Form Switcher & History Navigation (Deep Academic Navy) */}
      <section className="bg-[#16325B] rounded-xl border border-[#23477B] p-4 sm:p-6 text-white space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/15">
          <div className="flex items-center gap-1 bg-[#0F2442] p-1 rounded-lg border border-white/10">
            <button
              id="parent-tab-pending"
              type="button"
              onClick={() => setActiveView('pending')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                activeView === 'pending'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                  : 'text-[#C5D4E8] hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>รอลงชื่อ</span>
              <span
                className={`ml-0.5 font-mono text-xs tabular-nums ${
                  activeView === 'pending' ? 'text-[var(--accent-ink)] font-semibold' : 'text-[#9BB4D6]'
                }`}
              >
                ({pendingForms.length})
              </span>
            </button>
            <button
              id="parent-tab-history"
              type="button"
              onClick={() => setActiveView('history')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                activeView === 'history'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                  : 'text-[#C5D4E8] hover:text-white'
              }`}
            >
              <History className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>ประวัติการส่งใบตอบรับ</span>
              <span
                className={`ml-0.5 font-mono text-xs tabular-nums ${
                  activeView === 'history' ? 'text-[var(--accent-ink)] font-semibold' : 'text-[#9BB4D6]'
                }`}
              >
                ({mySubmissions.length})
              </span>
            </button>
          </div>

          {activeView === 'pending' && form && (
            <div className="self-start sm:self-center text-xs sm:text-sm font-mono font-medium text-[#E5EDF7] tracking-wide">
              {form.code}
            </div>
          )}
        </div>

        {activeView === 'pending' ? (
          pendingForms.length > 0 && form ? (
            <>
              <div className="flex items-center gap-2 text-sm font-medium text-[#E5EDF7]">
                <Layers className="w-4 h-4 text-[#9BB4D6] shrink-0" strokeWidth={1.75} />
                <label className="block tracking-normal">
                  เลือกแบบตอบรับที่ต้องการลงชื่อ
                </label>
              </div>

              {/* Mobile Quick Select Dropdown */}
              <div className="sm:hidden">
                <select
                  value={form.id}
                  onChange={(e) => onSelectForm(e.target.value)}
                  className="w-full bg-[#0F2442] text-white text-base sm:text-sm font-medium p-3 rounded-lg border border-white/25 focus:border-white"
                >
                  {pendingForms.map((f) => {
                    const status = getDeadlineStatus(f.deadline);
                    return (
                      <option key={f.id} value={f.id} className="bg-[#0F2442] text-white">
                        {f.code}: {f.title} ({status.label})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Responsive Grid of Pending Form Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {pendingForms.map((f) => {
                  const status = getDeadlineStatus(f.deadline);
                  const isSelected = f.id === form.id;

                  return (
                    <button
                      key={f.id}
                      type="button"
                      id={`select-form-${f.id}`}
                      onClick={() => onSelectForm(f.id)}
                      className={`text-left p-4 rounded-lg border flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-white ring-2 ring-[#F59E0B]'
                          : 'bg-[#1D3E6F] text-white border-[#2E548C] hover:bg-[#234880]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-mono font-medium ${
                              isSelected ? 'text-[var(--accent-ink)]' : 'text-[#B5CBE8]'
                            }`}
                          >
                            {f.code}
                          </span>
                          <span
                            className={`font-medium ${
                              isSelected
                                ? status.status === 'urgent'
                                  ? 'text-rose-700 dark:text-rose-300'
                                  : status.status === 'approaching'
                                  ? 'text-amber-800 dark:text-amber-300'
                                  : 'text-emerald-700 dark:text-emerald-300'
                                : status.status === 'urgent'
                                ? 'text-rose-200'
                                : status.status === 'approaching'
                                ? 'text-amber-200'
                                : 'text-emerald-200'
                            }`}
                          >
                            {status.label}
                          </span>
                        </div>
                        <div
                          className={`text-sm font-semibold leading-[1.5] line-clamp-2 ${
                            isSelected ? 'text-[var(--text-primary)]' : 'text-white'
                          }`}
                        >
                          {f.title}
                        </div>
                      </div>

                      <div
                        className={`mt-3 pt-2.5 border-t space-y-1.5 ${
                          isSelected ? 'border-[var(--border-default)]' : 'border-white/15'
                        }`}
                      >
                        <div
                          className={`text-xs flex items-center gap-1.5 ${
                            isSelected ? 'text-[var(--text-secondary)]' : 'text-[#C5D4E8]'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                          <span>{status.timeRemainingText}</span>
                        </div>
                        <div
                          className={`text-xs tabular-nums ${
                            isSelected ? 'text-[var(--text-tertiary)]' : 'text-[#9BB4D6]'
                          }`}
                        >
                          กำหนดส่ง {formatThaiDateTime(f.deadline)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="bg-[#0F2442] border border-white/15 rounded-lg p-5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    ส่งใบตอบรับครบทุกฉบับแล้ว
                  </h3>
                  <p className="text-xs sm:text-sm text-[#C5D4E8] mt-0.5">
                    ใบตอบรับที่ท่านส่งแล้วถูกย้ายไปจัดเก็บในเมนู &ldquo;ประวัติการส่งใบตอบรับ&rdquo; เรียบร้อยแล้ว
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('history')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--accent-ink)] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <History className="w-4 h-4" strokeWidth={1.75} />
                <span>ดูประวัติ ({mySubmissions.length})</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          )
        ) : (
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-[#B5CBE8]" strokeWidth={1.75} />
              <span>ประวัติการส่งใบตอบรับของท่าน</span>
            </h2>
            <p className="text-xs text-[#C5D4E8] mt-1">
              รายการใบตอบรับที่ลงชื่อส่งเรียบร้อยแล้ว สามารถเปิดดูหลักฐานและพิมพ์ใบยืนยันย้อนหลังได้
            </p>
          </div>
        )}
      </section>

      {/* SUBMISSION HISTORY VIEW */}
      {activeView === 'history' && (
        <section className="bg-[var(--bg-surface)] rounded-xl border border-[var(--border-default)] p-5 sm:p-6 space-y-4">
          {mySubmissions.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="ค้นหาในประวัติ (ชื่อแบบฟอร์ม, ชื่อนักเรียน, รหัสยืนยัน)..."
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-default)] rounded-lg text-base sm:text-sm focus:bg-[var(--bg-surface)] focus:border-[var(--accent-ink)]"
              />
            </div>
          )}

          {mySubmissions.length === 0 ? (
            <div className="py-10 px-6 bg-[var(--bg-canvas)] rounded-lg border border-dashed border-[var(--border-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                  <History className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                    ยังไม่มีประวัติการส่งใบตอบรับ
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                    เมื่อท่านลงชื่อส่งใบตอบรับฉบับใดแล้ว ใบตอบรับนั้นจะมาแสดงในประวัตินี้ทันที
                  </p>
                </div>
              </div>
              {pendingForms.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveView('pending')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-4 h-4" strokeWidth={1.75} />
                  <span>ไปหน้าใบตอบรับที่รอลงชื่อ</span>
                </button>
              )}
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)] bg-[var(--bg-canvas)] rounded-lg border border-[var(--border-default)]">
              ไม่พบรายการประวัติที่ตรงกับคำค้นหา
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg overflow-hidden">
              {filteredHistory.map((sub) => {
                const subForm = allForms.find((f) => f.id === sub.formId);
                return (
                  <div
                    key={sub.id}
                    className="p-4 sm:p-5 bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)] space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap text-xs">
                          {subForm && (
                            <span className="font-mono font-medium text-[var(--accent-ink)]">
                              {subForm.code}
                            </span>
                          )}
                          <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
                          <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                            รหัสยืนยัน {sub.confirmationCode}
                          </span>
                          <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              sub.decision === 'agree'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {sub.decision === 'agree' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                <span>ยินยอมเข้าร่วม</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                                <span>ไม่ยินยอม</span>
                              </>
                            )}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] leading-snug">
                          {subForm?.title || 'แบบตอบรับออนไลน์'}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onViewReceipt(sub)}
                        className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
                        <span>ดูหลักฐาน / พิมพ์</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-[var(--border-default)] text-xs">
                      <div>
                        <span className="text-[var(--text-tertiary)] block">นักเรียน</span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {sub.studentName} ({sub.studentClass} เลขที่ {sub.studentNumber})
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-tertiary)] block">ผู้ปกครองที่ลงชื่อ</span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {sub.parentName} ({sub.parentRelationship})
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-tertiary)] block">วันเวลาที่ส่ง</span>
                        <span className="font-medium text-[var(--text-primary)] tabular-nums">
                          {formatThaiDateTime(sub.signedAt)}
                        </span>
                      </div>
                    </div>

                    {sub.disagreeReason && (
                      <div className="text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 px-3 py-2 rounded-lg">
                        <strong>เหตุผลที่ไม่ยินยอม:</strong> {sub.disagreeReason}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                        {sub.parentPhone}
                        {sub.parentEmail ? ` · ${sub.parentEmail}` : ''}
                      </div>
                      <div className="bg-white border border-[var(--border-default)] rounded-md px-2.5 py-1 flex items-center justify-center">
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
        </section>
      )}

      {/* Main Document Container (Only visible on pending tab when a pending form exists) */}
      {activeView === 'pending' && form && deadlineInfo && (
        <article className="bg-[var(--bg-surface)] rounded-xl border border-[var(--border-default)] overflow-hidden">
          {/* Asymmetric Official School Document Header */}
          <div className="border-b border-[var(--border-default)] bg-[var(--bg-canvas)] p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="flex items-start gap-4">
                <img
                  src="/assets/aistudio/CD-Logo-TH_Color-3D_9f79d3c7.png"
                  alt="ตราโรงเรียนจิตรลดา"
                  className="w-14 sm:w-16 h-auto object-contain shrink-0"
                />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="font-mono font-semibold text-[var(--accent-ink)]">
                      {form.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>ปีการศึกษา {form.academicYear}</span>
                    <span aria-hidden="true">·</span>
                    <span>{form.targetClass}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                    {form.schoolName}
                  </h1>
                  <p className="text-sm text-[var(--text-secondary)]">
                    หนังสือขอความยินยอมและแบบตอบรับจากผู้ปกครองออนไลน์
                  </p>
                </div>
              </div>

              {/* Deadline & Calendar Utility */}
              <div className="rounded-lg border border-[var(--banner-warn-border)] bg-[var(--banner-warn-bg)] p-4 lg:min-w-[300px] space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" strokeWidth={1.75} />
                    กำหนดส่งแบบตอบรับ
                  </span>
                  <span className={`font-semibold ${
                    deadlineInfo.status === 'urgent'
                      ? 'text-rose-700 dark:text-rose-300'
                      : deadlineInfo.status === 'approaching'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                  }`}>
                    {deadlineInfo.label}
                  </span>
                </div>

                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatThaiDateTime(form.deadline)}
                  </div>
                  <div className="text-xs font-medium text-rose-700 dark:text-rose-300 mt-0.5">
                    {deadlineInfo.timeRemainingText}
                  </div>
                </div>

                <button
                  type="button"
                  id="btn-calendar-reminder-form"
                  onClick={handleAddToCalendar}
                  disabled={calendarLoading || calendarSaved}
                  className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    calendarSaved
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                      : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                  title="บันทึกเข้า Google Calendar เพื่อให้แจ้งเตือนอัตโนมัติ"
                >
                  {calendarSaved ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                      <span>บันทึกลง Calendar แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
                      <span>{calendarLoading ? 'กำลังบันทึก...' : 'ตั้งเตือนใน Calendar'}</span>
                    </>
                  )}
                </button>

                {calendarError && (
                  <p className="text-xs text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 p-2 rounded-md border border-rose-200 dark:border-rose-800/60">
                    {calendarError}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Document Body & Interactive Form */}
          <div className="p-6 sm:p-8 space-y-8">
            {/* Activity Description */}
            <div className="space-y-3">
              <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                {form.title}
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.75] max-w-3xl">
                {form.description}
              </p>
            </div>

            {/* Activity Details (Hairline Grid, no nested card box) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-5 border-y border-[var(--border-default)] text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[var(--accent-ink)] shrink-0 mt-1" strokeWidth={1.75} />
                <div>
                  <span className="text-[var(--text-tertiary)] block text-xs">วันและเวลาจัดกิจกรรม</span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {formatThaiDateTime(form.activityDate)}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[var(--accent-ink)] shrink-0 mt-1" strokeWidth={1.75} />
                <div>
                  <span className="text-[var(--text-tertiary)] block text-xs">สถานที่จัดกิจกรรม</span>
                  <span className="font-medium text-[var(--text-primary)]">{form.location}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[var(--accent-ink)] shrink-0 mt-1" strokeWidth={1.75} />
                <div>
                  <span className="text-[var(--text-tertiary)] block text-xs">ครูผู้รับผิดชอบ</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {form.teacherContact.name} · <span className="font-mono">{form.teacherContact.phone}</span>
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[var(--accent-ink)] shrink-0 mt-1" strokeWidth={1.75} />
                <div>
                  <span className="text-[var(--text-tertiary)] block text-xs">อีเมลติดต่อ</span>
                  <span className="font-medium font-mono text-[var(--text-primary)]">
                    {form.teacherContact.email}
                  </span>
                </div>
              </div>
            </div>

            {/* Important Points Checklist */}
            {form.detailedPoints && form.detailedPoints.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-ink)]" strokeWidth={1.75} />
                  <span>รายละเอียดและการดูแลความปลอดภัย</span>
                </h3>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)] leading-[1.65]">
                  {form.detailedPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[var(--text-tertiary)] mt-0.5 tabular-nums">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Parent Interactive Input Form */}
            <form onSubmit={handleSubmit} className="pt-8 border-t border-[var(--border-default)] space-y-8">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-[var(--accent-ink)]" strokeWidth={1.75} />
                <h3 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                  ส่วนที่ผู้ปกครองต้องกรอกและลงลายมือชื่อ
                </h3>
              </div>

              {/* 1. Student Information */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  01. ข้อมูลนักเรียน
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      ชื่อ-นามสกุล นักเรียน <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      id="student-name-input"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="เช่น เด็กชายรักเรียน ขยันยิ่ง"
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      ชั้น/ห้อง <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      id="student-class-input"
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      placeholder="เช่น ป.4/1"
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      เลขที่ <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      id="student-number-input"
                      value={studentNumber}
                      onChange={(e) => setStudentNumber(e.target.value)}
                      placeholder="เช่น 15"
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm tabular-nums bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      <HeartPulse className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" strokeWidth={1.75} />
                      <span>โรคประจำตัว / ข้อควรระวัง / ประวัติแพ้อาหารหรือยา (ถ้ามี)</span>
                    </label>
                    <input
                      type="text"
                      id="medical-notes-input"
                      value={medicalNotes}
                      onChange={(e) => setMedicalNotes(e.target.value)}
                      placeholder="เช่น แพ้อาหารทะเล, มีโรคหอบหืด (ถ้าไม่มีให้เว้นว่าง)"
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Parent Information */}
              <div className="pt-6 border-t border-[var(--border-default)] space-y-4">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  02. ข้อมูลผู้ปกครอง
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      ชื่อ-นามสกุล ผู้ปกครอง <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      id="parent-name-input"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="เช่น นายมานพ ขยันยิ่ง"
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      ความสัมพันธ์กับนักเรียน
                    </label>
                    <select
                      id="parent-rel-select"
                      value={parentRelationship}
                      onChange={(e) => setParentRelationship(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    >
                      <option value="บิดา">บิดา</option>
                      <option value="มารดา">มารดา</option>
                      <option value="ผู้ปกครอง">ผู้ปกครอง</option>
                      <option value="ญาติ">ญาติ / ผู้ดูแล</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      เบอร์โทรศัพท์ติดต่อ <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <input
                      type="tel"
                      id="parent-phone-input"
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="เช่น 081-234-5678"
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                  <div>
                    <label className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      <span>อีเมลสำหรับรับสำเนาใบตอบรับ (Gmail)</span>
                      <span className="text-[11px] text-[var(--accent-ink)]">รับหลักฐานทันที</span>
                    </label>
                    <input
                      type="email"
                      id="parent-email-input"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      placeholder="parent@example.com"
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg focus:border-[var(--accent-ink)]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Parent Decision Option */}
              <div className="pt-6 border-t border-[var(--border-default)] space-y-4">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  03. การตัดสินใจของผู้ปกครอง <span className="text-rose-600 dark:text-rose-400">*</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    htmlFor="decision-agree"
                    className={`cursor-pointer p-4 rounded-lg border flex items-start gap-3 ${
                      decision === 'agree'
                        ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <input
                      type="radio"
                      id="decision-agree"
                      name="decision"
                      value="agree"
                      checked={decision === 'agree'}
                      onChange={() => setDecision('agree')}
                      className="mt-1 w-4 h-4 text-emerald-700 dark:text-emerald-400"
                    />
                    <div>
                      <span className="font-semibold text-[var(--text-primary)] text-sm flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                        <span>ยินยอม / อนุญาตให้เข้าร่วม</span>
                      </span>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-[1.6]">
                        อนุญาตให้นักเรียนเข้าร่วมกิจกรรมตามวัน เวลา และสถานที่ที่โรงเรียนกำหนด
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="decision-disagree"
                    className={`cursor-pointer p-4 rounded-lg border flex items-start gap-3 ${
                      decision === 'disagree'
                        ? 'border-rose-600 dark:border-rose-500 bg-rose-50/50 dark:bg-rose-950/30'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <input
                      type="radio"
                      id="decision-disagree"
                      name="decision"
                      value="disagree"
                      checked={decision === 'disagree'}
                      onChange={() => setDecision('disagree')}
                      className="mt-1 w-4 h-4 text-rose-700 dark:text-rose-400"
                    />
                    <div>
                      <span className="font-semibold text-[var(--text-primary)] text-sm flex items-center gap-1.5">
                        <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-300" strokeWidth={1.75} />
                        <span>ไม่ยินยอม / ไม่อนุญาต</span>
                      </span>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-[1.6]">
                        ไม่สามารถเข้าร่วมกิจกรรมได้เนื่องจากติดภารกิจหรือเหตุจำเป็น
                      </p>
                    </div>
                  </label>
                </div>

                {decision === 'disagree' && (
                  <div className="pt-1">
                    <label className="block text-xs font-medium text-rose-800 dark:text-rose-200 mb-1.5">
                      กรุณาระบุเหตุผลที่ไม่สามารถเข้าร่วมได้ <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <textarea
                      id="disagree-reason-input"
                      value={disagreeReason}
                      onChange={(e) => setDisagreeReason(e.target.value)}
                      placeholder="เช่น ติดภารกิจครอบครัวต่างจังหวัด, มีปัญหาสุขภาพกำลังพักฟื้น"
                      rows={2}
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-rose-300 dark:border-rose-700/60 rounded-lg focus:border-rose-600 dark:focus:border-rose-400"
                    />
                  </div>
                )}
              </div>

              {/* 4. Digital Signature Canvas Section */}
              <div className="pt-6 border-t border-[var(--border-default)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    04. ลงลายมือชื่อดิจิทัลของผู้ปกครอง <span className="text-rose-600 dark:text-rose-400">*</span>
                  </h4>
                  <span className="text-xs text-[var(--text-tertiary)]">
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
                    className="mt-1 w-4 h-4 rounded text-[var(--accent-primary)] border-[var(--border-strong)]"
                  />
                  <span className="text-xs sm:text-sm text-[var(--text-secondary)] leading-[1.65]">
                    ข้าพเจ้าขอรับรองว่าข้อมูลทั้งหมดข้างต้นเป็นความจริงทุกประการ
                    และข้าพเจ้าในฐานะผู้ปกครองได้ลงลายมือชื่อดิจิทัลเพื่อส่งแบบตอบรับนี้ด้วยความสมัครใจ
                  </span>
                </label>
              </div>

              {/* Error banner */}
              {errorMessage && (
                <div className="flex items-center gap-2 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs sm:text-sm font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-300" strokeWidth={1.75} />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  id="submit-consent-form-button"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" strokeWidth={1.75} />
                  <span>
                    {submitting ? 'กำลังบันทึกและส่งข้อมูล...' : 'ยืนยันและส่งใบตอบรับออนไลน์'}
                  </span>
                </button>
                <p className="text-xs text-[var(--text-tertiary)] mt-2.5 text-center">
                  เมื่อกดส่งแล้ว ท่านจะได้รับรหัสยืนยันการตอบรับ และสามารถดูย้อนหลังได้ในประวัติการส่ง
                </p>
              </div>
            </form>
          </div>
        </article>
      )}
    </div>
  );
};
