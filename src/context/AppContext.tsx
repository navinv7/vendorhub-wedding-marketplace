import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loadDatabase,
  loadSession,
  loadTheme,
  loadViewedVendors,
  resetDatabase,
  saveDatabase,
  saveSession,
  saveTheme,
  saveViewedVendors,
} from '../lib/storage';
import {
  formatINR,
  generateId,
  isValidEmail,
  slugify,
  todayISO,
} from '../lib/helpers';
import { buildHash, parseHashRoute } from '../lib/router';
import type {
  AppRoute,
  AvailabilityStatus,
  Booking,
  BookingStatus,
  Category,
  MarketplaceDatabase,
  MediaKey,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  PricingPackage,
  Review,
  ServiceItem,
  User,
  UserRole,
  Vendor,
  VendorApprovalStatus,
} from '../types/marketplace';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Extract<UserRole, 'customer' | 'vendor'>;
  city: string;
  phone?: string;
}

export interface VendorInput {
  businessName: string;
  ownerName: string;
  categoryId: string;
  subcategories: string[];
  city: string;
  area: string;
  shortDescription: string;
  about: string;
  startingPrice: number;
  priceMax?: number;
  availabilityStatus: AvailabilityStatus;
  coverImageKey: MediaKey;
  galleryImageKeys: MediaKey[];
  contactPhone: string;
  contactEmail: string;
  experienceYears: number;
  featured?: boolean;
  isActive?: boolean;
}

export interface BookingInput {
  vendorId: string;
  serviceId?: string;
  service: string;
  packageId?: string;
  packageName: string;
  weddingDate: string;
  eventLocation: string;
  guestCount: number;
  additionalRequirements: string;
  totalEstimatedPrice: number;
}

type ActionResult<T = undefined> = T extends undefined
  ? { ok: boolean; error?: string }
  : { ok: boolean; error?: string; data?: T };

