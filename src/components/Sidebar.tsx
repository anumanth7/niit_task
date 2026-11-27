import React from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Layers,
  Boxes,
  Receipt,
  FileSpreadsheet,
  CheckSquare,
} from 'lucide-react';
import { clsx } from 'clsx';

export type ActiveTab =
  | 'dashboard'
  | 'sales'
  | 'production'
  | 'inventory'
  | 'invoices'
  | 'reports'
  | 'benchmark';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpen,
  onCloseMobile,
}) => {
  const { currentUser, salesOrders, productionRuns, products } = useApp();

  if (!currentUser) return null;

  const visibleOrders =
    currentUser.role === 'SALESMAN'
      ? salesOrders.filter((o) => o.salesmanId === currentUser.id)
      : salesOrders;

  const pendingOrdersCount = visibleOrders.filter(
    (o) => o.status === 'Submitted' || o.status === 'Under Review'
  ).length;
  const flaggedProductionCount = productionRuns.filter((r) => r.isYieldFlagged).length;
  const lowStockCount = products.filter((p) => p.currentStock <= p.reorderLevel).length;

  const navItems = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Executive Dashboard',
      icon: LayoutDashboard,
      roles: ['SALESMAN', 'ADMIN', 'PRODUCTION', 'AUDITOR', 'OWNER'],
    },
    {
      id: 'sales' as ActiveTab,
      label: 'Sales & Orders',
      icon: ShoppingCart,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeVariant: 'warning' as const,
      roles: ['SALESMAN', 'ADMIN', 'OWNER'],
    },
    {
      id: 'production' as ActiveTab,
      label: 'Production & BOM',
      icon: Layers,
      badge: flaggedProductionCount > 0 ? flaggedProductionCount : undefined,
      badgeVariant: 'danger' as const,
      roles: ['PRODUCTION', 'ADMIN', 'OWNER'],
    },
    {
      id: 'inventory' as ActiveTab,
      label: 'Inventory & Stock Ledger',
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeVariant: 'info' as const,
      roles: ['ADMIN', 'PRODUCTION', 'AUDITOR', 'OWNER'],
    },
    {
      id: 'invoices' as ActiveTab,
      label: 'GST Invoices & Payments',
      icon: Receipt,
      roles: ['ADMIN', 'AUDITOR', 'OWNER'],
    },
    {
      id: 'reports' as ActiveTab,
      label: 'Auditor & Tax Reports',
      icon: FileSpreadsheet,
      roles: ['AUDITOR', 'OWNER', 'ADMIN'],
    },
    {
      id: 'benchmark' as ActiveTab,
      label: 'Benchmark Scenario (NIT)',
      icon: CheckSquare,
      roles: ['SALESMAN', 'ADMIN', 'PRODUCTION', 'AUDITOR', 'OWNER'],
    },
  ];

  const allowedItems = navItems.filter((item) => item.roles.includes(currentUser.role));

  const handleSelect = (tab: ActiveTab) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={clsx(
          'fixed md:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-150 ease-out md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-4 border-b border-slate-100 flex items-center justify-between md:hidden">
          <span className="font-bold text-sm text-slate-800">Navigation Menu</span>
          <button
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-1 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100"
          >
            &times;
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {currentUser.role} Navigation
          </div>
          {allowedItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={clsx(
                  'w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200/60'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className={clsx('w-4 h-4', isActive ? 'text-blue-600' : 'text-slate-400')} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={clsx(
                      'px-1.5 py-0.5 text-[10px] font-bold rounded-full',
                      item.badgeVariant === 'danger' && 'bg-rose-100 text-rose-700',
                      item.badgeVariant === 'warning' && 'bg-amber-100 text-amber-700',
                      item.badgeVariant === 'info' && 'bg-blue-100 text-blue-700'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom System Status Widget */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <p className="text-[11px] font-medium text-slate-700">Audit-Ready Ledger</p>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">
            Double-entry transactions. FY 2026-27 active.
          </p>
        </div>
      </aside>
    </>
  );
};
