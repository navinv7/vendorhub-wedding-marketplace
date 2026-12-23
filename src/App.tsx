import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ToastStack } from './components/common/ToastStack';
import { CompareBar } from './components/modals/CompareBar';
import { HomePage } from './pages/Home/HomePage';
import { VendorsPage } from './pages/Vendors/VendorsPage';
import { VendorDetailsPage } from './pages/VendorDetails/VendorDetailsPage';
import { AuthPage } from './pages/Authentication/AuthPage';
import { UserDashboardPage } from './pages/UserDashboard/UserDashboardPage';
import { VendorDashboardPage } from './pages/VendorDashboard/VendorDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboard/AdminDashboardPage';

function AppShell() {
  const { route } = useApp();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'vendors':
        return (
          <VendorsPage
            initialCategory={route.category}
            initialCity={route.city}
            initialQuery={route.query}
          />
        );
      case 'vendor-details':
        return <VendorDetailsPage vendorId={route.vendorId} />;
      case 'login':
        return <AuthPage mode="login" />;
      case 'register':
        return <AuthPage mode="register" />;
      case 'dashboard':
        return <UserDashboardPage initialTab={route.tab} />;
      case 'vendor-dashboard':
        return <VendorDashboardPage initialTab={route.tab} />;
      case 'admin':
        return <AdminDashboardPage initialTab={route.tab} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB] dark:bg-[#0E1017] text-[#1F2937] dark:text-[#F3F4F6] transition-colors">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CompareBar />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
