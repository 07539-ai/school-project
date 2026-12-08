import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { ConsentForm, Student, Submission, ReminderLog } from './types';
import { INITIAL_FORMS, MOCK_STUDENTS, INITIAL_SUBMISSIONS } from './data/mockData';
import { initAuth, setCachedAccessToken } from './services/googleAuth';
import { getDeadlineStatus } from './utils/dateUtils';
import { Navbar } from './components/Navbar';
import { DeadlineBanner } from './components/DeadlineBanner';
import { ParentFormView } from './components/ParentFormView';
import { TeacherDashboard } from './components/TeacherDashboard';
import { SubmissionSuccessModal } from './components/SubmissionSuccessModal';
import { CreateFormModal } from './components/CreateFormModal';
import { SendReminderModal } from './components/SendReminderModal';
import { PinAuthModal } from './components/PinAuthModal';
import { PinSettingsModal } from './components/PinSettingsModal';
import { AdminAccessRole } from './utils/pinAuth';

export default function App() {
  // Persistent or stateful forms, submissions, logs
  const [forms, setForms] = useState<ConsentForm[]>(() => {
    const saved = localStorage.getItem('cds_consent_forms');
    if (saved) {
      try {
        const parsed: ConsentForm[] = JSON.parse(saved);
        return parsed.map((f) => ({
          ...f,
          schoolName: 'โรงเรียนจิตรลดา',
        }));
      } catch {
        return INITIAL_FORMS;
      }
    }
    return INITIAL_FORMS;
  });

  const [submissions, setSubmissions] = useState<Submission[]>(() => {
    const saved = localStorage.getItem('cds_consent_submissions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_SUBMISSIONS;
      }
    }
    return INITIAL_SUBMISSIONS;
  });

  const [students] = useState<Student[]>(MOCK_STUDENTS);
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>(() => {
    const saved = localStorage.getItem('cds_reminder_logs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  const [mySubmissionIds, setMySubmissionIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('cds_my_parent_submission_ids_v1');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  // UI state
  const [currentRole, setCurrentRole] = useState<'parent' | 'teacher'>('parent');
  const [adminRole, setAdminRole] = useState<AdminAccessRole | null>(null);
  const [pinModalMode, setPinModalMode] = useState<'enter-dashboard' | 'elevate-admin' | null>(null);
  const [isPinSettingsOpen, setIsPinSettingsOpen] = useState(false);

  const [selectedFormId, setSelectedFormId] = useState<string>(INITIAL_FORMS[0].id);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('cds_theme_mode');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  // Modals state
  const [latestSubmission, setLatestSubmission] = useState<Submission | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [reminderModalForm, setReminderModalForm] = useState<ConsentForm | null>(null);
  const [reminderModalStudentId, setReminderModalStudentId] = useState<string | undefined>(undefined);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('cds_consent_forms', JSON.stringify(forms));
  }, [forms]);

  useEffect(() => {
    localStorage.setItem('cds_consent_submissions', JSON.stringify(submissions));
  }, [submissions]);

  useEffect(() => {
    localStorage.setItem('cds_reminder_logs', JSON.stringify(reminderLogs));
  }, [reminderLogs]);

  useEffect(() => {
    localStorage.setItem('cds_my_parent_submission_ids_v1', JSON.stringify(mySubmissionIds));
  }, [mySubmissionIds]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('cds_theme_mode', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setAccessToken(token);
        setCachedAccessToken(token);
      },
      () => {
        setCurrentUser(null);
        setAccessToken(null);
        setCachedAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Parent's own submitted records & pending forms
  const mySubmissions = submissions.filter((s) => mySubmissionIds.includes(s.id));
  const mySubmittedFormIds = new Set(mySubmissions.map((s) => s.formId));
  const pendingFormsForParent = forms.filter((f) => !mySubmittedFormIds.has(f.id));

  // Handle new submission from parent
  const handleParentSubmit = (newSubmission: Submission) => {
    setSubmissions((prev) => [newSubmission, ...prev]);
    setMySubmissionIds((prev) =>
      prev.includes(newSubmission.id) ? prev : [newSubmission.id, ...prev]
    );
    setLatestSubmission(newSubmission);

    // Move selection to next pending form automatically
    const updatedSubmittedIds = new Set([...mySubmittedFormIds, newSubmission.formId]);
    const nextPending = forms.find((f) => !updatedSubmittedIds.has(f.id));
    if (nextPending) {
      setSelectedFormId(nextPending.id);
    }
  };

  // Handle adding new form
  const handleAddForm = (newForm: ConsentForm) => {
    setForms((prev) => [newForm, ...prev]);
    setSelectedFormId(newForm.id);
  };

  // Handle new reminder log
  const handleLogReminder = (log: ReminderLog) => {
    setReminderLogs((prev) => [log, ...prev]);
  };

  // Count urgent/approaching forms
  const isTeacherAuthenticated = currentRole === 'teacher' && adminRole !== null;
  const formsForBanner = isTeacherAuthenticated ? forms : pendingFormsForParent;
  const urgentCount = formsForBanner.filter((f) => {
    if (f.status !== 'active') return false;
    const st = getDeadlineStatus(f.deadline);
    return st.isClose && st.status !== 'expired';
  }).length;

  const currentFormForParent =
    pendingFormsForParent.find((f) => f.id === selectedFormId) ||
    pendingFormsForParent[0] ||
    null;

  const exitToParentMode = () => {
    setCurrentRole('parent');
    setAdminRole(null);
    setIsPinSettingsOpen(false);
  };

  const handleRoleChange = (targetRole: 'parent' | 'teacher') => {
    if (targetRole === 'parent') {
      exitToParentMode();
      return;
    }

    // Every time entering admin/teacher mode, always require 6-digit PIN verification
    if (currentRole !== 'teacher' || adminRole === null) {
      setPinModalMode('enter-dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col font-sans">
      {/* Navigation Header with role switcher & Google Auth */}
      <Navbar
        currentRole={currentRole}
        adminRole={adminRole}
        onRoleChange={handleRoleChange}
        currentUser={currentUser}
        accessToken={accessToken}
        onAuthChanged={(user, token) => {
          setCurrentUser(user);
          setAccessToken(token);
        }}
        urgentCount={urgentCount}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Deadline Warning Banner across the app */}
        <DeadlineBanner
          forms={formsForBanner}
          submissions={submissions}
          students={students}
          onSelectForm={(formId) => {
            setSelectedFormId(formId);
            if (currentRole !== 'teacher') {
              exitToParentMode();
            }
          }}
          onOpenReminderModal={(form) => {
            setReminderModalForm(form);
            setReminderModalStudentId(undefined);
          }}
          isTeacher={isTeacherAuthenticated}
        />

        {/* View switching based on selected role */}
        {isTeacherAuthenticated ? (
          <TeacherDashboard
            forms={forms}
            students={students}
            submissions={submissions}
            reminderLogs={reminderLogs}
            adminRole={adminRole}
            onOpenPinSettings={() => {
              if (adminRole === 'admin') {
                setIsPinSettingsOpen(true);
              }
            }}
            onElevateToAdmin={() => setPinModalMode('elevate-admin')}
            onExitAdminMode={exitToParentMode}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
            onOpenReminderModal={(form, studentId) => {
              setReminderModalForm(form);
              setReminderModalStudentId(studentId);
            }}
            onSelectFormForParent={(formId) => {
              setSelectedFormId(formId);
              exitToParentMode();
            }}
          />
        ) : (
          <ParentFormView
            form={currentFormForParent}
            pendingForms={pendingFormsForParent}
            allForms={forms}
            submissions={submissions}
            mySubmissions={mySubmissions}
            onSelectForm={(id) => setSelectedFormId(id)}
            onSubmit={handleParentSubmit}
            onViewReceipt={(sub) => setLatestSubmission(sub)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-[var(--border-default)] bg-[var(--bg-surface)] py-5 text-xs text-[var(--text-secondary)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/CD-Logo-TH_Color-3D_9f79d3c7.png"
              alt="ตราโรงเรียนจิตรลดา"
              className="h-7 w-auto object-contain shrink-0"
            />
            <span className="font-medium text-[var(--text-primary)]">
              ระบบส่งใบตอบรับออนไลน์และแจ้งเตือนกำหนดส่ง
            </span>
            <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
            <span>โรงเรียนจิตรลดา</span>
          </div>
          <div className="text-[var(--text-tertiary)]">
            Google Workspace (Gmail & Calendar)
          </div>
        </div>
      </footer>

      {/* Success Receipt Modal */}
      {latestSubmission && (
        <SubmissionSuccessModal
          submission={latestSubmission}
          form={forms.find((f) => f.id === latestSubmission.formId) || null}
          onClose={() => setLatestSubmission(null)}
        />
      )}

      {/* Create New Form Modal */}
      {isCreateModalOpen && (
        <CreateFormModal
          onClose={() => setIsCreateModalOpen(false)}
          onAddForm={handleAddForm}
        />
      )}

      {/* Send Reminders via Gmail Modal */}
      {reminderModalForm && (
        <SendReminderModal
          form={reminderModalForm}
          students={students}
          submissions={submissions}
          initialSelectedStudentId={reminderModalStudentId}
          onClose={() => {
            setReminderModalForm(null);
            setReminderModalStudentId(undefined);
          }}
          onLogReminder={handleLogReminder}
        />
      )}

      {/* 6-Digit PIN Gate Modal (Required every time entering Admin/Teacher mode) */}
      {pinModalMode && (
        <PinAuthModal
          mode={pinModalMode}
          onSuccess={(verifiedRole) => {
            setAdminRole(verifiedRole);
            setCurrentRole('teacher');
            setPinModalMode(null);
          }}
          onClose={() => setPinModalMode(null)}
        />
      )}

      {/* Admin-Only PIN Settings Modal */}
      {isPinSettingsOpen && adminRole === 'admin' && (
        <PinSettingsModal onClose={() => setIsPinSettingsOpen(false)} />
      )}
    </div>
  );
}
