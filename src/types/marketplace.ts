export type UserRole = 'customer' | 'vendor' | 'admin';

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid' | 'failed';

export type PaymentMethod = 'upi' | 'card' | 'netbanking';

export type VendorApprovalStatus = 'approved' | 'pending' | 'rejected';

export type AvailabilityStatus = 'available' | 'limited' | 'booked';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Simulated local-only password (NOT for production use)
  role: UserRole;
  phone?: string;
  city?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  subcategories: string[];
  imageKey: MediaKey;
}

export interface ServiceItem {
  id: string;
  vendorId: string;
  name: string;
  description: string;
  price: number;
  unit?: string;
  duration?: string;
}

export interface PricingPackage {
  id: string;
  vendorId: string;
  name: string;
  description: string;
  price: number;
  includedServices: string[];
  guestCapacity?: string;
  duration?: string;
  popular?: boolean;
}

export interface Vendor {
  id: string;
  ownerUserId: string;
  ownerName: string;
  businessName: string;
  categoryId: string;
  categoryName: string;
  subcategories: string[];
  city: string;
  area: string;
  shortDescription: string;
  about: string;
  startingPrice: number;
  priceMax?: number;
  rating: number;
  reviewCount: number;
  availabilityStatus: AvailabilityStatus;
  approvalStatus: VendorApprovalStatus;
  isActive: boolean;
  featured: boolean;
  trending: boolean;
  recentlyAdded: boolean;
  coverImageKey: MediaKey;
  galleryImageKeys: MediaKey[];
  contactPhone: string;
  contactEmail: string;
  experienceYears: number;
  profileViews: number;
  createdAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  serviceId?: string;
  service: string;
  packageId?: string;
  packageName: string;
  weddingDate: string;
  eventLocation: string;
  guestCount: number;
  additionalRequirements: string;
  totalEstimatedPrice: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentId?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  vendorId: string;
  bookingId?: string;
  customerName: string;
  rating: number;
  title: string;
  description: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Favorite {
  id: string;
  userId: string;
  vendorId: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  role: UserRole;
  title: string;
  message: string;
  read: boolean;
  targetRoute?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  userId: string;
  vendorId: string;
  amount: number;
  method: PaymentMethod;
  transactionId: string;
  status: 'success' | 'failed';
  createdAt: string;
}

export interface AvailabilityEntry {
  id: string;
  vendorId: string;
  date: string; // YYYY-MM-DD
  status: 'available' | 'unavailable' | 'booked';
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  createdAt: string;
}

export type MediaKey =
  | 'hero'
  | 'venue'
  | 'photographer'
  | 'caterer'
  | 'florist'
  | 'makeup'
  | 'entertainment'
  | 'planner';

export interface MarketplaceDatabase {
  users: User[];
  categories: Category[];
  vendors: Vendor[];
  services: ServiceItem[];
  packages: PricingPackage[];
  bookings: Booking[];
  reviews: Review[];
  favorites: Favorite[];
  notifications: NotificationItem[];
  payments: PaymentRecord[];
  availability: AvailabilityEntry[];
  activities: ActivityLog[];
}

export interface AuthSession {
  userId: string;
  loginAt: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'vendors'; category?: string; city?: string; query?: string }
  | { page: 'vendor-details'; vendorId: string }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'dashboard'; tab?: string }
  | { page: 'vendor-dashboard'; tab?: string }
  | { page: 'admin'; tab?: string };
