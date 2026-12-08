import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  Send,
  Plus,
  Search,
  Download,
  Eye,
  FileCheck,
  MailCheck,
  X,
  ArrowRight,
  AlertCircle,
  Phone,
  Mail,
  Layers,
  KeyRound,
  Lock,
  ShieldCheck,
  LogOut,
  XCircle,
} from 'lucide-react';
import { ConsentForm, Student, Submission, ReminderLog } from '../types';
import { getDeadlineStatus, formatThaiDateTime } from '../utils/dateUtils';
import { AdminAccessRole } from '../utils/pinAuth';

type TabType = 'submitted' | 'pending' | 'all' | 'logs';

interface TeacherDashboardProps {
  forms: ConsentForm[];
  students: Student[];
  submissions: Submission[];
  reminderLogs: ReminderLog[];
  adminRole: AdminAccessRole;
  onOpenPinSettings: () => void;
  onElevateToAdmin: () => void;
  onExitAdminMode: () => void;
  onOpenCreateModal: () => void;
  onOpenReminderModal: (form: ConsentForm, preselectedStudentId?: string) => void;
  onSelectFormForParent: (formId: string) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  forms,
  students,
  submissions,
  reminderLogs,
  adminRole,
  onOpenPinSettings,
  onElevateToAdmin,
  onExitAdminMode,
  onOpenCreateModal,
  onOpenReminderModal,
  onSelectFormForParent,
}) => {
  const [selectedFormId, setSelectedFormId] = useState<string>(forms[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<'all' | 'agree' | 'disagree'>('all');
  const [activeTab, setActiveTab] = useState<TabType>('submitted');
  const [viewingSubmission, setViewingSubmission] = useState<Submission | null>(null);

  const activeForm = forms.find((f) => f.id === selectedFormId) || forms[0];

  // Calculate metrics
  const formSubmissions = submissions.filter((s) => s.formId === activeForm?.id);
  const totalSubmissions = formSubmissions.length;
  const totalExpected = activeForm?.totalExpectedStudents || students.length || 20;

  const submittedStudentNames = new Set(
    formSubmissions.map((s) => s.studentName.trim().toLowerCase())
  );

  const pendingStudents = students.filter(
    (std) => !submittedStudentNames.has(std.name.trim().toLowerCase())
  );
  const pendingCount = pendingStudents.length;

  const submissionRate = totalExpected > 0 ? Math.round((totalSubmissions / totalExpected) * 100) : 0;
  const pendingRate = Math.max(0, 100 - submissionRate);
  const agreeCount = formSubmissions.filter((s) => s.decision === 'agree').length;
  const disagreeCount = formSubmissions.filter((s) => s.decision === 'disagree').length;

  const filteredSubmissions = formSubmissions.filter((s) => {
    const matchesSearch =
      s.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.parentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.studentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.confirmationCode.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDecision =
      decisionFilter === 'all' ? true : s.decision === decisionFilter;

    return matchesSearch && matchesDecision;
  });

  const filteredPendingStudents = pendingStudents.filter((std) => {
    return (
      std.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentPhone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentEmail.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const filteredAllStudents = students.filter((std) => {
    return (
      std.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.number.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const deadlineInfo = activeForm ? getDeadlineStatus(activeForm.deadline) : null;

  const handleExportCsv = () => {
    if (!activeForm) return;

    if (activeTab === 'pending') {
      const headers = ['เลขที่', 'ชื่อนักเรียน', 'ชั้น', 'ชื่อผู้ปกครอง', 'เบอร์โทรศัพท์', 'อีเมล', 'สถานะ'];
      const rows = pendingStudents.map((std) => [
        std.number,
        `"${std.name}"`,
        std.classroom,
        `"${std.parentName}"`,
        std.parentPhone,
        std.parentEmail,
        'ยังไม่ได้ส่ง',
      ]);
      const csvContent =
        '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `รายชื่อค้างส่ง_${activeForm.code}_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const headers = [
      'รหัสยืนยัน',
      'ชื่อนักเรียน',
      'ชั้น',
      'เลขที่',
      'ชื่อผู้ปกครอง',
      'ความสัมพันธ์',
      'เบอร์โทรศัพท์',
      'อีเมล',
      'การตัดสินใจ',
      'เหตุผล (ถ้าไม่ยินยอม)',
      'วันเวลาที่ลงชื่อ',
    ];

    const rows = formSubmissions.map((s) => [
      s.confirmationCode,
      `"${s.studentName}"`,
      s.studentClass,
      s.studentNumber,
      `"${s.parentName}"`,
      s.parentRelationship,
      s.parentPhone,
      s.parentEmail || '-',
      s.decision === 'agree' ? 'ยินยอม' : 'ไม่ยินยอม',
      `"${s.disagreeReason || '-'}"`,
      formatThaiDateTime(s.signedAt),
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ใบตอบรับ_${activeForm.code}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Prominent Form Selector (Deep Academic Navy) */}
      <section className="bg-[#16325B] rounded-xl p-4 sm:p-6 text-white border border-[#23477B] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/15">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0F2442] border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <Layers className="w-5 h-5 text-[#B5CBE8]" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap text-xs text-[#C5D4E8]">
                <span>เลือกแบบตอบรับกิจกรรม</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{forms.length} ฉบับ</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-white font-medium">{activeForm?.code}</span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-white mt-0.5">
                คลิกเลือกแบบตอบรับที่ต้องการติดตาม
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {adminRole === 'admin' ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-emerald-200 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-xs font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>สิทธิ์ Admin</span>
                </span>
                <button
                  id="btn-open-pin-settings"
                  type="button"
                  onClick={onOpenPinSettings}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#0F2442] hover:bg-[#1D3E6F] text-white border border-white/20 whitespace-nowrap cursor-pointer"
                  title="ตั้งค่าและเปลี่ยนรหัสผ่าน 6 หลัก (เฉพาะ Admin)"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#FBBF24]" strokeWidth={1.75} />
                  <span>เปลี่ยนรหัสผ่าน (PIN)</span>
                </button>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-[#C5D4E8] px-2.5 py-1.5 rounded-lg bg-[#0F2442] border border-white/15 text-xs font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#FBBF24]" strokeWidth={1.75} />
                  <span>สิทธิ์ครู</span>
                </span>
                <button
                  id="btn-elevate-admin"
                  type="button"
                  onClick={onElevateToAdmin}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#0F2442] hover:bg-[#1D3E6F] text-white border border-white/20 whitespace-nowrap cursor-pointer"
                  title="เข้าสู่สิทธิ์ Admin ด้วยรหัส 6 หลักเพื่อเปลี่ยนรหัสผ่าน"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#FBBF24]" strokeWidth={1.75} />
                  <span>เข้าสิทธิ์ Admin</span>
                </button>
              </>
            )}

            {activeForm && (
              <button
                type="button"
                onClick={() => onOpenReminderModal(activeForm)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-rose-700 hover:bg-rose-800 text-white whitespace-nowrap cursor-pointer"
                title="ส่งอีเมลแจ้งเตือนผู้ปกครองที่ยังไม่ส่งผ่าน Gmail"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>ส่งแจ้งเตือน Gmail</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--accent-ink)] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>สร้างใบตอบรับใหม่</span>
            </button>

            <button
              id="btn-exit-admin-mode"
              type="button"
              onClick={onExitAdminMode}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-transparent hover:bg-white/10 text-[#E5EDF7] border border-white/20 whitespace-nowrap cursor-pointer"
              title="ออกจากโหมด Admin / ครู (ล็อกหน้าจอ)"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">ล็อกออก</span>
            </button>
          </div>
        </div>

        {/* Quick Dropdown for Mobile */}
        <div className="sm:hidden space-y-1.5">
          <label className="text-xs font-medium text-[#C5D4E8] block">
            สลับแบบตอบรับ (มือถือ)
          </label>
          <select
            value={activeForm?.id}
            onChange={(e) => setSelectedFormId(e.target.value)}
            className="w-full bg-[#0F2442] text-white text-base sm:text-sm font-medium p-3 rounded-lg border border-white/25 focus:border-white"
          >
            {forms.map((f) => {
              const count = submissions.filter((s) => s.formId === f.id).length;
              const total = f.totalExpectedStudents || students.length || 20;
              const pending = Math.max(0, total - count);
              return (
                <option key={f.id} value={f.id} className="bg-[#0F2442] text-white">
                  {f.code}: {f.title} (ส่งแล้ว {count}/{total} · ยังไม่ส่ง {pending})
                </option>
              );
            })}
          </select>
        </div>

        {/* Form Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {forms.map((f) => {
            const st = getDeadlineStatus(f.deadline);
            const count = submissions.filter((s) => s.formId === f.id).length;
            const total = f.totalExpectedStudents || students.length || 20;
            const pending = Math.max(0, total - count);
            const rate = total > 0 ? Math.round((count / total) * 100) : 0;
            const isSelected = f.id === activeForm?.id;

            return (
              <button
                key={f.id}
                type="button"
                id={`btn-select-form-${f.id}`}
                onClick={() => setSelectedFormId(f.id)}
                className={`text-left p-4 rounded-lg border flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-white ring-2 ring-[#F59E0B]'
                    : 'bg-[#1D3E6F] hover:bg-[#234880] text-white border-[#2E548C]'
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
                          ? 'text-[var(--accent-ink)]'
                          : 'text-[#C5D4E8] inline-flex items-center gap-1'
                      }`}
                    >
                      {isSelected ? 'กำลังเลือกดู' : (
                        <>
                          <span>เลือกดู</span>
                          <ArrowRight className="w-3 h-3" strokeWidth={1.75} />
                        </>
                      )}
                    </span>
                  </div>

                  <h3
                    className={`text-sm font-semibold line-clamp-2 leading-[1.5] ${
                      isSelected ? 'text-[var(--text-primary)]' : 'text-white'
                    }`}
                  >
                    {f.title}
                  </h3>

                  <div
                    className={`flex items-center gap-1.5 text-xs ${
                      isSelected ? 'text-[var(--text-secondary)]' : 'text-[#C5D4E8]'
                    }`}
                  >
                    <span className={
                      isSelected
                        ? st.status === 'urgent'
                          ? 'text-rose-700 dark:text-rose-300 font-medium'
                          : st.status === 'approaching'
                          ? 'text-amber-800 dark:text-amber-300 font-medium'
                          : 'text-emerald-700 dark:text-emerald-300 font-medium'
                        : st.status === 'urgent'
                        ? 'text-rose-200 font-medium'
                        : st.status === 'approaching'
                        ? 'text-amber-200 font-medium'
                        : 'text-emerald-200 font-medium'
                    }>
                      {st.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{f.targetClass}</span>
                  </div>
                </div>

                {/* Counts & Progress Bar */}
                <div
                  className={`mt-3 pt-2.5 border-t space-y-2 ${
                    isSelected ? 'border-[var(--border-default)]' : 'border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-emerald-200'}`}>
                        ส่งแล้ว {count}
                      </span>
                      <span className={isSelected ? 'text-[var(--text-tertiary)]' : 'text-white/40'} aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-semibold ${isSelected ? 'text-amber-800 dark:text-amber-300' : 'text-amber-200'}`}>
                        ค้าง {pending}
                      </span>
                    </div>
                    <span className={`font-mono font-semibold ${isSelected ? 'text-[var(--accent-ink)]' : 'text-white'}`}>
                      {rate}%
                    </span>
                  </div>

                  <div className={`w-full h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-[var(--bg-subtle)]' : 'bg-[#0F2442]'}`}>
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Submission Clarity Section */}
      <section className="bg-[var(--bg-surface)] rounded-xl border border-[var(--border-default)] p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--border-default)]">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span className="font-mono font-semibold text-[var(--accent-ink)]">
                {activeForm?.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeForm?.targetClass}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">เป้าหมาย {totalExpected} คน</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
              {activeForm?.title}
            </h2>
          </div>

          <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0">
            <span className="text-xs text-[var(--text-secondary)]">ความคืบหน้ารวม</span>
            <span className="text-2xl sm:text-3xl font-bold text-[var(--accent-ink)] font-mono tabular-nums tracking-tight">
              {submissionRate}%
            </span>
          </div>
        </div>

        {/* Two High-Clarity Interactive Status Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Submitted Panel */}
          <div
            id="card-status-submitted"
            onClick={() => setActiveTab('submitted')}
            className={`rounded-lg border p-5 cursor-pointer ${
              activeTab === 'submitted'
                ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-emerald-400 dark:hover:border-emerald-600'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                  <span>ส่งใบตอบรับแล้ว</span>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
                  <span className="text-4xl sm:text-5xl font-bold text-emerald-800 dark:text-emerald-300 font-mono tracking-tight">
                    {totalSubmissions}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    / {totalExpected} คน ({submissionRate}%)
                  </span>
                </div>
              </div>

              <div className="text-right space-y-1 text-xs tabular-nums shrink-0">
                <div className="text-emerald-800 dark:text-emerald-300 font-medium">
                  ยินยอม <strong className="font-mono">{agreeCount}</strong> คน
                </div>
                <div className="text-rose-700 dark:text-rose-300 font-medium">
                  ไม่ยินยอม <strong className="font-mono">{disagreeCount}</strong> คน
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">
                {totalSubmissions > 0
                  ? `ยินยอม ${Math.round((agreeCount / totalSubmissions) * 100)}% ของผู้ที่ส่งแล้ว`
                  : 'ยังไม่มีผู้ส่ง'}
              </span>
              <span className="font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
                <span>ดูรายชื่อ ({totalSubmissions})</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
            </div>
          </div>

          {/* Pending Panel */}
          <div
            id="card-status-pending"
            onClick={() => setActiveTab('pending')}
            className={`rounded-lg border p-5 cursor-pointer ${
              activeTab === 'pending'
                ? 'border-amber-600 dark:border-amber-500 bg-amber-50/40 dark:bg-amber-950/30'
                : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-amber-400 dark:hover:border-amber-600'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300">
                  <Clock className="w-4 h-4 text-amber-700 dark:text-amber-300" strokeWidth={1.75} />
                  <span>ยังไม่ได้ส่ง</span>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
                  <span className="text-4xl sm:text-5xl font-bold text-amber-800 dark:text-amber-300 font-mono tracking-tight">
                    {pendingCount}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    คน ({pendingRate}%)
                  </span>
                </div>
              </div>

              <div className="text-right space-y-1.5 shrink-0">
                {pendingCount > 0 && activeForm && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenReminderModal(activeForm);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-700 hover:bg-rose-800 text-white cursor-pointer"
                    title="ส่งอีเมลแจ้งเตือนผู้ปกครองที่ยังไม่ส่งทุกคนผ่าน Gmail"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>เตือน Gmail ({pendingCount})</span>
                  </button>
                )}
                <div className="text-xs text-[var(--text-secondary)]">
                  {deadlineInfo?.timeRemainingText}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-amber-200/70 dark:border-amber-800/50 flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">
                {pendingCount === 0 ? 'ส่งครบตามเป้าหมายแล้ว' : `รอติดตามอีก ${pendingCount} คน`}
              </span>
              <span className="font-semibold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1">
                <span>ดูรายชื่อค้างส่ง ({pendingCount})</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
            </div>
          </div>
        </div>

        {/* Segmented Progress Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between text-xs gap-2 tabular-nums">
            <div className="flex items-center gap-4">
              <span className="font-medium text-emerald-800 dark:text-emerald-300">
                ส่งแล้ว {totalSubmissions} คน ({submissionRate}%)
              </span>
              <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
              <span className="font-medium text-amber-900 dark:text-amber-300">
                ยังไม่ได้ส่ง {pendingCount} คน ({pendingRate}%)
              </span>
            </div>
            <span className="text-[var(--text-secondary)]">
              เป้าหมายทั้งหมด <strong className="text-[var(--text-primary)]">{totalExpected} คน</strong>
            </span>
          </div>

          <div className="w-full bg-[var(--bg-subtle)] rounded-full h-2.5 overflow-hidden flex border border-[var(--border-default)]">
            {totalSubmissions > 0 && (
              <div
                className="bg-emerald-600 h-full"
                style={{ width: `${submissionRate}%` }}
                title={`ส่งแล้ว: ${totalSubmissions} คน (${submissionRate}%)`}
              />
            )}
            {pendingCount > 0 && (
              <div
                className="bg-amber-400 h-full"
                style={{ width: `${pendingRate}%` }}
                title={`ยังไม่ได้ส่ง: ${pendingCount} คน (${pendingRate}%)`}
              />
            )}
          </div>
        </div>
      </section>

      {/* 4 Supporting Metrics Unified Strip (Zero redundant nested cards) */}
      <section className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border-default)] bg-[var(--bg-surface)] rounded-xl border border-[var(--border-default)] overflow-hidden">
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>จำนวนเป้าหมาย</span>
            <Users className="w-4 h-4 text-[var(--accent-ink)]" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold font-mono text-[var(--text-primary)] mt-2 tabular-nums">
            {totalExpected} <span className="text-xs font-sans font-normal text-[var(--text-secondary)]">คน</span>
          </div>
          <div className="text-xs text-[var(--text-tertiary)] mt-1 truncate">
            {activeForm?.targetClass}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>ยินยอมเข้าร่วม</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-2 tabular-nums">
            {agreeCount} <span className="text-xs font-sans font-normal text-[var(--text-secondary)]">คน</span>
          </div>
          <div className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">
            {totalSubmissions > 0
              ? `${Math.round((agreeCount / totalSubmissions) * 100)}% ของผู้ส่งแล้ว`
              : 'ยังไม่มีข้อมูล'}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>ไม่ยินยอม</span>
            <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-300" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-700 dark:text-rose-300 mt-2 tabular-nums">
            {disagreeCount} <span className="text-xs font-sans font-normal text-[var(--text-secondary)]">คน</span>
          </div>
          <div className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">
            {totalSubmissions > 0
              ? `${Math.round((disagreeCount / totalSubmissions) * 100)}% ของผู้ส่งแล้ว`
              : 'ยังไม่มีข้อมูล'}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>กำหนดส่ง</span>
            <Clock className="w-4 h-4 text-amber-700 dark:text-amber-300" strokeWidth={1.75} />
          </div>
          <div className="text-sm font-semibold text-[var(--text-primary)] mt-2.5 truncate">
            {deadlineInfo?.timeRemainingText || '-'}
          </div>
          <div className="text-xs font-medium text-amber-800 dark:text-amber-300 mt-1">
            {deadlineInfo?.label}
          </div>
        </div>
      </section>

      {/* Detailed Form View & Tab Tables */}
      {activeForm && (
        <section className="bg-[var(--bg-surface)] rounded-xl border border-[var(--border-default)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border-default)]">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-[var(--accent-ink)]">
                  {activeForm.code}
                </span>
                <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
                <span className="font-medium text-amber-800 dark:text-amber-300">{deadlineInfo?.label}</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                {activeForm.title}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                {activeForm.targetClass} · วันจัดกิจกรรม {formatThaiDateTime(activeForm.activityDate)} · กำหนดส่ง {formatThaiDateTime(activeForm.deadline)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSelectFormForParent(activeForm.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] hover:bg-[var(--accent-soft-hover)] border border-[var(--accent-border)] whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>เปิดดูมุมมองผู้ปกครอง</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-strong)] whitespace-nowrap cursor-pointer"
                title="ส่งออกรายชื่อเป็นไฟล์ CSV สำหรับใช้งานใน Excel / Google Sheets"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>
                  {activeTab === 'pending' ? 'ส่งออกรายชื่อค้างส่ง (CSV)' : 'ส่งออกข้อมูล (CSV)'}
                </span>
              </button>
            </div>
          </div>

          {/* 4 Interactive Tab Switchers + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex overflow-x-auto items-center gap-1 p-1 bg-[var(--bg-subtle)] rounded-lg border border-[var(--border-default)]">
              <button
                type="button"
                id="tab-submitted"
                onClick={() => setActiveTab('submitted')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'submitted'
                    ? 'bg-[var(--bg-surface)] text-emerald-800 dark:text-emerald-300 border border-[var(--border-default)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                <span className="tabular-nums">ส่งแล้ว ({totalSubmissions})</span>
              </button>

              <button
                type="button"
                id="tab-pending"
                onClick={() => setActiveTab('pending')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'pending'
                    ? 'bg-[var(--bg-surface)] text-amber-900 dark:text-amber-300 border border-[var(--border-default)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" strokeWidth={1.75} />
                <span className="tabular-nums">ยังไม่ได้ส่ง ({pendingCount})</span>
              </button>

              <button
                type="button"
                id="tab-all"
                onClick={() => setActiveTab('all')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-ink)] border border-[var(--border-default)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.75} />
                <span className="tabular-nums">นักเรียนทั้งหมด ({students.length})</span>
              </button>

              <button
                type="button"
                id="tab-logs"
                onClick={() => setActiveTab('logs')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'logs'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <MailCheck className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.75} />
                <span className="tabular-nums">ประวัติเตือน ({reminderLogs.length})</span>
              </button>
            </div>

            {activeTab !== 'logs' && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                  <input
                    type="text"
                    placeholder="ค้นหาชื่อ, เลขที่, ผู้ปกครอง..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-2 text-base sm:text-xs bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-default)] rounded-lg focus:bg-[var(--bg-surface)] focus:border-[var(--accent-ink)] w-full sm:w-56"
                  />
                </div>

                {activeTab === 'submitted' && (
                  <select
                    value={decisionFilter}
                    onChange={(e) => setDecisionFilter(e.target.value as any)}
                    className="px-3 py-2 text-base sm:text-xs bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-default)] rounded-lg focus:bg-[var(--bg-surface)] focus:border-[var(--accent-ink)]"
                  >
                    <option value="all">ผลตอบรับทั้งหมด</option>
                    <option value="agree">เฉพาะยินยอม</option>
                    <option value="disagree">เฉพาะไม่ยินยอม</option>
                  </select>
                )}
              </div>
            )}
          </div>

          {/* TAB 1: SUBMITTED STUDENTS */}
          {activeTab === 'submitted' && (
            <div className="space-y-3">
              {/* Mobile Cards View */}
              <div className="sm:hidden divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg overflow-hidden">
                {filteredSubmissions.length === 0 ? (
                  <div className="text-center py-8 text-[var(--text-secondary)] bg-[var(--bg-canvas)] text-xs">
                    {searchTerm ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'ยังไม่มีนักเรียนส่งใบตอบรับสำหรับฟอร์มนี้'}
                  </div>
                ) : (
                  filteredSubmissions.map((sub) => (
                    <div key={sub.id} className="bg-[var(--bg-surface)] p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                            เลขที่ {sub.studentNumber} · {sub.studentClass}
                          </div>
                          <h4 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                            {sub.studentName}
                          </h4>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            sub.decision === 'agree'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {sub.decision === 'agree' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>ยินยอม</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>ไม่ยินยอม</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="text-xs text-[var(--text-secondary)] space-y-1">
                        <div>
                          ผู้ปกครอง: <strong className="text-[var(--text-primary)]">{sub.parentName}</strong> ({sub.parentRelationship})
                        </div>
                        <div className="flex items-center gap-1.5 font-mono">
                          <Phone className="w-3 h-3 text-[var(--text-tertiary)]" strokeWidth={1.75} />
                          <span>{sub.parentPhone}</span>
                        </div>
                        <div className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
                          ส่งเมื่อ {formatThaiDateTime(sub.signedAt)}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)]">
                        <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
                          {sub.confirmationCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => setViewingSubmission(sub)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] hover:bg-[var(--accent-soft-hover)] px-3 py-1.5 rounded-lg border border-[var(--accent-border)] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>ดูใบตอบรับ</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop / Tablet Table View */}
              <div className="hidden sm:block border border-[var(--border-default)] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs text-[var(--text-primary)] min-w-[720px] tabular-nums">
                  <thead className="bg-[var(--bg-canvas)] border-b border-[var(--border-default)] text-[var(--text-secondary)] font-semibold">
                    <tr>
                      <th className="px-4 py-3">เลขที่</th>
                      <th className="px-4 py-3">ชื่อนักเรียน</th>
                      <th className="px-4 py-3">ชั้น</th>
                      <th className="px-4 py-3">ผู้ปกครองผู้ลงชื่อ</th>
                      <th className="px-4 py-3">เบอร์ติดต่อ</th>
                      <th className="px-4 py-3">การตัดสินใจ</th>
                      <th className="px-4 py-3">เวลาที่ส่ง</th>
                      <th className="px-4 py-3 text-center">ลายมือชื่อ</th>
                      <th className="px-4 py-3 text-right">รหัสยืนยัน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {filteredSubmissions.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10 text-[var(--text-secondary)]">
                          {searchTerm ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'ยังไม่มีนักเรียนส่งใบตอบรับสำหรับฟอร์มนี้'}
                        </td>
                      </tr>
                    ) : (
                      filteredSubmissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-[var(--bg-canvas)]">
                          <td className="px-4 py-3 font-mono font-semibold">{sub.studentNumber}</td>
                          <td className="px-4 py-3 font-medium">{sub.studentName}</td>
                          <td className="px-4 py-3 text-[var(--text-secondary)]">{sub.studentClass}</td>
                          <td className="px-4 py-3">
                            {sub.parentName}{' '}
                            <span className="text-[var(--text-tertiary)]">({sub.parentRelationship})</span>
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)] font-mono">{sub.parentPhone}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                sub.decision === 'agree'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {sub.decision === 'agree' ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>ยินยอม</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>ไม่ยินยอม</span>
                                </>
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)]">
                            {formatThaiDateTime(sub.signedAt)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => setViewingSubmission(sub)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>ดูใบตอบรับ</span>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[var(--text-secondary)]">
                            {sub.confirmationCode}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: PENDING STUDENTS */}
          {activeTab === 'pending' && (
            <div className="space-y-3">
              <div className="bg-[var(--banner-warn-bg)] border border-[var(--banner-warn-border)] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-amber-950 dark:text-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" strokeWidth={1.75} />
                  <span>
                    พบนักเรียนที่ยังไม่ได้ส่งแบบตอบรับ <strong className="tabular-nums">{pendingCount} คน</strong> จากเป้าหมาย {totalExpected} คน ({activeForm.targetClass})
                  </span>
                </div>
                {pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenReminderModal(activeForm)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>ส่งแจ้งเตือนทั้ง {pendingCount} คน</span>
                  </button>
                )}
              </div>

              {/* Mobile Cards View */}
              <div className="sm:hidden divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg overflow-hidden">
                {filteredPendingStudents.length === 0 ? (
                  <div className="text-center py-8 text-[var(--text-secondary)] bg-[var(--bg-canvas)] text-xs">
                    {pendingStudents.length === 0 ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                        นักเรียนทุกคนส่งแบบตอบรับครบแล้ว
                      </span>
                    ) : (
                      'ไม่พบรายชื่อที่ตรงกับคำค้นหา'
                    )}
                  </div>
                ) : (
                  filteredPendingStudents.map((std) => {
                    const remindersForStudent = reminderLogs.filter(
                      (r) =>
                        r.studentName === std.name &&
                        (r.formId ? r.formId === activeForm.id : true)
                    );
                    const reminderCount = remindersForStudent.length;

                    return (
                      <div key={std.id} className="bg-[var(--bg-surface)] p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                              เลขที่ {std.number} · {std.classroom}
                            </div>
                            <h4 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                              {std.name}
                            </h4>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 shrink-0">
                            <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>ยังไม่ส่ง</span>
                          </span>
                        </div>

                        <div className="text-xs text-[var(--text-secondary)] space-y-1">
                          <div>
                            ผู้ปกครอง: <strong className="text-[var(--text-primary)]">{std.parentName}</strong>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono">
                            <Phone className="w-3 h-3 text-[var(--text-tertiary)]" strokeWidth={1.75} />
                            <span>{std.parentPhone}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono truncate">
                            <Mail className="w-3 h-3 text-[var(--text-tertiary)] shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{std.parentEmail}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)]">
                          <span className="text-xs text-[var(--text-tertiary)]">
                            {reminderCount > 0 ? `เตือนแล้ว ${reminderCount} ครั้ง` : 'ยังไม่เคยเตือน'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenReminderModal(activeForm, std.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 cursor-pointer"
                          >
                            <Send className="w-3 h-3" strokeWidth={1.75} />
                            <span>เตือน Gmail</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop / Tablet Table View */}
              <div className="hidden sm:block border border-[var(--border-default)] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs text-[var(--text-primary)] min-w-[700px] tabular-nums">
                  <thead className="bg-[var(--bg-canvas)] border-b border-[var(--border-default)] text-[var(--text-secondary)] font-semibold">
                    <tr>
                      <th className="px-4 py-3">เลขที่</th>
                      <th className="px-4 py-3">ชื่อนักเรียน</th>
                      <th className="px-4 py-3">ชั้น</th>
                      <th className="px-4 py-3">ผู้ปกครอง</th>
                      <th className="px-4 py-3">เบอร์ติดต่อ</th>
                      <th className="px-4 py-3">อีเมลติดต่อ</th>
                      <th className="px-4 py-3">ประวัติเตือน</th>
                      <th className="px-4 py-3 text-right">ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {filteredPendingStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-10 text-[var(--text-secondary)]">
                          {pendingStudents.length === 0 ? (
                            <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                              นักเรียนทุกคนส่งแบบตอบรับครบแล้ว
                            </span>
                          ) : (
                            'ไม่พบรายชื่อที่ตรงกับคำค้นหา'
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredPendingStudents.map((std) => {
                        const remindersForStudent = reminderLogs.filter(
                          (r) =>
                            r.studentName === std.name &&
                            (r.formId ? r.formId === activeForm.id : true)
                        );
                        const reminderCount = remindersForStudent.length;

                        return (
                          <tr key={std.id} className="hover:bg-[var(--bg-canvas)]">
                            <td className="px-4 py-3 font-mono font-semibold">{std.number}</td>
                            <td className="px-4 py-3 font-medium">{std.name}</td>
                            <td className="px-4 py-3 text-[var(--text-secondary)]">{std.classroom}</td>
                            <td className="px-4 py-3">{std.parentName}</td>
                            <td className="px-4 py-3 text-[var(--text-secondary)] font-mono">{std.parentPhone}</td>
                            <td className="px-4 py-3 text-[var(--text-secondary)] font-mono">{std.parentEmail}</td>
                            <td className="px-4 py-3">
                              {reminderCount > 0 ? (
                                <span className="font-medium text-[var(--accent-ink)]">
                                  เตือนแล้ว {reminderCount} ครั้ง
                                </span>
                              ) : (
                                <span className="text-[var(--text-tertiary)]">ยังไม่เคยเตือน</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => onOpenReminderModal(activeForm, std.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/60 cursor-pointer"
                                title="เปิดหน้าต่างส่งอีเมลแจ้งเตือนถึงผู้ปกครองคนนี้โดยเฉพาะ"
                              >
                                <Send className="w-3 h-3" strokeWidth={1.75} />
                                <span>เตือน Gmail</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: ALL STUDENTS IN CLASS */}
          {activeTab === 'all' && (
            <div className="space-y-3">
              {/* Mobile Cards View */}
              <div className="sm:hidden divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg overflow-hidden">
                {filteredAllStudents.length === 0 ? (
                  <div className="text-center py-8 text-[var(--text-secondary)] bg-[var(--bg-canvas)] text-xs">
                    ไม่พบข้อมูลนักเรียนที่ตรงกับคำค้นหา
                  </div>
                ) : (
                  filteredAllStudents.map((std) => {
                    const sub = formSubmissions.find(
                      (s) => s.studentName.trim().toLowerCase() === std.name.trim().toLowerCase()
                    );
                    return (
                      <div key={std.id} className="bg-[var(--bg-surface)] p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                              เลขที่ {std.number} · {std.classroom}
                            </div>
                            <h4 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                              {std.name}
                            </h4>
                          </div>
                          {sub ? (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                                sub.decision === 'agree'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {sub.decision === 'agree' ? 'ยินยอม' : 'ไม่ยินยอม'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 shrink-0">
                              <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>ยังไม่ส่ง</span>
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-default)] flex items-center justify-between">
                          <span>
                            ผู้ปกครอง: <strong className="text-[var(--text-primary)]">{std.parentName}</strong>
                          </span>
                          {sub ? (
                            <button
                              type="button"
                              onClick={() => setViewingSubmission(sub)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] px-2.5 py-1.5 rounded-lg border border-[var(--accent-border)] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>ดูใบตอบรับ</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenReminderModal(activeForm, std.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/60 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>เตือน Gmail</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop / Tablet Table View */}
              <div className="hidden sm:block border border-[var(--border-default)] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs text-[var(--text-primary)] min-w-[700px] tabular-nums">
                  <thead className="bg-[var(--bg-canvas)] border-b border-[var(--border-default)] text-[var(--text-secondary)] font-semibold">
                    <tr>
                      <th className="px-4 py-3">เลขที่</th>
                      <th className="px-4 py-3">ชื่อนักเรียน</th>
                      <th className="px-4 py-3">ชั้น</th>
                      <th className="px-4 py-3">ผู้ปกครอง</th>
                      <th className="px-4 py-3">เบอร์ติดต่อ</th>
                      <th className="px-4 py-3">สถานะการส่งแบบตอบรับ</th>
                      <th className="px-4 py-3 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {filteredAllStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-[var(--text-secondary)]">
                          ไม่พบข้อมูลนักเรียนที่ตรงกับคำค้นหา
                        </td>
                      </tr>
                    ) : (
                      filteredAllStudents.map((std) => {
                        const sub = formSubmissions.find(
                          (s) => s.studentName.trim().toLowerCase() === std.name.trim().toLowerCase()
                        );

                        return (
                          <tr key={std.id} className="hover:bg-[var(--bg-canvas)]">
                            <td className="px-4 py-3 font-mono font-semibold">{std.number}</td>
                            <td className="px-4 py-3 font-medium">{std.name}</td>
                            <td className="px-4 py-3 text-[var(--text-secondary)]">{std.classroom}</td>
                            <td className="px-4 py-3">{std.parentName}</td>
                            <td className="px-4 py-3 text-[var(--text-secondary)] font-mono">{std.parentPhone}</td>
                            <td className="px-4 py-3">
                              {sub ? (
                                <span
                                  className={`inline-flex items-center gap-1 font-medium ${
                                    sub.decision === 'agree'
                                      ? 'text-emerald-700 dark:text-emerald-300'
                                      : 'text-rose-700 dark:text-rose-300'
                                  }`}
                                >
                                  {sub.decision === 'agree' ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      <span>ส่งแล้ว (ยินยอม)</span>
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      <span>ส่งแล้ว (ไม่ยินยอม)</span>
                                    </>
                                  )}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-300">
                                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>ยังไม่ได้ส่ง</span>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {sub ? (
                                <button
                                  type="button"
                                  onClick={() => setViewingSubmission(sub)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>ดูใบตอบรับ</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onOpenReminderModal(activeForm, std.id)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>เตือน Gmail</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: REMINDER LOGS */}
          {activeTab === 'logs' && (
            <div className="space-y-3">
              {/* Mobile Cards View */}
              <div className="sm:hidden divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg overflow-hidden">
                {reminderLogs.length === 0 ? (
                  <div className="text-center py-8 text-[var(--text-secondary)] bg-[var(--bg-canvas)] text-xs">
                    ยังไม่มีประวัติการส่งแจ้งเตือนในระบบ
                  </div>
                ) : (
                  reminderLogs.map((log) => (
                    <div key={log.id} className="bg-[var(--bg-surface)] p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-[var(--text-primary)]">{log.studentName}</h4>
                          <div className="text-xs font-mono text-[var(--text-secondary)]">{log.recipientEmail}</div>
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            log.status === 'success'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {log.status === 'success' ? 'ส่งสำเร็จ' : 'ล้มเหลว'}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-canvas)] p-2.5 rounded-lg border border-[var(--border-default)]">
                        {log.messagePreview}
                      </div>
                      <div className="text-[11px] text-[var(--text-tertiary)] font-mono text-right tabular-nums">
                        {formatThaiDateTime(log.sentAt)}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop / Tablet Table View */}
              <div className="hidden sm:block border border-[var(--border-default)] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs text-[var(--text-primary)] min-w-[600px] tabular-nums">
                  <thead className="bg-[var(--bg-canvas)] border-b border-[var(--border-default)] text-[var(--text-secondary)] font-semibold">
                    <tr>
                      <th className="px-4 py-3">เวลาที่ส่ง</th>
                      <th className="px-4 py-3">นักเรียน</th>
                      <th className="px-4 py-3">อีเมลผู้รับ</th>
                      <th className="px-4 py-3">ช่องทาง</th>
                      <th className="px-4 py-3">สถานะ</th>
                      <th className="px-4 py-3">รายละเอียด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {reminderLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-10 text-[var(--text-secondary)]">
                          ยังไม่มีประวัติการส่งแจ้งเตือนในระบบ
                        </td>
                      </tr>
                    ) : (
                      reminderLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[var(--bg-canvas)]">
                          <td className="px-4 py-3 text-[var(--text-secondary)] font-mono">
                            {formatThaiDateTime(log.sentAt)}
                          </td>
                          <td className="px-4 py-3 font-medium">{log.studentName}</td>
                          <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">{log.recipientEmail}</td>
                          <td className="px-4 py-3 font-medium text-rose-700 dark:text-rose-300">Gmail API</td>
                          <td className="px-4 py-3">
                            <span
                              className={`font-semibold ${
                                log.status === 'success'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {log.status === 'success' ? 'สำเร็จ' : 'ล้มเหลว'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)] truncate max-w-xs">
                            {log.messagePreview}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Signature & Detail Preview Modal */}
      {viewingSubmission && (
        <div className="fixed inset-0 z-50 bg-zinc-950/50 dark:bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--bg-surface)] rounded-xl max-w-md w-full p-6 shadow-lg border border-[var(--border-default)] relative max-h-[92vh] overflow-y-auto my-auto">
            <button
              type="button"
              onClick={() => setViewingSubmission(null)}
              aria-label="ปิดหน้าต่าง"
              className="absolute top-4 right-4 p-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>

            <div className="flex items-start gap-3 pr-8 pb-4 border-b border-[var(--border-default)]">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
                <FileCheck className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {viewingSubmission.studentName} ({viewingSubmission.studentClass})
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono tabular-nums">
                  รหัสยืนยัน: {viewingSubmission.confirmationCode}
                </p>
              </div>
            </div>

            <div className="my-4 divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-lg bg-[var(--bg-canvas)] text-xs">
              <div className="flex justify-between gap-4 px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">ผู้ปกครอง</span>
                <span className="font-medium text-[var(--text-primary)] text-right">
                  {viewingSubmission.parentName} ({viewingSubmission.parentRelationship})
                </span>
              </div>
              <div className="flex justify-between gap-4 px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">เบอร์ติดต่อ</span>
                <span className="font-mono text-[var(--text-primary)]">{viewingSubmission.parentPhone}</span>
              </div>
              <div className="flex justify-between gap-4 px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">ผลการตัดสินใจ</span>
                <span
                  className={`font-semibold ${
                    viewingSubmission.decision === 'agree'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {viewingSubmission.decision === 'agree' ? 'ยินยอมให้เข้าร่วม' : 'ไม่ยินยอม'}
                </span>
              </div>
              {viewingSubmission.disagreeReason && (
                <div className="px-3.5 py-2.5 text-rose-800 dark:text-rose-200">
                  <strong>เหตุผล:</strong> {viewingSubmission.disagreeReason}
                </div>
              )}
              {viewingSubmission.medicalNotes && (
                <div className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">ข้อมูลสุขภาพ:</strong> {viewingSubmission.medicalNotes}
                </div>
              )}
            </div>

            <div>
              <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                ภาพลายเซ็นผู้ปกครอง
              </span>
              <div className="bg-white border border-[var(--border-default)] rounded-lg p-3 flex items-center justify-center min-h-24">
                <img
                  src={viewingSubmission.signatureDataUrl}
                  alt="ลายเซ็น"
                  className="max-h-20 object-contain"
                />
              </div>
              <span className="text-[11px] text-[var(--text-tertiary)] block text-center mt-1.5 tabular-nums">
                ลงชื่อเมื่อ {formatThaiDateTime(viewingSubmission.signedAt)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setViewingSubmission(null)}
              className="mt-5 w-full py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-medium cursor-pointer"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
