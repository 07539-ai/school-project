import React, { StrictMode, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertCircle, RotateCw } from 'lucide-react';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn('Caught component error in ErrorBoundary:', error, errorInfo);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-6">
          <div className="max-w-md w-full bg-[var(--bg-surface)] p-7 rounded-xl border border-[var(--border-default)] text-left space-y-4">
            <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                เกิดข้อผิดพลาดในการแสดงผล
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-[1.65]">
                {this.state.error?.message || 'โปรดลองโหลดหน้าเว็บใหม่อีกครั้ง'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white rounded-lg text-sm font-medium cursor-pointer"
            >
              <RotateCw className="w-4 h-4" strokeWidth={1.75} />
              <span>โหลดหน้าใหม่</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
