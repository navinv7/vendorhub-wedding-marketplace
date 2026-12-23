import { useApp } from '../../context/AppContext';

export function Footer() {
  const { navigate } = useApp();

  return (
    <footer className="border-t border-gray-200 dark:border-white/10 bg-white dark:bg-[#12151F] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <p className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              VendorHub
            </p>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-3 leading-relaxed">
              Connecting couples across India with curated wedding venues, photographers, caterers, florists, and stylists.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#1F2937] dark:text-white mb-4">
              Explore
            </p>
            <ul className="space-y-2.5 text-sm text-[#6B7280] dark:text-gray-400">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'vendors' })}
                  className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                >
                  All Vendors
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'vendors', category: 'venues' })}
                  className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                >
                  Wedding Venues
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'vendors', category: 'photographers' })}
                  className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                >
                  Photographers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'vendors', category: 'caterers' })}
                  className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                >
                  Caterers & Menus
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#1F2937] dark:text-white mb-4">
              Cities
            </p>
            <ul className="space-y-2.5 text-sm text-[#6B7280] dark:text-gray-400">
              {['Chennai', 'Bengaluru', 'Mumbai', 'Hyderabad'].map((city) => (
                <li key={city}>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'vendors', city })}
                    className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                  >
                    {city}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#1F2937] dark:text-white mb-4">
              Account & Project
            </p>
            <ul className="space-y-2.5 text-sm text-[#6B7280] dark:text-gray-400">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'login' })}
                  className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                >
                  Sign in
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'register' })}
                  className="hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer"
                >
                  Create an Account
                </button>
              </li>
              <li className="pt-2 text-xs text-[#6B7280] dark:text-gray-500 leading-relaxed">
                Task WD-MAT-005 · Student Code DAS-MAT-005 · Data Alcott Systems Internship
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-gray-100 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-gray-400">
          <p>© {new Date().getFullYear()} VendorHub. Simulated marketplace powered by browser LocalStorage.</p>
          <p>Authentication and bookings are simulated for demonstration purposes.</p>
        </div>
      </div>
    </footer>
  );
}
