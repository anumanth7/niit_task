import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  UserProfile,
  Customer,
  Supplier,
  RawMaterial,
  PackagingMaterial,
  FinishedProduct,
  BOMHeader,
  Purchase,
  ProductionRun,
  SalesOrder,
  Invoice,
  CreditNote,
  DispatchRecord,
  StockLedgerEntry,
  Payment,
  AuditLog,
} from '../types';
import {
  BENCHMARK_USERS,
  BENCHMARK_BOM,
} from '../lib/benchmarkSeed';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';

interface AppStatePayload {
  allUsers: UserProfile[];
  customers: Customer[];
  suppliers: Supplier[];
  rawMaterials: RawMaterial[];
  packagingMaterials: PackagingMaterial[];
  products: FinishedProduct[];
  bom: BOMHeader;
  purchases: Purchase[];
  productionRuns: ProductionRun[];
  salesOrders: SalesOrder[];
  invoices: Invoice[];
  creditNotes: CreditNote[];
  dispatchRecords: DispatchRecord[];
  stockLedger: StockLedgerEntry[];
  payments: Payment[];
  auditLogs: AuditLog[];
  benchmarkLogs: string[];
}

interface ActionResult<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  shortageQty?: number;
}

interface AppContextType {
  currentUser: UserProfile | null;
  authLoading: boolean;
  isSyncing: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string; user?: UserProfile }>;
  logout: () => void;
  refreshState: () => Promise<void>;
  allUsers: UserProfile[];

  language: 'en' | 'ta';
  setLanguage: (lang: 'en' | 'ta') => void;

  customers: Customer[];
  suppliers: Supplier[];
  rawMaterials: RawMaterial[];
  packagingMaterials: PackagingMaterial[];
  products: FinishedProduct[];
  bom: BOMHeader;

  purchases: Purchase[];
  productionRuns: ProductionRun[];
  salesOrders: SalesOrder[];
  invoices: Invoice[];
  creditNotes: CreditNote[];
  dispatchRecords: DispatchRecord[];
  stockLedger: StockLedgerEntry[];
  payments: Payment[];
  auditLogs: AuditLog[];
  benchmarkLogs: string[];

  recordPurchase: (data: {
    supplierId: string;
    itemType?: 'RAW_MATERIAL' | 'PACKAGING';
    rawMaterialId?: string;
    itemId?: string;
    quantity: number;
    unitRate: number;
    purchaseNumber?: string;
  }) => Promise<ActionResult>;

  addStockManually: (data: {
    itemType: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS';
    itemId: string;
    quantity: number;
    unitRate?: number;
    reason?: string;
  }) => Promise<ActionResult>;

  recordProductionRun: (data: {
    productId: string;
    actualGoodOutput: number;
    damagedPouches: number;
    cartonsUsed: number;
    flourActualQty: number;
    oilActualQty: number;
    spiceActualQty: number;
    labourCost: number;
    powerGasCost: number;
    batchNumber?: string;
  }) => Promise<ActionResult>;

  createSalesOrder: (data: {
    customerId: string;
    productId: string;
    quantity: number;
    notes?: string;
  }) => Promise<ActionResult>;

  approveSalesOrder: (orderId: string) => Promise<ActionResult>;
  rejectSalesOrder: (orderId: string, reason: string) => Promise<ActionResult>;
  generateInvoiceForOrder: (orderId: string) => Promise<ActionResult>;
  dispatchOrder: (
    orderId: string,
    dispatchDetails?: { vehicleNumber?: string; driverName?: string; transporterName?: string }
  ) => Promise<ActionResult>;
  generateInvoiceAndDispatch: (orderId: string) => Promise<ActionResult>;
  cancelInvoiceWithCreditNote: (
    invoiceId: string,
    reason: string,
    restoreStock?: boolean
  ) => Promise<ActionResult>;
  recordPayment: (data: {
    customerId: string;
    invoiceId: string;
    amount: number;
    paymentMode: 'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS';
    referenceNumber: string;
    notes?: string;
  }) => Promise<ActionResult>;

  resetToBenchmark: () => Promise<void>;
  runFullBenchmarkScenario: () => Promise<{ success: boolean; logs: string[]; message?: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const EMPTY_STATE: AppStatePayload = {
  allUsers: BENCHMARK_USERS,
  customers: [],
  suppliers: [],
  rawMaterials: [],
  packagingMaterials: [],
  products: [],
  bom: BENCHMARK_BOM,
  purchases: [],
  productionRuns: [],
  salesOrders: [],
  invoices: [],
  creditNotes: [],
  dispatchRecords: [],
  stockLedger: [],
  payments: [],
  auditLogs: [],
  benchmarkLogs: [],
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [state, setState] = useState<AppStatePayload>(EMPTY_STATE);

  const [language, setLanguage] = useState<'en' | 'ta'>(() => {
    try {
      const saved = localStorage.getItem('ff_language');
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('ff_language', language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const applyServerState = (serverState?: AppStatePayload) => {
    if (serverState) {
      setState(serverState);
    }
  };

  const refreshState = async () => {
    const res = await apiRequest<{ success: boolean; state?: AppStatePayload }>('/api/state');
    if (res.success && res.state) {
      applyServerState(res.state);
    }
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [meRes, stateRes] = await Promise.all([
          apiRequest<{ success: boolean; user?: UserProfile }>('/api/auth/me'),
          apiRequest<{ success: boolean; state?: AppStatePayload }>('/api/state'),
        ]);

        if (cancelled) return;

        if (meRes.success && meRes.user && stateRes.success && stateRes.state) {
          setCurrentUser(meRes.user);
          applyServerState(stateRes.state);
        } else {
          setStoredToken(null);
          setCurrentUser(null);
        }
      } catch (err) {
        console.warn('[AppContext] Failed to restore session:', err);
        setStoredToken(null);
        setCurrentUser(null);
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email: string, password: string) => {
    setIsSyncing(true);
    try {
      const loginRes = await apiRequest<{
        success: boolean;
        message?: string;
        token?: string;
        user?: UserProfile;
      }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      if (!loginRes.success || !loginRes.token || !loginRes.user) {
        return {
          success: false,
          message: loginRes.message || 'Invalid email or password.',
        };
      }

      setStoredToken(loginRes.token);
      const stateRes = await apiRequest<{ success: boolean; state?: AppStatePayload }>('/api/state');
      if (stateRes.success && stateRes.state) {
        applyServerState(stateRes.state);
      }
      setCurrentUser(loginRes.user);
      return {
        success: true,
        message: `Signed in as ${loginRes.user.fullName}`,
        user: loginRes.user,
      };
    } finally {
      setIsSyncing(false);
    }
  };

  const logout = () => {
    setStoredToken(null);
    setCurrentUser(null);
    setState(EMPTY_STATE);
  };

  const runMutation = async (path: string, body?: unknown): Promise<ActionResult> => {
    setIsSyncing(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        message?: string;
        state?: AppStatePayload;
        shortageQty?: number;
      }>(path, {
        method: 'POST',
        body,
      });

      if (res.state) {
        applyServerState(res.state);
      }

      return {
        success: Boolean(res.success),
        message: res.message || (res.success ? 'Operation completed.' : 'Operation failed.'),
        shortageQty: res.shortageQty,
      };
    } finally {
      setIsSyncing(false);
    }
  };

  const recordPurchase = (data: {
    supplierId: string;
    itemType?: 'RAW_MATERIAL' | 'PACKAGING';
    rawMaterialId?: string;
    itemId?: string;
    quantity: number;
    unitRate: number;
    purchaseNumber?: string;
  }) => runMutation('/api/purchases', data);

  const addStockManually = (data: {
    itemType: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS';
    itemId: string;
    quantity: number;
    unitRate?: number;
    reason?: string;
  }) => runMutation('/api/stock/manual', data);

  const recordProductionRun = (data: {
    productId: string;
    actualGoodOutput: number;
    damagedPouches: number;
    cartonsUsed: number;
    flourActualQty: number;
    oilActualQty: number;
    spiceActualQty: number;
    labourCost: number;
    powerGasCost: number;
    batchNumber?: string;
  }) => runMutation('/api/production-runs', data);

  const createSalesOrder = (data: {
    customerId: string;
    productId: string;
    quantity: number;
    notes?: string;
  }) => runMutation('/api/orders', data);

  const approveSalesOrder = (orderId: string) => runMutation(`/api/orders/${orderId}/approve`);

  const rejectSalesOrder = (orderId: string, reason: string) =>
    runMutation(`/api/orders/${orderId}/reject`, { reason });

  const generateInvoiceForOrder = (orderId: string) =>
    runMutation(`/api/orders/${orderId}/invoice`);

  const dispatchOrder = (
    orderId: string,
    dispatchDetails?: { vehicleNumber?: string; driverName?: string; transporterName?: string }
  ) => runMutation(`/api/orders/${orderId}/dispatch`, dispatchDetails || {});

  const generateInvoiceAndDispatch = async (orderId: string) => {
    const invRes = await generateInvoiceForOrder(orderId);
    if (!invRes.success) return invRes;
    const dspRes = await dispatchOrder(orderId);
    if (!dspRes.success) return dspRes;
    return { success: true, message: `${invRes.message} ${dspRes.message}` };
  };

  const cancelInvoiceWithCreditNote = (
    invoiceId: string,
    reason: string,
    restoreStock: boolean = true
  ) => runMutation(`/api/invoices/${invoiceId}/cancel`, { reason, restoreStock });

  const recordPayment = (data: {
    customerId: string;
    invoiceId: string;
    amount: number;
    paymentMode: 'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS';
    referenceNumber: string;
    notes?: string;
  }) => runMutation('/api/payments', data);

  const resetToBenchmark = async () => {
    await runMutation('/api/benchmark/reset');
  };

  const runFullBenchmarkScenario = async () => {
    setIsSyncing(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        logs?: string[];
        message?: string;
        state?: AppStatePayload;
      }>('/api/benchmark/run', { method: 'POST' });

      if (res.state) {
        applyServerState(res.state);
      }
      return {
        success: Boolean(res.success),
        logs: res.logs || [],
        message: res.message,
      };
    } finally {
      setIsSyncing(false);
    }
  };

  const value = useMemo(
    () => ({
      currentUser,
      authLoading,
      isSyncing,
      login,
      logout,
      refreshState,
      allUsers: state.allUsers,
      language,
      setLanguage,
      customers: state.customers,
      suppliers: state.suppliers,
      rawMaterials: state.rawMaterials,
      packagingMaterials: state.packagingMaterials,
      products: state.products,
      bom: state.bom,
      purchases: state.purchases,
      productionRuns: state.productionRuns,
      salesOrders: state.salesOrders,
      invoices: state.invoices,
      creditNotes: state.creditNotes,
      dispatchRecords: state.dispatchRecords,
      stockLedger: state.stockLedger,
      payments: state.payments,
      auditLogs: state.auditLogs,
      benchmarkLogs: state.benchmarkLogs,
      recordPurchase,
      addStockManually,
      recordProductionRun,
      createSalesOrder,
      approveSalesOrder,
      rejectSalesOrder,
      generateInvoiceForOrder,
      dispatchOrder,
      generateInvoiceAndDispatch,
      cancelInvoiceWithCreditNote,
      recordPayment,
      resetToBenchmark,
      runFullBenchmarkScenario,
    }),
    [currentUser, authLoading, isSyncing, language, state]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
