import React from 'react';
import { User } from 'firebase/auth';
import {
  FileText,
  UserCheck,
  ShieldAlert,
  LogOut,
  Mail,
  Calendar as CalendarIcon,
  Sparkles,
  Lock,
} from 'lucide-react';
import { googleSignIn, logout } from '../services/googleAuth';
import { AdminAccessRole } from '../utils/pinAuth';

interface NavbarProps {
  currentRole: 'parent' | 'teacher';
  adminRole: AdminAccessRole | null;
  onRoleChange: (role: 'parent' | 'teacher') => void;
  currentUser: User | null;
  accessToken: string | null;
  onAuthChanged: (user: User | null, token: string | null) => void;
  urgentCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  adminRole,
  onRoleChange,
  currentUser,
  accessToken,
  onAuthChanged,
  urgentCount,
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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          {/* Logo & School Name */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-900 text-white flex items-center justify-center shadow-md shadow-blue-900/10 shrink-0">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-blue-100" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900 text-sm sm:text-base tracking-tight leading-tight">
                  <span className="hidden xs:inline">ระบบ</span>ใบตอบรับออนไลน์
                </span>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                  Google Workspace
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500">โรงเรียนจิตรลดา</p>
            </div>
          </div>

          {/* Role Navigation Switcher */}
          <div className="flex items-center bg-slate-100 p-0.5 sm:p-1 rounded-xl border border-slate-200">
            <button
              id="role-parent-tab"
              onClick={() => onRoleChange('parent')}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                currentRole === 'parent'
                  ? 'bg-white text-blue-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-800" />
              <span>
                <span className="hidden sm:inline">ผู้ปกครอง (เซ็นรับ)</span>
                <span className="sm:hidden">ผู้ปกครอง</span>
              </span>
            </button>
            <button
              id="role-teacher-tab"
              onClick={() => onRoleChange('teacher')}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all relative cursor-pointer ${
                currentRole === 'teacher'
                  ? 'bg-white text-blue-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {currentRole === 'teacher' ? (
                <ShieldAlert className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600" />
              ) : (
                <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600" />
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
                <span className="ml-0.5 sm:ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-bold animate-pulse">
                  {urgentCount}
                </span>
              )}
            </button>
          </div>

          {/* Google Auth status */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex flex-col items-end text-right">
                  <div className="text-xs font-medium text-slate-800 truncate max-w-[150px]">
                    {currentUser.displayName || currentUser.email}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                    <span>เชื่อมต่อ Gmail & Calendar แล้ว</span>
                  </div>
                </div>

                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'User'}
                    className="w-8 h-8 rounded-full border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center">
                    {currentUser.email?.[0].toUpperCase() || 'U'}
                  </div>
                )}

                <button
                  id="google-signout-button"
                  onClick={handleSignOut}
                  title="ออกจากระบบ"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                id="google-signin-button"
                onClick={handleSignIn}
                disabled={loading}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition shadow-xs disabled:opacity-60"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 48 48"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  ></path>
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  ></path>
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  ></path>
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  ></path>
                </svg>
                <span>
                  {loading ? (
                    'กำลังเชื่อมต่อ...'
                  ) : (
                    <>
                      <span className="hidden sm:inline">เข้าสู่ระบบด้วย Google</span>
                      <span className="sm:hidden">เข้าสู่ระบบ</span>
                    </>
                  )}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-1.5 text-center text-xs text-rose-700">
          {errorMsg}
        </div>
      )}
    </header>
  );
};
