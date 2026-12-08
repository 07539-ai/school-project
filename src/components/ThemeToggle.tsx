import React from 'react';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  const isDark = theme === 'dark';

  return (
    <button
      id="theme-mode-toggle"
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'สลับเป็นโหมดกลางวัน (Day Mode)' : 'สลับเป็นโหมดกลางคืน (Night Mode)'}
      title={isDark ? 'Night Mode — คลิกเพื่อเปลี่ยนเป็นโหมดกลางวัน' : 'Day Mode — คลิกเพื่อเปลี่ยนเป็นโหมดกลางคืน'}
      onClick={onToggle}
      className={`relative inline-flex items-center w-[54px] h-[28px] sm:w-[60px] sm:h-[30px] p-[3px] rounded-full shrink-0 cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-ink)] ${
        isDark
          ? 'bg-[#4B4D50] border border-[#5E6166]'
          : 'bg-[#DCE0E6] border border-[#CDD2DA]'
      }`}
    >
      {/* Left icon: Crescent Moon + Star outline (shown in Night Mode when knob moves right) */}
      <span
        aria-hidden="true"
        className={`absolute left-[7px] sm:left-[8px] flex items-center justify-center pointer-events-none transition-opacity duration-200 ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <svg
          className="w-[15px] h-[15px] sm:w-[17px] sm:h-[17px] text-[#C6C9CE]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M13.5 4.2a8.2 8.2 0 1 0 6.3 13.4A7 7 0 0 1 13.5 4.2Z" />
          <path d="M17.2 7.2l.85 1.75 1.93.28-1.4 1.36.33 1.92-1.71-.9-1.72.9.33-1.92-1.4-1.36 1.93-.28.86-1.75Z" />
        </svg>
      </span>

      {/* Right icon: Minimal Thin Sun outline (shown in Day Mode when knob sits left) */}
      <span
        aria-hidden="true"
        className={`absolute right-[6px] sm:right-[7px] flex items-center justify-center pointer-events-none transition-opacity duration-200 ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <svg
          className="w-[15px] h-[15px] sm:w-[17px] sm:h-[17px] text-[#666C76]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3.6" />
          <path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M18.2 5.8l-1.7 1.7M7.5 16.5l-1.7 1.7" />
        </svg>
      </span>

      {/* Sliding circular thumb knob */}
      <span
        aria-hidden="true"
        className={`block w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] rounded-full transition-transform duration-200 ${
          isDark
            ? 'translate-x-[26px] sm:translate-x-[30px] bg-[#141517]'
            : 'translate-x-0 bg-[#F4F6F9]'
        }`}
      />
    </button>
  );
};
