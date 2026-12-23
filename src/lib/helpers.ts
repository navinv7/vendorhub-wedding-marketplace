import type {
  AvailabilityStatus,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
  VendorApprovalStatus,
} from '../types/marketplace';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatMonthShort(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: '2-digit',
  }).format(d);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getAvailabilityLabel(status: AvailabilityStatus): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'limited':
      return 'Limited Dates';
    case 'booked':
      return 'Fully Booked';
  }
}

export function getAvailabilityColorClass(status: AvailabilityStatus): string {
  switch (status) {
    case 'available':
      return 'text-[#16A34A] dark:text-emerald-400';
    case 'limited':
      return 'text-[#B45309] dark:text-amber-400';
    case 'booked':
      return 'text-[#DC2626] dark:text-rose-400';
  }
}

export function getBookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'confirmed':
      return 'Confirmed';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function getBookingStatusColorClass(status: BookingStatus): string {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return 'text-[#16A34A] dark:text-emerald-400';
    case 'pending':
      return 'text-[#B45309] dark:text-amber-400';
    case 'cancelled':
      return 'text-[#DC2626] dark:text-rose-400';
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'Paid (Demo)';
    case 'failed':
      return 'Payment Failed';
    case 'unpaid':
      return 'Unpaid';
  }
}

export function getPaymentStatusColorClass(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'text-[#16A34A] dark:text-emerald-400';
    case 'failed':
      return 'text-[#DC2626] dark:text-rose-400';
    case 'unpaid':
      return 'text-[#B45309] dark:text-amber-400';
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'upi':
      return 'UPI (Demo)';
    case 'card':
      return 'Credit / Debit Card (Demo)';
    case 'netbanking':
      return 'Net Banking (Demo)';
  }
}

export function getApprovalStatusLabel(status: VendorApprovalStatus): string {
  switch (status) {
    case 'approved':
      return 'Approved';
    case 'pending':
      return 'Pending Review';
    case 'rejected':
      return 'Rejected';
  }
}

export function getApprovalStatusColorClass(status: VendorApprovalStatus): string {
  switch (status) {
    case 'approved':
      return 'text-[#16A34A] dark:text-emerald-400';
    case 'pending':
      return 'text-[#B45309] dark:text-amber-400';
    case 'rejected':
      return 'text-[#DC2626] dark:text-rose-400';
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value == null ? '' : String(value);
  // Mitigate CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printElement(title: string): void {
  const prevTitle = document.title;
  document.title = title;
  window.print();
  document.title = prevTitle;
}

export const INDIAN_CITIES = [
  'Chennai',
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Coimbatore',
  'Madurai',
] as const;

export const MEDIA_KEY_OPTIONS = [
  { key: 'venue', label: 'Heritage Banquet & Lawns' },
  { key: 'hero', label: 'Grand Courtyard Mandap' },
  { key: 'photographer', label: 'Palace Editorial Couple' },
  { key: 'caterer', label: 'Royal Biryani & Feast' },
  { key: 'florist', label: 'Floral Table Centerpiece' },
  { key: 'makeup', label: 'Bridal Makeup & Jasmine' },
  { key: 'entertainment', label: 'Live Music & DJ Artwork' },
  { key: 'planner', label: 'Full-Service Mandap Plan' },
] as const;

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
