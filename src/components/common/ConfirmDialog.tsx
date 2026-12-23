interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl max-w-md w-full p-6 shadow-xl">
        <h2
          id="confirm-dialog-title"
          className="font-display text-xl font-semibold text-[#1F2937] dark:text-white"
        >
          {title}
        </h2>
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 leading-relaxed">
          {description}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-[#1F2937] dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors cursor-pointer ${
              destructive
                ? 'bg-[#DC2626] hover:bg-red-700'
                : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
