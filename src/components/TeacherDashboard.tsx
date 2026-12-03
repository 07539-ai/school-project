import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  Plus,
  Search,
  Download,
  Eye,
  Calendar,
  Filter,
  FileCheck,
  Building,
  MailCheck,
  X,
  ArrowRight,
  AlertCircle,
  Phone,
  Mail,
  UserCheck,
  UserX,
  Layers,
  Sparkles,
  KeyRound,
  Lock,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { ConsentForm, Student, Submission, ReminderLog } from '../types';
import { getDeadlineStatus, formatThaiDateTime } from '../utils/dateUtils';
import { createCalendarReminderEvent } from '../services/googleAuth';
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
  const totalFormsCount = forms.length;
  const formSubmissions = submissions.filter((s) => s.formId === activeForm?.id);
  const totalSubmissions = formSubmissions.length;
  const totalExpected = activeForm?.totalExpectedStudents || students.length || 20;

  // Set of names who submitted
  const submittedStudentNames = new Set(
    formSubmissions.map((s) => s.studentName.trim().toLowerCase())
  );

  // Pending students (have not submitted)
  const pendingStudents = students.filter(
    (std) => !submittedStudentNames.has(std.name.trim().toLowerCase())
  );
  const pendingCount = pendingStudents.length;

  const submissionRate = totalExpected > 0 ? Math.round((totalSubmissions / totalExpected) * 100) : 0;
  const pendingRate = Math.max(0, 100 - submissionRate);
  const agreeCount = formSubmissions.filter((s) => s.decision === 'agree').length;
  const disagreeCount = formSubmissions.filter((s) => s.decision === 'disagree').length;

  // Filtered submissions (Submitted tab)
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

  // Filtered pending students (Pending tab)
  const filteredPendingStudents = pendingStudents.filter((std) => {
    return (
      std.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentPhone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentEmail.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Filtered all students (All tab)
  const filteredAllStudents = students.filter((std) => {
    return (
      std.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.parentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      std.number.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const deadlineInfo = activeForm ? getDeadlineStatus(activeForm.deadline) : null;

  // Export CSV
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
      {/* TOP PROMINENT FORM SELECTOR (เด่นที่สุด อยู่บนสุด - พื้นหลังสีน้ำเงินเข้ม) */}
      <div className="bg-[#0B1E3F] rounded-3xl p-4 sm:p-6 text-white shadow-2xl border-2 border-blue-800 space-y-4">
        {/* Header of the Prominent Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-blue-800/80">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-900/80 border border-blue-700 flex items-center justify-center shrink-0 shadow-inner">
              <Layers className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 bg-amber-400/20 px-2.5 py-0.5 rounded-full border border-amber-300/30">
                  📑 เลือกแบบตอบรับกิจกรรมที่ต้องการดู
                </span>
                <span className="text-xs text-blue-200">
                  (มีทั้งหมด {forms.length} ฉบับ • สลับดูข้อมูลได้ทันที)
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-white mt-1">
                คลิกเลือกแบบตอบรับที่ต้องการติดตามด้านล่างนี้
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Access Role Status & Admin-Only PIN Change */}
            {adminRole === 'admin' ? (
              <>
                <div className="flex items-center gap-1.5 bg-emerald-500/20 text-emerald-200 px-3 py-1.5 rounded-xl border border-emerald-400/40 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>สิทธิ์: Admin</span>
                </div>
                <button
                  id="btn-open-pin-settings"
                  type="button"
                  onClick={onOpenPinSettings}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-800/90 hover:bg-blue-700 text-amber-300 border border-blue-600 transition shadow-sm cursor-pointer"
                  title="ตั้งค่าและเปลี่ยนรหัสผ่าน 6 หลัก (เฉพาะ Admin)"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>เปลี่ยนรหัสผ่าน (PIN)</span>
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 bg-blue-900/80 text-blue-100 px-3 py-1.5 rounded-xl border border-blue-700 text-xs font-bold">
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                  <span>สิทธิ์: ครู (เปลี่ยนรหัสไม่ได้)</span>
                </div>
                <button
                  id="btn-elevate-admin"
                  type="button"
                  onClick={onElevateToAdmin}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-900/90 hover:bg-blue-800 text-blue-100 border border-blue-700 transition cursor-pointer"
                  title="เข้าสู่สิทธิ์ Admin ด้วยรหัส 6 หลักเพื่อเปลี่ยนรหัสผ่าน"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                  <span>เข้าสิทธิ์ Admin</span>
                </button>
              </>
            )}

            <div className="flex items-center gap-2 bg-blue-900/70 px-3 py-1.5 rounded-xl border border-blue-700">
              <span className="text-xs text-blue-200">กำลังตรวจเช็ก:</span>
              <span className="font-mono text-xs font-black text-amber-300">
                {activeForm?.code}
              </span>
            </div>

            {activeForm && (
              <button
                onClick={() => onOpenReminderModal(activeForm)}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition shadow-sm cursor-pointer"
                title="ส่งอีเมลแจ้งเตือนผู้ปกครองที่ยังไม่ส่งผ่าน Gmail"
              >
                <Send className="w-3.5 h-3.5" />
                <span>ส่งแจ้งเตือน Gmail</span>
              </button>
            )}

            <button
              onClick={onOpenCreateModal}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-blue-950 transition shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-blue-950" />
              <span>สร้างใบตอบรับใหม่</span>
            </button>

            <button
              id="btn-exit-admin-mode"
              type="button"
              onClick={onExitAdminMode}
              className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition cursor-pointer"
              title="ออกจากโหมด Admin / ครู (ล็อกหน้าจอ)"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ล็อกออก</span>
            </button>
          </div>
        </div>

        {/* Quick Dropdown for Mobile (Single-Tap Switch) */}
        <div className="sm:hidden">
          <label className="text-[11px] font-bold text-amber-300 mb-1.5 flex items-center gap-1">
            <span>⚡ สลับแบบตอบรับด่วน (สำหรับมือถือ):</span>
          </label>
          <div className="relative">
            <select
              value={activeForm?.id}
              onChange={(e) => setSelectedFormId(e.target.value)}
              className="w-full bg-slate-900/90 text-white text-xs font-bold p-3 rounded-xl border-2 border-amber-400/70 focus:outline-hidden focus:ring-2 focus:ring-amber-400 shadow-inner"
            >
              {forms.map((f) => {
                const count = submissions.filter((s) => s.formId === f.id).length;
                const total = f.totalExpectedStudents || students.length || 20;
                const pending = Math.max(0, total - count);
                return (
                  <option key={f.id} value={f.id}>
                    {f.code}: {f.title} (ส่งแล้ว {count}/{total} • ยังไม่ส่ง {pending})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Prominent Form Cards Grid */}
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
                className={`relative text-left p-4 rounded-2xl transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-2xl ring-4 ring-amber-400 scale-[1.02] border-2 border-amber-400'
                    : 'bg-blue-900/50 hover:bg-blue-900/80 text-white border border-blue-700/60 hover:border-blue-500 backdrop-blur-xs'
                }`}
              >
                {/* Active Indicator Top Tag */}
                {isSelected ? (
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-blue-950 bg-amber-400 px-2.5 py-0.5 rounded-full shadow-xs">
                      <Sparkles className="w-3.5 h-3.5 text-blue-900" />
                      กำลังเลือกดูฉบับนี้ (Active)
                    </span>
                    <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {f.code}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                    <span className="font-mono text-xs font-bold text-blue-200">
                      {f.code}
                    </span>
                    <span className="text-[10px] font-semibold text-white/80 hover:text-white flex items-center gap-0.5">
                      คลิกเพื่อเลือกดู <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10px] font-bold px-2 py-0.2 rounded-full border ${st.badgeClass}`}>
                      {st.label}
                    </span>
                    <span className={`text-[11px] truncate ${isSelected ? 'text-slate-500 font-medium' : 'text-blue-200'}`}>
                      ชั้น {f.targetClass}
                    </span>
                  </div>
                  <h3 className={`text-xs sm:text-sm font-bold line-clamp-2 leading-snug ${isSelected ? 'text-slate-900' : 'text-white'}`}>
                    {f.title}
                  </h3>
                </div>

                {/* Counter Badges and Progress */}
                <div className={`mt-3 pt-2.5 border-t ${isSelected ? 'border-slate-100' : 'border-white/10'}`}>
                  <div className="flex items-center justify-between gap-1.5 mb-1.5">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      ✓ ส่งแล้ว {count}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-amber-100 text-amber-950'
                        : 'bg-amber-500/30 text-amber-300 border border-amber-500/30'
                    }`}>
                      ⏳ ค้าง {pending}
                    </span>
                    <span className={`text-[11px] font-mono font-bold ${isSelected ? 'text-blue-900' : 'text-amber-300'}`}>
                      {rate}%
                    </span>
                  </div>

                  {/* Progress Mini Bar */}
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isSelected ? 'bg-slate-100' : 'bg-black/40'}`}>
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Submission Clarity Section: ส่งแล้ว VS ยังไม่ได้ส่ง */}
      <div className="bg-white rounded-3xl border-2 border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-blue-900 text-white shadow-md shadow-blue-900/10 shrink-0">
              <Users className="w-6 h-6 text-blue-100" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                  {activeForm?.code}
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {activeForm?.title}
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                สรุปยอดการส่งแบบตอบรับระดับชั้น <strong className="text-slate-700">{activeForm?.targetClass}</strong> • เป้าหมายทั้งหมด {totalExpected} คน
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <span className="text-xs text-slate-500 font-medium">ความคืบหน้ารวม:</span>
            <span className="text-2xl font-black text-blue-900 font-mono tracking-tight">
              {submissionRate}%
            </span>
          </div>
        </div>

        {/* The 2 High-Clarity Visual Cards: ส่งแล้ว vs ยังไม่ได้ส่ง */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* 1. ส่งใบตอบรับแล้ว (Emerald Theme) */}
          <div
            id="card-status-submitted"
            onClick={() => setActiveTab('submitted')}
            className={`relative overflow-hidden rounded-2xl border-2 p-5 sm:p-6 transition-all cursor-pointer ${
              activeTab === 'submitted'
                ? 'border-emerald-600 bg-emerald-50/80 shadow-md ring-2 ring-emerald-500/20'
                : 'border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50/60 hover:border-emerald-500'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-xs">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ส่งใบตอบรับแล้ว (Submitted)</span>
                </span>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-5xl sm:text-6xl font-black text-emerald-700 font-mono tracking-tight">
                    {totalSubmissions}
                  </span>
                  <span className="text-lg font-bold text-emerald-900">คน</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-200 text-emerald-800 ml-1">
                    {submissionRate}%
                  </span>
                </div>
                <p className="text-xs text-emerald-800 font-medium pt-1">
                  จากนักเรียนทั้งหมด {totalExpected} คน
                </p>
              </div>

              <div className="space-y-2 text-right shrink-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs font-semibold text-emerald-900 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>ยินยอม: <strong className="font-bold text-emerald-800">{agreeCount}</strong> คน</span>
                </div>
                <div className="block">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-800 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>ไม่ยินยอม: <strong className="font-bold text-rose-700">{disagreeCount}</strong> คน</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-emerald-200/70 flex items-center justify-between text-xs text-emerald-900">
              <span className="font-medium">
                {totalSubmissions > 0
                  ? `ยินยอม ${Math.round((agreeCount / totalSubmissions) * 100)}% ของคนที่ส่งแล้ว`
                  : 'ยังไม่มีผู้ส่ง'}
              </span>
              <span className="font-bold inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-950">
                <span>คลิกดูรายชื่อคนส่งแล้ว ({totalSubmissions})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* 2. ยังไม่ได้ส่ง / ค้างส่ง (Amber/Orange Theme) */}
          <div
            id="card-status-pending"
            onClick={() => setActiveTab('pending')}
            className={`relative overflow-hidden rounded-2xl border-2 p-5 sm:p-6 transition-all cursor-pointer ${
              activeTab === 'pending'
                ? 'border-amber-600 bg-amber-50/90 shadow-md ring-2 ring-amber-500/20'
                : 'border-amber-300 bg-amber-50/30 hover:bg-amber-50/60 hover:border-amber-500'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-600 text-white shadow-xs">
                  <Clock className="w-4 h-4" />
                  <span>ยังไม่ได้ส่ง (Pending)</span>
                </span>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-5xl sm:text-6xl font-black text-amber-600 font-mono tracking-tight">
                    {pendingCount}
                  </span>
                  <span className="text-lg font-bold text-amber-900">คน</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 ml-1">
                    {pendingRate}%
                  </span>
                </div>
                <p className="text-xs text-amber-800 font-medium pt-1">
                  ต้องการการติดตามอีก {pendingCount} คน
                </p>
              </div>

              <div className="space-y-2 text-right shrink-0">
                {pendingCount > 0 && activeForm && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenReminderModal(activeForm);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition"
                    title="ส่งอีเมลแจ้งเตือนผู้ปกครองที่ยังไม่ส่งทุกคนผ่าน Gmail"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>เตือน Gmail ({pendingCount} คน)</span>
                  </button>
                )}
                <div className="text-[11px] text-amber-800 font-medium">
                  กำหนดส่ง: {deadlineInfo?.timeRemainingText}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-amber-200/70 flex items-center justify-between text-xs text-amber-950">
              <span className="font-medium">
                {pendingCount === 0 ? '✓ ส่งครบตามเป้าหมายแล้ว!' : `รอส่งอีก ${pendingCount} คน`}
              </span>
              <span className="font-bold inline-flex items-center gap-1 text-amber-800 hover:text-amber-950">
                <span>คลิกดูรายชื่อคนที่ยังไม่ส่ง ({pendingCount})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* High-Contrast Segmented Progress Bar */}
        <div className="pt-2">
          <div className="flex flex-wrap items-center justify-between text-xs font-semibold mb-2 gap-2">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-emerald-800 font-bold">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                ส่งแล้ว: {totalSubmissions} คน ({submissionRate}%)
              </span>
              <span className="flex items-center gap-1.5 text-amber-800 font-bold">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                ยังไม่ได้ส่ง: {pendingCount} คน ({pendingRate}%)
              </span>
            </div>
            <span className="text-slate-500 font-medium">
              เป้าหมายทั้งหมด: <strong className="text-slate-800">{totalExpected} คน</strong>
            </span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden flex shadow-inner border border-slate-200 p-0.5">
            {totalSubmissions > 0 && (
              <div
                className="bg-emerald-500 h-full rounded-l-full transition-all duration-500 flex items-center justify-center text-[10px] text-white font-bold tracking-wider"
                style={{ width: `${submissionRate}%` }}
                title={`ส่งแล้ว: ${totalSubmissions} คน (${submissionRate}%)`}
              >
                {submissionRate >= 12 ? `${submissionRate}%` : ''}
              </div>
            )}
            {pendingCount > 0 && (
              <div
                className="bg-amber-400 h-full rounded-r-full transition-all duration-500 flex items-center justify-center text-[10px] text-amber-950 font-bold tracking-wider"
                style={{ width: `${pendingRate}%` }}
                title={`ยังไม่ได้ส่ง: ${pendingCount} คน (${pendingRate}%)`}
              >
                {pendingRate >= 12 ? `${pendingRate}%` : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Supporting Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">จำนวนเป้าหมาย</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {totalExpected} <span className="text-xs text-slate-500 font-normal">คน</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            ระดับชั้น {activeForm?.targetClass}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">ยินยอม / เข้าร่วม</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">
            {agreeCount} <span className="text-xs text-slate-500 font-normal">คน</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {totalSubmissions > 0
              ? `${Math.round((agreeCount / totalSubmissions) * 100)}% ของคนที่ส่งแล้ว`
              : 'ยังไม่มีข้อมูล'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">ไม่ยินยอม</span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-700">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-2">
            {disagreeCount} <span className="text-xs text-slate-500 font-normal">คน</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {totalSubmissions > 0
              ? `${Math.round((disagreeCount / totalSubmissions) * 100)}% ของคนที่ส่งแล้ว`
              : 'ยังไม่มีข้อมูล'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">กำหนดส่งแบบฟอร์มนี้</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-sm font-bold text-slate-900 mt-2 truncate">
            {deadlineInfo?.timeRemainingText || '-'}
          </div>
          <div className="mt-1">
            <span
              className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${deadlineInfo?.badgeClass}`}
            >
              {deadlineInfo?.label}
            </span>
          </div>
        </div>
      </div>


      {/* Detailed Form View & Tab Tables */}
      {activeForm && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded">
                  {activeForm.code}
                </span>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${deadlineInfo?.badgeClass}`}>
                  {deadlineInfo?.label}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
                {activeForm.title}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                ระดับชั้น: <strong className="text-slate-800">{activeForm.targetClass}</strong> • วันจัดกิจกรรม: {formatThaiDateTime(activeForm.activityDate)} • กำหนดส่ง: {formatThaiDateTime(activeForm.deadline)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSelectFormForParent(activeForm.id)}
                className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>เปิดดูมุมมองผู้ปกครอง</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                title="ส่งออกรายชื่อเป็นไฟล์ CSV สำหรับใช้งานใน Excel / Google Sheets"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {activeTab === 'pending' ? 'ส่งออกรายชื่อค้างส่ง (CSV)' : 'ส่งออกข้อมูล (CSV)'}
                </span>
              </button>
            </div>
          </div>

          {/* 4 Interactive Tab Switchers */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex overflow-x-auto no-scrollbar scroll-smooth items-center gap-1.5 p-1 bg-slate-100 rounded-xl pb-1.5 sm:pb-1">
              {/* Tab: Submitted */}
              <button
                type="button"
                id="tab-submitted"
                onClick={() => setActiveTab('submitted')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                  activeTab === 'submitted'
                    ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>ส่งแล้ว ({totalSubmissions})</span>
              </button>

              {/* Tab: Pending */}
              <button
                type="button"
                id="tab-pending"
                onClick={() => setActiveTab('pending')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                  activeTab === 'pending'
                    ? 'bg-white text-amber-900 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>ยังไม่ได้ส่ง ({pendingCount})</span>
              </button>

              {/* Tab: All Students */}
              <button
                type="button"
                id="tab-all"
                onClick={() => setActiveTab('all')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                  activeTab === 'all'
                    ? 'bg-white text-blue-900 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-blue-700" />
                <span>นักเรียนทั้งหมด ({students.length})</span>
              </button>

              {/* Tab: Logs */}
              <button
                type="button"
                id="tab-logs"
                onClick={() => setActiveTab('logs')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                  activeTab === 'logs'
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MailCheck className="w-3.5 h-3.5 text-slate-700" />
                <span>ประวัติเตือน ({reminderLogs.length})</span>
              </button>
            </div>

            {/* Search and Filters */}
            {activeTab !== 'logs' && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="ค้นหาชื่อ, เลขที่, ผู้ปกครอง..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-2 sm:py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 w-full sm:w-56"
                  />
                </div>

                {activeTab === 'submitted' && (
                  <select
                    value={decisionFilter}
                    onChange={(e) => setDecisionFilter(e.target.value as any)}
                    className="px-2.5 py-2 sm:py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden"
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
              {/* Mobile Cards View (sm:hidden) */}
              <div className="sm:hidden space-y-2.5">
                {filteredSubmissions.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs">
                    {searchTerm ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'ยังไม่มีนักเรียนส่งใบตอบรับสำหรับฟอร์มนี้'}
                  </div>
                ) : (
                  filteredSubmissions.map((sub) => (
                    <div key={sub.id} className="bg-slate-50/90 border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-blue-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                              เลขที่ {sub.studentNumber}
                            </span>
                            <span className="text-xs text-slate-500">{sub.studentClass}</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 mt-1">{sub.studentName}</h4>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] shrink-0 ${
                            sub.decision === 'agree'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {sub.decision === 'agree' ? '✓ ยินยอม' : '✕ ไม่ยินยอม'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 space-y-1 pt-1.5 border-t border-slate-200/80">
                        <div>ผู้ปกครอง: <strong className="text-slate-800">{sub.parentName}</strong> <span className="text-slate-400">({sub.parentRelationship})</span></div>
                        <div className="flex items-center gap-1 text-slate-500 font-mono">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{sub.parentPhone}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          ส่งเมื่อ: {formatThaiDateTime(sub.signedAt)}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/50">
                        <span className="font-mono text-[10px] text-slate-400">#{sub.confirmationCode}</span>
                        <button
                          type="button"
                          onClick={() => setViewingSubmission(sub)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 bg-white hover:bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 shadow-2xs transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>ดูใบตอบรับ & ลายเซ็น</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop / Tablet Table View (hidden sm:block) */}
              <div className="hidden sm:block border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 min-w-[700px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-3.5 py-3">เลขที่</th>
                      <th className="px-3.5 py-3">ชื่อนักเรียน</th>
                      <th className="px-3.5 py-3">ชั้น</th>
                      <th className="px-3.5 py-3">ผู้ปกครองผู้ลงชื่อ</th>
                      <th className="px-3.5 py-3">เบอร์ติดต่อ</th>
                      <th className="px-3.5 py-3">การตัดสินใจ</th>
                      <th className="px-3.5 py-3">เวลาที่ส่ง</th>
                      <th className="px-3.5 py-3 text-center">ลายมือชื่อ</th>
                      <th className="px-3.5 py-3 text-right">รหัสยืนยัน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10 text-slate-400">
                          {searchTerm ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'ยังไม่มีนักเรียนส่งใบตอบรับสำหรับฟอร์มนี้'}
                        </td>
                      </tr>
                    ) : (
                      filteredSubmissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-3.5 py-3 font-mono font-bold text-slate-800">{sub.studentNumber}</td>
                          <td className="px-3.5 py-3 font-medium text-slate-900">
                            {sub.studentName}
                          </td>
                          <td className="px-3.5 py-3">{sub.studentClass}</td>
                          <td className="px-3.5 py-3">
                            {sub.parentName}{' '}
                            <span className="text-[11px] text-slate-400">
                              ({sub.parentRelationship})
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-slate-600 font-mono">
                            {sub.parentPhone}
                          </td>
                          <td className="px-3.5 py-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                                sub.decision === 'agree'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {sub.decision === 'agree' ? '✓ ยินยอม' : '✕ ไม่ยินยอม'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-slate-500">
                            {formatThaiDateTime(sub.signedAt)}
                          </td>
                          <td className="px-3.5 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => setViewingSubmission(sub)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition"
                            >
                              <Eye className="w-3 h-3" />
                              <span>ดูใบตอบรับ</span>
                            </button>
                          </td>
                          <td className="px-3.5 py-3 text-right font-mono text-[11px] text-slate-500">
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

          {/* TAB 2: PENDING STUDENTS (คนยังไม่ได้ส่ง) */}
          {activeTab === 'pending' && (
            <div className="space-y-3">
              {/* Alert header with bulk reminder button */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    พบนักเรียนที่ยังไม่ได้ส่งแบบตอบรับจำนวน <strong>{pendingCount} คน</strong> จากเป้าหมาย {totalExpected} คน (ระดับชั้น {activeForm.targetClass})
                  </span>
                </div>
                {pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenReminderModal(activeForm)}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>เปิดหน้าต่างส่งแจ้งเตือนทั้ง {pendingCount} คน</span>
                  </button>
                )}
              </div>

              {/* Mobile Cards View for Pending (sm:hidden) */}
              <div className="sm:hidden space-y-2.5">
                {filteredPendingStudents.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs">
                    {pendingStudents.length === 0 ? (
                      <div className="text-emerald-700 font-bold">
                        🎉 ยอดเยี่ยม! นักเรียนทุกคนส่งแบบตอบรับครบแล้ว
                      </div>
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
                      <div key={std.id} className="bg-amber-50/50 border border-amber-200/90 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-amber-950 bg-white px-2 py-0.5 rounded border border-amber-200">
                                เลขที่ {std.number}
                              </span>
                              <span className="text-xs text-slate-500">{std.classroom}</span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 mt-1">{std.name}</h4>
                          </div>
                          <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full shrink-0 border border-amber-200">
                            ⏳ ยังไม่ส่ง
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 space-y-1 pt-1.5 border-t border-amber-200/60">
                          <div>ผู้ปกครอง: <strong className="text-slate-800">{std.parentName}</strong></div>
                          <div className="flex items-center gap-1 text-slate-600 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{std.parentPhone}</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-600 font-mono truncate">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{std.parentEmail}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1.5 border-t border-amber-200/50">
                          <span className="text-[11px] text-slate-500">
                            {reminderCount > 0 ? (
                              <span className="text-blue-800 font-medium">เตือนแล้ว {reminderCount} ครั้ง</span>
                            ) : (
                              'ยังไม่เคยเตือน'
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenReminderModal(activeForm, std.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs transition"
                          >
                            <Send className="w-3 h-3" />
                            <span>เตือน Gmail</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop / Tablet Table View (hidden sm:block) */}
              <div className="hidden sm:block border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 min-w-[700px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-3.5 py-3">เลขที่</th>
                      <th className="px-3.5 py-3">ชื่อนักเรียน</th>
                      <th className="px-3.5 py-3">ชั้น</th>
                      <th className="px-3.5 py-3">ผู้ปกครอง</th>
                      <th className="px-3.5 py-3">เบอร์ติดต่อ</th>
                      <th className="px-3.5 py-3">อีเมลติดต่อ</th>
                      <th className="px-3.5 py-3">ประวัติเตือน</th>
                      <th className="px-3.5 py-3 text-right">ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPendingStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-10 text-slate-400">
                          {pendingStudents.length === 0 ? (
                            <div className="text-emerald-700 font-medium">
                              🎉 ยอดเยี่ยม! นักเรียนทุกคนส่งแบบตอบรับครบแล้ว
                            </div>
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
                          <tr key={std.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-3.5 py-3 font-mono font-bold text-slate-800">{std.number}</td>
                            <td className="px-3.5 py-3 font-medium text-slate-900">
                              {std.name}
                            </td>
                            <td className="px-3.5 py-3">{std.classroom}</td>
                            <td className="px-3.5 py-3">{std.parentName}</td>
                            <td className="px-3.5 py-3 text-slate-600 font-mono">
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{std.parentPhone}</span>
                              </span>
                            </td>
                            <td className="px-3.5 py-3 text-slate-600 font-mono">
                              <span className="flex items-center gap-1">
                                <Mail className="w-3 h-3 text-slate-400" />
                                <span>{std.parentEmail}</span>
                              </span>
                            </td>
                            <td className="px-3.5 py-3">
                              {reminderCount > 0 ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                                  เตือนแล้ว {reminderCount} ครั้ง
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">
                                  ยังไม่เคยเตือน
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => onOpenReminderModal(activeForm, std.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition shadow-2xs"
                                title="เปิดหน้าต่างส่งอีเมลแจ้งเตือนถึงผู้ปกครองคนนี้โดยเฉพาะ"
                              >
                                <Send className="w-3 h-3" />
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

          {/* TAB 3: ALL STUDENTS IN CLASS (แสดงสถานะของทุกคน) */}
          {activeTab === 'all' && (
            <div className="space-y-3">
              {/* Mobile Cards View for All Students (sm:hidden) */}
              <div className="sm:hidden space-y-2.5">
                {filteredAllStudents.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs">
                    ไม่พบข้อมูลนักเรียนที่ตรงกับคำค้นหา
                  </div>
                ) : (
                  filteredAllStudents.map((std) => {
                    const sub = formSubmissions.find(
                      (s) => s.studentName.trim().toLowerCase() === std.name.trim().toLowerCase()
                    );
                    return (
                      <div key={std.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                                เลขที่ {std.number}
                              </span>
                              <span className="text-xs text-slate-500">{std.classroom}</span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 mt-1">{std.name}</h4>
                          </div>
                          {sub ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] shrink-0 ${
                                sub.decision === 'agree'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {sub.decision === 'agree' ? '✓ ยินยอม' : '✕ ไม่ยินยอม'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                              <Clock className="w-3 h-3" />
                              ยังไม่ส่ง
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-600 pt-1 border-t border-slate-200/80 flex items-center justify-between">
                          <span>ผู้ปกครอง: <strong className="text-slate-800">{std.parentName}</strong></span>
                          {sub ? (
                            <button
                              type="button"
                              onClick={() => setViewingSubmission(sub)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-white px-2.5 py-1 rounded-lg border border-blue-200"
                            >
                              <Eye className="w-3 h-3" />
                              <span>ดูใบตอบรับ</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenReminderModal(activeForm, std.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200"
                            >
                              <Send className="w-3 h-3" />
                              <span>เตือน Gmail</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop / Tablet Table View (hidden sm:block) */}
              <div className="hidden sm:block border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 min-w-[700px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-3.5 py-3">เลขที่</th>
                      <th className="px-3.5 py-3">ชื่อนักเรียน</th>
                      <th className="px-3.5 py-3">ชั้น</th>
                      <th className="px-3.5 py-3">ผู้ปกครอง</th>
                      <th className="px-3.5 py-3">เบอร์ติดต่อ</th>
                      <th className="px-3.5 py-3">สถานะการส่งแบบตอบรับ</th>
                      <th className="px-3.5 py-3 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAllStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-slate-400">
                          ไม่พบข้อมูลนักเรียนที่ตรงกับคำค้นหา
                        </td>
                      </tr>
                    ) : (
                      filteredAllStudents.map((std) => {
                        const sub = formSubmissions.find(
                          (s) => s.studentName.trim().toLowerCase() === std.name.trim().toLowerCase()
                        );

                        return (
                          <tr key={std.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-3.5 py-3 font-mono font-bold text-slate-800">{std.number}</td>
                            <td className="px-3.5 py-3 font-medium text-slate-900">
                              {std.name}
                            </td>
                            <td className="px-3.5 py-3">{std.classroom}</td>
                            <td className="px-3.5 py-3">{std.parentName}</td>
                            <td className="px-3.5 py-3 text-slate-600 font-mono">
                              {std.parentPhone}
                            </td>
                            <td className="px-3.5 py-3">
                              {sub ? (
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                                    sub.decision === 'agree'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  {sub.decision === 'agree' ? '✓ ส่งแล้ว (ยินยอม)' : '✕ ส่งแล้ว (ไม่ยินยอม)'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-amber-50 text-amber-800 border border-amber-200">
                                  <Clock className="w-3 h-3" />
                                  <span>ยังไม่ได้ส่ง</span>
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3 text-right">
                              {sub ? (
                                <button
                                  type="button"
                                  onClick={() => setViewingSubmission(sub)}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>ดูใบตอบรับ</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onOpenReminderModal(activeForm, std.id)}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition"
                                >
                                  <Send className="w-3 h-3" />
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
              {/* Mobile Cards View for Logs (sm:hidden) */}
              <div className="sm:hidden space-y-2.5">
                {reminderLogs.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs">
                    ยังไม่มีประวัติการส่งแจ้งเตือนในระบบ
                  </div>
                ) : (
                  reminderLogs.map((log) => (
                    <div key={log.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 shadow-2xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{log.studentName}</h4>
                          <div className="text-xs font-mono text-slate-500">{log.recipientEmail}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'success'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {log.status === 'success' ? 'ส่งสำเร็จ' : 'ล้มเหลว'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200/80">
                        {log.messagePreview}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono text-right">
                        {formatThaiDateTime(log.sentAt)}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop / Tablet Table View (hidden sm:block) */}
              <div className="hidden sm:block border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 min-w-[600px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-3.5 py-3">เวลาที่ส่ง</th>
                      <th className="px-3.5 py-3">นักเรียน</th>
                      <th className="px-3.5 py-3">อีเมลผู้รับ</th>
                      <th className="px-3.5 py-3">ช่องทาง</th>
                      <th className="px-3.5 py-3">สถานะ</th>
                      <th className="px-3.5 py-3">รายละเอียด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reminderLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-10 text-slate-400">
                          ยังไม่มีประวัติการส่งแจ้งเตือนในระบบ
                        </td>
                      </tr>
                    ) : (
                      reminderLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-3.5 py-3 text-slate-500 font-mono">
                            {formatThaiDateTime(log.sentAt)}
                          </td>
                          <td className="px-3.5 py-3 font-medium text-slate-900">
                            {log.studentName}
                          </td>
                          <td className="px-3.5 py-3 font-mono text-slate-600">{log.recipientEmail}</td>
                          <td className="px-3.5 py-3">
                            <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[10px] border border-rose-200">
                              Gmail API
                            </span>
                          </td>
                          <td className="px-3.5 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                log.status === 'success'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {log.status === 'success' ? 'สำเร็จ' : 'ล้มเหลว'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-slate-500 truncate max-w-xs">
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
        </div>
      )}

      {/* Signature & Detail Preview Modal */}
      {viewingSubmission && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 max-h-[92vh] overflow-y-auto my-auto">
            <button
              onClick={() => setViewingSubmission(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-blue-900 font-semibold text-sm mb-2">
              <FileCheck className="w-4 h-4" />
              <span>หลักฐานการลงลายมือชื่อดิจิทัล</span>
            </div>

            <h3 className="text-base font-bold text-slate-900">
              {viewingSubmission.studentName} ({viewingSubmission.studentClass})
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              รหัสยืนยัน: <span className="font-mono">{viewingSubmission.confirmationCode}</span>
            </p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500">ผู้ปกครอง:</span>
                <span className="font-semibold text-slate-900">
                  {viewingSubmission.parentName} ({viewingSubmission.parentRelationship})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">เบอร์ติดต่อ:</span>
                <span className="font-mono">{viewingSubmission.parentPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ผลการตัดสินใจ:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                    viewingSubmission.decision === 'agree'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {viewingSubmission.decision === 'agree' ? 'ยินยอมให้เข้าร่วม' : 'ไม่ยินยอม'}
                </span>
              </div>
              {viewingSubmission.disagreeReason && (
                <div className="pt-1 text-rose-700">
                  <strong>เหตุผล:</strong> {viewingSubmission.disagreeReason}
                </div>
              )}
              {viewingSubmission.medicalNotes && (
                <div className="pt-1 text-slate-600">
                  <strong>ข้อมูลสุขภาพ:</strong> {viewingSubmission.medicalNotes}
                </div>
              )}
            </div>

            <div>
              <span className="text-xs font-medium text-slate-600 block mb-1.5">
                ภาพลายเซ็นผู้ปกครอง:
              </span>
              <div className="bg-white border-2 border-slate-200 rounded-xl p-3 flex items-center justify-center min-h-24">
                <img
                  src={viewingSubmission.signatureDataUrl}
                  alt="ลายเซ็น"
                  className="max-h-20 object-contain"
                />
              </div>
              <span className="text-[10px] text-slate-400 block text-center mt-1">
                ลงชื่อเมื่อ: {formatThaiDateTime(viewingSubmission.signedAt)}
              </span>
            </div>

            <button
              onClick={() => setViewingSubmission(null)}
              className="mt-5 w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
