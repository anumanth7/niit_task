import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BENCHMARK_USERS, DEMO_USER_PASSWORDS } from '../lib/benchmarkSeed';
import {
  Factory,
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  AlertCircle,
  UserCheck,
} from 'lucide-react';

export const LoginView: React.FC = () => {
  const { login, isSyncing } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await login(email, password);
    if (!res.success) {
      setError(res.message);
    }
  };

  const handleQuickFill = (userEmail: string) => {
    setEmail(userEmail);
    setPassword(DEMO_USER_PASSWORDS[userEmail] || 'factory123');
    setError(null);
  };

  const roleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'SALESMAN':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PRODUCTION':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'AUDITOR':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'OWNER':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Login Form */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <Factory className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-slate-900 tracking-tight">FactoryFlow</span>
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 rounded">
                    NITT ERP
                  </span>
                </div>
                <p className="text-xs text-slate-500">Order-to-Audit Management System</p>
              </div>
            </div>

            <h1 className="text-lg font-bold text-slate-900">Sign in to your account</h1>
            <p className="text-xs text-slate-500 mt-1">
              Role-based access controls enforce permissions per department. Sign in with your assigned credentials.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-rose-800 text-xs"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin@factoryflow.in"
                    className="w-full pl-9 pr-3 py-2.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-10 py-2.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSyncing}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{isSyncing ? 'Signing In...' : 'Sign In'}</span>
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Double-entry stock ledger &amp; role-isolated workspaces active.</span>
          </div>
        </div>

        {/* Right: Test Credentials Reference */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <h2 className="text-sm font-bold text-slate-900">Role Test Credentials</h2>
              </div>
              <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                Password: <strong>factory123</strong>
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Click any account below to populate the sign-in form, then click <strong>Sign In</strong>. Role switching inside the app is disabled.
            </p>

            <div className="space-y-2">
              {BENCHMARK_USERS.map((user) => {
                const isSelected = email === user.email;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleQuickFill(user.email)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-400'
                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{user.fullName}</p>
                      <p className="text-[11px] font-mono text-slate-600 truncate mt-0.5">{user.email}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${roleBadgeColor(
                        user.role
                      )}`}
                    >
                      {user.role}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-4 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <strong>Territory Isolation:</strong> Salesman A (TN) manages Sri Krishna Sweets; Salesman B (KA) manages Cauvery Food Distributors. Auditors are strictly read-only.
          </p>
        </div>
      </div>
    </div>
  );
};
