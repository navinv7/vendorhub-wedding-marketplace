import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppRoute } from '../../types/marketplace';
import { NotificationBell } from '../common/NotificationBell';

export function Navbar() {
  const { currentUser, theme, route, navigate, toggleTheme, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardRoute: AppRoute | null = currentUser
    ? currentUser.role === 'admin'
      ? { page: 'admin' }
      : currentUser.role === 'vendor'
      ? { page: 'vendor-dashboard' }
      : { page: 'dashboard' }
    : null;

  const dashboardLabel =
    currentUser?.role === 'admin'
      ? 'Admin'
      : currentUser?.role === 'vendor'
      ? 'Vendor Hub'
      : 'Dashboard';

  const handleNav = (target: AppRoute) => {
    setMobileOpen(false);
    navigate(target);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200/80 dark:border-white/10 bg-white/95 dark:bg-[#12151F]/95 backdrop-blur-sm print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav({ page: 'home' })}
          className="font-display text-xl font-semibold tracking-tight text-[#1F2937] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-sm"
        >
          VendorHub
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B7280] dark:text-gray-300"
        >
          <button
            type="button"
            onClick={() => handleNav({ page: 'home' })}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1F2937] dark:hover:text-white ${
              route.page === 'home'
                ? 'text-[#7C3AED] dark:text-[#C4B5FD]'
                : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'vendors' })}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1F2937] dark:hover:text-white ${
              route.page === 'vendors' || route.page === 'vendor-details'
                ? 'text-[#7C3AED] dark:text-[#C4B5FD]'
                : ''
            }`}
          >
            Vendors
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'vendors', category: 'venues' })}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1F2937] dark:hover:text-white"
          >
            Venues
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'vendors', category: 'photographers' })}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1F2937] dark:hover:text-white"
          >
            Photographers
          </button>
          {dashboardRoute && (
            <button
              type="button"
              onClick={() => handleNav(dashboardRoute)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1F2937] dark:hover:text-white ${
                route.page === 'dashboard' ||
                route.page === 'vendor-dashboard' ||
                route.page === 'admin'
                  ? 'text-[#7C3AED] dark:text-[#C4B5FD]'
                  : ''
              }`}
            >
              {dashboardLabel}
            </button>
          )}
        </nav>

        {/* Zone 3: Theme, Notifications & Primary action */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {currentUser && <NotificationBell />}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg text-[#6B7280] dark:text-gray-300 hover:bg-[#F3F4F6] dark:hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-white/20 text-[#1F2937] dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav({ page: 'login' })}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2"
            >
              Sign in
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-1 shrink-0">
          {currentUser && <NotificationBell />}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2.5 rounded-lg text-[#6B7280] dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="p-2.5 rounded-lg text-[#1F2937] dark:text-white hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-200 dark:border-white/10 bg-white dark:bg-[#12151F] px-4 py-4 space-y-1">
          {[
            { label: 'Home', target: { page: 'home' } as AppRoute },
            { label: 'All Vendors', target: { page: 'vendors' } as AppRoute },
            { label: 'Venues', target: { page: 'vendors', category: 'venues' } as AppRoute },
            { label: 'Photographers', target: { page: 'vendors', category: 'photographers' } as AppRoute },
            { label: 'Caterers', target: { page: 'vendors', category: 'caterers' } as AppRoute },
            ...(dashboardRoute ? [{ label: dashboardLabel, target: dashboardRoute }] : []),
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1F2937] dark:text-gray-100 hover:bg-[#EDE7FF] dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 mt-2 border-t border-gray-100 dark:border-white/10 flex gap-3">
            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-300 dark:border-white/20 text-[#1F2937] dark:text-white cursor-pointer"
              >
                Sign out
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav({ page: 'login' })}
                  className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#7C3AED] text-white cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => handleNav({ page: 'register' })}
                  className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-300 dark:border-white/20 text-[#1F2937] dark:text-white cursor-pointer"
                >
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