interface AppContextValue {
  db: MarketplaceDatabase;
  currentUser: User | null;
  theme: 'light' | 'dark';
  route: AppRoute;
  compareIds: string[];
  viewedVendorIds: string[];
  toasts: ToastMessage[];
  unreadNotificationCount: number;
  navigate: (route: AppRoute) => void;
  toggleTheme: () => void;
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: User };
  register: (input: RegisterInput) => { ok: boolean; error?: string; user?: User };
  logout: () => void;
  updateProfile: (updates: Partial<Pick<User, 'name' | 'phone' | 'city'>>) => void;

  // Favorites & Comparison & Views
  toggleFavorite: (vendorId: string) => void;
  isFavorite: (vendorId: string) => boolean;
  toggleCompare: (vendorId: string) => void;
  clearCompare: () => void;
  recordVendorView: (vendorId: string) => void;

  // Vendor CRUD
  addVendor: (input: VendorInput) => ActionResult<Vendor>;
  updateVendor: (vendorId: string, input: Partial<VendorInput>) => ActionResult;
  deleteVendor: (vendorId: string) => ActionResult;
  toggleVendorActive: (vendorId: string) => ActionResult;
  toggleVendorFeatured: (vendorId: string) => ActionResult;
  setVendorApproval: (vendorId: string, status: VendorApprovalStatus) => ActionResult;

  // Category CRUD (Admin)
  addCategory: (input: Omit<Category, 'id' | 'slug'>) => ActionResult;
  updateCategory: (categoryId: string, input: Omit<Category, 'id' | 'slug'>) => ActionResult;
  deleteCategory: (categoryId: string) => ActionResult;

  // Service CRUD
  addService: (input: Omit<ServiceItem, 'id'>) => ActionResult;
  updateService: (serviceId: string, input: Omit<ServiceItem, 'id' | 'vendorId'>) => ActionResult;
  deleteService: (serviceId: string) => ActionResult;

  // Package CRUD
  addPackage: (input: Omit<PricingPackage, 'id'>) => ActionResult;
  updatePackage: (packageId: string, input: Omit<PricingPackage, 'id' | 'vendorId'>) => ActionResult;
  deletePackage: (packageId: string) => ActionResult;

  // Availability
  setDateAvailability: (vendorId: string, date: string, status: 'available' | 'unavailable') => ActionResult;

  // Bookings & Payments
  createBooking: (input: BookingInput) => ActionResult<Booking>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => ActionResult;
  cancelBooking: (bookingId: string) => ActionResult;
  simulatePayment: (
    bookingId: string,
    method: PaymentMethod,
    outcome: 'success' | 'failed'
  ) => ActionResult<PaymentRecord>;

  // Reviews
  addReview: (input: {
    vendorId: string;
    bookingId: string;
    rating: number;
    title: string;
    description: string;
  }) => ActionResult;
  updateReview: (
    reviewId: string,
    input: { rating: number; title: string; description: string }
  ) => ActionResult;
  deleteReview: (reviewId: string) => ActionResult;

  // Notifications
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (notificationId: string) => void;

  // System
  resetDemoData: () => void;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function recalculateVendorRating(
  vendors: Vendor[],
  reviews: Review[],
  vendorId: string
): Vendor[] {
  const vendorReviews = reviews.filter((r) => r.vendorId === vendorId);
  const count = vendorReviews.length;
  const avg =
    count > 0
      ? Number((vendorReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
      : 0;
  return vendors.map((v) =>
    v.id === vendorId ? { ...v, rating: avg, reviewCount: count } : v
  );
}

function makeNotification(
  userId: string,
  role: UserRole,
  title: string,
  message: string,
  targetRoute?: string
): NotificationItem {
  return {
    id: generateId('NTF'),
    userId,
    role,
    title,
    message,
    read: false,
    targetRoute,
    createdAt: new Date().toISOString(),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<MarketplaceDatabase>(() => loadDatabase());
  const [sessionUserId, setSessionUserId] = useState<string | null>(
    () => loadSession()?.userId ?? null
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute(window.location.hash));
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [viewedVendorIds, setViewedVendorIds] = useState<string[]>(() => loadViewedVendors());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    return db.users.find((u) => u.id === sessionUserId) ?? null;
  }, [db.users, sessionUserId]);

  const unreadNotificationCount = useMemo(() => {
    if (!currentUser) return 0;
    return db.notifications.filter((n) => n.userId === currentUser.id && !n.read).length;
  }, [currentUser, db.notifications]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const persistDb = useCallback((updater: (prev: MarketplaceDatabase) => MarketplaceDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = generateId('TST');
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetHash = buildHash(nextRoute);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const canManageVendor = useCallback(
    (vendorId: string) => {
      if (!currentUser) return false;
      if (currentUser.role === 'admin') return true;
      const vendor = db.vendors.find((v) => v.id === vendorId);
      return Boolean(vendor && vendor.ownerUserId === currentUser.id);
    },
    [currentUser, db.vendors]
  );

  // Auth
  const login = useCallback(
    (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Please enter both email address and password.' };
      }
      if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      const user = db.users.find(
        (u) => u.email.toLowerCase() === cleanEmail && u.password === password
      );
      if (!user) {
        return {
          ok: false,
          error: 'Invalid email or password. Try one of the demo accounts below.',
        };
      }
      setSessionUserId(user.id);
      saveSession({ userId: user.id, loginAt: new Date().toISOString() });
      notify(`Welcome back, ${user.name}.`, 'success');
      return { ok: true, user };
    },
    [db.users, notify]
  );

  const register = useCallback(
    (input: RegisterInput) => {
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      if (cleanName.length < 2) {
        return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
      }
      if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (input.password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters long.' };
      }
      if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const newUser: User = {
        id: generateId('USR'),
        name: cleanName,
        email: cleanEmail,
        password: input.password,
        role: input.role,
        city: input.city || 'Chennai',
        phone: input.phone?.trim() || '',
        createdAt: new Date().toISOString(),
      };
      persistDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        activities: [
          {
            id: generateId('ACT'),
            actorName: newUser.name,
            actorRole: newUser.role,
            action: `Registered new ${newUser.role} account`,
            target: newUser.email,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      setSessionUserId(newUser.id);
      saveSession({ userId: newUser.id, loginAt: new Date().toISOString() });
      notify(
        input.role === 'vendor'
          ? 'Vendor account created. Submit your business listing for admin approval.'
          : `Account created for ${newUser.name}.`,
        'success'
      );
      return { ok: true, user: newUser };
    },
    [db.users, persistDb, notify]
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    saveSession(null);
    notify('You have been signed out.', 'info');
    navigate({ page: 'home' });
  }, [navigate, notify]);

  const updateProfile = useCallback(
    (updates: Partial<Pick<User, 'name' | 'phone' | 'city'>>) => {
      if (!currentUser) return;
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                name: updates.name?.trim() || u.name,
                phone: updates.phone?.trim() ?? u.phone,
                city: updates.city || u.city,
              }
            : u
        ),
      }));
      notify('Profile updated successfully.', 'success');
    },
    [currentUser, notify, persistDb]
  );

  // Favorites, Comparison & Viewed
  const isFavorite = useCallback(
    (vendorId: string) => {
      if (!currentUser) return false;
      return db.favorites.some((f) => f.userId === currentUser.id && f.vendorId === vendorId);
    },
    [currentUser, db.favorites]
  );

  const toggleFavorite = useCallback(
    (vendorId: string) => {
      if (!currentUser) {
        notify('Please sign in to save vendors to your favorites.', 'info');
        navigate({ page: 'login' });
        return;
      }
      const exists = db.favorites.some(
        (f) => f.userId === currentUser.id && f.vendorId === vendorId
      );
      persistDb((prev) => ({
        ...prev,
        favorites: exists
          ? prev.favorites.filter(
              (f) => !(f.userId === currentUser.id && f.vendorId === vendorId)
            )
          : [
              ...prev.favorites,
              {
                id: generateId('FAV'),
                userId: currentUser.id,
                vendorId,
                createdAt: new Date().toISOString(),
              },
            ],
      }));
      notify(exists ? 'Removed from favorites.' : 'Saved to favorites.', 'success');
    },
    [currentUser, db.favorites, navigate, notify, persistDb]
  );

  const toggleCompare = useCallback(
    (vendorId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(vendorId)) {
          notify('Removed from comparison list.', 'info');
          return prev.filter((id) => id !== vendorId);
        }
        if (prev.length >= 4) {
          notify('You can compare up to 4 vendors at a time.', 'error');
          return prev;
        }
        notify('Added to comparison list.', 'success');
        return [...prev, vendorId];
      });
    },
    [notify]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    notify('Comparison list cleared.', 'info');
  }, [notify]);

  const recordVendorView = useCallback(
    (vendorId: string) => {
      setViewedVendorIds((prev) => {
        const next = [vendorId, ...prev.filter((id) => id !== vendorId)].slice(0, 12);
        saveViewedVendors(next);
        return next;
      });
      persistDb((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.id === vendorId ? { ...v, profileViews: v.profileViews + 1 } : v
        ),
      }));
    },
    [persistDb]
  );

  // Vendor CRUD
  const addVendor = useCallback(
    (input: VendorInput): ActionResult<Vendor> => {
      if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'vendor')) {
        return { ok: false, error: 'Only vendors or administrators can create listings.' };
      }
      if (input.businessName.trim().length < 2) {
        return { ok: false, error: 'Business name must be at least 2 characters.' };
      }
      if (input.startingPrice < 0 || Number.isNaN(input.startingPrice)) {
        return { ok: false, error: 'Starting price cannot be negative.' };
      }
      if (!isValidEmail(input.contactEmail)) {
        return { ok: false, error: 'Please enter a valid contact email address.' };
      }
      const category = db.categories.find((c) => c.id === input.categoryId);
      if (!category) {
        return { ok: false, error: 'Please select a valid category.' };
      }

      const approvalStatus: VendorApprovalStatus =
        currentUser.role === 'admin' ? 'approved' : 'pending';

      const newVendor: Vendor = {
        id: generateId('VND'),
        ownerUserId: currentUser.id,
        ownerName: input.ownerName.trim() || currentUser.name,
        businessName: input.businessName.trim(),
        categoryId: category.id,
        categoryName: category.name,
        subcategories: input.subcategories.length > 0 ? input.subcategories : category.subcategories.slice(0, 1),
        city: input.city,
        area: input.area.trim() || input.city,
        shortDescription: input.shortDescription.trim(),
        about: input.about.trim() || input.shortDescription.trim(),
        startingPrice: Math.round(input.startingPrice),
        priceMax: input.priceMax ? Math.max(input.startingPrice, Math.round(input.priceMax)) : Math.round(input.startingPrice * 1.8),
        rating: 0,
        reviewCount: 0,
        availabilityStatus: input.availabilityStatus,
        approvalStatus,
        isActive: input.isActive ?? true,
        featured: currentUser.role === 'admin' ? Boolean(input.featured) : false,
        trending: false,
        recentlyAdded: true,
        coverImageKey: input.coverImageKey,
        galleryImageKeys: input.galleryImageKeys.length > 0 ? input.galleryImageKeys : [input.coverImageKey],
        contactPhone: input.contactPhone.trim(),
        contactEmail: input.contactEmail.trim(),
        experienceYears: Math.max(0, Math.round(input.experienceYears)),
        profileViews: 0,
        createdAt: new Date().toISOString(),
      };

      const adminUsers = db.users.filter((u) => u.role === 'admin');
      persistDb((prev) => ({
        ...prev,
        vendors: [newVendor, ...prev.vendors],
        notifications:
          approvalStatus === 'pending'
            ? [
                ...adminUsers.map((admin) =>
                  makeNotification(
                    admin.id,
                    'admin',
                    'New vendor approval request',
                    `${newVendor.businessName} (${newVendor.city}) is waiting for review.`,
                    '#/admin?tab=approvals'
                  )
                ),
                ...prev.notifications,
              ]
            : prev.notifications,
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser.name,
            actorRole: currentUser.role,
            action:
              approvalStatus === 'pending'
                ? 'Submitted vendor listing for approval'
                : 'Added new vendor listing',
            target: newVendor.businessName,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      notify(
        approvalStatus === 'pending'
          ? 'Listing submitted for admin approval.'
          : `${newVendor.businessName} added to marketplace.`,
        'success'
      );
      return { ok: true, data: newVendor };
    },
    [currentUser, db.categories, db.users, notify, persistDb]
  );

  const updateVendor = useCallback(
    (vendorId: string, input: Partial<VendorInput>): ActionResult => {
      if (!canManageVendor(vendorId)) {
        return { ok: false, error: 'You do not have permission to edit this vendor.' };
      }
      if (input.startingPrice !== undefined && input.startingPrice < 0) {
        return { ok: false, error: 'Price cannot be negative.' };
      }
      if (input.contactEmail && !isValidEmail(input.contactEmail)) {
        return { ok: false, error: 'Please enter a valid contact email.' };
      }
      const nextCategory = input.categoryId
        ? db.categories.find((c) => c.id === input.categoryId)
        : undefined;

      persistDb((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) => {
          if (v.id !== vendorId) return v;
          return {
            ...v,
            businessName: input.businessName?.trim() || v.businessName,
            ownerName: input.ownerName?.trim() || v.ownerName,
            categoryId: nextCategory?.id ?? v.categoryId,
            categoryName: nextCategory?.name ?? v.categoryName,
            subcategories: input.subcategories ?? v.subcategories,
            city: input.city ?? v.city,
            area: input.area?.trim() ?? v.area,
            shortDescription: input.shortDescription?.trim() ?? v.shortDescription,
            about: input.about?.trim() ?? v.about,
            startingPrice:
              input.startingPrice !== undefined ? Math.round(input.startingPrice) : v.startingPrice,
            priceMax:
              input.priceMax !== undefined ? Math.round(input.priceMax) : v.priceMax,
            availabilityStatus: input.availabilityStatus ?? v.availabilityStatus,
            coverImageKey: input.coverImageKey ?? v.coverImageKey,
            galleryImageKeys:
              input.galleryImageKeys && input.galleryImageKeys.length > 0
                ? input.galleryImageKeys
                : v.galleryImageKeys,
            contactPhone: input.contactPhone?.trim() ?? v.contactPhone,
            contactEmail: input.contactEmail?.trim() ?? v.contactEmail,
            experienceYears:
              input.experienceYears !== undefined
                ? Math.max(0, Math.round(input.experienceYears))
                : v.experienceYears,
            featured:
              currentUser?.role === 'admin' && input.featured !== undefined
                ? input.featured
                : v.featured,
            isActive:
              input.isActive !== undefined ? input.isActive : v.isActive,
          };
        }),
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser?.name ?? 'User',
            actorRole: currentUser?.role ?? 'vendor',
            action: 'Updated vendor profile',
            target: input.businessName || vendorId,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      notify('Vendor profile updated.', 'success');
      return { ok: true };
    },
    [canManageVendor, currentUser, db.categories, notify, persistDb]
  );

  const deleteVendor = useCallback(
    (vendorId: string): ActionResult => {
      if (!canManageVendor(vendorId)) {
        return { ok: false, error: 'You do not have permission to delete this vendor.' };
      }
      const target = db.vendors.find((v) => v.id === vendorId);
      persistDb((prev) => ({
        ...prev,
        vendors: prev.vendors.filter((v) => v.id !== vendorId),
        services: prev.services.filter((s) => s.vendorId !== vendorId),
        packages: prev.packages.filter((p) => p.vendorId !== vendorId),
        favorites: prev.favorites.filter((f) => f.vendorId !== vendorId),
        availability: prev.availability.filter((a) => a.vendorId !== vendorId),
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser?.name ?? 'Admin',
            actorRole: currentUser?.role ?? 'admin',
            action: 'Deleted vendor listing',
            target: target?.businessName ?? vendorId,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      setCompareIds((prev) => prev.filter((id) => id !== vendorId));
      notify('Vendor listing removed.', 'success');
      return { ok: true };
    },
    [canManageVendor, currentUser, db.vendors, notify, persistDb]
  );

  const toggleVendorActive = useCallback(
    (vendorId: string): ActionResult => {
      if (!canManageVendor(vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      const vendor = db.vendors.find((v) => v.id === vendorId);
      if (!vendor) return { ok: false, error: 'Vendor not found.' };
      const nextActive = !vendor.isActive;
      persistDb((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.id === vendorId ? { ...v, isActive: nextActive } : v
        ),
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser?.name ?? 'Admin',
            actorRole: currentUser?.role ?? 'admin',
            action: nextActive ? 'Activated vendor listing' : 'Deactivated vendor listing',
            target: vendor.businessName,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      notify(`${vendor.businessName} is now ${nextActive ? 'active' : 'inactive'}.`, 'success');
      return { ok: true };
    },
    [canManageVendor, currentUser, db.vendors, notify, persistDb]
  );

  const toggleVendorFeatured = useCallback(
    (vendorId: string): ActionResult => {
      if (currentUser?.role !== 'admin') {
        return { ok: false, error: 'Only admins can feature vendors.' };
      }
      const vendor = db.vendors.find((v) => v.id === vendorId);
      if (!vendor) return { ok: false, error: 'Vendor not found.' };
      persistDb((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.id === vendorId ? { ...v, featured: !v.featured } : v
        ),
      }));
      notify(
        vendor.featured ? 'Removed from featured vendors.' : 'Marked as featured vendor.',
        'success'
      );
      return { ok: true };
    },
    [currentUser, db.vendors, notify, persistDb]
  );

  const setVendorApproval = useCallback(
    (vendorId: string, status: VendorApprovalStatus): ActionResult => {
      if (currentUser?.role !== 'admin') {
        return { ok: false, error: 'Only administrators can approve or reject vendors.' };
      }
      const vendor = db.vendors.find((v) => v.id === vendorId);
      if (!vendor) return { ok: false, error: 'Vendor not found.' };
      persistDb((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.id === vendorId ? { ...v, approvalStatus: status } : v
        ),
        notifications: [
          makeNotification(
            vendor.ownerUserId,
            'vendor',
            status === 'approved' ? 'Vendor listing approved' : 'Vendor listing update',
            status === 'approved'
              ? `${vendor.businessName} is now live on VendorHub.`
              : `${vendor.businessName} was marked as ${status} by admin.`,
            '#/vendor-dashboard?tab=listings'
          ),
          ...prev.notifications,
        ],
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser.name,
            actorRole: 'admin',
            action: `${status === 'approved' ? 'Approved' : 'Rejected'} vendor listing`,
            target: vendor.businessName,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      notify(`${vendor.businessName} ${status}.`, 'success');
      return { ok: true };
    },
    [currentUser, db.vendors, notify, persistDb]
  );

  // Category CRUD (Admin)
  const addCategory = useCallback(
    (input: Omit<Category, 'id' | 'slug'>): ActionResult => {
      if (currentUser?.role !== 'admin') {
        return { ok: false, error: 'Admin access required.' };
      }
      if (!input.name.trim()) {
        return { ok: false, error: 'Category name is required.' };
      }
      const slug = slugify(input.name);
      if (db.categories.some((c) => c.slug === slug)) {
        return { ok: false, error: 'A category with this name already exists.' };
      }
      const cat: Category = {
        ...input,
        id: generateId('CAT'),
        slug,
        name: input.name.trim(),
        shortName: input.shortName.trim() || input.name.trim(),
      };
      persistDb((prev) => ({
        ...prev,
        categories: [...prev.categories, cat],
      }));
      notify(`Added category "${cat.name}".`, 'success');
      return { ok: true };
    },
    [currentUser, db.categories, notify, persistDb]
  );

  const updateCategory = useCallback(
    (categoryId: string, input: Omit<Category, 'id' | 'slug'>): ActionResult => {
      if (currentUser?.role !== 'admin') {
        return { ok: false, error: 'Admin access required.' };
      }
      persistDb((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId
            ? {
                ...c,
                name: input.name.trim() || c.name,
                shortName: input.shortName.trim() || c.shortName,
                description: input.description.trim(),
                subcategories: input.subcategories,
                imageKey: input.imageKey,
              }
            : c
        ),
        vendors: prev.vendors.map((v) =>
          v.categoryId === categoryId ? { ...v, categoryName: input.name.trim() || v.categoryName } : v
        ),
      }));
      notify('Category updated.', 'success');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  const deleteCategory = useCallback(
    (categoryId: string): ActionResult => {
      if (currentUser?.role !== 'admin') {
        return { ok: false, error: 'Admin access required.' };
      }
      const inUse = db.vendors.some((v) => v.categoryId === categoryId);
      if (inUse) {
        return { ok: false, error: 'Cannot delete a category that has active vendors.' };
      }
      persistDb((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
      }));
      notify('Category deleted.', 'success');
      return { ok: true };
    },
    [currentUser, db.vendors, notify, persistDb]
  );

  // Service CRUD
  const addService = useCallback(
    (input: Omit<ServiceItem, 'id'>): ActionResult => {
      if (!canManageVendor(input.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      if (!input.name.trim()) return { ok: false, error: 'Service name is required.' };
      if (input.price < 0) return { ok: false, error: 'Price cannot be negative.' };
      const item: ServiceItem = { ...input, id: generateId('SRV'), name: input.name.trim() };
      persistDb((prev) => ({ ...prev, services: [...prev.services, item] }));
      notify('Service added.', 'success');
      return { ok: true };
    },
    [canManageVendor, notify, persistDb]
  );

  const updateService = useCallback(
    (serviceId: string, input: Omit<ServiceItem, 'id' | 'vendorId'>): ActionResult => {
      const target = db.services.find((s) => s.id === serviceId);
      if (!target || !canManageVendor(target.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      if (input.price < 0) return { ok: false, error: 'Price cannot be negative.' };
      persistDb((prev) => ({
        ...prev,
        services: prev.services.map((s) =>
          s.id === serviceId ? { ...s, ...input, name: input.name.trim() || s.name } : s
        ),
      }));
      notify('Service updated.', 'success');
      return { ok: true };
    },
    [canManageVendor, db.services, notify, persistDb]
  );

  const deleteService = useCallback(
    (serviceId: string): ActionResult => {
      const target = db.services.find((s) => s.id === serviceId);
      if (!target || !canManageVendor(target.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      persistDb((prev) => ({
        ...prev,
        services: prev.services.filter((s) => s.id !== serviceId),
      }));
      notify('Service removed.', 'success');
      return { ok: true };
    },
    [canManageVendor, db.services, notify, persistDb]
  );

  // Package CRUD
  const addPackage = useCallback(
    (input: Omit<PricingPackage, 'id'>): ActionResult => {
      if (!canManageVendor(input.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      if (!input.name.trim()) return { ok: false, error: 'Package name is required.' };
      if (input.price < 0) return { ok: false, error: 'Package price cannot be negative.' };
      const pkg: PricingPackage = { ...input, id: generateId('PKG'), name: input.name.trim() };
      persistDb((prev) => ({ ...prev, packages: [...prev.packages, pkg] }));
      notify('Pricing package added.', 'success');
      return { ok: true };
    },
    [canManageVendor, notify, persistDb]
  );

  const updatePackage = useCallback(
    (packageId: string, input: Omit<PricingPackage, 'id' | 'vendorId'>): ActionResult => {
      const target = db.packages.find((p) => p.id === packageId);
      if (!target || !canManageVendor(target.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      if (input.price < 0) return { ok: false, error: 'Package price cannot be negative.' };
      persistDb((prev) => ({
        ...prev,
        packages: prev.packages.map((p) =>
          p.id === packageId ? { ...p, ...input, name: input.name.trim() || p.name } : p
        ),
      }));
      notify('Pricing package updated.', 'success');
      return { ok: true };
    },
    [canManageVendor, db.packages, notify, persistDb]
  );

  const deletePackage = useCallback(
    (packageId: string): ActionResult => {
      const target = db.packages.find((p) => p.id === packageId);
      if (!target || !canManageVendor(target.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      persistDb((prev) => ({
        ...prev,
        packages: prev.packages.filter((p) => p.id !== packageId),
      }));
      notify('Pricing package deleted.', 'success');
      return { ok: true };
    },
    [canManageVendor, db.packages, notify, persistDb]
  );

  // Availability
  const setDateAvailability = useCallback(
    (vendorId: string, date: string, status: 'available' | 'unavailable'): ActionResult => {
      if (!canManageVendor(vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }
      const existingBooked = db.availability.find(
        (a) => a.vendorId === vendorId && a.date === date && a.status === 'booked'
      );
      if (existingBooked) {
        return { ok: false, error: 'Cannot alter availability on a confirmed booked date.' };
      }
      persistDb((prev) => {
        const filtered = prev.availability.filter(
          (a) => !(a.vendorId === vendorId && a.date === date)
        );
        if (status === 'available') {
          return { ...prev, availability: filtered };
        }
        return {
          ...prev,
          availability: [
            ...filtered,
            { id: generateId('AVL'), vendorId, date, status: 'unavailable' },
          ],
        };
      });
      notify(`Marked ${date} as ${status}.`, 'success');
      return { ok: true };
    },
    [canManageVendor, db.availability, notify, persistDb]
  );

  // Bookings & Payments
  const createBooking = useCallback(
    (input: BookingInput): ActionResult<Booking> => {
      if (!currentUser) {
        return { ok: false, error: 'Please sign in to submit a booking request.' };
      }
      const vendor = db.vendors.find((v) => v.id === input.vendorId);
      if (!vendor) return { ok: false, error: 'Vendor not found.' };
      if (!input.weddingDate) return { ok: false, error: 'Please select an event date.' };
      if (input.weddingDate < todayISO()) {
        return { ok: false, error: 'Past dates cannot be booked. Choose an upcoming date.' };
      }
      if (!input.eventLocation.trim()) {
        return { ok: false, error: 'Please enter the event location.' };
      }
      if (input.guestCount < 1) {
        return { ok: false, error: 'Guest count must be at least 1.' };
      }
      if (input.totalEstimatedPrice < 0) {
        return { ok: false, error: 'Total amount cannot be negative.' };
      }

      const unavailable = db.availability.some(
        (a) =>
          a.vendorId === input.vendorId &&
          a.date === input.weddingDate &&
          (a.status === 'unavailable' || a.status === 'booked')
      );
      if (unavailable) {
        return { ok: false, error: 'This vendor is unavailable on the selected date.' };
      }

      const duplicate = db.bookings.some(
        (b) =>
          b.vendorId === input.vendorId &&
          b.weddingDate === input.weddingDate &&
          (b.status === 'pending' || b.status === 'confirmed')
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'An active booking already exists for this vendor on the selected date.',
        };
      }

      const newBooking: Booking = {
        id: generateId('BKG'),
        userId: currentUser.id,
        customerName: currentUser.name,
        vendorId: vendor.id,
        vendorName: vendor.businessName,
        serviceId: input.serviceId,
        service: input.service,
        packageId: input.packageId,
        packageName: input.packageName,
        weddingDate: input.weddingDate,
        eventLocation: input.eventLocation.trim(),
        guestCount: Math.round(input.guestCount),
        additionalRequirements: input.additionalRequirements.trim(),
        totalEstimatedPrice: Math.round(input.totalEstimatedPrice),
        status: 'pending',
        paymentStatus: 'unpaid',
        createdAt: new Date().toISOString(),
      };

      persistDb((prev) => ({
        ...prev,
        bookings: [newBooking, ...prev.bookings],
        notifications: [
          makeNotification(
            vendor.ownerUserId,
            'vendor',
            'New booking request',
            `${currentUser.name} requested ${newBooking.packageName} on ${newBooking.weddingDate}.`,
            '#/vendor-dashboard?tab=bookings'
          ),
          makeNotification(
            currentUser.id,
            currentUser.role,
            'Booking request submitted',
            `Your request ${newBooking.id} with ${vendor.businessName} is pending confirmation.`,
            '#/dashboard?tab=bookings'
          ),
          ...prev.notifications,
        ],
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser.name,
            actorRole: currentUser.role,
            action: `Submitted booking ${newBooking.id}`,
            target: vendor.businessName,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      notify(`Booking request ${newBooking.id} submitted.`, 'success');
      return { ok: true, data: newBooking };
    },
    [currentUser, db.availability, db.bookings, db.vendors, notify, persistDb]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus): ActionResult => {
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking || !currentUser) return { ok: false, error: 'Booking not found.' };
      if (currentUser.role !== 'admin' && !canManageVendor(booking.vendorId)) {
        return { ok: false, error: 'Permission denied.' };
      }

      persistDb((prev) => {
        let nextAvailability = prev.availability.filter(
          (a) => !(a.vendorId === booking.vendorId && a.date === booking.weddingDate && a.status === 'booked')
        );
        if (status === 'confirmed') {
          nextAvailability = [
            ...nextAvailability,
            {
              id: generateId('AVL'),
              vendorId: booking.vendorId,
              date: booking.weddingDate,
              status: 'booked',
            },
          ];
        }

        return {
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === bookingId ? { ...b, status } : b
          ),
          availability: nextAvailability,
          notifications: [
            makeNotification(
              booking.userId,
              'customer',
              `Booking ${status}`,
              `${booking.vendorName} updated booking ${booking.id} to ${status}.`,
              '#/dashboard?tab=bookings'
            ),
            ...prev.notifications,
          ],
          activities: [
            {
              id: generateId('ACT'),
              actorName: currentUser.name,
              actorRole: currentUser.role,
              action: `Marked booking ${booking.id} as ${status}`,
              target: booking.vendorName,
              createdAt: new Date().toISOString(),
            },
            ...prev.activities,
          ],
        };
      });
      notify(`Booking ${bookingId} marked as ${status}.`, 'success');
      return { ok: true };
    },
    [canManageVendor, currentUser, db.bookings, notify, persistDb]
  );

  const cancelBooking = useCallback(
    (bookingId: string): ActionResult => {
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking || !currentUser) return { ok: false, error: 'Booking not found.' };
      if (booking.userId !== currentUser.id && currentUser.role !== 'admin') {
        return { ok: false, error: 'Permission denied.' };
      }
      if (booking.status === 'completed' || booking.status === 'cancelled') {
        return { ok: false, error: `Cannot cancel a ${booking.status} booking.` };
      }
      const vendor = db.vendors.find((v) => v.id === booking.vendorId);
      persistDb((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'cancelled' } : b
        ),
        availability: prev.availability.filter(
          (a) => !(a.vendorId === booking.vendorId && a.date === booking.weddingDate && a.status === 'booked')
        ),
        notifications: [
          ...(vendor
            ? [
                makeNotification(
                  vendor.ownerUserId,
                  'vendor',
                  'Booking cancelled',
                  `${booking.customerName} cancelled booking ${booking.id}.`,
                  '#/vendor-dashboard?tab=bookings'
                ),
              ]
            : []),
          ...prev.notifications,
        ],
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser.name,
            actorRole: currentUser.role,
            action: `Cancelled booking ${booking.id}`,
            target: booking.vendorName,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      notify(`Booking ${bookingId} cancelled.`, 'info');
      return { ok: true };
    },
    [currentUser, db.bookings, db.vendors, notify, persistDb]
  );

  const simulatePayment = useCallback(
    (
      bookingId: string,
      method: PaymentMethod,
      outcome: 'success' | 'failed'
    ): ActionResult<PaymentRecord> => {
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking || !currentUser) return { ok: false, error: 'Booking not found.' };
      if (booking.userId !== currentUser.id && currentUser.role !== 'admin') {
        return { ok: false, error: 'Permission denied.' };
      }

      const record: PaymentRecord = {
        id: generateId('PAY-DEMO'),
        bookingId: booking.id,
        userId: booking.userId,
        vendorId: booking.vendorId,
        amount: booking.totalEstimatedPrice,
        method,
        transactionId: `TXN-DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
        status: outcome,
        createdAt: new Date().toISOString(),
      };

      const vendor = db.vendors.find((v) => v.id === booking.vendorId);

      persistDb((prev) => ({
        ...prev,
        payments: [record, ...prev.payments],
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                paymentStatus: outcome === 'success' ? 'paid' : 'failed',
                paymentId: record.id,
              }
            : b
        ),
        notifications: [
          makeNotification(
            booking.userId,
            'customer',
            outcome === 'success' ? 'Demo payment successful' : 'Demo payment failed',
            outcome === 'success'
              ? `Simulated payment of ${formatINR(record.amount)} recorded (${record.transactionId}).`
              : `Simulated payment attempt failed for booking ${booking.id}. No real funds were charged.`,
            '#/dashboard?tab=bookings'
          ),
          ...(vendor && outcome === 'success'
            ? [
                makeNotification(
                  vendor.ownerUserId,
                  'vendor',
                  'Demo payment received',
                  `${booking.customerName} simulated payment (${formatINR(record.amount)}) for ${booking.id}.`,
                  '#/vendor-dashboard?tab=bookings'
                ),
              ]
            : []),
          ...prev.notifications,
        ],
        activities: [
          {
            id: generateId('ACT'),
            actorName: currentUser.name,
            actorRole: currentUser.role,
            action:
              outcome === 'success'
                ? `Completed demo payment (${formatINR(record.amount)})`
                : `Simulated failed payment (${booking.id})`,
            target: booking.vendorName,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));

      notify(
        outcome === 'success'
          ? `Demo payment succeeded (${record.transactionId}).`
          : 'Demo payment simulation failed. You can retry anytime.',
        outcome === 'success' ? 'success' : 'error'
      );
      return { ok: true, data: record };
    },
    [currentUser, db.bookings, db.vendors, notify, persistDb]
  );

  // Reviews
  const addReview = useCallback(
    (input: {
      vendorId: string;
      bookingId: string;
      rating: number;
      title: string;
      description: string;
    }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in to submit a review.' };
      const booking = db.bookings.find(
        (b) =>
          b.id === input.bookingId &&
          b.userId === currentUser.id &&
          b.vendorId === input.vendorId &&
          b.status === 'completed'
      );
      if (!booking) {
        return { ok: false, error: 'Only completed bookings are eligible for reviews.' };
      }
      if (db.reviews.some((r) => r.bookingId === input.bookingId)) {
        return { ok: false, error: 'You have already submitted a review for this booking.' };
      }
      if (input.rating < 1 || input.rating > 5) {
        return { ok: false, error: 'Rating must be between 1 and 5 stars.' };
      }
      if (!input.title.trim() || !input.description.trim()) {
        return { ok: false, error: 'Please include both a title and review comment.' };
      }

      const vendor = db.vendors.find((v) => v.id === input.vendorId);
      const newReview: Review = {
        id: generateId('REV'),
        userId: currentUser.id,
        vendorId: input.vendorId,
        bookingId: input.bookingId,
        customerName: currentUser.name,
        rating: Math.round(input.rating),
        title: input.title.trim(),
        description: input.description.trim(),
        createdAt: new Date().toISOString(),
      };

      persistDb((prev) => {
        const nextReviews = [newReview, ...prev.reviews];
        return {
          ...prev,
          reviews: nextReviews,
          vendors: recalculateVendorRating(prev.vendors, nextReviews, input.vendorId),
          notifications: vendor
            ? [
                makeNotification(
                  vendor.ownerUserId,
                  'vendor',
                  'New customer review',
                  `${currentUser.name} rated ${vendor.businessName} ${newReview.rating}/5 stars.`,
                  '#/vendor-dashboard?tab=reviews'
                ),
                ...prev.notifications,
              ]
            : prev.notifications,
          activities: [
            {
              id: generateId('ACT'),
              actorName: currentUser.name,
              actorRole: currentUser.role,
              action: `Published ${newReview.rating}-star review`,
              target: vendor?.businessName ?? input.vendorId,
              createdAt: new Date().toISOString(),
            },
            ...prev.activities,
          ],
        };
      });
      notify('Thank you! Your review has been published.', 'success');
      return { ok: true };
    },
    [currentUser, db.bookings, db.reviews, db.vendors, notify, persistDb]
  );

  const updateReview = useCallback(
    (
      reviewId: string,
      input: { rating: number; title: string; description: string }
    ): ActionResult => {
      const target = db.reviews.find((r) => r.id === reviewId);
      if (!target || !currentUser) return { ok: false, error: 'Review not found.' };
      if (target.userId !== currentUser.id && currentUser.role !== 'admin') {
        return { ok: false, error: 'You can only edit your own reviews.' };
      }
      persistDb((prev) => {
        const nextReviews = prev.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                rating: Math.max(1, Math.min(5, Math.round(input.rating))),
                title: input.title.trim() || r.title,
                description: input.description.trim() || r.description,
                updatedAt: new Date().toISOString(),
              }
            : r
        );
        return {
          ...prev,
          reviews: nextReviews,
          vendors: recalculateVendorRating(prev.vendors, nextReviews, target.vendorId),
        };
      });
      notify('Review updated.', 'success');
      return { ok: true };
    },
    [currentUser, db.reviews, notify, persistDb]
  );

  const deleteReview = useCallback(
    (reviewId: string): ActionResult => {
      const target = db.reviews.find((r) => r.id === reviewId);
      if (!target || !currentUser) return { ok: false, error: 'Review not found.' };
      if (target.userId !== currentUser.id && currentUser.role !== 'admin') {
        return { ok: false, error: 'You can only delete your own reviews.' };
      }
      persistDb((prev) => {
        const nextReviews = prev.reviews.filter((r) => r.id !== reviewId);
        return {
          ...prev,
          reviews: nextReviews,
          vendors: recalculateVendorRating(prev.vendors, nextReviews, target.vendorId),
        };
      });
      notify('Review deleted.', 'info');
      return { ok: true };
    },
    [currentUser, db.reviews, notify, persistDb]
  );

  // Notifications
  const markNotificationRead = useCallback(
    (notificationId: string) => {
      persistDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
    },
    [persistDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    persistDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
    notify('All notifications marked as read.', 'info');
  }, [currentUser, notify, persistDb]);

  const deleteNotification = useCallback(
    (notificationId: string) => {
      persistDb((prev) => ({
        ...prev,
        notifications: prev.notifications.filter((n) => n.id !== notificationId),
      }));
    },
    [persistDb]
  );

  const resetDemoData = useCallback(() => {
    if (currentUser?.role !== 'admin') {
      notify('Only administrators can reset demo data.', 'error');
      return;
    }
    const fresh = resetDatabase();
    setDb(fresh);
    setCompareIds([]);
    setViewedVendorIds([]);
    notify('Demo data has been reset to defaults.', 'success');
  }, [currentUser, notify]);

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      currentUser,
      theme,
      route,
      compareIds,
      viewedVendorIds,
      toasts,
      unreadNotificationCount,
      navigate,
      toggleTheme,
      login,
      register,
      logout,
      updateProfile,
      toggleFavorite,
      isFavorite,
      toggleCompare,
      clearCompare,
      recordVendorView,
      addVendor,
      updateVendor,
      deleteVendor,
      toggleVendorActive,
      toggleVendorFeatured,
      setVendorApproval,
      addCategory,
      updateCategory,
      deleteCategory,
      addService,
      updateService,
      deleteService,
      addPackage,
      updatePackage,
      deletePackage,
      setDateAvailability,
      createBooking,
      updateBookingStatus,
      cancelBooking,
      simulatePayment,
      addReview,
      updateReview,
      deleteReview,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      resetDemoData,
      notify,
      dismissToast,
    }),
    [
      db,
      currentUser,
      theme,
      route,
      compareIds,
      viewedVendorIds,
      toasts,
      unreadNotificationCount,
      navigate,
      toggleTheme,
      login,
      register,
      logout,
      updateProfile,
      toggleFavorite,
      isFavorite,
      toggleCompare,
      clearCompare,
      recordVendorView,
      addVendor,
      updateVendor,
      deleteVendor,
      toggleVendorActive,
      toggleVendorFeatured,
      setVendorApproval,
      addCategory,
      updateCategory,
      deleteCategory,
      addService,
      updateService,
      deleteService,
      addPackage,
      updatePackage,
      deletePackage,
      setDateAvailability,
      createBooking,
      updateBookingStatus,
      cancelBooking,
      simulatePayment,
      addReview,
      updateReview,
      deleteReview,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      resetDemoData,
      notify,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
