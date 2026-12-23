import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../lib/helpers';

export function NotificationBell() {
  const {
    db,
    currentUser,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useApp();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  if (!currentUser) return null;

  const userNotifications = db.notifications
    .filter((n) => n.userId === currentUser.id)
    .slice(0, 12);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadNotificationCount} unread)`}
        className="relative p-2 rounded-lg text-[#6B7280] dark:text-gray-300 hover:bg-[#F3F4F6] dark:hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
      >
        <Bell className="w-4 h-4" />
        {unreadNotificationCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#7C3AED] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
              Notifications
            </p>
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-white/5">
            {userNotifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#6B7280] dark:text-gray-400">
                You are all caught up.
              </p>
            ) : (
              userNotifications.map((item) => (
                <div
                  key={item.id}
                  className={`px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                    item.read
                      ? 'bg-transparent'
                      : 'bg-[#EDE7FF]/40 dark:bg-[#7C3AED]/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      if (item.targetRoute) {
                        window.location.hash = item.targetRoute;
                        setOpen(false);
                      }
                    }}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#1F2937] dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-gray-300 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-[10px] text-[#6B7280] dark:text-gray-500 mt-1 tabular-nums">
                      {formatDate(item.createdAt)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotification(item.id)}
                    aria-label="Delete notification"
                    className="p-1 text-[#6B7280] dark:text-gray-400 hover:text-[#DC2626] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
