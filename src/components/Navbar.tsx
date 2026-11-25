import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import {
  Factory,
  RotateCcw,
  Play,
  UserCheck,
  CheckCircle2,
  Menu,
  X,
  HelpCircle,
  Database,
} from 'lucide-react';

interface NavbarProps {
  onToggleSidebar?: () => void;
  onOpenHelp?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, onOpenHelp }) => {
  const { currentUser, setRole, allUsers, resetToBenchmark, runFullBenchmarkScenario, language, setLanguage } = useApp();
  const [benchmarkStatus, setBenchmarkStatus] = useState<string | null>(null);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  const roles: { role: UserRole; label: string; desc: string }[] = [
    { role: 'SALESMAN', label: 'Salesman', desc: 'Mobile order intake & tracking' },
    { role: 'ADMIN', label: 'Admin', desc: 'Order verification, billing & dispatch' },
    { role: 'PRODUCTION', label: 'Production', desc: 'BOM, batch runs & variance' },
    { role: 'AUDITOR', label: 'Auditor', desc: 'Read-only audit ledgers & exports' },
    { role: 'OWNER', label: 'Owner', desc: 'Executive KPI & costing overview' },
  ];

  const handleRunBenchmark = () => {
    setBenchmarkStatus('Executing benchmark steps...');
    setTimeout(() => {
      const res = runFullBenchmarkScenario();
      if (res.success) {
        setBenchmarkStatus('Benchmark executed: 9 steps verified!');
        setTimeout(() => setBenchmarkStatus(null), 4000);
      }
    }, 300);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Left Section */}
          <div className="flex items-center gap-3">
            <button
              onClick={onToggleSidebar}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <Factory className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-base tracking-tight">FactoryFlow</span>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 rounded">
                    NITT ERP
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Order-to-Audit Management System
                </p>
              </div>
            </div>
          </div>

          {/* Quick Benchmark Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {benchmarkStatus ? (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg font-medium animate-pulse">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{benchmarkStatus}</span>
              </div>
            ) : (
              <button
                onClick={handleRunBenchmark}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
                title="Automatically runs Step 1 to Step 9 of the mandatory benchmark"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Run Benchmark</span>
                <span className="sm:hidden">Benchmark</span>
              </button>
            )}

            <button
              onClick={() => setShowConfirmReset(true)}
              className="p-1.5 sm:px-2.5 sm:py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium flex items-center gap-1"
              title="Reset database to opening stock"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden md:inline">Reset</span>
            </button>

            {/* Language Toggle (English / Tamil) */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold transition-colors shadow-2xs"
              title="Toggle English / தமிழ் shop floor language"
            >
              {language === 'en' ? 'தமிழ்' : 'English'}
            </button>

            {/* Role Switcher Pill Dropdown */}
            <div className="relative flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 px-2 hidden lg:inline">Role:</span>
              <select
                value={currentUser.role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="bg-transparent text-xs font-semibold text-slate-800 pr-4 py-1 border-0 focus:ring-0 cursor-pointer outline-none"
              >
                {roles.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* User Profile Avatar */}
            <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-200 text-right">
              <div className="w-7 h-7 rounded-full bg-slate-200 border border-slate-300 text-slate-700 flex items-center justify-center font-bold text-xs">
                {currentUser.fullName.charAt(0)}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-800 leading-tight">{currentUser.fullName.split(' ')[0]}</p>
                <p className="text-[10px] text-slate-500">{currentUser.role}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Reset */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl border border-slate-200">
            <h4 className="text-sm font-bold text-slate-900">Reset Database to Opening Stock?</h4>
            <p className="text-xs text-slate-600 mt-2">
              This will clear purchases, orders, and production runs, resetting Flour to 100 kg, Oil to 30 L, and Murukku to 50 packets.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowConfirmReset(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  resetToBenchmark();
                  setShowConfirmReset(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
