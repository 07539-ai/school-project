import React from 'react';
import { User } from 'firebase/auth';
import {
  UserCheck,
  ShieldCheck,
  LogOut,
  Lock,
} from 'lucide-react';
import { googleSignIn, logout } from '../services/googleAuth';
import { AdminAccessRole } from '../utils/pinAuth';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  currentRole: 'parent' | 'teacher';
  adminRole: AdminAccessRole | null;
  onRoleChange: (role: 'parent' | 'teacher') => void;
  currentUser: User | null;
  accessToken: string | null;
  onAuthChanged: (user: User | null, token: string | null) => void;
  urgentCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  adminRole,
  onRoleChange,
  currentUser,
  onAuthChanged,
  urgentCount,
  theme,
  onToggleTheme,
}) => {
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await googleSignIn();
      if (res) {
        onAuthChanged(res.user, res.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'ไม่สามารถลงชื่อเข้าใช้ Google ได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onAuthChanged(null, null);
  };

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-surface)] border-b border-[var(--border-default)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-2 sm:gap-4">
          {/* Zone 1: Brand Title */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <img
              src="/assets/aistudio/CD-Logo-TH_Color-3D_9f79d3c7.png"
              alt="ตราโรงเรียนจิตรลดา"
              className="h-9 sm:h-10 w-auto object-contain shrink-0"
            />
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-semibold text-[var(--text-primary)] text-xs sm:text-base tracking-tight whitespace-nowrap">
                <span className="hidden min-[440px]:inline sm:hidden">ใบตอบรับ</span>
                <span className="hidden sm:inline">ระบบใบตอบรับออนไลน์</span>
              </span>
              <span className="hidden lg:inline text-xs text-[var(--text-tertiary)] whitespace-nowrap">
                · โรงเรียนจิตรลดา
              </span>
            </div>
          </div>

          {/* Zone 2: Segmented Mode Switcher */}
          <div className="flex items-center bg-[var(--bg-subtle)] p-0.5 rounded-lg border border-[var(--border-default)] shrink-0">
            <button
              id="role-parent-tab"
              type="button"
              onClick={() => onRoleChange('parent')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                currentRole === 'parent'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" strokeWidth={1.75} />
              <span>ผู้ปกครอง</span>
            </button>
            <button
              id="role-teacher-tab"
              type="button"
              onClick={() => onRoleChange('teacher')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                currentRole === 'teacher'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {currentRole === 'teacher' ? (
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" strokeWidth={1.75} />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" strokeWidth={1.75} />
              )}
              <span>
                <span className="hidden sm:inline">
                  {currentRole === 'teacher' && adminRole === 'admin'
                    ? 'Admin (ผู้ดูแล)'
                    : currentRole === 'teacher' && adminRole === 'teacher'
                    ? 'ครู (Teacher)'
                    : 'ครู / Admin'}
                </span>
                <span className="sm:hidden">
                  {currentRole === 'teacher' && adminRole === 'admin' ? 'Admin' : 'ครู / Admin'}
                </span>
              </span>
              {urgentCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-rose-600 text-white text-[11px] font-mono font-semibold tabular-nums">
                  {urgentCount}
                </span>
              )}
            </button>
          </div>

          {/* Zone 3: Day/Night Toggle & Google Workspace Auth Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />

            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex flex-col items-end text-right">
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate max-w-[160px]">
                    {currentUser.displayName || currentUser.email}
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    เชื่อมต่อ Gmail & Calendar
                  </div>
                </div>

                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'User'}
                    className="w-8 h-8 rounded-full border border-[var(--border-default)] object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-ink)] text-xs font-semibold flex items-center justify-center">
                    {currentUser.email?.[0].toUpperCase() || 'U'}
                  </div>
                )}

                <button
                  id="google-signout-button"
                  type="button"
                  onClick={handleSignOut}
                  title="ออกจากระบบ"
                  className="p-2 text-[var(--text-secondary)] hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg border border-transparent hover:border-rose-200 dark:hover:border-rose-800/60 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            ) : (
              <button
                id="google-signin-button"
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 48 48"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>
                  {loading ? (
                    'กำลังเชื่อมต่อ...'
                  ) : (
                    <>
                      <span className="hidden md:inline">เข้าสู่ระบบ Google</span>
                      <span className="md:hidden">เข้าสู่ระบบ</span>
                    </>
                  )}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/60 border-t border-rose-200 dark:border-rose-800/60 px-4 py-2 text-center text-xs text-rose-800 dark:text-rose-200">
          {errorMsg}
        </div>
      )}
    </header>
  );
};
