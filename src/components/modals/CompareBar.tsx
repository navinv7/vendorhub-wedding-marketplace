import { Scale, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function CompareBar() {
  const { db, compareIds, navigate, clearCompare, currentUser } = useApp();

  if (compareIds.length === 0) return null;

  const selectedNames = compareIds
    .map((id) => db.vendors.find((v) => v.id === id)?.businessName)
    .filter(Boolean)
    .join(', ');

  const openComparison = () => {
    if (!currentUser) {
      navigate({ page: 'login' });
      return;
    }
    navigate({ page: 'dashboard', tab: 'compare' });
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-2rem)] max-w-2xl bg-[#1F2937] dark:bg-[#232838] text-white rounded-xl px-4 py-3 shadow-xl border border-white/10 flex items-center justify-between gap-4 print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        <Scale className="w-4 h-4 text-[#C4B5FD] shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-semibold tabular-nums">
            Comparing {compareIds.length} of 4 vendors
          </p>
          <p className="text-[11px] text-gray-300 truncate">{selectedNames}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={clearCompare}
          aria-label="Clear comparison"
          className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={openComparison}
          className="px-3.5 py-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
        >
          Compare Now
        </button>
      </div>
    </div>
  );
}
