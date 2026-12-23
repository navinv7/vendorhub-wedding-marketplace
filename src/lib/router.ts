import type { AppRoute } from '../types/marketplace';

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = cleaned.split('?');
  const params = new URLSearchParams(queryPart);

  if (pathPart === '/' || pathPart === '') {
    return { page: 'home' };
  }
  if (pathPart === '/vendors') {
    return {
      page: 'vendors',
      category: params.get('category') || undefined,
      city: params.get('city') || undefined,
      query: params.get('q') || undefined,
    };
  }
  if (pathPart.startsWith('/vendors/')) {
    const vendorId = decodeURIComponent(pathPart.slice('/vendors/'.length));
    if (vendorId) {
      return { page: 'vendor-details', vendorId };
    }
  }
  if (pathPart === '/login') {
    return { page: 'login' };
  }
  if (pathPart === '/register') {
    return { page: 'register' };
  }
  if (pathPart === '/dashboard') {
    return { page: 'dashboard', tab: params.get('tab') || undefined };
  }
  if (pathPart === '/vendor-dashboard') {
    return { page: 'vendor-dashboard', tab: params.get('tab') || undefined };
  }
  if (pathPart === '/admin') {
    return { page: 'admin', tab: params.get('tab') || undefined };
  }
  return { page: 'home' };
}

export function buildHash(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'vendors': {
      const params = new URLSearchParams();
      if (route.category) params.set('category', route.category);
      if (route.city) params.set('city', route.city);
      if (route.query) params.set('q', route.query);
      const qs = params.toString();
      return qs ? `#/vendors?${qs}` : '#/vendors';
    }
    case 'vendor-details':
      return `#/vendors/${encodeURIComponent(route.vendorId)}`;
    case 'login':
      return '#/login';
    case 'register':
      return '#/register';
    case 'dashboard':
      return route.tab ? `#/dashboard?tab=${encodeURIComponent(route.tab)}` : '#/dashboard';
    case 'vendor-dashboard':
      return route.tab
        ? `#/vendor-dashboard?tab=${encodeURIComponent(route.tab)}`
        : '#/vendor-dashboard';
    case 'admin':
      return route.tab ? `#/admin?tab=${encodeURIComponent(route.tab)}` : '#/admin';
  }
}
