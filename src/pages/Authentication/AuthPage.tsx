import { useState, type FormEvent } from 'react';
import { useApp } from '../../context/AppContext';
import { INDIAN_CITIES } from '../../lib/helpers';
import { MediaFrame } from '../../components/common/MediaFrame';

interface AuthPageProps {
  mode: 'login' | 'register';
}

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@vendorhub.com', pass: 'Customer123' },
  { label: 'Vendor', email: 'vendor@vendorhub.com', pass: 'Vendor123' },
  { label: 'Admin', email: 'admin@vendorhub.com', pass: 'Admin123' },
] as const;

export function AuthPage({ mode }: AuthPageProps) {
  const { login, register, navigate } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<string>('Chennai');
  const [role, setRole] = useState<'customer' | 'vendor'>('customer');
  const [error, setError] = useState('');

  const routeByRole = (userRole: 'customer' | 'vendor' | 'admin') => {
    if (userRole === 'admin') navigate({ page: 'admin' });
    else if (userRole === 'vendor') navigate({ page: 'vendor-dashboard' });
    else navigate({ page: 'dashboard' });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok || !res.user) {
        setError(res.error || 'Unable to sign in.');
        return;
      }
      routeByRole(res.user.role);
    } else {
      const res = register({ name, email, password, role, city, phone });
      if (!res.ok || !res.user) {
        setError(res.error || 'Unable to create account.');
        return;
      }
      routeByRole(res.user.role);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-sm items-stretch">
        {/* Visual column */}
        <div className="hidden lg:block relative">
          <MediaFrame
            imageKey="photographer"
            alt="Bride and groom walking through sandstone palace arches"
            className="w-full h-full min-h-[540px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120D1D]/85 via-[#120D1D]/20 to-transparent flex flex-col justify-end p-8">
            <h2 className="font-display text-3xl font-semibold text-white leading-tight">
              Plan every celebration with clarity.
            </h2>
            <p className="text-sm text-gray-200 mt-2 leading-relaxed">
              Save favorite venues, compare Indian Rupee packages, or manage your wedding business dashboard locally in your browser.
            </p>
          </div>
        </div>

        {/* Form column */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#0E1017] mb-7 w-fit">
            <button
              type="button"
              onClick={() => {
                setError('');
                navigate({ page: 'login' });
              }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1E2230] text-[#1F2937] dark:text-white shadow-sm'
                  : 'text-[#6B7280] dark:text-gray-400'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                navigate({ page: 'register' });
              }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#1E2230] text-[#1F2937] dark:text-white shadow-sm'
                  : 'text-[#6B7280] dark:text-gray-400'
              }`}
            >
              Register
            </button>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F2937] dark:text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your VendorHub account'}
          </h1>
          <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1.5">
            Simulated authentication stored in browser LocalStorage. Not intended for production passwords.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 p-3 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-rose-950/30 text-xs text-[#DC2626] dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Divya & Arjun"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                      Account Type
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'customer' | 'vendor')}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                    >
                      <option value="customer">Customer (Couple)</option>
                      <option value="vendor">Wedding Vendor</option>
                    </select>
                    {role === 'vendor' && (
                      <p className="text-[11px] text-[#6B7280] dark:text-gray-400 mt-1">
                        New vendor listings require admin approval before appearing publicly.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                      City
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                    >
                      {INDIAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98400 00000"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-7 pt-6 border-t border-gray-100 dark:border-white/10">
              <p className="text-xs font-medium text-[#6B7280] dark:text-gray-400 mb-3">
                Quick-fill demo credentials
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.label}
                    type="button"
                    onClick={() => fillDemo(acc.email, acc.pass)}
                    className="py-2 px-2 rounded-lg border border-gray-200 dark:border-white/15 text-xs font-medium text-[#1F2937] dark:text-gray-100 hover:border-[#7C3AED] hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-[#6B7280] dark:text-gray-400 tabular-nums">
                <p>Customer: customer@vendorhub.com / Customer123</p>
                <p>Vendor: vendor@vendorhub.com / Vendor123</p>
                <p>Admin: admin@vendorhub.com / Admin123</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
