import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map(toast => {
        const Icon = toast.type === 'success' 
          ? CheckCircle2 
          : toast.type === 'warning' 
          ? AlertTriangle 
          : Info;

        const colorClasses = toast.type === 'success'
          ? 'bg-slate-900 border-emerald-500/50 text-white'
          : toast.type === 'warning'
          ? 'bg-slate-900 border-amber-500/50 text-white'
          : 'bg-slate-900 border-teal-500/50 text-white';

        const iconColor = toast.type === 'success'
          ? 'text-emerald-400'
          : toast.type === 'warning'
          ? 'text-amber-400'
          : 'text-teal-400';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-2xl border shadow-xl flex items-start gap-3 backdrop-blur-md animate-in slide-in-from-bottom-3 duration-200 ${colorClasses}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1">
              <div className="text-xs font-bold">{toast.title}</div>
              <div className="text-[11px] text-slate-300 mt-0.5 leading-tight">{toast.message}</div>
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-white p-0.5 rounded transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
