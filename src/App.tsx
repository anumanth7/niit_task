import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { LoginView } from './pages/LoginView';
import { UserRole } from './types';
import {
  LayoutDashboard,
  ShoppingCart,
  Layers,
  Boxes,
  Receipt,
  FileSpreadsheet,
  CheckSquare,
} from 'lucide-react';

const DashboardView = lazy(() =>
  import('./pages/DashboardView').then((m) => ({ default: m.DashboardView }))
);

const SalesOrdersView = lazy(() =>
  import('./pages/SalesOrdersView').then((m) => ({ default: m.SalesOrdersView }))
);
const ProductionView = lazy(() =>
  import('./pages/ProductionView').then((m) => ({ default: m.ProductionView }))
);
const InventoryView = lazy(() =>
  import('./pages/InventoryView').then((m) => ({ default: m.InventoryView }))
);
const InvoicesView = lazy(() =>
  import('./pages/InvoicesView').then((m) => ({ default: m.InvoicesView }))
);
const ReportsView = lazy(() =>
  import('./pages/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const BenchmarkView = lazy(() =>
  import('./pages/BenchmarkView').then((m) => ({ default: m.BenchmarkView }))
);

const ALLOWED_TABS_BY_ROLE: Record<UserRole, ActiveTab[]> = {
  SALESMAN: ['dashboard', 'sales', 'benchmark'],
  PRODUCTION: ['dashboard', 'production', 'inventory', 'benchmark'],
  AUDITOR: ['dashboard', 'inventory', 'invoices', 'reports', 'benchmark'],
  ADMIN: ['dashboard', 'sales', 'production', 'inventory', 'invoices', 'reports', 'benchmark'],
  OWNER: ['dashboard', 'sales', 'production', 'inventory', 'invoices', 'reports', 'benchmark'],
};

function AppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { currentUser, authLoading } = useApp();

  const allowedTabs = currentUser ? ALLOWED_TABS_BY_ROLE[currentUser.role] : ['dashboard' as ActiveTab];

  useEffect(() => {
    if (currentUser && !allowedTabs.includes(activeTab)) {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab, allowedTabs]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs font-medium text-slate-600">
        Connecting to PostgreSQL &amp; restoring session...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView />;
  }

  const safeTab: ActiveTab = allowedTabs.includes(activeTab) ? activeTab : 'dashboard';

  const handleNavigate = (tab: ActiveTab) => {
    if (allowedTabs.includes(tab)) {
      setActiveTab(tab);
    }
  };

  const allMobileNavItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sales', label: 'Orders', icon: ShoppingCart },
    { id: 'production', label: 'Production', icon: Layers },
    { id: 'inventory', label: 'Stock', icon: Boxes },
    { id: 'invoices', label: 'Invoices', icon: Receipt },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
    { id: 'benchmark', label: 'Benchmark', icon: CheckSquare },
  ];
  const mobileNavItems = allMobileNavItems
    .filter((item) => allowedTabs.includes(item.id))
    .slice(0, 5);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <Navbar onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)} />

      {/* Main Content Area */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {/* Responsive Sidebar */}
        <Sidebar
          activeTab={safeTab}
          setActiveTab={handleNavigate}
          isOpen={isSidebarOpen}
          onCloseMobile={() => setIsSidebarOpen(false)}
        />

        {/* View Container */}
        <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 overflow-y-auto pb-20 md:pb-8">
          <Suspense
            fallback={
              <div className="bg-white rounded-xl border border-slate-200 p-6 text-xs text-slate-500">
                Loading module...
              </div>
            }
          >
            {safeTab === 'dashboard' && <DashboardView onNavigate={handleNavigate} />}
            {safeTab === 'sales' && <SalesOrdersView />}
            {safeTab === 'production' && <ProductionView />}
            {safeTab === 'inventory' && <InventoryView />}
            {safeTab === 'invoices' && <InvoicesView />}
            {safeTab === 'reports' && <ReportsView />}
            {safeTab === 'benchmark' && <BenchmarkView onNavigate={handleNavigate} />}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation (Role-Filtered) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-30 px-2 py-1.5 flex items-center justify-around shadow-lg">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center p-1 text-[10px] font-medium ${
                safeTab === item.id ? 'text-blue-600 font-bold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
