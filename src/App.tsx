import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { DashboardView } from './pages/DashboardView';
import { SalesOrdersView } from './pages/SalesOrdersView';
import { ProductionView } from './pages/ProductionView';
import { InventoryView } from './pages/InventoryView';
import { InvoicesView } from './pages/InvoicesView';
import { ReportsView } from './pages/ReportsView';
import { BenchmarkView } from './pages/BenchmarkView';
import {
  LayoutDashboard,
  ShoppingCart,
  Layers,
  Boxes,
  FileSpreadsheet,
} from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { currentUser } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <Navbar onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />

      {/* Main Content Area */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Responsive Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isOpen={isSidebarOpen}
          onCloseMobile={() => setIsSidebarOpen(false)}
        />

        {/* View Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto pb-20 md:pb-8">
          {activeTab === 'dashboard' && <DashboardView onNavigate={(tab) => setActiveTab(tab)} />}
          {activeTab === 'sales' && <SalesOrdersView />}
          {activeTab === 'production' && <ProductionView />}
          {activeTab === 'inventory' && <InventoryView />}
          {activeTab === 'invoices' && <InvoicesView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'benchmark' && <BenchmarkView onNavigate={(tab) => setActiveTab(tab)} />}
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation for Field Salesmen */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-30 px-3 py-1.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${
            activeTab === 'dashboard' ? 'text-blue-600 font-bold' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setActiveTab('sales')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${
            activeTab === 'sales' ? 'text-blue-600 font-bold' : 'text-slate-500'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Orders</span>
        </button>

        {currentUser.role !== 'SALESMAN' && (
          <button
            onClick={() => setActiveTab('production')}
            className={`flex flex-col items-center p-1 text-[10px] font-medium ${
              activeTab === 'production' ? 'text-blue-600 font-bold' : 'text-slate-500'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Production</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${
            activeTab === 'inventory' ? 'text-blue-600 font-bold' : 'text-slate-500'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Stock</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${
            activeTab === 'reports' ? 'text-blue-600 font-bold' : 'text-slate-500'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Reports</span>
        </button>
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
