import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastStack() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const borderClass =
          toast.tone === 'success'
            ? 'border-[#16A34A]/40'
            : toast.tone === 'error'
            ? 'border-[#DC2626]/40'
            : 'border-gray-200 dark:border-white/15';
        return (
          <div
            key={toast.id}
            className={`bg-white dark:bg-[#1E2230] border ${borderClass} shadow-lg rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#1F2937] dark:text-white`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#6B7280] dark:text-gray-400 hover:text-[#1F2937] dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
